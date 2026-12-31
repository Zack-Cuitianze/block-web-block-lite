import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

let rpc;
let activeHost;

globalThis.serve = (callback) => {
  rpc = callback;
};
globalThis.callHost = (method, params) => activeHost.call(method, params);

const plugin = await import("../main.mjs");

function makeHost() {
  const host = {
    calls: [],
    store: new Map(),
    inserted: [],
    opened: [],
    insertError: null,
    openError: null,
    storageSetError: null,
    storageGetError: null,
    hangRefresh: false,
    call: async (method, params) => {
      host.calls.push({ method, params });
      if (method === "host.storage.get") {
        if (host.storageGetError) throw host.storageGetError;
        const key = params.key;
        return {
          found: host.store.has(key),
          value: host.store.has(key) ? host.store.get(key) : null
        };
      }
      if (method === "host.storage.set") {
        if (host.storageSetError) throw host.storageSetError;
        host.store.set(params.key, params.value);
        return { ok: true };
      }
      if (method === "host.editor.insert") {
        if (host.insertError) throw host.insertError;
        host.inserted.push(params);
        return { ok: true };
      }
      if (method === "host.system.open_url") {
        if (host.openError) throw host.openError;
        host.opened.push(params);
        return { ok: true };
      }
      if (method === "host.ui.open_dialog") {
        return { ok: true, dialog_token: "test-token" };
      }
      if (
        method === "host.ui.close_dialog" ||
        method === "host.ui.toggle_panel" ||
        method === "host.ui.refresh"
      ) {
        if (method === "host.ui.refresh" && host.hangRefresh) {
          return new Promise(() => {});
        }
        return { ok: true };
      }
      throw new Error(`Unexpected host method: ${method}`);
    }
  };
  return host;
}

async function useHost(host = makeHost()) {
  activeHost = host;
  await rpc("plugin.initialize", {
    locale: "en",
    ui_capabilities: ["form_layout"]
  });
  return host;
}

function callsTo(host, method) {
  return host.calls.filter((entry) => entry.method === method);
}

function seededHost(library) {
  const host = makeHost();
  host.store.set(
    "web-block-lite.library.v1",
    plugin.serializeLibrary(library)
  );
  return host;
}

const SAMPLE_LIBRARY = {
  version: 1,
  bookmarks: [
    {
      id: "b1",
      url: "https://www.desmos.com/calculator",
      title: "Desmos",
      createdAt: 10,
      usedAt: 10
    },
    {
      id: "b2",
      url: "https://example.com/docs?q=web%20block",
      title: "",
      createdAt: 20,
      usedAt: 20
    }
  ]
};

test("manifest uses the narrow permission set and declared contributions", async () => {
  const raw = await readFile(new URL("../manifest.json", import.meta.url), "utf8");
  const manifest = JSON.parse(raw);
  assert.equal(manifest.app, "blockmd");
  assert.equal(manifest.schema_version, 1);
  assert.equal(manifest.id, "web-block-lite");
  assert.equal(manifest.version, "1.0.0");
  assert.equal(manifest.repo, "Zack-Cuitianze/block-web-block-lite");
  assert.deepEqual(manifest.permissions, ["editor:write", "system:open"]);
  assert.deepEqual(Object.keys(manifest.permission_reasons).sort(), [
    "editor:write",
    "system:open"
  ]);
  assert.equal(manifest.entry.js, "main.mjs");
  assert.deepEqual(manifest.surfaces, ["settings_page"]);
  assert.deepEqual(
    manifest.contributes.commands.map((entry) => entry.id),
    ["open_library", "quick_add"]
  );
  assert.equal(manifest.contributes.slash_menu[0].command, "quick_add");
  assert.equal(manifest.contributes.titlebar_buttons[0].panel, "library");
  assert.equal(manifest.contributes.dialogs[0].width, 440);
});

test("HTTPS validation normalizes URLs and rejects unsafe forms", () => {
  assert.deepEqual(plugin.validateHttpsUrl("  HTTPS://Example.COM  "), {
    ok: true,
    url: "https://example.com/"
  });
  assert.deepEqual(
    plugin.validateHttpsUrl("https://example.com/a(b)?x=1#part"),
    { ok: true, url: "https://example.com/a(b)?x=1#part" }
  );
  assert.deepEqual(plugin.validateHttpsUrl("HTTPS://Example.COM:443?x=1"), {
    ok: true,
    url: "https://example.com/?x=1"
  });
  assert.deepEqual(plugin.validateHttpsUrl("https://example.com:8443/a"), {
    ok: true,
    url: "https://example.com:8443/a"
  });
  assert.deepEqual(plugin.validateHttpsUrl("https://[2001:DB8::1]:443/a"), {
    ok: true,
    url: "https://[2001:db8::1]/a"
  });
  assert.equal(plugin.validateHttpsUrl("").error, "empty");
  assert.equal(plugin.validateHttpsUrl("   ").error, "empty");
  assert.equal(plugin.validateHttpsUrl(42).error, "empty");
  assert.equal(plugin.validateHttpsUrl("http://example.com").error, "https_only");
  assert.equal(plugin.validateHttpsUrl("javascript:alert(1)").error, "https_only");
  assert.equal(plugin.validateHttpsUrl("file:///tmp/page.html").error, "https_only");
  assert.equal(plugin.validateHttpsUrl("//example.com").error, "https_only");
  assert.equal(plugin.validateHttpsUrl("https://").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://user:pass@example.com").error, "credentials");
  assert.equal(plugin.validateHttpsUrl("https://user@example.com").error, "credentials");
  assert.equal(plugin.validateHttpsUrl("https://example.com\\@evil.test").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://example.com/\nnext").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://example.com/<tag>").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://example.com:99999/").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://256.1.1.1/").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://-example.com/").error, "invalid");
  assert.equal(plugin.validateHttpsUrl("https://example..com/").error, "invalid");
  assert.equal(
    plugin.validateHttpsUrl(`https://example.com/${"a".repeat(4096)}`).error,
    "too_long"
  );

  const savedURL = globalThis.URL;
  try {
    globalThis.URL = function MissingURL() {
      throw new Error("URL is unavailable in this runtime");
    };
    assert.equal(
      plugin.validateHttpsUrl("https://www.desmos.com/calculator").ok,
      true
    );
  } finally {
    globalThis.URL = savedURL;
  }
});

test("links are inserted as standalone Markdown paragraphs", () => {
  assert.equal(plugin.sanitizeTitle("  A [page]\n name  "), "A [page] name");
  assert.equal(plugin.sanitizeTitle("x".repeat(200)).length, 120);
  assert.equal(plugin.sanitizeTitle("😀".repeat(130)).length, 240);
  assert.equal(plugin.escapeMarkdownLabel("A [page] *draft*"), "A \\[page\\] \\*draft\\*");
  assert.equal(
    plugin.urlForMarkdown("https://example.com/a(b)?x=(1)"),
    "https://example.com/a%28b%29?x=%281%29"
  );
  assert.deepEqual(
    plugin.buildLinkInsertion("https://example.com/a(b)?x=1", " A [page] "),
    {
      ok: true,
      text: "\n\n[A \\[page\\]](https://example.com/a%28b%29?x=1)\n\n",
      markdown: "[A \\[page\\]](https://example.com/a%28b%29?x=1)",
      url: "https://example.com/a(b)?x=1"
    }
  );
  assert.deepEqual(plugin.buildLinkInsertion("https://example.com/", ""), {
    ok: true,
    text: "\n\nhttps://example.com/\n\n",
    markdown: "https://example.com/",
    url: "https://example.com/"
  });
  assert.equal(plugin.buildLinkInsertion("http://example.com", "Bad").ok, false);
});

test("library parsing filters invalid data and upsert never exceeds the limit", () => {
  assert.deepEqual(plugin.parseLibrary(null), { version: 1, bookmarks: [] });
  assert.deepEqual(plugin.parseLibrary("{bad"), { version: 1, bookmarks: [] });
  assert.deepEqual(plugin.parseLibrary({ version: 2, bookmarks: [] }), {
    version: 1,
    bookmarks: []
  });
  const parsed = plugin.parseLibrary({
    version: 1,
    bookmarks: [
      { id: "bad", url: "http://example.com", title: "No" },
      null,
      { id: "b1", url: "https://example.com/a", title: " A\nB ", createdAt: 1 },
      { id: "b1", url: "https://example.com/a", title: "Duplicate" },
      { id: "b1", url: "https://example.com/b", title: " B ", createdAt: 2 }
    ]
  });
  assert.equal(parsed.bookmarks.length, 2);
  assert.equal(parsed.bookmarks[0].id, "b1");
  assert.equal(parsed.bookmarks[0].title, "A B");
  assert.equal(parsed.bookmarks[1].id, "b2");
  assert.equal(parsed.bookmarks[1].url, "https://example.com/b");

  const added = plugin.upsertBookmark(parsed, "https://example.com/c", "C", 3);
  assert.equal(added.ok, true);
  assert.equal(added.created, true);
  assert.equal(added.bookmark.id, "b3");
  assert.equal(added.library.bookmarks.length, 3);

  const renamed = plugin.upsertBookmark(added.library, "https://example.com/c", "New C", 4);
  assert.equal(renamed.created, false);
  assert.equal(renamed.bookmark.title, "New C");
  assert.equal(renamed.bookmark.usedAt, 4);
  const kept = plugin.upsertBookmark(renamed.library, "https://example.com/c", "   ", 5);
  assert.equal(kept.bookmark.title, "New C");

  const full = {
    version: 1,
    bookmarks: Array.from({ length: plugin.MAX_BOOKMARKS }, (_, index) => ({
      id: `b${(index + 1).toString(36)}`,
      url: `https://example.com/${index}`,
      title: "",
      createdAt: index,
      usedAt: index
    }))
  };
  const overflow = plugin.upsertBookmark(full, "https://example.com/overflow", "", 99);
  assert.deepEqual(overflow, { ok: false, error: "full" });
  const existingAtLimit = plugin.upsertBookmark(
    full,
    "https://example.com/0",
    "Still allowed",
    99
  );
  assert.equal(existingAtLimit.ok, true);
  assert.equal(existingAtLimit.created, false);

  assert.equal(plugin.nextBookmarkId(full.bookmarks), "b1f");
  assert.equal(plugin.displayTitle(SAMPLE_LIBRARY.bookmarks[1]), "example.com");
});

test("pages use unique IDs and localize every built-in label", async () => {
  await useHost();
  const english = plugin.buildLibraryPage(SAMPLE_LIBRARY, {}, "");
  assert.equal(english.title, "Web Block Lite");
  assert.equal(english.cards.length, 4);
  const actionIds = [];
  for (const card of english.cards) {
    for (const item of card.items) {
      if (item.kind === "actions") {
        for (const button of item.buttons) actionIds.push(button.id);
      }
    }
  }
  assert.equal(new Set(actionIds).size, actionIds.length);
  assert.deepEqual(actionIds, [
    "add_insert",
    "add_save",
    "insert_b1",
    "browse_b1",
    "remove_b1",
    "insert_b2",
    "browse_b2",
    "remove_b2"
  ]);
  assert.equal(
    /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/.test(JSON.stringify(english)),
    false
  );
  const dialog = plugin.buildDialogPage({}, "");
  assert.equal(dialog.cards[0].items[2].value, true);
  assert.equal(
    /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/.test(JSON.stringify(dialog)),
    false
  );
  const inputs = plugin.buildDialogPage({ url: "https://example.com", title: "Demo" }, "");
  assert.equal(inputs.cards[0].items[0].value, "https://example.com");
  assert.equal(inputs.cards[0].items[1].value, "Demo");

  await rpc("plugin.event", { event: "locale.changed", locale: "zh-CN" });
  const chinese = plugin.buildLibraryPage(SAMPLE_LIBRARY, {}, "");
  assert.equal(chinese.cards[0].title, "添加网页");
  assert.match(chinese.cards[0].items[2].buttons[0].label, /插入并收藏/);
  assert.equal(
    plugin.buildLibraryPage(SAMPLE_LIBRARY, {}, "").cards[0].items[0].layout,
    "stacked"
  );
});

test("quick-add dialog inserts, saves, clears fields, and refreshes surfaces", async () => {
  const host = await useHost();
  const rendered = await rpc("plugin.render", { surface: "dialog:quick_add", values: {} });
  assert.equal(rendered.page.title, "Insert Web Page Link");
  assert.equal(rendered.page.cards[0].items[0].layout, "stacked");
  assert.equal(rendered.page.cards[0].items[2].value, true);

  const invalid = await rpc("plugin.action", {
    surface: "dialog:quick_add",
    action_id: "dialog_insert",
    values: { url: "http://example.com", title: "Bad", save: true },
    dialog_token: "test-token"
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.tone, "error");
  assert.equal(invalid.status, "Only https:// links are supported.");
  assert.equal(invalid.values.url, "http://example.com");
  assert.equal(host.inserted.length, 0);
  assert.equal(callsTo(host, "host.storage.set").length, 0);

  const result = await rpc("plugin.action", {
    surface: "dialog:quick_add",
    action_id: "dialog_insert",
    values: {
      url: " https://example.com/a(b) ",
      title: "Example [demo]",
      save: true
    },
    dialog_token: "test-token"
  });
  assert.equal(result.ok, true);
  assert.equal(result.tone, "success");
  assert.equal(result.status, "Link inserted and saved to bookmarks.");
  assert.deepEqual(result.values, { url: "", title: "", save: true });
  assert.deepEqual(host.inserted, [
    {
      text: "\n\n[Example \\[demo\\]](https://example.com/a%28b%29)\n\n",
      mode: "insert"
    }
  ]);
  const stored = plugin.parseLibrary(
    host.store.get("web-block-lite.library.v1")
  );
  assert.equal(stored.bookmarks.length, 1);
  assert.equal(stored.bookmarks[0].title, "Example [demo]");
  assert.equal(stored.bookmarks[0].url, "https://example.com/a(b)");
  assert.equal(callsTo(host, "host.ui.close_dialog").length, 1);
  assert.deepEqual(
    callsTo(host, "host.ui.refresh").map((entry) => entry.params.surface),
    ["settings_page", "panel:library"]
  );
});

test("quick-add can insert without saving and keeps the dialog on write errors", async () => {
  let host = await useHost();
  const noSave = await rpc("plugin.action", {
    surface: "dialog:quick_add",
    action_id: "dialog_insert",
    values: { url: "https://example.com/one", title: "", save: false }
  });
  assert.equal(noSave.ok, true);
  assert.equal(noSave.status, "Link inserted. Hover it, or right-click and choose Embed Web Page.");
  assert.equal(callsTo(host, "host.storage.set").length, 0);
  assert.equal(callsTo(host, "host.ui.refresh").length, 0);
  assert.equal(host.inserted[0].text, "\n\nhttps://example.com/one\n\n");

  host = await useHost();
  host.insertError = Object.assign(new Error("busy"), { code: -32006 });
  const failed = await rpc("plugin.action", {
    surface: "dialog:quick_add",
    action_id: "dialog_insert",
    values: { url: "https://example.com/two", title: "Two", save: true }
  });
  assert.equal(failed.ok, false);
  assert.equal(
    failed.status,
    "Not inserted: the note is busy or saving. Try again shortly."
  );
  assert.equal(failed.values.url, "https://example.com/two");
  assert.equal(failed.page.cards[0].items[0].value, "https://example.com/two");
  assert.equal(callsTo(host, "host.storage.set").length, 0);
  assert.equal(callsTo(host, "host.ui.close_dialog").length, 0);
});

test("dialog insertion reports a partial success when saving fails", async () => {
  const host = await useHost();
  host.storageSetError = new Error("disk full");
  const result = await rpc("plugin.action", {
    surface: "dialog:quick_add",
    action_id: "dialog_insert",
    values: { url: "https://example.com/partial", title: "Partial", save: true }
  });
  assert.equal(result.ok, true);
  assert.equal(result.tone, "warning");
  assert.equal(result.status, "Link inserted, but the bookmark could not be saved.");
  assert.equal(host.inserted.length, 1);
  assert.equal(callsTo(host, "host.ui.close_dialog").length, 1);
});

test("panel can save, insert-and-save, and re-render persisted bookmarks", async () => {
  const host = await useHost();
  const initial = await rpc("plugin.render", { surface: "panel:library" });
  assert.equal(initial.page.cards.length, 2);
  assert.equal(initial.page.cards[0].items[2].buttons[0].id, "add_insert");

  const invalid = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "add_save",
    values: { add_url: "nope", add_title: "Bad" }
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.status, "Only https:// links are supported.");
  assert.equal(host.store.size, 0);

  const saved = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "add_save",
    values: { add_url: "https://example.com/saved", add_title: "Saved" }
  });
  assert.equal(saved.ok, true);
  assert.equal(saved.status, "Bookmark saved.");
  assert.deepEqual(saved.values, { add_url: "", add_title: "" });
  assert.equal(saved.page.cards[1].title, "Saved");
  assert.equal(host.inserted.length, 0);

  const inserted = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "add_insert",
    values: { add_url: "https://example.com/insert", add_title: "" }
  });
  assert.equal(inserted.ok, true);
  assert.equal(inserted.status, "Link inserted and saved to bookmarks.");
  assert.equal(host.inserted.length, 1);
  assert.equal(inserted.page.cards[2].title, "example.com");
  const stored = plugin.parseLibrary(host.store.get("web-block-lite.library.v1"));
  assert.equal(stored.bookmarks.length, 2);

  const reopened = await rpc("plugin.render", { surface: "panel:library" });
  assert.equal(reopened.page.cards.length, 4);
  assert.equal(reopened.page.cards[1].title, "Saved");
});

test("a closed surface refresh cannot block a completed action", async () => {
  const host = await useHost();
  host.hangRefresh = true;
  const result = await Promise.race([
    rpc("plugin.action", {
      surface: "panel:library",
      action_id: "add_insert",
      values: { add_url: "https://example.com/live", add_title: "Live" }
    }),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error("action waited for a closed surface")), 100);
    })
  ]);
  assert.equal(result.ok, true);
  assert.equal(result.page.cards[1].title, "Live");
  assert.equal(host.inserted.length, 1);
  assert.equal(
    plugin.parseLibrary(host.store.get("web-block-lite.library.v1")).bookmarks.length,
    1
  );
});

test("bookmark actions insert, open with fallback, remove, and reject stale IDs", async () => {
  let host = seededHost(SAMPLE_LIBRARY);
  await useHost(host);

  const inserted = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "insert_b1",
    values: { add_url: "draft" }
  });
  assert.equal(inserted.ok, true);
  assert.equal(inserted.status, "Link inserted. Hover it, or right-click and choose Embed Web Page.");
  assert.equal(host.inserted[0].text, "\n\n[Desmos](https://www.desmos.com/calculator)\n\n");
  assert.equal(callsTo(host, "host.storage.set").length, 1);

  const opened = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "browse_b2",
    values: {}
  });
  assert.equal(opened.ok, true);
  assert.deepEqual(host.opened, [{ url: "https://example.com/docs?q=web%20block" }]);
  assert.equal(host.inserted.length, 1);

  host.openError = Object.assign(new Error("not focused"), { code: -32007 });
  const blocked = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "browse_b2",
    values: {}
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, "The browser can only open from your click. Try the button again.");

  const removed = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "remove_b1",
    values: {}
  });
  assert.equal(removed.ok, true);
  assert.equal(removed.status, "Bookmark removed.");
  assert.equal(removed.page.cards.length, 3);
  const stored = plugin.parseLibrary(host.store.get("web-block-lite.library.v1"));
  assert.deepEqual(stored.bookmarks.map((bookmark) => bookmark.id), ["b2"]);

  const sideEffectsBefore = host.calls.filter((entry) => entry.method !== "host.storage.get").length;
  const stale = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "insert_b1",
    values: {}
  });
  assert.equal(stale.ok, false);
  assert.equal(stale.status, "This action is not supported.");
  assert.equal(
    host.calls.filter((entry) => entry.method !== "host.storage.get").length,
    sideEffectsBefore
  );
});

test("panel reports editor failures without saving or removing the draft", async () => {
  const host = seededHost(SAMPLE_LIBRARY);
  await useHost(host);
  host.insertError = Object.assign(new Error("selection changed"), { code: -32004 });
  const result = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "add_insert",
    values: { add_url: "https://example.com/new", add_title: "New" }
  });
  assert.equal(result.ok, false);
  assert.equal(
    result.status,
    "Not inserted: the note or selection changed. Place the cursor and try again."
  );
  assert.equal(result.values.add_url, "https://example.com/new");
  assert.equal(callsTo(host, "host.storage.set").length, 0);
});

test("commands, settings rendering, locale events, and shutdown behave correctly", async () => {
  const host = await useHost();
  const opened = await rpc("plugin.command", {
    command_id: "open_library",
    context: { source: "palette" }
  });
  assert.equal(opened.ok, true);
  assert.deepEqual(callsTo(host, "host.ui.toggle_panel")[0].params, { id: "library" });
  await rpc("plugin.command", { command_id: "quick_add", context: { source: "slash_menu" } });
  assert.deepEqual(callsTo(host, "host.ui.open_dialog")[0].params, { id: "quick_add" });
  const unknown = await rpc("plugin.command", { command_id: "missing" });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.status, "This action is not supported.");

  const settings = await rpc("plugin.render", { surface: "settings_page", values: {} });
  assert.equal(settings.page.title, "Web Block Lite");
  assert.equal(settings.page.cards[0].meta, "HTTPS only · 0/50 bookmarks");

  const beforeShutdown = host.calls.length;
  assert.deepEqual(await rpc("plugin.shutdown", {}), { ok: true });
  assert.equal(host.calls.length, beforeShutdown);
});

test("storage read/write failures degrade without losing existing data", async () => {
  let host = seededHost(SAMPLE_LIBRARY);
  await useHost(host);
  host.storageGetError = new Error("read failed");
  const unreadable = await rpc("plugin.render", { surface: "panel:library" });
  assert.equal(unreadable.page.status, "Bookmarks could not be loaded. Showing an empty list.");
  assert.equal(unreadable.page.cards.length, 2);

  host = seededHost(SAMPLE_LIBRARY);
  await useHost(host);
  host.storageSetError = new Error("write failed");
  const saveFailed = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "add_save",
    values: { add_url: "https://example.com/x", add_title: "X" }
  });
  assert.equal(saveFailed.ok, false);
  assert.equal(saveFailed.status, "Could not save the bookmark. Please try again.");
  assert.equal(plugin.parseLibrary(host.store.get("web-block-lite.library.v1")).bookmarks.length, 2);

  const partial = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "add_insert",
    values: { add_url: "https://example.com/y", add_title: "Y" }
  });
  assert.equal(partial.ok, true);
  assert.equal(partial.tone, "warning");
  assert.equal(partial.status, "Link inserted, but the bookmark could not be saved.");
  assert.equal(host.inserted.length, 1);

  const removeFailed = await rpc("plugin.action", {
    surface: "panel:library",
    action_id: "remove_b1",
    values: {}
  });
  assert.equal(removeFailed.ok, false);
  assert.equal(plugin.parseLibrary(host.store.get("web-block-lite.library.v1")).bookmarks.length, 2);
});

test("dialog cancel is safe even if the host has no window", async () => {
  const host = await useHost();
  const originalCall = host.call;
  host.call = async (method, params) => {
    if (method === "host.ui.close_dialog") {
      throw Object.assign(new Error("headless"), { code: -32005 });
    }
    return originalCall(method, params);
  };
  const result = await rpc("plugin.action", {
    surface: "dialog:quick_add",
    action_id: "dialog_cancel",
    values: {}
  });
  assert.equal(result.ok, true);
  assert.equal(result.status, "Canceled.");
  assert.equal(host.inserted.length, 0);
});
