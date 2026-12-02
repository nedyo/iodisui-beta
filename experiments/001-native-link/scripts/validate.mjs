// Disposable pilot validator for the native inline Link fixture. No dependencies (Node >= 22: global WebSocket, fetch).
// Chromium: system Chrome over CDP. Firefox: system Firefox over WebDriver BiDi. WebKit: Playwright WebKit (tooling/).
//
// Usage: node experiments/001-native-link/scripts/validate.mjs chromium|firefox|webkit [--chrome <exe>] [--firefox <exe>]
// Writes evidence/<browser>/results.json and PNG screenshots. Exit code 1 when any check fails.
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXP = resolve(HERE, "..");
const FIXTURE = pathToFileURL(join(EXP, "fixture", "index.html")).href;
const args = process.argv.slice(2);
const BROWSER = args[0];
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const CHROME = opt("--chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe");
const FIREFOX = opt("--firefox", "C:/Program Files/Mozilla Firefox/firefox.exe");
const OUT = join(EXP, "evidence", BROWSER ?? "unknown");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 800, H = 600;

// Token expectations (from evidence/tokens.resolved.json, produced by build-tokens.py).
const TOKENS = JSON.parse(
  await (await import("node:fs/promises")).readFile(join(EXP, "evidence", "tokens.resolved.json"), "utf8"),
);
const hexOf = (mode, path) => TOKENS.modes[mode][path].value;

// ---------- PNG decode (8-bit RGB/RGBA, non-interlaced) ----------
function decodePng(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12] !== 0) throw new Error("unsupported PNG"); }
    if (type === "IDAT") idat.push(d);
    if (type === "IEND") break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0;
  if (!bpp) throw new Error("PNG colour type " + ct);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = v & 255;
    }
  }
  return { w, h, at: (x, y) => { const i = y * stride + x * bpp; return [px[i], px[i + 1], px[i + 2]]; } };
}
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return +((x + 0.05) / (y + 0.05)).toFixed(2); };

// Scan outward from a fragment edge; returns the band layout measured in device pixels (DPR 1).
function scan(img, x0, y0, dx, dy, outer, inner, bg) {
  const seq = [];
  for (let i = 1; i <= 7; i++) {
    const x = x0 + dx * i, y = y0 + dy * i;
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) { seq.push("-"); continue; }
    const c = img.at(x, y);
    const k = dist(c, outer) < 40 ? "O" : dist(c, inner) < 40 ? (dist(inner, bg) < 1 ? "I" : "I") : dist(c, bg) < 40 ? "B" : "x";
    seq.push(k);
  }
  const s = seq.join("");
  const start = s.indexOf("O");
  const run = start < 0 ? 0 : s.slice(start).match(/^O+/)[0].length;
  const at = (i) => { const x = x0 + dx * i, y = y0 + dy * i; return x >= 0 && y >= 0 && x < img.w && y < img.h ? rgbHex(img.at(x, y)) : null; };
  return { seq: s, outerStartsAtPx: start < 0 ? null : start + 1, outerWidthPx: run, outerPixel: start < 0 ? null : at(start + 1), innerPixel: at(1) };
}
function measureRing(img, rects, mode) {
  const outer = hex2rgb(hexOf(mode, "color.focus.outer")), inner = hex2rgb(hexOf(mode, "color.focus.inner")), bg = hex2rgb(hexOf(mode, "color.bg.default"));
  const out = [];
  rects.forEach((r, i) => {
    const L = Math.floor(r.left), R = Math.ceil(r.right) - 1, T = Math.floor(r.top), B = Math.ceil(r.bottom) - 1;
    const my = Math.round((r.top + r.bottom) / 2), mx = Math.round((r.left + r.right) / 2);
    const sides = { left: scan(img, L, my, -1, 0, outer, inner, bg), right: scan(img, R, my, 1, 0, outer, inner, bg) };
    if (i === 0) sides.top = scan(img, mx, T, 0, -1, outer, inner, bg);
    if (i === rects.length - 1) sides.bottom = scan(img, mx, B, 0, 1, outer, inner, bg);
    out.push({ fragment: i, rect: r, sides });
  });
  const all = out.flatMap((f) => Object.values(f.sides));
  // Pass: every outward-facing side shows a 2px outer band (±1px for subpixel edges) starting 2-4px from the box.
  const pass = all.every((s) => s.outerWidthPx >= 1 && s.outerWidthPx <= 3 && s.outerStartsAtPx >= 2 && s.outerStartsAtPx <= 4)
    && all.some((s) => s.outerWidthPx === 2);
  const sampleOuter = all.find((s) => s.outerPixel)?.outerPixel;
  return {
    fragments: out, pass,
    contrast: sampleOuter ? { outerPixel: sampleOuter, vsInner: ratio(hex2rgb(sampleOuter), inner), vsBg: ratio(hex2rgb(sampleOuter), bg) } : null,
  };
}

// Underline found in pixels: a row under the label where >= 50% of pixels match the link colour.
function measureUnderline(img, rects, colorHex) {
  const col = hex2rgb(colorHex);
  return rects.map((r) => {
    let best = { row: null, coverage: 0 };
    for (let y = Math.floor(r.top + (r.bottom - r.top) * 0.6); y <= Math.ceil(r.bottom) + 2 && y < img.h; y++) {
      let n = 0, tot = 0;
      for (let x = Math.ceil(r.left); x < Math.floor(r.right); x++) { tot++; if (dist(img.at(x, y), col) < 60) n++; }
      const cov = tot ? n / tot : 0;
      if (cov > best.coverage) best = { row: y, coverage: +cov.toFixed(2) };
    }
    return { ...best, found: best.coverage >= 0.5 };
  });
}

// ---------- in-page probe ----------
const PROBE = `(() => {
  const props = ["color","font-family","font-size","line-height","font-weight","letter-spacing","text-decoration-line",
    "text-decoration-color","text-decoration-thickness","text-decoration-skip-ink","text-underline-offset","outline-style",
    "outline-width","outline-color","outline-offset","box-shadow","border-top-left-radius","box-decoration-break",
    "-webkit-box-decoration-break","transition-property","transition-duration","transition-timing-function","display",
    "background-color","cursor"];
  const pick = (el) => { const cs = getComputedStyle(el); const o = {}; for (const p of props) o[p] = cs.getPropertyValue(p); return o; };
  const parse = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
  const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126*l[0]+0.7152*l[1]+0.0722*l[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return +((x + .05) / (y + .05)).toFixed(2); };
  const bg = parse(getComputedStyle(document.body).backgroundColor);
  const links = {};
  for (const a of document.querySelectorAll("a.io-link")) {
    const label = a.querySelector(".io-link__label"), p = a.closest("p");
    const rects = [...a.getClientRects()].map((r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }));
    const lrects = [...label.getClientRects()].map((r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }));
    const c = parse(getComputedStyle(label).color), pc = parse(getComputedStyle(p).color);
    const r0 = rects[0], cx = (r0.left + r0.right) / 2, cy = (r0.top + r0.bottom) / 2;
    const hit = document.elementFromPoint(cx, cy);
    links[a.id] = {
      container: pick(a), label: pick(label), paragraph: { "font-weight": getComputedStyle(p).fontWeight, color: getComputedStyle(p).color },
      attrs: { href: a.getAttribute("href"), target: a.getAttribute("target"), appearance: a.dataset.appearance },
      matches: { hover: a.matches(":hover"), active: a.matches(":active"), focus: a.matches(":focus"), focusVisible: a.matches(":focus-visible") },
      rects, labelRects: lrects, lineCount: rects.length,
      contrast: { textOnBg: ratio(c, bg), textVsSurroundingText: ratio(c, pc) },
      unobscured: hit === a || a.contains(hit),
      inViewport: rects.every((r) => r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth),
    };
  }
  const font = (fam) => { const s = document.createElement("span"); s.textContent = "Преди да изпратиш заявката mmmWWWiii 2027"; s.style.cssText = "position:absolute;visibility:hidden;font-size:32px;white-space:nowrap;font-family:" + fam; document.body.append(s); const w = s.getBoundingClientRect().width; s.remove(); return w; };
  const sofiaAvailable = ["monospace", "serif"].some((g) => font('"Sofia Sans", ' + g) !== font(g));
  return JSON.stringify({
    url: location.href, hash: location.hash, scrollY: Math.round(scrollY), mode: document.documentElement.dataset.mode ?? null,
    active: document.activeElement?.id || document.activeElement?.tagName, documentHasFocus: document.hasFocus(), hoverMedia: matchMedia("(hover: hover)").matches,
    forcedColors: matchMedia("(forced-colors: active)").matches, colorScheme: getComputedStyle(document.documentElement).colorScheme,
    viewport: { w: innerWidth, h: innerHeight, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth },
    bodyBg: getComputedStyle(document.body).backgroundColor, fonts: { sofiaSansAvailable: sofiaAvailable, fontsApiCheck: document.fonts.check('16px "Sofia Sans"') },
    destinationTop: Math.round(document.getElementById("usloviya").getBoundingClientRect().top), links,
  });
})()`;

// ---------- drivers ----------
async function wsConnect(url) {
  const ws = new WebSocket(url);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); (m.error ? rej(new Error(JSON.stringify(m.error) + " " + (m.message ?? ""))) : res(m.result)); }
    else listeners.forEach((l) => l(m));
  };
  return { ws, listeners, send: (method, params = {}, extra = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, ...extra })); }) };
}
async function poll(fn, ms = 15000) { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch {} if (Date.now() - t > ms) throw new Error("timeout"); await sleep(200); } }

async function chromium() {
  const dir = mkdtempSync(join(tmpdir(), "io-link-chrome-")), port = 9333;
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run",
    "--no-default-browser-check", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${W},${H}`, "about:blank"], { stdio: "ignore" });
  const version = await poll(async () => (await fetch(`http://127.0.0.1:${port}/json/version`)).json());
  const target = await poll(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"));
  const c = await wsConnect(target.webSocketDebuggerUrl);
  for (const d of ["Page", "Runtime", "DOM", "CSS", "Accessibility"]) await c.send(`${d}.enable`);
  let mouse = { x: 0, y: 0 };
  const api = {
    name: "chromium", tabsToLinks: true, version: version.Browser, ua: version["User-Agent"],
    async viewport(w, h) { await c.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }); },
    async goto(url) { const loaded = new Promise((r) => { const l = (m) => { if (m.method === "Page.loadEventFired") { c.listeners.splice(c.listeners.indexOf(l), 1); r(); } }; c.listeners.push(l); }); await c.send("Page.navigate", { url }); await loaded; await sleep(150); },
    async eval(expr) { const r = await c.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; },
    async key(name, shift = false) {
      const K = { Tab: [9, "Tab", "Tab", ""], Enter: [13, "Enter", "Enter", "\r"], Space: [32, " ", "Space", " "] }[name];
      const base = { key: K[1], code: K[2], windowsVirtualKeyCode: K[0], nativeVirtualKeyCode: K[0], modifiers: shift ? 8 : 0 };
      if (shift) await c.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16, modifiers: 8 });
      await c.send("Input.dispatchKeyEvent", { type: K[3] ? "keyDown" : "rawKeyDown", text: K[3] || undefined, ...base });
      await c.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
      if (shift) await c.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16 });
    },
    async move(x, y) { mouse = { x, y }; await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); },
    async down() { await c.send("Input.dispatchMouseEvent", { type: "mousePressed", ...mouse, button: "left", buttons: 1, clickCount: 1 }); },
    async up() { await c.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...mouse, button: "left", buttons: 0, clickCount: 1 }); },
    async shot() { return Buffer.from((await c.send("Page.captureScreenshot", { format: "png" })).data, "base64"); },
    async forcedColors(on) { await c.send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: on ? "active" : "none" }] }); },
    async axNames(ids) {
      const { root } = await c.send("DOM.getDocument", { depth: 0 }), out = {};
      for (const id of ids) {
        const { nodeId } = await c.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#" + id });
        const { nodes } = await c.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
        out[id] = { role: nodes[0].role?.value, name: nodes[0].name?.value, focusable: nodes[0].properties?.find((p) => p.name === "focusable")?.value?.value };
      }
      return out;
    },
    async platformFonts(selectors) {
      const { root } = await c.send("DOM.getDocument", { depth: 0 }), out = {};
      for (const s of selectors) { const { nodeId } = await c.send("DOM.querySelector", { nodeId: root.nodeId, selector: s }); out[s] = (await c.send("CSS.getPlatformFontsForNode", { nodeId })).fonts; }
      return out;
    },
    async close() { try { await c.send("Browser.close"); } catch {} proc.kill(); await sleep(500); try { rmSync(dir, { recursive: true, force: true }); } catch {} },
  };
  return api;
}

async function firefox() {
  const dir = mkdtempSync(join(tmpdir(), "io-link-ff-")), port = 9334;
  // Harness only: a headless window never has OS focus; test mode lets document.hasFocus() and :focus behave as focused.
  writeFileSync(join(dir, "user.js"), 'user_pref("focusmanager.testmode", true);\n');
  const proc = spawn(FIREFOX, ["--headless", "--remote-debugging-port", String(port), "--profile", dir, "--no-remote", "--width", String(W), "--height", String(H), "about:blank"], { stdio: "ignore" });
  const c = await poll(() => wsConnect(`ws://127.0.0.1:${port}/session`), 30000);
  const sess = await c.send("session.new", { capabilities: {} });
  // A new foreground tab: the initial about:blank tab of a headless window never gets document focus.
  const ctx = (await c.send("browsingContext.create", { type: "tab", background: false })).context;
  let mouse = { x: 0, y: 0 };
  const act = (actions) => c.send("input.performActions", { context: ctx, actions });
  const api = {
    name: "firefox", tabsToLinks: true, version: `${sess.capabilities.browserName} ${sess.capabilities.browserVersion}`, ua: sess.capabilities.userAgent,
    async viewport(w, h) { await c.send("browsingContext.setViewport", { context: ctx, viewport: { width: w, height: h }, devicePixelRatio: 1 }); },
    // activate: a headless window is not focused by default, so :focus/:focus-visible would never match.
    async goto(url) { await c.send("browsingContext.navigate", { context: ctx, url, wait: "complete" }); await c.send("browsingContext.activate", { context: ctx }); await sleep(150); },
    async eval(expr) { const r = await c.send("script.evaluate", { expression: expr, target: { context: ctx }, awaitPromise: true, resultOwnership: "none" }); if (r.type === "exception") throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; },
    async key(name, shift = false) {
      const v = { Tab: "\uE004", Enter: "\uE007", Space: " " }[name];
      const seq = [...(shift ? [{ type: "keyDown", value: "\uE008" }] : []), { type: "keyDown", value: v }, { type: "keyUp", value: v }, ...(shift ? [{ type: "keyUp", value: "\uE008" }] : [])];
      await act([{ type: "key", id: "kb", actions: seq }]);
    },
    async move(x, y) { mouse = { x, y }; await act([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerMove", x: Math.round(x), y: Math.round(y) }] }]); },
    async down() { await act([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerDown", button: 0 }] }]); },
    async up() { await act([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerUp", button: 0 }] }]); },
    async shot() { return Buffer.from((await c.send("browsingContext.captureScreenshot", { context: ctx, origin: "viewport" })).data, "base64"); },
    forcedColors: null, // no forced-colors emulation in this driver
    async axNames(ids) {
      const out = {};
      for (const id of ids) {
        const name = await api.eval(`document.getElementById(${JSON.stringify(id)}).textContent`);
        try {
          const r = await c.send("browsingContext.locateNodes", { context: ctx, locator: { type: "accessibility", value: { role: "link", name } } });
          const ids2 = [];
          for (const n of r.nodes) { const v = await c.send("script.callFunction", { functionDeclaration: "(e) => e.id", arguments: [{ sharedId: n.sharedId }], target: { context: ctx }, awaitPromise: false }); ids2.push(v.result.value); }
          out[id] = { queriedRole: "link", queriedName: name, matchedIds: ids2, matched: ids2.includes(id) };
        } catch (e) { out[id] = { error: String(e.message).slice(0, 200) }; }
      }
      return out;
    },
    platformFonts: null,
    async close() { try { await c.send("browser.close", {}); } catch {} proc.kill(); await sleep(800); try { rmSync(dir, { recursive: true, force: true }); } catch {} },
  };
  return api;
}

// WebKit: Playwright's WebKit build (approved validation-only tooling in experiments/001-native-link/tooling).
async function webkit() {
  const { createRequire } = await import("node:module");
  const req = createRequire(join(EXP, "tooling", "package.json"));
  const { webkit: wk } = req("playwright");
  const browser = await wk.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: false });
  const page = await context.newPage();
  const pwVersion = req("playwright/package.json").version;
  const api = {
    name: "webkit", tabsToLinks: false, version: `WebKit ${browser.version()} (Playwright ${pwVersion})`, ua: await page.evaluate(() => navigator.userAgent),
    async viewport(w, h) { await page.setViewportSize({ width: w, height: h }); },
    async goto(url) { await page.goto(url, { waitUntil: "load" }); await sleep(150); },
    async eval(expr) { return page.evaluate(expr); },
    async key(name, shift = false) { await page.keyboard.press((shift ? "Shift+" : "") + name); },
    async move(x, y) { await page.mouse.move(x, y); },
    async down() { await page.mouse.down(); },
    async up() { await page.mouse.up(); },
    async shot() { return page.screenshot(); },
    forcedColors: null, // Playwright emulates forced-colors in Chromium only
    async axNames(ids) {
      const out = {};
      for (const id of ids) {
        const name = await page.evaluate((i) => document.getElementById(i).textContent, id);
        const loc = page.getByRole("link", { name, exact: true });
        const matchedIds = await loc.evaluateAll((els) => els.map((e) => e.id));
        out[id] = { queriedRole: "link", queriedName: name, matchedIds, matched: matchedIds.includes(id), method: "Playwright getByRole (injected ARIA computation)" };
      }
      return out;
    },
    platformFonts: null,
    async close() { await browser.close(); },
  };
  return api;
}

// ---------- scenario ----------
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, pass: !!ok, status: ok ? "pass" : "fail", detail }); };
// A behaviour the engine decides by its own default, which the fixture's native <a href> cannot change (WebKit tabsToLinks).
const engineDefault = (name, detail) => { checks.push({ name, pass: null, status: "engine-default", detail }); };

async function run() {
  if (!["chromium", "firefox", "webkit"].includes(BROWSER)) { console.error("usage: validate.mjs chromium|firefox|webkit"); process.exit(2); }
  mkdirSync(OUT, { recursive: true });
  const t0 = Date.now();
  const b = await { chromium, firefox, webkit }[BROWSER]();
  const results = { browser: b.name, version: b.version, userAgent: b.ua, fixture: FIXTURE, date: new Date().toISOString(), modes: {}, checks };
  const probe = async () => JSON.parse(await b.eval(PROBE));
  const save = async (name) => { const png = await b.shot(); writeFileSync(join(OUT, name + ".png"), png); return decodePng(png); };
  const center = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
  const ids = ["link-body-md", "link-body-md-strong", "link-wrapped"];
  // Keyboard focus: Tab where the engine tabs to links; otherwise scripted focus (still matches :focus-visible in WebKit).
  const reach = async (id, tabs) => {
    if (b.tabsToLinks) for (let i = 0; i < tabs; i++) await b.key("Tab");
    else await b.eval(`document.getElementById(${JSON.stringify(id)}).focus()`);
    await sleep(150);
  };

  try {
    for (const mode of ["light", "dark"]) {
      const url = `${FIXTURE}?mode=${mode}`, m = (results.modes[mode] = {});
      const exp = { def: hexOf(mode, "color.text.link.default"), hov: hexOf(mode, "color.text.link.hover") };
      const rgb = (h) => `rgb(${hex2rgb(h).join(", ")})`;
      await b.viewport(W, H); await b.goto(url); await b.move(5, 5);

      // default
      m.default = await probe();
      let img = await save(`${mode}-default`);
      const L = m.default.links["link-body-md"];
      check(`${mode}: data-mode applied`, m.default.mode === mode && m.default.colorScheme === mode, m.default.colorScheme);
      check(`${mode}: default colour = context/link/default ${exp.def}`, L.label.color === rgb(exp.def), L.label.color);
      check(`${mode}: underline on label, none on container`, L.label["text-decoration-line"] === "underline" && L.container["text-decoration-line"] === "none", [L.label["text-decoration-line"], L.container["text-decoration-line"]]);
      const ul = measureUnderline(img, m.default.links["link-body-md"].labelRects, exp.def);
      m.default.underlinePixels = ul;
      check(`${mode}: underline visible in screenshot under the label`, ul.every((u) => u.found), ul);
      check(`${mode}: Body/M link inherits weight 400`, L.label["font-weight"] === "400" && L.paragraph["font-weight"] === "400", L.label["font-weight"]);
      const S = m.default.links["link-body-md-strong"];
      check(`${mode}: Body/M Strong link inherits weight 600`, S.label["font-weight"] === "600" && S.paragraph["font-weight"] === "600", S.label["font-weight"]);
      check(`${mode}: Body/M size/line-height 16px/24px`, L.label["font-size"] === "16px" && L.label["line-height"] === "24px", [L.label["font-size"], L.label["line-height"]]);
      check(`${mode}: font-family token`, /Sofia Sans/.test(L.label["font-family"]), L.label["font-family"]);
      check(`${mode}: transition = color 120ms cubic-bezier(0.2, 0, 0, 1)`, L.container["transition-property"] === "color" && L.container["transition-duration"] === "0.12s" && /cubic-bezier\(0\.2, 0, 0, 1\)/.test(L.container["transition-timing-function"]), [L.container["transition-property"], L.container["transition-duration"], L.container["transition-timing-function"]]);
      check(`${mode}: radius/inline 6px, box-decoration-break clone`, L.container["border-top-left-radius"] === "6px" && (L.container["box-decoration-break"] === "clone" || L.container["-webkit-box-decoration-break"] === "clone"), [L.container["border-top-left-radius"], L.container["box-decoration-break"], L.container["-webkit-box-decoration-break"]]);
      check(`${mode}: no background, no outline at rest`, L.container["background-color"] === "rgba(0, 0, 0, 0)" && L.container["outline-style"] === "none", [L.container["background-color"], L.container["outline-style"]]);
      check(`${mode}: same-tab target and same-document href`, Object.values(m.default.links).every((l) => l.attrs.target === "_self" && l.attrs.href === "#usloviya" && l.attrs.appearance === "inline"), null);
      check(`${mode}: text contrast >= 4.5:1 (default)`, L.contrast.textOnBg >= 4.5, L.contrast);

      // hover
      await b.move(...center(L.rects[0])); await sleep(400);
      m.hover = await probe(); await save(`${mode}-hover`);
      const Lh = m.hover.links["link-body-md"];
      check(`${mode}: hover colour = context/link/hover ${exp.hov}`, Lh.matches.hover && Lh.label.color === rgb(exp.hov), [Lh.matches.hover, Lh.label.color, m.hover.hoverMedia]);
      check(`${mode}: hover keeps underline`, Lh.label["text-decoration-line"] === "underline", null);
      check(`${mode}: text contrast >= 4.5:1 (hover)`, Lh.contrast.textOnBg >= 4.5, Lh.contrast);

      // pressed (release off the link so the click does not navigate)
      await b.down(); await sleep(400);
      m.pressed = await probe(); await save(`${mode}-pressed`);
      const Lp = m.pressed.links["link-body-md"];
      check(`${mode}: pressed colour = context/link/hover`, Lp.matches.active && Lp.label.color === rgb(exp.hov), [Lp.matches.active, Lp.label.color]);
      check(`${mode}: pressed does not move the link`, JSON.stringify(Lp.rects) === JSON.stringify(L.rects), null);
      await b.move(5, 5); await b.up(); await sleep(200);

      // keyboard focus
      await b.goto(url); await b.move(5, 5);
      if (!b.tabsToLinks) {
        await b.key("Tab"); await sleep(150);
        engineDefault(`${mode}: Tab reaches the first link (WebKit tabsToLinks is off by default, as in Safari)`, { activeAfterTab: (await probe()).active });
        await b.goto(url); await b.move(5, 5);
      }
      await reach("link-body-md", 1);
      m.focus = await probe(); img = await save(`${mode}-focus`);
      const Lf = m.focus.links["link-body-md"];
      const ring = (l) => l.container["outline-style"] === "solid" && l.container["outline-width"] === "2px" && l.container["outline-offset"] === "2px"
        && l.container["outline-color"] === rgb(hexOf(mode, "color.focus.outer")) && l.container["box-shadow"].includes(rgb(hexOf(mode, "color.focus.inner"))) && /0px 0px 0px 2px/.test(l.container["box-shadow"]);
      check(b.tabsToLinks ? `${mode}: Tab reaches the first link with :focus-visible` : `${mode}: scripted focus on the first link matches :focus-visible`, m.focus.active === "link-body-md" && Lf.matches.focusVisible, m.focus.active);
      check(`${mode}: focus ring computed (outline 2px outer + 2px inner shadow)`, ring(Lf), [Lf.container["outline-style"], Lf.container["outline-width"], Lf.container["outline-offset"], Lf.container["outline-color"], Lf.container["box-shadow"]]);
      check(`${mode}: focus keeps default colour`, Lf.label.color === rgb(exp.def), Lf.label.color);
      m.focus.ringPixels = measureRing(img, Lf.rects, mode);
      check(`${mode}: focus bands measured in pixels (single line)`, m.focus.ringPixels.pass, m.focus.ringPixels.fragments.map((f) => Object.fromEntries(Object.entries(f.sides).map(([k, v]) => [k, v.seq]))));
      check(`${mode}: focus outer band contrast >= 3:1 vs inner band and page`, m.focus.ringPixels.contrast && m.focus.ringPixels.contrast.vsInner >= 3 && m.focus.ringPixels.contrast.vsBg >= 3, m.focus.ringPixels.contrast);
      check(`${mode}: focused link visible and unobscured`, Lf.inViewport && Lf.unobscured, null);

      await reach("link-wrapped", 2);
      m.focusWrapped = await probe(); img = await save(`${mode}-focus-wrapped`);
      const Lw = m.focusWrapped.links["link-wrapped"];
      check(b.tabsToLinks ? `${mode}: Tab order reaches the wrapped link` : `${mode}: scripted focus reaches the wrapped link`, m.focusWrapped.active === "link-wrapped", m.focusWrapped.active);
      check(`${mode}: wrapped link spans >= 2 lines`, Lw.lineCount >= 2, Lw.lineCount);
      m.focusWrapped.ringPixels = measureRing(img, Lw.rects, mode);
      check(`${mode}: focus bands on every wrapped fragment`, m.focusWrapped.ringPixels.pass, m.focusWrapped.ringPixels.fragments.map((f) => Object.fromEntries(Object.entries(f.sides).map(([k, v]) => [k, v.seq]))));

      // focus + hover keeps the ring (S2)
      await b.move(...center(Lw.rects[0])); await sleep(400);
      m.focusHover = await probe(); await save(`${mode}-focus-hover-wrapped`);
      const Lfh = m.focusHover.links["link-wrapped"];
      check(`${mode}: focused + hovered keeps ring and takes hover colour`, ring(Lfh) && Lfh.label.color === rgb(exp.hov), [Lfh.container["outline-style"], Lfh.label.color]);
      await b.move(5, 5);

      await b.key("Tab", true); await sleep(150);
      const back = await probe();
      if (b.tabsToLinks) check(`${mode}: Shift+Tab moves focus back`, back.active === "link-body-md-strong", back.active);
      else engineDefault(`${mode}: Shift+Tab moves focus back (WebKit tabsToLinks is off by default)`, { activeAfterShiftTab: back.active });

      // Enter follows, Space scrolls
      await b.goto(url); await reach("link-body-md", 1); await b.key("Enter"); await sleep(500);
      m.enter = await probe();
      check(`${mode}: Enter follows the link in the same tab`, m.enter.hash === "#usloviya" && m.enter.scrollY > 0 && m.enter.destinationTop >= 0 && m.enter.destinationTop < m.enter.viewport.h, { hash: m.enter.hash, destinationTop: m.enter.destinationTop, scrollY: m.enter.scrollY });
      await b.goto(url); await reach("link-body-md", 1);
      const y0 = (await probe()).scrollY; await b.key("Space"); await sleep(500);
      m.space = await probe();
      check(`${mode}: Space scrolls and does not follow`, m.space.scrollY > y0 && m.space.hash === "", { before: y0, after: m.space.scrollY, hash: m.space.hash });

      // reflow at 320 CSS px
      await b.viewport(320, 640); await b.goto(url); await b.move(5, 5);
      await reach("link-wrapped", 3);
      m.reflow320 = await probe(); img = await save(`${mode}-reflow-320-focus-wrapped`);
      const v = m.reflow320.viewport;
      check(`${mode}: reflow at 320px without horizontal scroll`, v.w === 320 && v.scrollWidth <= v.clientWidth, v);
      m.reflow320.ringPixels = measureRing(img, m.reflow320.links["link-wrapped"].rects, mode);
      check(`${mode}: focus bands at 320px`, m.reflow320.ringPixels.pass, m.reflow320.ringPixels.fragments.map((f) => Object.fromEntries(Object.entries(f.sides).map(([k, vv]) => [k, vv.seq]))));
      await b.viewport(W, H);

      // accessible names and font
      await b.goto(url);
      m.accessibility = await b.axNames(ids);
      if (b.name === "chromium") {
        check(`${mode}: native link role, focusable`, ids.every((id) => m.accessibility[id].role === "link" && m.accessibility[id].focusable === true), m.accessibility);
        const labels = JSON.parse(await b.eval(`JSON.stringify(Object.fromEntries([...document.querySelectorAll("a.io-link")].map(a => [a.id, a.textContent])))`));
        check(`${mode}: accessible name equals visible text`, ids.every((id) => m.accessibility[id].name === labels[id]), { ax: m.accessibility, labels });
        m.platformFonts = await b.platformFonts(["#link-body-md .io-link__label", "#p-body-md"]);
      } else {
        check(`${mode}: accessibility locator finds role=link by visible label`, ids.every((id) => m.accessibility[id].matched), m.accessibility);
      }
      check(`${mode}: Sofia Sans availability recorded`, true, { sofiaSansAvailable: m.default.fonts.sofiaSansAvailable, platformFonts: m.platformFonts ?? "n/a" });

      // forced colors (Chromium emulation only)
      if (b.forcedColors) {
        await b.forcedColors(true); await b.goto(url); await b.key("Tab"); await sleep(150);
        m.forcedColors = await probe(); await save(`${mode}-forced-colors-focus`);
        const F = m.forcedColors.links["link-body-md"];
        check(`${mode}: forced colors: outline focus indicator stays`, m.forcedColors.forcedColors && F.container["outline-style"] === "solid" && F.container["outline-width"] === "2px", [F.container["outline-style"], F.container["outline-color"], F.label.color]);
        check(`${mode}: forced colors: underline stays`, F.label["text-decoration-line"] === "underline", null);
        await b.key("Tab"); await b.key("Tab"); await sleep(150); await save(`${mode}-forced-colors-focus-wrapped`);
        await b.forcedColors(false);
      }
    }
  } finally {
    results.durationMs = Date.now() - t0;
    results.summary = { total: checks.length, passed: checks.filter((c) => c.status === "pass").length, failed: checks.filter((c) => c.status === "fail").map((c) => c.name), engineDefault: checks.filter((c) => c.status === "engine-default").map((c) => ({ name: c.name, detail: c.detail })) };
    writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2) + "\n");
    await b.close();
  }
  console.log(`${results.browser} ${results.version}: ${results.summary.passed}/${results.summary.total - results.summary.engineDefault.length} checks passed, ${results.summary.engineDefault.length} engine-default, in ${results.durationMs} ms`);
  for (const c of checks) if (c.status === "engine-default") console.log("  ENGINE-DEFAULT", c.name, JSON.stringify(c.detail));
  for (const c of checks) if (c.status === "fail") console.log("  FAIL", c.name, JSON.stringify(c.detail)?.slice(0, 400));
  process.exit(results.summary.failed.length ? 1 : 0);
}
run().catch((e) => { console.error(e); process.exit(2); });
