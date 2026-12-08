// Phase 2D.2 bounded browser drivers, following the Phase 0C and 1B harness patterns.
//   chromium  system Chrome over CDP (no dependency)
//   firefox   system Firefox over WebDriver BiDi (no dependency); the colour-scheme and default font size are profile prefs
//   webkit    Playwright WebKit, from the validation-only package in this directory (playwright 1.65.1)
// Every driver offers: version, group({ scheme, font }), viewport(width), goto(url), eval(expression), close().
// group() returns false when the engine cannot emulate the request (Playwright WebKit has no default font size control).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const STARTUP_MS = 30000, CMD_MS = 60000;
const HEIGHT = 800;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const withTimeout = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timeout ${ms} ms: ${what}`)), ms); })]).finally(() => clearTimeout(t)); };

// ---------- processes: registered before anything can stall, killed as a tree by close() or the watchdog ----------
export const children = new Set(), profiles = new Set();
const removeDir = (d) => { try { rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {} };
export const killTree = (pid) => {
  if (!pid) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore", timeout: 10000 });
  else try { process.kill(pid, "SIGKILL"); } catch {}
};
export function killAll() {
  for (const pid of children) killTree(pid);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
  for (const d of profiles) removeDir(d);
}
function launchProcess(exe, argv, prefix, pipe = false) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  profiles.add(dir);
  const proc = spawn(exe, argv(dir), { stdio: pipe ? ["ignore", "pipe", "pipe"] : "ignore" });
  children.add(proc.pid);
  let failure = null, log = "";
  proc.on("error", (e) => { failure = "spawn failed: " + e.message; });
  proc.on("exit", (code, sig) => { failure ??= `browser exited (code ${code}, signal ${sig})`; });
  if (pipe) { proc.stdout.on("data", (d) => { log += d; }); proc.stderr.on("data", (d) => { log += d; }); }
  const cleanup = async () => { killTree(proc.pid); children.delete(proc.pid); await sleep(500); removeDir(dir); if (!existsSync(dir)) profiles.delete(dir); };
  return { dir, log: () => log, failure: () => failure, cleanup };
}
async function poll(fn, what, failure) {
  const t0 = Date.now();
  for (;;) {
    if (failure?.()) throw new Error(`${what}: ${failure()}`);
    try { const v = await fn(); if (v) return v; } catch {}
    if (Date.now() - t0 > STARTUP_MS) throw new Error(`timeout: ${what}`);
    await sleep(200);
  }
}
async function wsConnect(url) {
  const ws = new WebSocket(url);
  await withTimeout(new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("websocket " + url)); }), STARTUP_MS, "websocket");
  let id = 0;
  const pending = new Map(), listeners = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error) + (m.message ? " " + m.message : ""))) : p.res(m.result); }
    else listeners.forEach((f) => f(m));
  };
  const send = (method, params = {}) => { const i = ++id; return withTimeout(new Promise((res, rej) => { pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); }), CMD_MS, method).finally(() => pending.delete(i)); };
  const waitEvent = (pred, what) => { let l; return withTimeout(new Promise((r) => { l = (m) => { if (pred(m)) r(m); }; listeners.push(l); }), CMD_MS, what).finally(() => listeners.splice(listeners.indexOf(l), 1)); };
  return { send, waitEvent, close: () => { try { ws.close(); } catch {} } };
}

// ---------- Chromium: system Chrome over CDP ----------
export async function chromium({ exe = "C:/Program Files/Google/Chrome/Application/chrome.exe" } = {}) {
  const p = launchProcess(exe, (dir) => ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run",
    "--no-default-browser-check", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=1280,${HEIGHT}`, "about:blank"], "io-2d2-chrome-");
  let c;
  try {
    const port = await poll(() => { const f = join(p.dir, "DevToolsActivePort"); const v = existsSync(f) && readFileSync(f, "utf8").split("\n")[0].trim(); return /^\d+$/.test(v || "") && v; }, "Chrome DevToolsActivePort", p.failure);
    const version = await poll(async () => (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(2000) })).json(), "Chrome /json/version", p.failure);
    const target = await poll(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) })).json()).find((t) => t.type === "page"), "Chrome page target", p.failure);
    c = await wsConnect(target.webSocketDebuggerUrl);
    await c.send("Page.enable"); await c.send("Runtime.enable");
    let width = 1280;
    return {
      name: "chromium", version: version.Browser, emulation: "CDP Emulation.setEmulatedMedia (prefers-color-scheme), Page.setFontSizes (standard), Emulation.setDeviceMetricsOverride (width)",
      async group({ scheme, font }) {
        await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
        await c.send("Page.setFontSizes", { fontSizes: { standard: font, fixed: 13 } });
        return true;
      },
      async viewport(w) { width = w; await c.send("Emulation.setDeviceMetricsOverride", { width: w, height: HEIGHT, deviceScaleFactor: 1, mobile: false }); },
      async goto(url) { const loaded = c.waitEvent((m) => m.method === "Page.loadEventFired", "Page.loadEventFired"); await c.send("Page.navigate", { url }); await loaded; },
      async eval(expr) { const r = await c.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800)); return r.result.value; },
      async close() { try { await withTimeout(c.send("Browser.close"), 3000, "Browser.close"); } catch {} c.close(); await p.cleanup(); },
    };
  } catch (e) { c?.close(); await p.cleanup(); throw e; }
}

// ---------- Firefox: system Firefox over WebDriver BiDi; one process per (scheme, font) group ----------
const FIREFOX_LANGUAGE_GROUPS = ["ar", "el", "he", "ja", "ko", "th", "x-armn", "x-beng", "x-cans", "x-cyrillic", "x-devanagari", "x-ethi",
  "x-geor", "x-gujr", "x-guru", "x-khmr", "x-knda", "x-math", "x-mlym", "x-orya", "x-sinh", "x-tamil", "x-telu", "x-tibt", "x-unicode",
  "x-western", "zh-CN", "zh-HK", "zh-TW"];
// fontGroups: the language groups whose default size is set; all by default (a narrower list is a harness self-control).
export async function firefox({ exe = "C:/Program Files/Mozilla Firefox/firefox.exe", fontGroups = FIREFOX_LANGUAGE_GROUPS } = {}) {
  let cur = null, key = null, versionText = null;
  async function start({ scheme, font }) {
    // Profile prefs, read at startup: content colour-scheme override (0 dark, 1 light) and the default proportional font
    // size of every language group. Media-query em follows the document's language group, which Firefox derives from the
    // charset and the locale (x-cyrillic for a UTF-8 page on this Bulgarian-locale system), not from lang="en", while
    // `medium` on an element follows its lang. The environment check asserts the media-query em directly.
    const p = launchProcess(exe, (dir) => {
      writeFileSync(join(dir, "user.js"), [`user_pref("layout.css.prefers-color-scheme.content-override", ${scheme === "dark" ? 0 : 1});`,
        ...fontGroups.map((g) => `user_pref("font.size.variable.${g}", ${font});`), ""].join("\n"));
      return ["--headless", "--remote-debugging-port", "0", "--profile", dir, "--no-remote", "--width", "1280", "--height", String(HEIGHT), "about:blank"];
    }, "io-2d2-ff-", true);
    let c;
    try {
      const wsUrl = await poll(() => (p.log().match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/) || [])[1], "Firefox BiDi address", p.failure);
      c = await wsConnect(wsUrl.replace(/\/$/, "") + "/session");
      const sess = await c.send("session.new", { capabilities: {} });
      versionText = `${sess.capabilities.browserName} ${sess.capabilities.browserVersion}`;
      const ctx = (await c.send("browsingContext.getTree", {})).contexts[0].context;
      return { p, c, ctx };
    } catch (e) { c?.close(); await p.cleanup(); throw e; }
  }
  async function stop() { if (!cur) return; try { await withTimeout(cur.c.send("browser.close", {}), 3000, "browser.close"); } catch {} cur.c.close(); await cur.p.cleanup(); cur = null; }
  const api = {
    name: "firefox", get version() { return versionText; },
    emulation: "profile prefs layout.css.prefers-color-scheme.content-override and font.size.variable.<group> for all 29 language groups (one process per group); BiDi browsingContext.setViewport (width)",
    async group(g) { const k = `${g.scheme}/${g.font}`; if (k !== key) { await stop(); cur = await start(g); key = k; } return true; },
    async viewport(w) {
      await cur.c.send("browsingContext.setViewport", { context: cur.ctx, viewport: { width: w, height: HEIGHT }, devicePixelRatio: 1 });
    },
    async goto(url) { await cur.c.send("browsingContext.navigate", { context: cur.ctx, url, wait: "complete" }); },
    async eval(expr) {
      const r = await cur.c.send("script.evaluate", { expression: `(async () => JSON.stringify(await (${expr})))()`, target: { context: cur.ctx }, awaitPromise: true, resultOwnership: "none" });
      if (r.type === "exception") throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
      return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
    },
    close: stop,
  };
  await api.group({ scheme: "light", font: 16 });
  return api;
}

// ---------- WebKit: Playwright WebKit (validation-only package in this directory) ----------
export async function webkit({ packageDir }) {
  const req = createRequire(join(packageDir, "package.json"));
  const { webkit: wk } = req("playwright");
  const pwVersion = req("playwright/package.json").version;
  const browser = await wk.launch({ headless: true, timeout: STARTUP_MS });
  const T = (p, what) => withTimeout(p, CMD_MS, what);
  try {
    const context = await T(browser.newContext({ viewport: { width: 1280, height: HEIGHT }, deviceScaleFactor: 1 }), "newContext");
    const page = await T(context.newPage(), "newPage");
    page.setDefaultTimeout(CMD_MS); page.setDefaultNavigationTimeout(CMD_MS);
    return {
      name: "webkit", version: `WebKit ${browser.version()} (Playwright ${pwVersion})`,
      emulation: "Playwright page.emulateMedia (colorScheme), page.setViewportSize (width); no default font size control",
      async group({ scheme, font }) { await T(page.emulateMedia({ colorScheme: scheme }), "emulateMedia"); return font === 16; },
      async viewport(w) { await T(page.setViewportSize({ width: w, height: HEIGHT }), "setViewportSize"); },
      async goto(url) { await page.goto(url, { waitUntil: "load" }); },
      async eval(expr) { return T(page.evaluate(expr), "evaluate"); },
      async close() { try { await withTimeout(browser.close(), 5000, "browser.close"); } catch {} },
    };
  } catch (e) { try { await withTimeout(browser.close(), 5000, "browser.close"); } catch {} throw e; }
}
