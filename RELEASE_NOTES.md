## 中文

### 新增功能

- 首个 Web Block Lite 版本，为官方 Block 的正文内嵌 HTTPS 网页提供书签面板与快捷插入。
- 顶栏地球按钮和“打开 Web Block Lite”命令可以打开书签面板，最多保存 50 个书签。
- 命令面板和 Markdown 斜杠菜单提供“插入网页链接”对话框，支持可选名称和“同时收藏”开关。
- 书签支持插入、插入并收藏、仅收藏，以及无法内嵌时在系统默认浏览器打开。
- 跟随 Block 语言设置提供中文和英文界面。

### 其他改动

- 只申请 `editor:write` 和 `system:open` 两项权限，不申请联网权限。
- 链接会写成独立段落的普通 Markdown；插件停用后链接仍然有效。
- 对非 HTTPS、带凭据、含控制字符、超长网址和正在变化的笔记选区提供校验与错误提示。
- 已在官方 `v1.0.1760` 隔离预览中验证斜杠命令、快捷插入、书签保存和面板“插入并收藏”；插入的链接由官方宿主显示“Link / Expand”网页入口。

## English

### New features

- First release of Web Block Lite, adding a bookmark panel and quick insertion for official Block inline HTTPS pages.
- Open the bookmark panel from the titlebar globe button or the Open Web Block Lite command; save up to 50 bookmarks.
- The command palette and Markdown slash menu open an Insert Web Page Link dialog with an optional display name and save toggle.
- Bookmarks support insert, insert and save, save only, and a default-browser fallback for pages that cannot be embedded.
- Chinese and English interfaces follow the Block language setting.

### Other changes

- Requests only `editor:write` and `system:open`; no network permission is requested.
- Links are written as ordinary Markdown in their own paragraph and remain usable if the plugin is disabled.
- Validation and clear errors cover non-HTTPS URLs, credentials, control characters, oversized input, and changing note selections.
- Verified in an isolated official `v1.0.1760` preview: slash command, quick insert, bookmark saving, and panel Insert & Save all work, and the host exposes the inserted link with its Link / Expand web actions.
