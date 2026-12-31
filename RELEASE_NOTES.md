## 中文

### 修复

- 修复添加或删除书签后，右侧书签栏可能仍显示旧数量、旧列表，必须重启 Block 才更新的问题。
- 书签增删改现在由当前面板操作直接返回最新页面，不再依赖跨界面异步刷新。列表、计数和操作提示会立即更新。
- 将 Markdown 斜杠菜单的“网页预览链接”统一为打开右侧书签侧栏，移除不再需要的独立快捷对话框。
- 保留已有书签数据；更新插件不会清空已保存的网址。

### 其他改动

- 仍只申请 `editor:write` 和 `system:open` 两项权限，不申请联网权限。
- 文档补充了 Desmos 等裸域名跨站重定向的处理方式，建议直接保存 `https://www.desmos.com/calculator`。
- 已通过官方插件严格校验与 Node 单元测试，并在官方 `v1.0.1760` 中验证侧栏操作后的即时更新。

## English

### Fixes

- Fixed the right bookmark sidebar showing a stale count and list after adding or removing a page, which previously required restarting Block.
- Bookmark mutations now return the updated page directly from the active panel action. They no longer rely on asynchronous cross-surface refresh, so the list, count, and action feedback update immediately.
- The Markdown slash command "Web Preview Link" now consistently opens the right bookmark sidebar; the separate quick-add dialog was removed.
- Existing bookmark data is preserved across the update.

### Other changes

- Still requests only `editor:write` and `system:open`; no network permission is requested.
- Documentation now explains the bare-domain cross-site redirect case for sites such as Desmos and recommends saving `https://www.desmos.com/calculator` directly.
- Verified with the official strict plugin checker, Node unit tests, and live sidebar refresh checks in official `v1.0.1760`.
