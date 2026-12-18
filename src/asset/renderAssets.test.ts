import { describe, it, expect } from "vitest";
import { genDrawioHTMLByUrl, genDrawioIFrameHTML, isSiyuanBlockId } from "./renderAssets";

const STORAGE = "storage/petal/siyuan-drawio-plugin";

describe("renderAssets — block IAL must satisfy SiYuan block ID contract", () => {
    it("recognizes only 14-digit timestamp + '-' + 7 lowercase alphanumerics", () => {
        expect(isSiyuanBlockId("20251121175903-kedyhil")).toBe(true);
        expect(isSiyuanBlockId("20251121175903-kedyhiI")).toBe(false); // uppercase
        expect(isSiyuanBlockId("20251121175903")).toBe(false); // timestamp only (old fallback)
        expect(isSiyuanBlockId("OpenGL绘制流程-20251121175903-kedyhil")).toBe(false); // whole asset title
        expect(isSiyuanBlockId("")).toBe(false);
    });

    it("writes a valid asset suffix as the block id", () => {
        const html = genDrawioHTMLByUrl(`${STORAGE}/OpenGL绘制流程-20251121175903-kedyhil.drawio`);
        expect(html).toContain(`{: id="20251121175903-kedyhil" custom-data-assets="${STORAGE}/OpenGL绘制流程-20251121175903-kedyhil.drawio" }`);
    });

    it("never leaks the old title-as-id value (the undeletable block from ld246 #1797059469927)", () => {
        // legacy asset name whose suffix is not a valid block id
        const assetUrl = `${STORAGE}/OpenGL绘制流程-20251121175903-kedyhiI.drawio`;
        const html = genDrawioHTMLByUrl(assetUrl);
        expect(html).not.toContain(`id="OpenGL绘制流程`);
        expect(html).toContain(`{: custom-data-assets="${assetUrl}" }`);
    });

    it("omits the id for assets without a suffix instead of writing a bare timestamp", () => {
        const assetUrl = "assets/drawio/flow.drawio.png";
        const html = genDrawioHTMLByUrl(assetUrl);
        expect(html).toMatch(/\n\{: custom-data-assets="assets\/drawio\/flow\.drawio\.png" \}$/);
        expect(html).not.toMatch(/\{: id="\d{14}" /);
    });

    it("drops an invalid id passed straight to genDrawioIFrameHTML", () => {
        const html = genDrawioIFrameHTML("assets/drawio/a.png", "/webapp/", "OpenGL绘制流程-20251121175903-kedyhil");
        expect(html).not.toContain("id=");
        expect(html).toContain(`custom-data-assets="assets/drawio/a.png"`);
    });

    it("keeps a valid id passed to genDrawioIFrameHTML", () => {
        const html = genDrawioIFrameHTML("assets/drawio/a.png", "/webapp/", "20251121175903-kedyhil", "100%", "300px");
        expect(html).toContain(`{: id="20251121175903-kedyhil" custom-data-assets="assets/drawio/a.png" }`);
        expect(html).toContain(`height:300px`);
    });
});
