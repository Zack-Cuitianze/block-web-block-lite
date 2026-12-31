# Web Block Lite

Web Block Lite is a lightweight bookmark and link-insertion plugin for Block. It turns an HTTPS URL into an ordinary Markdown link in the current note. Official Block then owns hover previews, expansion, page loading, remembered sizing, and sign-in state. The plugin does not host a web view, and it requests no network permission.

> Compatible host: a Block build with official inline web pages. The verified baseline is official preview `v1.0.1760`. Older Block builds can still receive the Markdown link, but they do not show the official hover preview or Embed Web Page action.

## Features

- **Bookmark panel**: open it from the titlebar globe button or the command palette. Add, save, insert, and remove favorite pages, with room for up to 50 bookmarks.
- **Quick entry**: choose "Web Preview Link" from the Markdown editor slash menu to open the bookmark sidebar and add, save, and insert a page in one place.
- **Standard Markdown**: the link is written as its own paragraph. For example:

  ```markdown
  [Desmos](https://www.desmos.com/calculator)
  ```

  Without a display name, the plugin writes the bare HTTPS URL. If the plugin is removed or disabled, the note still contains an ordinary link.
- **Browser fallback**: use "Open in Browser" for pages that cannot be embedded.
- **Bilingual interface**: follows the Block language setting for Chinese or English labels.

## Install

1. Download `web-block-lite-1.0.1.tar.gz` from this repository's Releases page.
2. Open the Block plugin page and install the local plugin package. Enable Web Block Lite.
3. Approve two permissions on first use: insert into the current note, and open the default browser after a click.
4. Click the Web Block Lite icon in the titlebar, or run "Open Web Block Lite" from the command palette.

The same bookmark panel is also available on the Web Block Lite settings page in Block.

## Use

### Insert from the bookmark panel

1. Open the Web Block Lite panel.
2. Enter an HTTPS address and an optional display name under "Add a web page".
3. Choose "Insert & Save". The plugin writes the link at the current cursor and saves the bookmark.
4. Return to the note and hover the link for the official preview. On slightly older official builds, right-click the link and choose Embed Web Page, or click Expand.

"Save Only" stores the bookmark without writing to the note. Existing bookmark cards offer Insert, Open in Browser, and Remove.

### Open the bookmark sidebar from the editor

- In an empty paragraph of the Markdown block editor, type `/`, search for "web", and choose "Web Preview Link".
- The Web Block Lite bookmark sidebar opens on the right. Enter the URL and optional display name, then choose "Insert & Save" or "Save Only".
- The bookmark count and list update immediately after an insert or save, with no app restart required.
- If the target note or selection has changed, the plugin refuses to write into the new selection and shows an error instead.

## Permissions

| Permission | Purpose |
| --- | --- |
| `editor:write` | Insert the link into the current note. The plugin writes only the link paragraph the user just confirmed; it does not read note text. |
| `system:open` | Open the selected URL in the default browser after the user clicks the browser action. |

The plugin does not request `network`, `notes:read`, `editor:read`, or any `ui:*` permission. Bookmarks live in Block's private plugin storage. They are not uploaded to this repository or any third-party service, and the plugin never fetches page titles automatically.

## Boundaries compared with the full Web Block build

Official Block now provides inline HTTPS pages as a host feature. Web Block Lite does not duplicate that web view. It adds only the entry points and bookmark experience that a plugin can provide:

| Capability | Official inline pages | Web Block Lite plugin | Full Web Block fork |
| --- | --- | --- | --- |
| Show an HTTPS page in a note | Supported through host preview or embed | Inserts a plain link only | Own inline implementation |
| Bookmarks, display names, quick insertion | Not part of the host | Supported | Supported |
| Remembered expansion height and display mode | Stored by the host per link | Not involved | Configurable per block |
| Custom `web` fence with URL, name, and height metadata | Not supported | Not supported | Supported |
| Local HTML, `file://`, localhost, or local sites | Not covered | Not supported | Supported |
| Standalone native window | Not offered; system browser only | Not offered | Supported |
| Per-block or per-site Cookie and storage isolation | Shared site storage | Not involved | Controllable per instance |

Web Block Lite is an entry manager for official page previews. The plugin API exposes no inline web-page controller, native window, page navigation, or per-block isolation, so this project cannot serve as an equivalent replacement for the full Web Block fork and does not attempt to bypass those boundaries.

Other known limits:

- Only `https://` URLs are accepted. URLs with credentials, control characters, or excessive length are rejected.
- Preview rendering belongs to the Block host. Source mode shows only the ordinary Markdown link.
- Some sites may not embed because of sign-in, cross-origin, or browser compatibility constraints. Use the browser fallback in that case. The Bilibili embedding compatibility issue in official Block is known to remain open.
- For sites that redirect between the bare domain and `www`, such as Desmos, save the final reachable URL directly (for example, `https://www.desmos.com/calculator`) to avoid the host's cross-site redirect guard.
- Hover previews, expand controls, and right-click embedding are owned by Block. The plugin cannot trigger them.

## Development and validation

The runtime has no third-party dependencies. Node.js 24 can run the tests directly:

```bash
node --check main.mjs
node --test tests/main.test.mjs
```

The official strict checker runs from an official Block source checkout:

```bash
gh repo clone eachann1024/block /tmp/block-plugin-check -- --depth 1 --branch v1.0.1760
CGO_ENABLED=0 go -C /tmp/block-plugin-check run ./cmd/block-plugin-check -bilingual "$(pwd)"
```

Repository layout:

- `manifest.json`: plugin manifest, permissions, and contributions.
- `main.mjs`: host RPC, bookmark storage, URL validation, and UI builders. At runtime it uses the `serve` and `callHost` globals injected by Block, so no bundling step is needed.
- `tests/main.test.mjs`: link safety, storage, localization, and host interaction tests.
- `store/icon.svg`: store icon source.

## Links

- [Block](https://github.com/eachann1024/block)
- [Web Block feature discussion, issue #26](https://github.com/eachann1024/block/issues/26)
- [Block plugin documentation](https://github.com/eachann1024/block/tree/main/docs/zh/plugins)

## License

[MIT](LICENSE)
