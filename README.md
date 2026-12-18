
# Siyuan Draw.io Plugin

[中文](README_zh_CN.md) | [English](README.md)

## Description
Integrated into Siyuan as a plugin

### Usage

In edit mode, type `/drawio`, select and insert it into the note.

![Insert drawio in command mode](asset/preview-1.png)
![Select or create a new drawio](asset/preview-2.png)

### SiYuan note components

Open the entry from the top toolbar (the SiYuan note icon):
embed a note or heading, reference it, or refresh embedded cards.

![Insert SiYuan note from the top toolbar](asset/siyuan-note-toolbar.png)

Or use the File menu: `File → SiYuan notes → …`.

![Insert SiYuan note from the File menu](asset/siyuan-note-menu.png)

### SiYuan note components on the canvas

Inside the draw.io editor, `File → SiYuan notes` (or the SiYuan note icon in the top toolbar) inserts two components:

- **Embed SiYuan note…**: search and pick a note or a heading (search results carry an `H1`–`H6` badge); a preview follows the cursor and a click places it. Picking a heading embeds only that section, up to the next heading of the same or higher level. The body renders as Markdown (headings, lists, bold, code blocks, tables, quotes) and is clipped to the card; images and link targets are dropped.
- **Reference SiYuan note…**: placed the same way; the card links back to the note/heading.
- A single click on either card only selects it; the link hint appears below (block ID + edit/delete), and clicking the block ID jumps back to SiYuan.
- The hint's edit action reopens the note/heading picker and replaces the card's source (embed body and link update together); delete removes the whole card.
- The top toolbar icon opens the same three actions: embed / reference / refresh
- Press `Esc`, right-click, or click outside the canvas to cancel placement.
- **Refresh embedded notes**: re-reads the latest body for the selected (or all) embed cards.

Card metadata is stored with the drawing file (`siyuanType` / `siyuanId` / `siyuanTitle` / `siyuanPath` attributes), so no extra plugin storage is involved.

## Author
cowboy

## Preview
![Preview](preview.png)

## Version
1.0.49

## Changelog
- **v1.0.49**
  - Drawings inserted into a note again delete and resize normally: the block's `id` attribute is only written when it is a valid SiYuan block ID (14-digit timestamp + `-` + 7 lowercase characters), otherwise SiYuan assigns one itself. Old assets whose names lack a valid suffix, or carry an uppercase one, used to get an invalid block ID, so 删除 reported `invalid block ID` / `invalid ID argument` and 宽度/高度 failed (issue #78)
- **v1.0.48**
  - Add SiYuan note components to the draw.io canvas: insert from the top toolbar icon or `File → SiYuan notes`, and refresh embedded cards
  - Embed by heading: the picker lists heading blocks directly and embeds only that section; the body renders as Markdown (headings, lists, code blocks, tables, quotes), with images and link targets dropped
  - The picked card preview follows the cursor and is placed with a click; a single click only selects, the link hint below shows the block ID with edit/delete, and clicking the block ID jumps back to SiYuan
  - "Edit" in the hint reopens the note/heading picker to replace the source; "Delete component" removes the whole card
- **v1.0.47**
  - `文件 → 打印…` (Ctrl+P) prints again on the desktop: SiYuan refuses the preview window draw.io opens upstream, so the dialog used to end in 更新预览出错. The plugin host now renders the pages itself and hands them to the system print dialog; 预览 still shows the pages, 取消 leaves nothing behind
- **v1.0.46**
  - Desktop exports now save through SiYuan instead of silently failing or opening the conversion service: `文件 → 导出为 → PNG…/JPEG…/SVG…/XML…` (and the advanced dialog's png/jpg) open the native save dialog and write the bytes the editor rendered (issue #76). PDF exports locally through a hidden window and `printToPDF` (issue #75)
  - Cancel ends quietly, success shows a toast with the saved path, failure shows a readable error; no extra window and no draw.io destination picker
  - Mobile and browser keep the previous behaviour (the capability probe reports no local save)
- **v1.0.45**
  - Store the draw.io scratchpad (便笺本) in SiYuan's data directory instead of the browser profile, so it is covered by cloud sync, snapshots and backups (issue #45). The UI (「查看 → 便笺本」, the palette's **添加** button, the right-click 添加到便签本) was always available and is unchanged; only the storage moved
  - The scratchpad is mirrored to `/data/storage/petal/siyuan-drawio-plugin/scratchpad.xml`. Reads prefer the mirror and fall back to the previous browser copy, so an existing scratchpad survives the upgrade; writes keep draw.io's own local bookkeeping and mirror afterwards, and a failed mirror write never blocks saving
  - Custom shape libraries (File → 新建库/打开库) are untouched and behave as before
- **v1.0.44**
  - Give the draw.io AI endpoint normalizer a single implementation instead of three copies, and fix the URL building it got wrong: a base URL without a scheme (`api.deepseek.com`) produced a relative URL draw.io cannot fetch, and one carrying a query or fragment had the path appended after it (`...?foo=1/v1/chat/completions`)
- **v1.0.43**
  - Fix 「数学排版」(Mathematical Typesetting) leaving the whole drawing canvas permanently invisible (issue #66): `DRAW_MATH_URL` still pointed at the MathJax v3 path `math/es5`, which draw.io removed in 29.0.2 (MathJax v4 lives in `math4/es5`). The resulting 404 left the graph container at `visibility: hidden` forever
- **v1.0.42**
  - Fix AI chat window squeezed to top-left after dragging a generated shape to canvas (inline iframe sizing survives plugin hot-reload on autosave)
  - Stop self-triggered plugin reload on save by sending the frontend app id with putFile/removeFile
  - Add presentation mode (演示模式) to File menu after Embed
- **v1.0.40**
  - Fix draw.io editor language not following SiYuan language (BCP 47: zh-CN, etc. now correctly maps to draw.io locale instead of falling back to English)
- **v1.0.39**
  - Added default save path setting (Petal directory vs Assets directory)
  - Auto-copy client files to webapp dir on each dev rebuild for instant preview
  - Added CDP debugging skill for Electron apps
  - Fixed settings dialog mounting and UI issues
  - Removed deprecated custom libraries settings in favor of streamlined save settings
- **v0.1.36 (2025-11-19)**
  - Added mobile support
- **v0.1.35 (2025-11-10)**
  - Added support for editing drawio diagrams directly from an image right-click
- **v0.1.34 (2025-11-04)**
  - Fixed a bug that prevented selected shapes from being copied as images
- **v0.1.33 (2025-10-29)**
  - Added support for svg, png, and html files; svg and png can now be inserted as images into notes
- **v0.1.32 (2025-09-29)**
  - Fixed errors with block IDs, creation time, and modification time
- **v0.1.31 (2025-04-27)**
  - Fixed a bug where uploading would create duplicates
- **v0.1.30 (2025-04-07)**
  - Fixed a bug where uploading would create duplicates
- **v0.1.29 (2025-03-28)**
  - Added Harmony platform support
- **v0.1.28 (2025-03-18)**
  - Added an upload feature to the dock bar
- **v0.1.27 (2025-03-07)**
  - Added sorting to the dock bar and set the default save path to `storage/petal/siyuan-drawio-plugin/`
- **v0.1.26 (2025-03-04)**
  - Added auto-save and optimized the display of file management buttons
- **v0.1.25 (2025-02-27)**
  - Added a dock bar on the left with rename, delete, and copy features
- **v0.1.24 (2025-02-17)**
  - Added the drawio icon to tabs
- **v0.1.23 (2025-02-08)**
  - Added support for saving outside the drawio folder
- **v0.1.22 (2025-01-21)**
  - Added configuration save and restore
- **v0.1.21 (2024-12-11)**
  - Added full-screen mode
- **v0.1.20 (2024-12-10)**
  - Fixed an error when files containing only spaces could not be found
- **v0.1.19 (2024-12-04)**
  - Updated draw.io to v25.0.2
- **v0.1.18 (2024-11-26)**
  - Added PlantUML support
- **v0.1.17 (2024-11-26)**
  - Added the simple/sketch themes
- **v0.1.16 (2024-11-26)**
  - Added the **Copy as Image** feature
- **v0.1.15 (2024-11-25)**
  - Changed file loading to reduce modifications to drawio
- **v0.1.14 (2024-11-16)**
  - Removed offline mode
- **v0.1.13 (2024-11-16)**
  - Added a refresh button in lightbox mode
- **v0.1.12 (2024-11-16)**
  - The `/` command now inserts `drawio` as an `iframe` into the note and adds the `data-assets` attribute to fix missing resource files
  - Removed the 'Copy as Siyuan Link' menu in drawio
- **v0.1.11 (2024-11-05)**
  - Optimized the logic for adding new tabs and for inserting `drawio` via the `/` command
- **v0.1.9 (2024-10-31)**
  - Fixed the popup issue when creating new files
- **v0.1.8 (2024-10-31)**
  - Fixed the `path` package error in the browser environment
- **v0.1.7 (2024-10-30)**
  - Fixed the `/` command popup not presenting any errors
- **v0.1.6 (2024-10-29)**
  - Optimized file opening logic and updated tab titles

## Minimum App Version
3.0.12

## Supported Backends
- windows
- linux
- darwin
- docker
- ios
- android

## Supported Frontends
- desktop
- mobile
- browser-desktop
- browser-mobile
- desktop-window

## Keywords
- plugin
- drawio

## Donation List

- ONIONLYONE ￥20
- 凌风 ￥10
- Manfred ￥10
