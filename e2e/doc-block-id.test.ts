/**
 * E2E: 插入到笔记里的绘图块必须带合法的思源块 ID（ld246 #1797059469927 / issue #78）。
 *
 * 现象（旧代码复现）：`/drawio` → 选图 → 插入后的 iframe 块 `data-node-id` 不是思源格式
 * （14 位时间戳 + '-' + 7 位小写字母数字）。这样的块在思源里：
 *   - 右键 → 删除：kernel 返回 `invalid ID argument`，块删不掉（3.9.0 直接弹「状态异常」）；
 *   - 右键 → 宽度/高度：同样 `invalid ID argument`。
 * 根因是旧版插件把资产文件名整串（或纯时间戳）写进 IAL `id`；
 * 现在 IAL 只在后缀合法时才写 id，否则交给思源自行分配。
 *
 * 已按 docs/e2e-probe-sop.md 在运行中的思源里探路：/drawio 斜杠菜单 → 选择drawio 对话框
 * （`.b3-dialog .b3-list-item[data-value]`）→ 编辑器 `.protyle-wysiwyg` 出现 NodeIFrame 块；
 * 块右键菜单需在块元素上派发 contextmenu（iframe 会吞掉真实右键）。
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Browser, Page } from 'playwright';
import { closeDrawioTabs, connectEditorPage } from './fixtures/drawioEditor';

const PLUGIN_DIR = 'storage/petal/siyuan-drawio-plugin';
const VALID_BLOCK_ID = /^\d{14}-[0-9a-z]{7}$/;
const FLOW_TIMEOUT = 15000;

let browser: Browser;
let page: Page;
let notebookId = '';
let docTitle = '';
let docId = '';
const fixtureAssets: string[] = [];

/** 旧型资产名：无 `-YYYYMMDDHHMMSS-xxxxxxx` 后缀（旧代码回退成纯时间戳 id）。 */
async function writeFixtureAsset(name: string): Promise<void> {
    const xml = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>';
    const ok = await page.evaluate(
        async ({ path, content }: { path: string; content: string }) => {
            const form = new FormData();
            form.append('path', path);
            form.append('isDir', 'false');
            form.append('modTime', String(Date.now()));
            form.append('file', new File([content], path.split('/').pop()!, { type: 'text/xml' }));
            const res = await fetch('/api/file/putFile', { method: 'POST', body: form }).then((r) => r.json());
            return res.code === 0;
        },
        { path: `/data/${PLUGIN_DIR}/${name}`, content: xml },
    );
    if (!ok) throw new Error(`fixture asset upload failed: ${name}`);
    fixtureAssets.push(name);
}

async function removeFixtureAsset(name: string): Promise<void> {
    await page
        .evaluate(async (path: string) => {
            await fetch('/api/file/removeFile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ path }),
            });
        }, `/data/${PLUGIN_DIR}/${name}`)
        .catch(() => undefined);
}

async function createNote(): Promise<void> {
    const created = await page.evaluate(
        async ({ notebook, title }: { notebook: string; title: string }) => {
            const res = await fetch('/api/filetree/createDocWithMd', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ notebook, path: `/${title}`, markdown: '绘图插入测试' }),
            }).then((r) => r.json());
            return res.data as string;
        },
        { notebook: notebookId, title: docTitle },
    );
    docId = created;
    // 刷新后文件树里才有新文档；点开它让编辑器加载
    await page.evaluate(() => location.reload());
    await page.waitForTimeout(3500);
    const opened = await page.evaluate((title: string) => {
        const items = [...document.querySelectorAll('.b3-list-item')];
        const hit = items.find((i) => (i.textContent || '').includes(title));
        if (!hit) return false;
        hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return true;
    }, docTitle);
    if (!opened) throw new Error(`doc not found in file tree: ${docTitle}`);
    await page.waitForSelector('.protyle-wysiwyg:visible div[data-node-id]', { timeout: FLOW_TIMEOUT });
}

/** 通过 /drawio 斜杠菜单把指定资产插入当前文档，返回新出现的 iframe 块。 */
async function insertAssetViaSlash(assetName: string): Promise<void> {
    const editor = page.locator('.protyle-wysiwyg:visible').last();
    await editor.locator(':scope > div[data-node-id]').first().click();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('/drawio', { delay: 60 });
    const hintItem = page.locator('.protyle-hint .b3-list-item[data-id="insertDrawio"]');
    await hintItem.waitFor({ state: 'visible', timeout: FLOW_TIMEOUT });
    await hintItem.click();

    const search = page.locator('.b3-dialog input.b3-text-field');
    await search.waitFor({ state: 'visible', timeout: FLOW_TIMEOUT });
    await page.waitForTimeout(800);
    await search.fill(assetName);
    const option = page.locator(`.b3-dialog .b3-list-item[data-value="${PLUGIN_DIR}/${assetName}"]`);
    await option.waitFor({ state: 'visible', timeout: FLOW_TIMEOUT });
    await option.click();
    await page.waitForSelector('.protyle-wysiwyg:visible div[data-type="NodeIFrame"]', { timeout: FLOW_TIMEOUT });
}

async function visibleIframes(): Promise<Array<{ id: string; assets: string }>> {
    return await page.evaluate(() => {
        const root = [...document.querySelectorAll('.protyle-wysiwyg')].find((r) => (r as HTMLElement).offsetParent !== null);
        if (!root) return [];
        return [...root.querySelectorAll('div[data-type="NodeIFrame"]')].map((el) => ({
            id: (el as HTMLElement).dataset.nodeId || '',
            assets: el.getAttribute('custom-data-assets') || '',
        }));
    });
}

/** 右键块 → 删除（iframe 会吞掉真实右键，所以在块元素上派发 contextmenu）。 */
async function deleteBlockViaMenu(blockId: string): Promise<void> {
    await page.evaluate((id: string) => {
        const root = [...document.querySelectorAll('.protyle-wysiwyg')].find((r) => (r as HTMLElement).offsetParent !== null);
        const el = root?.querySelector(`div[data-node-id="${id}"]`) as HTMLElement | undefined;
        if (!el) throw new Error(`block not found in editor: ${id}`);
        const rect = el.getBoundingClientRect();
        el.dispatchEvent(
            new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: rect.left + 20, clientY: rect.top + 20 }),
        );
    }, blockId);
    const deleteItem = page.locator('.b3-menu .b3-menu__item').filter({ hasText: '删除' }).first();
    await deleteItem.waitFor({ state: 'visible', timeout: FLOW_TIMEOUT });
    await deleteItem.click();
    await page.waitForTimeout(1500);
}

async function snackbars(): Promise<string[]> {
    return await page.evaluate(() => [...document.querySelectorAll('.b3-snackbar')].map((d) => d.textContent || ''));
}

describe('笔记内绘图块 ID 合法（ld246 #1797059469927 / issue #78）', () => {
    beforeAll(async () => {
        ({ browser, page } = await connectEditorPage());
        await closeDrawioTabs(page);
        notebookId = await page.evaluate(async () => {
            const res = await fetch('/api/notebook/lsNotebooks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: '{}',
            }).then((r) => r.json());
            const open = (res.data?.notebooks || []).find((n: { closed: boolean }) => !n.closed);
            return open?.id || '';
        });
        if (!notebookId) throw new Error('no open notebook in the test workspace');
        docTitle = `e2e-blockid-${Date.now()}`;
        // 旧型命名夹具：一个无后缀，一个大写后缀（都让旧代码写出非法块 ID）
        const stamp = Date.now().toString().slice(0, 14);
        await writeFixtureAsset(`e2e-badid-nosuffix-${stamp}.drawio`);
        await writeFixtureAsset(`e2e-badid-upper-${stamp}-kedyhiI.drawio`);
        await createNote();
    }, 60000);

    afterAll(async () => {
        if (page && docId) {
            await page
                .evaluate(
                    async ({ notebook, id }: { notebook: string; id: string }) => {
                        await fetch('/api/filetree/removeDoc', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ notebook, path: `/${id}.sy` }),
                        });
                    },
                    { notebook: notebookId, id: docId },
                )
                .catch(() => undefined);
            // removeDoc 之后关掉遗留的文档页签，免得影响其他 e2e 文件
            await page
                .evaluate((title: string) => {
                    const tab = [...document.querySelectorAll('li.item')].find((t) => (t.textContent || '').includes(title));
                    (tab?.querySelector('.item__close') as HTMLElement | null)?.click();
                }, docTitle)
                .catch(() => undefined);
        }
        for (const name of fixtureAssets) await removeFixtureAsset(name);
    }, 30000);

    it('无后缀资产（旧代码回退纯时间戳 id）：块 ID 合法、可改尺寸、可删除', async () => {
        const assetName = fixtureAssets[0];
        await insertAssetViaSlash(assetName);
        const blocks = await visibleIframes();
        const block = blocks.find((b) => b.assets.includes(assetName));
        expect(block, 'inserted iframe block').toBeTruthy();
        expect(block!.id).toMatch(VALID_BLOCK_ID);

        const attrs = await page.evaluate(async (id: string) => {
            const res = await fetch('/api/attr/setBlockAttrs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, attrs: { style: 'width:100%;height:320px;' } }),
            }).then((r) => r.json());
            return res.code as number;
        }, block!.id);
        expect(attrs, 'setBlockAttrs (宽度/高度) accepted the block id').toBe(0);

        await deleteBlockViaMenu(block!.id);
        expect((await visibleIframes()).some((b) => b.id === block!.id), 'block removed after 删除').toBe(false);
        expect((await snackbars()).some((t) => t.includes('invalid ID argument'))).toBe(false);
    }, 60000);

    it('大写后缀的旧资产：不把非法后缀写成块 ID，仍可删除', async () => {
        const assetName = fixtureAssets[1];
        await insertAssetViaSlash(assetName);
        const blocks = await visibleIframes();
        const block = blocks.find((b) => b.assets.includes(assetName));
        expect(block, 'inserted iframe block').toBeTruthy();
        expect(block!.id).toMatch(VALID_BLOCK_ID);
        expect(block!.id).not.toContain('kedyhiI');

        await deleteBlockViaMenu(block!.id);
        expect((await visibleIframes()).some((b) => b.id === block!.id), 'block removed after 删除').toBe(false);
        expect((await snackbars()).some((t) => t.includes('invalid ID argument'))).toBe(false);
    }, 60000);
});
