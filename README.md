# Web Block Lite

Web Block Lite 是 Block 的轻量网页书签与链接插入插件。它把 HTTPS 网址变成笔记里的普通 Markdown 链接，再由官方 Block 主程序负责悬浮预览、展开、页面加载、尺寸记忆和登录态。插件本身不承载网页，也不申请联网权限。

> 适用版本：包含官方正文内嵌网页能力的 Block，当前已验证基线为官方预览版 `v1.0.1760`。更早的 Block 版本可以插入链接，但不会出现官方的悬浮预览或“嵌入网页”入口。

## 功能

- **书签面板**：通过顶栏的地球按钮或命令面板打开，添加、收藏、插入和删除常用网页，最多保存 50 个书签。
- **快捷入口**：在 Markdown 编辑器的斜杠菜单选择“网页预览链接”，会直接打开书签侧栏，在同一处填写网址、收藏并插入。
- **标准 Markdown**：每个链接作为独立段落写入，例如：

  ```markdown
  [Desmos](https://www.desmos.com/calculator)
  ```

  没有名称时写入裸 HTTPS 地址。删除或停用插件后，笔记里留下的仍然是普通链接。
- **浏览器备用入口**：无法内嵌的页面，可以在书签面板点击“在浏览器中打开”。
- **双语界面**：跟随 Block 的语言设置显示中文或英文。

## 安装

1. 从本仓库的 Releases 下载最新的 `web-block-lite-1.0.1.tar.gz`。
2. 在 Block 的插件页面选择安装本地插件包，安装并启用 Web Block Lite。
3. 首次启用时确认两项权限：写入当前笔记，以及在用户点击时打开系统默认浏览器。
4. 在顶栏点击 Web Block Lite 图标，或在命令面板执行“打开 Web Block Lite”。

也可以在 Block 设置的 Web Block Lite 页面中使用同一套书签面板。

## 使用

### 从书签面板插入

1. 打开 Web Block Lite 面板。
2. 在“添加网页”填写 HTTPS 地址和可选的显示名称。
3. 点击“插入并收藏”，插件会把链接写入当前光标处并保存书签。
4. 回到笔记，把鼠标悬停在链接上即可使用官方预览。旧一些的官方版本可以右键链接选择“嵌入网页”，或点击“展开”。

“仅收藏”只保存书签，不写入笔记。已有书签提供“插入”“在浏览器中打开”和“删除”三个操作。

### 从编辑器打开书签侧栏

- 在 Markdown 块编辑器的空段落输入 `/`，搜索“网页”或 `web`，选择“网页预览链接”。
- 右侧会打开 Web Block Lite 书签侧栏；填写地址和可选名称后点击“插入并收藏”或“仅收藏”。
- 插入成功或保存书签后，侧栏的数量和列表会立即更新，无需重启应用。
- 插入后如果目标笔记或选区已经变化，插件会停止写入并显示错误，不会覆盖新选区。

## 权限

| 权限 | 用途 |
| --- | --- |
| `editor:write` | 把链接插入当前笔记。插件只写入用户刚刚确认的那一段链接，不读取正文。 |
| `system:open` | 用户点击“在浏览器中打开”时，调用系统默认浏览器打开对应网址。 |

插件不申请 `network`、`notes:read`、`editor:read` 或任何 `ui:*` 权限。书签保存在 Block 的插件私有存储中，不会上传到本仓库或第三方服务；插件也不会自动抓取网页标题。

## 与完整 Web Block 的边界

官方 Block 已经把“在笔记里显示 HTTPS 网页”做成宿主能力。Web Block Lite 不重复实现 WebView，只补插件层能做的入口和书签体验：

| 环节 | 官方内嵌网页 | Web Block Lite 插件 | 完整 Web Block 修改版 |
| --- | --- | --- | --- |
| 在正文显示 HTTPS 网页 | 支持，用户悬停或右键嵌入 | 只插入普通链接，交给官方显示 | 自有内联实现 |
| 书签、名称、快速插入 | 核心不提供 | 支持 | 支持 |
| 展开高度、显示方式记忆 | 宿主按链接保存 | 不参与 | 可按块配置 |
| 自定义 `web` 围栏及 URL、名称、高度元数据 | 不支持 | 不支持 | 支持 |
| 本地 HTML、`file://`、localhost 或本地站点 | 不覆盖 | 不支持 | 支持 |
| 独立原生窗口 | 不提供，只能打开系统浏览器 | 不提供 | 支持 |
| 按块或站点隔离 Cookie 与存储 | 全局共享站点存储 | 不参与 | 可按实例控制 |

Web Block Lite 的定位是“官方网页预览的入口管理器”。插件 API 不提供正文内联网页控制、原生窗口、页面导航或按块隔离能力，因此它不能等价替代完整 Web Block，也不尝试绕过这些边界。

其他已知限制：

- 只接受 `https://` 地址，拒绝带用户名或密码、控制字符或超长地址的链接。
- 预览能力取决于 Block 主程序，源码模式里只会看到普通 Markdown 链接。
- 某些网站可能因登录、跨域或浏览器兼容性无法内嵌，此时请使用浏览器入口。Bilibili 在官方内嵌网页中的兼容性问题已知仍开放。
- Desmos 等对 `www` 与裸域名有跨站重定向的网站，请在书签中直接填写最终可访问地址（如 `https://www.desmos.com/calculator`），避免触发官方的跨站重定向拦截。
- 悬浮预览、展开按钮和右键嵌入由 Block 宿主控制，插件无法自动触发。

## 开发与验证

运行逻辑不依赖第三方包，Node.js 24 可直接执行测试：

```bash
node --check main.mjs
node --test tests/main.test.mjs
```

官方严格校验器需要在官方 Block 源码中运行：

```bash
gh repo clone eachann1024/block /tmp/block-plugin-check -- --depth 1 --branch v1.0.1760
CGO_ENABLED=0 go -C /tmp/block-plugin-check run ./cmd/block-plugin-check -bilingual "$(pwd)"
```

仓库结构：

- `manifest.json`：插件清单、权限和贡献点。
- `main.mjs`：宿主 RPC、书签存储、链接校验和界面构建。运行时使用 Block 注入的 `serve` 与 `callHost`，无需打包。
- `tests/main.test.mjs`：链接安全、存储读写、界面本地化和宿主交互测试。
- `store/icon.svg`：商店图标源文件。

## 相关链接

- [Block](https://github.com/eachann1024/block)
- [Web Block 功能讨论 issue #26](https://github.com/eachann1024/block/issues/26)
- [Block 插件文档](https://github.com/eachann1024/block/tree/main/docs/zh/plugins)

## 许可证

[MIT](LICENSE)
