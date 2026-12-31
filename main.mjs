const STORAGE_KEY = "web-block-lite.library.v1";
const MAX_BOOKMARKS = 50;
const MAX_URL_LENGTH = 4096;
const MAX_TITLE_LENGTH = 120;
const LIBRARY_VERSION = 1;

const TEXT = {
  zh: {
    pageTitle: "Web Block Lite",
    addCardTitle: "添加网页",
    addCardMeta: (count) => `仅支持 HTTPS · 已收藏 ${count}/${MAX_BOOKMARKS}`,
    urlLabel: "网页地址",
    urlPlaceholder: "https://example.com",
    titleLabel: "显示名称（可选）",
    titlePlaceholder: "留空时使用网址或域名",
    insertAndSave: "插入并收藏",
    saveOnly: "仅收藏",
    insert: "插入",
    openInBrowser: "在浏览器中打开",
    remove: "删除",
    helpTitle: "使用说明",
    helpPreviewLabel: "预览网页",
    helpPreviewValue: "插入后悬停链接；旧版本可右键选择“嵌入网页”或点击“展开”。",
    helpPrivacyLabel: "保存位置",
    helpPrivacyValue: "书签只保存在本插件的本地存储里，不申请联网权限。",
    helpBrowserLabel: "浏览器打开",
    helpBrowserValue: "无法嵌入的页面，可用“在浏览器中打开”作为备用。",
    dialogTitle: "插入网页链接",
    dialogMeta: "链接会作为独立段落写入当前笔记。",
    dialogSaveLabel: "同时收藏到 Web Block Lite",
    dialogInsert: "插入链接",
    dialogCancel: "取消",
    empty: "请输入 HTTPS 链接。",
    tooLong: "链接过长，最多支持 4096 个字符。",
    httpsOnly: "仅支持 https:// 开头的链接。",
    credentials: "链接不能包含用户名或密码。",
    invalid: "链接格式无效，请检查后重试。",
    full: `书签已满（最多 ${MAX_BOOKMARKS} 个），请先删除一个。`,
    inserted: "链接已插入。悬停链接，或右键选择“嵌入网页”。",
    insertedSaved: "链接已插入并收藏。",
    saved: "书签已保存。",
    removed: "书签已删除。",
    insertAndSavePartial: "链接已插入，但书签没有保存成功。",
    saveFailed: "书签保存失败，请重试。",
    loadFailed: "书签读取失败，当前显示空列表。",
    insertTargetChanged: "未插入：当前笔记或选区已变化，请把光标放到目标位置后重试。",
    insertUnavailable: "未插入：当前窗口无法写入笔记。",
    insertBusy: "未插入：笔记正忙或正在保存，请稍后重试。",
    insertFailed: "未插入：写入笔记失败，请重试。",
    openUnavailable: "浏览器只能在你点击按钮时打开，请再点一次。",
    openFailed: "无法打开系统浏览器，请重试。",
    cannotOpenPanel: "无法打开书签面板。",
    cannotOpenDialog: "无法打开链接对话框。",
    unknownAction: "这个操作不受支持。",
    canceled: "已取消。"
  },
  en: {
    pageTitle: "Web Block Lite",
    addCardTitle: "Add a web page",
    addCardMeta: (count) => `HTTPS only · ${count}/${MAX_BOOKMARKS} bookmarks`,
    urlLabel: "Page URL",
    urlPlaceholder: "https://example.com",
    titleLabel: "Display name (optional)",
    titlePlaceholder: "Defaults to the URL or domain",
    insertAndSave: "Insert & Save",
    saveOnly: "Save Only",
    insert: "Insert",
    openInBrowser: "Open in Browser",
    remove: "Remove",
    helpTitle: "How it works",
    helpPreviewLabel: "Preview",
    helpPreviewValue: "Hover the inserted link, or right-click and choose Embed Web Page on older builds.",
    helpPrivacyLabel: "Storage",
    helpPrivacyValue: "Bookmarks stay in this plugin's local storage. No network permission is requested.",
    helpBrowserLabel: "Browser fallback",
    helpBrowserValue: "Use Open in Browser for pages that cannot be embedded.",
    dialogTitle: "Insert Web Page Link",
    dialogMeta: "The link is inserted as its own paragraph in the current note.",
    dialogSaveLabel: "Also save to Web Block Lite",
    dialogInsert: "Insert Link",
    dialogCancel: "Cancel",
    empty: "Enter an HTTPS link.",
    tooLong: "The link is too long (maximum 4096 characters).",
    httpsOnly: "Only https:// links are supported.",
    credentials: "Links cannot include a username or password.",
    invalid: "The link is invalid. Check it and try again.",
    full: `Bookmark limit reached (${MAX_BOOKMARKS}). Remove one first.`,
    inserted: "Link inserted. Hover it, or right-click and choose Embed Web Page.",
    insertedSaved: "Link inserted and saved to bookmarks.",
    saved: "Bookmark saved.",
    removed: "Bookmark removed.",
    insertAndSavePartial: "Link inserted, but the bookmark could not be saved.",
    saveFailed: "Could not save the bookmark. Please try again.",
    loadFailed: "Bookmarks could not be loaded. Showing an empty list.",
    insertTargetChanged: "Not inserted: the note or selection changed. Place the cursor and try again.",
    insertUnavailable: "Not inserted: the current window cannot edit this note.",
    insertBusy: "Not inserted: the note is busy or saving. Try again shortly.",
    insertFailed: "Not inserted: writing to the note failed. Please try again.",
    openUnavailable: "The browser can only open from your click. Try the button again.",
    openFailed: "Could not open the default browser. Please try again.",
    cannotOpenPanel: "Could not open the bookmark panel.",
    cannotOpenDialog: "Could not open the link dialog.",
    unknownAction: "This action is not supported.",
    canceled: "Canceled."
  }
};

let currentLocale = "zh";
let uiCapabilities = new Set();

function detectLocale(locale) {
  return /^en(?:[-_]|$)/i.test(String(locale || "")) ? "en" : "zh";
}

function strings() {
  return TEXT[currentLocale];
}

function emptyLibrary() {
  return { version: LIBRARY_VERSION, bookmarks: [] };
}

function sanitizeTitle(value) {
  const normalized = String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(normalized).slice(0, MAX_TITLE_LENGTH).join("");
}

function validateHttpsUrl(raw) {
  if (typeof raw !== "string") return { ok: false, error: "empty" };
  const input = raw.trim();
  if (!input) return { ok: false, error: "empty" };
  if (input.length > MAX_URL_LENGTH) return { ok: false, error: "too_long" };
  if (!/^https:\/\//i.test(input)) return { ok: false, error: "https_only" };
  if (/[\\\u0000-\u001f\u007f<>"\s]/.test(input)) return { ok: false, error: "invalid" };

  // Block's plugin sandbox does not provide the browser WHATWG URL class.
  // Parse the small HTTPS subset we accept without relying on host globals.
  const rest = input.slice("https://".length);
  const authorityEnd = rest.search(/[/?#]/);
  const authority = authorityEnd === -1 ? rest : rest.slice(0, authorityEnd);
  let suffix = authorityEnd === -1 ? "/" : rest.slice(authorityEnd);
  if (!authority) return { ok: false, error: "invalid" };
  if (authority.includes("@")) return { ok: false, error: "credentials" };

  let hostname = "";
  let port = "";
  if (authority.startsWith("[")) {
    const close = authority.indexOf("]");
    if (close === -1) return { ok: false, error: "invalid" };
    hostname = authority.slice(0, close + 1).toLowerCase();
    const afterHost = authority.slice(close + 1);
    if (afterHost) {
      if (!afterHost.startsWith(":")) return { ok: false, error: "invalid" };
      port = afterHost.slice(1);
    }
    const inner = hostname.slice(1, -1);
    if (!/^[0-9a-f:.]+$/.test(inner) || !inner.includes(":")) {
      return { ok: false, error: "invalid" };
    }
    if (inner.indexOf("::") !== inner.lastIndexOf("::")) {
      return { ok: false, error: "invalid" };
    }
  } else {
    const colon = authority.indexOf(":");
    if (colon !== authority.lastIndexOf(":")) return { ok: false, error: "invalid" };
    hostname = colon === -1 ? authority : authority.slice(0, colon);
    port = colon === -1 ? "" : authority.slice(colon + 1);
    hostname = hostname.toLowerCase();
    if (!hostname) return { ok: false, error: "invalid" };
    const labels = hostname.split(".");
    const numericHost = /^[0-9.]+$/.test(hostname);
    if (numericHost) {
      const octets = hostname.split(".");
      if (octets.length !== 4 || octets.some((part) => {
        if (!/^(0|[1-9][0-9]{0,2})$/.test(part)) return true;
        return Number(part) > 255;
      })) {
        return { ok: false, error: "invalid" };
      }
      hostname = octets.join(".");
    } else {
      for (const label of labels) {
        if (!label || label.length > 63) return { ok: false, error: "invalid" };
        if (label.startsWith("-") || label.endsWith("-")) {
          return { ok: false, error: "invalid" };
        }
        for (const ch of label) {
          const code = ch.codePointAt(0);
          if (code < 128 && !/^[a-z0-9-]$/.test(ch)) {
            return { ok: false, error: "invalid" };
          }
        }
      }
    }
  }

  if (port && !/^[0-9]{1,5}$/.test(port)) return { ok: false, error: "invalid" };
  if (port) {
    const portNumber = Number(port);
    if (portNumber > 65535) return { ok: false, error: "invalid" };
    port = portNumber === 443 ? "" : String(portNumber);
  }
  if (suffix.startsWith("?") || suffix.startsWith("#")) suffix = `/${suffix}`;
  const url = `https://${hostname}${port ? `:${port}` : ""}${suffix}`;
  if (url.length > MAX_URL_LENGTH) return { ok: false, error: "too_long" };
  return { ok: true, url };
}

function escapeMarkdownLabel(title) {
  return String(title).replace(/[\\`*_{}\[\]()<>|~!#]/g, "\\$&");
}

function urlForMarkdown(url) {
  return String(url).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

function buildLinkInsertion(url, title) {
  const checked = validateHttpsUrl(url);
  if (!checked.ok) return { ok: false, error: checked.error };
  const cleanTitle = sanitizeTitle(title);
  const target = urlForMarkdown(checked.url);
  const markdown = cleanTitle
    ? `[${escapeMarkdownLabel(cleanTitle)}](${target})`
    : target;
  return { ok: true, text: `\n\n${markdown}\n\n`, markdown, url: checked.url };
}

function idNumber(id) {
  if (typeof id !== "string" || !/^b[0-9a-z]{1,12}$/.test(id)) return 0;
  const value = parseInt(id.slice(1), 36);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function nextBookmarkId(bookmarks) {
  let max = 0;
  for (const bookmark of bookmarks) {
    max = Math.max(max, idNumber(bookmark.id));
  }
  return `b${(max + 1).toString(36)}`;
}

function parseLibrary(raw) {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return emptyLibrary();
    }
  }
  if (!value || typeof value !== "object" || value.version !== LIBRARY_VERSION) {
    return emptyLibrary();
  }
  if (!Array.isArray(value.bookmarks)) return emptyLibrary();

  const bookmarks = [];
  const usedIds = new Set();
  const usedUrls = new Set();
  for (const item of value.bookmarks) {
    if (bookmarks.length >= MAX_BOOKMARKS) break;
    if (!item || typeof item !== "object") continue;
    const checked = validateHttpsUrl(item.url);
    if (!checked.ok || usedUrls.has(checked.url)) continue;
    let id = typeof item.id === "string" ? item.id : "";
    if (!/^b[0-9a-z]{1,12}$/.test(id) || usedIds.has(id)) {
      id = nextBookmarkId(bookmarks);
      while (usedIds.has(id)) id = `b${(idNumber(id) + 1).toString(36)}`;
    }
    const createdAt = Number.isFinite(item.createdAt) ? item.createdAt : 0;
    const usedAt = Number.isFinite(item.usedAt) ? item.usedAt : createdAt;
    bookmarks.push({
      id,
      url: checked.url,
      title: sanitizeTitle(item.title),
      createdAt,
      usedAt
    });
    usedIds.add(id);
    usedUrls.add(checked.url);
  }
  return { version: LIBRARY_VERSION, bookmarks };
}

function serializeLibrary(library) {
  return JSON.stringify({
    version: LIBRARY_VERSION,
    bookmarks: library.bookmarks.map((bookmark) => ({
      id: bookmark.id,
      url: bookmark.url,
      title: bookmark.title,
      createdAt: bookmark.createdAt,
      usedAt: bookmark.usedAt
    }))
  });
}

function upsertBookmark(library, rawUrl, rawTitle, now) {
  const checked = validateHttpsUrl(rawUrl);
  if (!checked.ok) return { ok: false, error: checked.error };
  const timestamp = Number.isFinite(now) ? now : 0;
  const existing = library.bookmarks.find((bookmark) => bookmark.url === checked.url);
  if (existing) {
    const cleanTitle = sanitizeTitle(rawTitle);
    const updated = {
      ...existing,
      title: cleanTitle || existing.title,
      usedAt: timestamp
    };
    return {
      ok: true,
      created: false,
      bookmark: updated,
      library: {
        ...library,
        bookmarks: library.bookmarks.map((bookmark) =>
          bookmark.id === existing.id ? updated : bookmark
        )
      }
    };
  }
  if (library.bookmarks.length >= MAX_BOOKMARKS) {
    return { ok: false, error: "full" };
  }
  const bookmark = {
    id: nextBookmarkId(library.bookmarks),
    url: checked.url,
    title: sanitizeTitle(rawTitle),
    createdAt: timestamp,
    usedAt: timestamp
  };
  return {
    ok: true,
    created: true,
    bookmark,
    library: { ...library, bookmarks: [...library.bookmarks, bookmark] }
  };
}

function touchBookmark(library, id, now) {
  const timestamp = Number.isFinite(now) ? now : 0;
  let changed = false;
  const bookmarks = library.bookmarks.map((bookmark) => {
    if (bookmark.id !== id) return bookmark;
    changed = true;
    return { ...bookmark, usedAt: timestamp };
  });
  return changed ? { ...library, bookmarks } : library;
}

function removeBookmark(library, id) {
  const bookmarks = library.bookmarks.filter((bookmark) => bookmark.id !== id);
  return {
    removed: bookmarks.length !== library.bookmarks.length,
    library: { ...library, bookmarks }
  };
}

function findBookmark(library, id) {
  return library.bookmarks.find((bookmark) => bookmark.id === id) || null;
}

function displayTitle(bookmark) {
  if (bookmark.title) return bookmark.title;
  try {
    return new URL(bookmark.url).hostname.replace(/^www\./, "");
  } catch {
    return bookmark.url;
  }
}

function displayUrl(url) {
  const characters = Array.from(String(url));
  return characters.length > 84 ? `${characters.slice(0, 81).join("")}...` : characters.join("");
}

function inputLayout() {
  return uiCapabilities.has("form_layout") ? { layout: "stacked" } : {};
}

function addBookmarkCard(values) {
  const s = strings();
  return {
    id: "card-add",
    title: s.addCardTitle,
    meta: s.addCardMeta(0),
    items: [
      {
        kind: "input",
        id: "add_url",
        label: s.urlLabel,
        value: typeof values.add_url === "string" ? values.add_url : "",
        placeholder: s.urlPlaceholder,
        ...inputLayout()
      },
      {
        kind: "input",
        id: "add_title",
        label: s.titleLabel,
        value: typeof values.add_title === "string" ? values.add_title : "",
        placeholder: s.titlePlaceholder,
        ...inputLayout()
      },
      {
        kind: "actions",
        buttons: [
          { id: "add_insert", label: s.insertAndSave, variant: "primary" },
          { id: "add_save", label: s.saveOnly, variant: "secondary" }
        ]
      }
    ]
  };
}

function helpCard() {
  const s = strings();
  return {
    id: "card-help",
    title: s.helpTitle,
    items: [
      {
        kind: "kv",
        rows: [
          { label: s.helpPreviewLabel, value: s.helpPreviewValue },
          { label: s.helpPrivacyLabel, value: s.helpPrivacyValue },
          { label: s.helpBrowserLabel, value: s.helpBrowserValue }
        ]
      }
    ]
  };
}

function buildLibraryPage(library, values, status) {
  const s = strings();
  const inputValues = values && typeof values === "object" ? values : {};
  const addCard = addBookmarkCard(inputValues);
  addCard.meta = s.addCardMeta(library.bookmarks.length);
  const cards = [addCard];

  for (const bookmark of library.bookmarks) {
    cards.push({
      id: `card-${bookmark.id}`,
      title: displayTitle(bookmark),
      meta: displayUrl(bookmark.url),
      items: [
        {
          kind: "actions",
          buttons: [
            { id: `insert_${bookmark.id}`, label: s.insert, variant: "primary" },
            { id: `browse_${bookmark.id}`, label: s.openInBrowser, variant: "secondary" },
            { id: `remove_${bookmark.id}`, label: s.remove, variant: "danger" }
          ]
        }
      ]
    });
  }
  cards.push(helpCard());
  const page = { title: s.pageTitle, cards };
  if (status) page.status = status;
  return page;
}

function dialogValues(input) {
  const values = input && typeof input === "object" ? input : {};
  return {
    url: typeof values.url === "string" ? values.url : "",
    title: typeof values.title === "string" ? values.title : "",
    save: typeof values.save === "boolean" ? values.save : true
  };
}

function buildDialogPage(input, status) {
  const s = strings();
  const values = dialogValues(input);
  const page = {
    title: s.dialogTitle,
    cards: [
      {
        id: "card-quick-add",
        meta: s.dialogMeta,
        items: [
          {
            kind: "input",
            id: "url",
            label: s.urlLabel,
            value: values.url,
            placeholder: s.urlPlaceholder,
            ...inputLayout()
          },
          {
            kind: "input",
            id: "title",
            label: s.titleLabel,
            value: values.title,
            placeholder: s.titlePlaceholder,
            ...inputLayout()
          },
          {
            kind: "switch",
            id: "save",
            label: s.dialogSaveLabel,
            value: values.save
          },
          {
            kind: "actions",
            buttons: [
              { id: "dialog_insert", label: s.dialogInsert, variant: "primary" },
              { id: "dialog_cancel", label: s.dialogCancel, variant: "secondary" }
            ]
          }
        ]
      }
    ]
  };
  if (status) page.status = status;
  return page;
}

function validationMessage(code) {
  const s = strings();
  const map = {
    empty: s.empty,
    too_long: s.tooLong,
    https_only: s.httpsOnly,
    credentials: s.credentials,
    invalid: s.invalid,
    full: s.full
  };
  return map[code] || s.invalid;
}

function hostErrorCode(error) {
  if (!error || typeof error !== "object") return null;
  return typeof error.code === "number" ? error.code : null;
}

function insertionErrorStatus(error) {
  const s = strings();
  const code = hostErrorCode(error);
  if (code === -32004) return s.insertTargetChanged;
  if (code === -32005) return s.insertUnavailable;
  if (code === -32006) return s.insertBusy;
  return s.insertFailed;
}

function browserErrorStatus(error) {
  const s = strings();
  return hostErrorCode(error) === -32007 ? s.openUnavailable : s.openFailed;
}

async function readLibrary() {
  try {
    const result = await globalThis.callHost("host.storage.get", { key: STORAGE_KEY });
    return { library: parseLibrary(result ? result.value : null), failed: false };
  } catch {
    return { library: emptyLibrary(), failed: true };
  }
}

async function writeLibrary(library) {
  await globalThis.callHost("host.storage.set", {
    key: STORAGE_KEY,
    value: serializeLibrary(library)
  });
}

async function insertIntoNote(url, title) {
  const built = buildLinkInsertion(url, title);
  if (!built.ok) return { ok: false, error: built.error };
  try {
    await globalThis.callHost("host.editor.insert", {
      text: built.text,
      mode: "insert"
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, status: insertionErrorStatus(error) };
  }
}

function refreshOtherSurfaces(origin) {
  for (const surface of ["settings_page", "panel:library"]) {
    if (surface === origin) continue;
    try {
      // A closed surface cannot be refreshed. Do not let that unresolved
      // best-effort call hold up the action that already changed user data.
      void Promise.resolve(
        globalThis.callHost("host.ui.refresh", { surface })
      ).catch(() => {});
    } catch {
      // A closed surface cannot be refreshed; this is best-effort.
    }
  }
}

function pageFailure(status) {
  return { ok: false, tone: "error", status };
}

async function handleCommand(params) {
  const s = strings();
  const commandId = params.command_id;
  try {
    if (commandId === "open_library") {
      await globalThis.callHost("host.ui.toggle_panel", { id: "library" });
      return { ok: true };
    }
    if (commandId === "quick_add") {
      await globalThis.callHost("host.ui.open_dialog", { id: "quick_add" });
      return { ok: true };
    }
  } catch {
    return pageFailure(
      commandId === "quick_add" ? s.cannotOpenDialog : s.cannotOpenPanel
    );
  }
  return pageFailure(s.unknownAction);
}

async function handleRender(params) {
  const s = strings();
  const surface = params.surface;
  if (surface === "dialog:quick_add") {
    return { page: buildDialogPage(params.values, "") };
  }
  if (surface === "settings_page" || surface === "panel:library") {
    const loaded = await readLibrary();
    return {
      page: buildLibraryPage(
        loaded.library,
        {},
        loaded.failed ? s.loadFailed : ""
      )
    };
  }
  return { page: buildLibraryPage(emptyLibrary(), {}, "") };
}

async function handleDialogAction(params) {
  const s = strings();
  const actionId = params.action_id;
  const values = dialogValues(params.values);
  if (actionId === "dialog_cancel") {
    try {
      await globalThis.callHost("host.ui.close_dialog", { id: "quick_add" });
    } catch {
      // Closing is best-effort in headless validation and already-closed windows.
    }
    return { ok: true, status: s.canceled };
  }
  if (actionId !== "dialog_insert") return pageFailure(s.unknownAction);

  const checked = validateHttpsUrl(values.url);
  if (!checked.ok) {
    return {
      ok: false,
      tone: "error",
      status: validationMessage(checked.error),
      page: buildDialogPage(values, validationMessage(checked.error)),
      values
    };
  }
  const inserted = await insertIntoNote(checked.url, values.title);
  if (!inserted.ok) {
    const status = inserted.status || validationMessage(inserted.error);
    return {
      ok: false,
      tone: "error",
      status,
      page: buildDialogPage(values, status),
      values
    };
  }

  let saveFailed = false;
  if (values.save) {
    try {
      const loaded = await readLibrary();
      const updated = upsertBookmark(
        loaded.library,
        checked.url,
        values.title,
        Date.now()
      );
      if (!updated.ok) {
        saveFailed = true;
      } else {
        await writeLibrary(updated.library);
      }
    } catch {
      saveFailed = true;
    }
  }
  try {
    await globalThis.callHost("host.ui.close_dialog", { id: "quick_add" });
  } catch {
    // Insertion already succeeded; do not report it as a failure if closing fails.
  }
  if (values.save) refreshOtherSurfaces("dialog:quick_add");
  const status = saveFailed
    ? s.insertAndSavePartial
    : values.save
      ? s.insertedSaved
      : s.inserted;
  return {
    ok: true,
    tone: saveFailed ? "warning" : "success",
    status,
    values: { url: "", title: "", save: true }
  };
}

async function handleBookmarkAction(params, library) {
  const s = strings();
  const actionId = params.action_id;
  const surface = params.surface;
  const values = params.values && typeof params.values === "object" ? params.values : {};

  if (actionId === "add_insert" || actionId === "add_save") {
    const checked = validateHttpsUrl(values.add_url);
    if (!checked.ok) {
      const status = validationMessage(checked.error);
      return {
        ok: false,
        tone: "error",
        status,
        page: buildLibraryPage(library, values, status),
        values
      };
    }
    const updated = upsertBookmark(
      library,
      checked.url,
      values.add_title,
      Date.now()
    );
    if (!updated.ok) {
      const status = validationMessage(updated.error);
      return {
        ok: false,
        tone: "error",
        status,
        page: buildLibraryPage(library, values, status),
        values
      };
    }

    if (actionId === "add_save") {
      try {
        await writeLibrary(updated.library);
      } catch {
        return {
          ...pageFailure(s.saveFailed),
          page: buildLibraryPage(library, values, s.saveFailed),
          values
        };
      }
      refreshOtherSurfaces(surface);
      return {
        ok: true,
        tone: "success",
        status: s.saved,
        page: buildLibraryPage(updated.library, {}, ""),
        values: { add_url: "", add_title: "" }
      };
    }

    const inserted = await insertIntoNote(checked.url, values.add_title);
    if (!inserted.ok) {
      const status = inserted.status || validationMessage(inserted.error);
      return {
        ok: false,
        tone: "error",
        status,
        page: buildLibraryPage(library, values, status),
        values
      };
    }
    let saveFailed = false;
    try {
      await writeLibrary(updated.library);
    } catch {
      saveFailed = true;
    }
    refreshOtherSurfaces(surface);
    const status = saveFailed ? s.insertAndSavePartial : s.insertedSaved;
    return {
      ok: true,
      tone: saveFailed ? "warning" : "success",
      status,
      page: buildLibraryPage(updated.library, {}, ""),
      values: { add_url: "", add_title: "" }
    };
  }

  const match = /^(insert|browse|remove)_(b[0-9a-z]{1,12})$/.exec(actionId);
  if (!match) {
    return {
      ...pageFailure(s.unknownAction),
      page: buildLibraryPage(library, values, s.unknownAction),
      values
    };
  }
  const verb = match[1];
  const bookmarkId = match[2];
  const bookmark = findBookmark(library, bookmarkId);
  if (!bookmark) {
    const status = s.unknownAction;
    return {
      ...pageFailure(status),
      page: buildLibraryPage(library, values, status),
      values
    };
  }

  if (verb === "browse") {
    try {
      await globalThis.callHost("host.system.open_url", { url: bookmark.url });
      return { ok: true };
    } catch (error) {
      const status = browserErrorStatus(error);
      return {
        ok: false,
        tone: "error",
        status,
        page: buildLibraryPage(library, values, status),
        values
      };
    }
  }

  if (verb === "remove") {
    const result = removeBookmark(library, bookmarkId);
    try {
      await writeLibrary(result.library);
    } catch {
      return {
        ...pageFailure(s.saveFailed),
        page: buildLibraryPage(library, values, s.saveFailed),
        values
      };
    }
    refreshOtherSurfaces(surface);
    return {
      ok: true,
      tone: "success",
      status: s.removed,
      page: buildLibraryPage(result.library, values, s.removed),
      values
    };
  }

  const inserted = await insertIntoNote(bookmark.url, bookmark.title);
  if (!inserted.ok) {
    const status = inserted.status || validationMessage(inserted.error);
    return {
      ...pageFailure(status),
      page: buildLibraryPage(library, values, status),
      values
    };
  }
  try {
    await writeLibrary(touchBookmark(library, bookmark.id, Date.now()));
  } catch {
    // A timestamp update is optional; the link was already inserted.
  }
  return {
    ok: true,
    tone: "success",
    status: s.inserted,
    page: buildLibraryPage(library, values, ""),
    values
  };
}

async function handleAction(params) {
  const s = strings();
  const surface = params.surface;
  if (surface === "dialog:quick_add") {
    return handleDialogAction(params);
  }
  if (surface === "settings_page" || surface === "panel:library") {
    const loaded = await readLibrary();
    return handleBookmarkAction(params, loaded.library);
  }
  return pageFailure(s.unknownAction);
}

async function handleRpc(method, params) {
  const p = params && typeof params === "object" ? params : {};
  if (method === "plugin.initialize") {
    currentLocale = detectLocale(p.locale);
    uiCapabilities = new Set(
      Array.isArray(p.ui_capabilities) ? p.ui_capabilities : []
    );
    return { ready: true };
  }
  if (method === "plugin.shutdown") return { ok: true };
  if (method === "plugin.event") {
    const eventName = p.event || p.type || p.name;
    if (eventName === "locale.changed" && typeof p.locale === "string") {
      currentLocale = detectLocale(p.locale);
    }
    return { ok: true };
  }
  if (method === "plugin.render") return handleRender(p);
  if (method === "plugin.command") return handleCommand(p);
  if (method === "plugin.action") return handleAction(p);
  return { handled: false };
}

if (typeof globalThis.serve === "function") {
  globalThis.serve(handleRpc);
}

export {
  MAX_BOOKMARKS,
  buildDialogPage,
  buildLibraryPage,
  buildLinkInsertion,
  displayTitle,
  escapeMarkdownLabel,
  handleRpc,
  nextBookmarkId,
  parseLibrary,
  removeBookmark,
  sanitizeTitle,
  serializeLibrary,
  touchBookmark,
  upsertBookmark,
  urlForMarkdown,
  validateHttpsUrl
};
