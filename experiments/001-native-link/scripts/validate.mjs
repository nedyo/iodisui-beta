// Disposable pilot validator for the native inline Link fixture. No dependencies (Node >= 22: global WebSocket, fetch).
// Chromium: system Chrome over CDP. Firefox: system Firefox over WebDriver BiDi. WebKit: Playwright WebKit (tooling/).
//
// Usage: node experiments/001-native-link/scripts/validate.mjs chromium|firefox|webkit
//          [--out <dir>] [--fixture <dir>] [--chrome <exe>] [--firefox <exe>] [--deadline <ms>]
// Writes <out>/results.json and PNG screenshots (default out: evidence/<browser>). The run writes into a private staging
// directory next to <out> and replaces <out> only at the end, so concurrent runs with different --out never share files.
// Exit code: 0 every counted check passed, 1 a check failed, 2 harness error, 3 watchdog deadline exceeded.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXP = resolve(HERE, "..");
const args = process.argv.slice(2);
const BROWSER = args[0];
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const CHROME = opt("--chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe");
const FIREFOX = opt("--firefox", "C:/Program Files/Mozilla Firefox/firefox.exe");
const FIXTURE_DIR = resolve(opt("--fixture", join(EXP, "fixture")));
const FIXTURE = pathToFileURL(join(FIXTURE_DIR, "index.html")).href;
const OUT = resolve(opt("--out", join(EXP, "evidence", BROWSER ?? "unknown")));
const STAGE = `${OUT}.partial-${process.pid}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 800, H = 600;

// Deadlines: browser startup, each protocol command, and the whole run (watchdog kills every browser process tree).
const STARTUP_MS = 30000, CMD_MS = 15000, RUN_MS = Number(opt("--deadline", 240000));
const LEGACY_REV = "8ec83455c018ecb914affea4132c95381e7f85e0"; // task 002
// Diagnostic inner-band colour: injected on <html> to tell the inner band apart from PAGE, which has the same colour.
const DIAG = "#FF00FF";

// Token expectations (from evidence/tokens.resolved.json, produced by build-tokens.py).
const TOKENS = JSON.parse(readFileSync(join(EXP, "evidence", "tokens.resolved.json"), "utf8"));
const hexOf = (mode, path) => TOKENS.modes[mode][path].value;

// ---------- deadlines and process cleanup ----------
const children = new Set(), profiles = new Set();
const removeDir = (d) => { try { rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {} };
let RESULTS = null; // set by run(); the watchdog records it before exiting
const killTree = (pid) => {
  if (!pid) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore", timeout: 10000 });
  else try { process.kill(pid, "SIGKILL"); } catch {}
};
const watchdog = setTimeout(() => {
  console.error(`WATCHDOG: run exceeded ${RUN_MS} ms; killing browser processes`);
  for (const pid of children) killTree(pid);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500); // let killed processes release their profile files
  for (const d of profiles) removeDir(d);
  try { if (RESULTS) { RESULTS.error = `watchdog: run exceeded ${RUN_MS} ms`; finalize(RESULTS); } else rmSync(STAGE, { recursive: true, force: true }); } catch {}
  process.exit(3); // Playwright also kills its own browser on exit
}, RUN_MS);
// Summarise, write results.json into the staging directory, and replace <out> with it.
function finalize(results) {
  const cs = results.checks;
  results.summary = { total: cs.length, passed: cs.filter((c) => c.status === "pass").length, failed: cs.filter((c) => c.status === "fail").map((c) => c.name), engineDefault: cs.filter((c) => c.status === "engine-default").map((c) => ({ name: c.name, detail: c.detail })) };
  mkdirSync(STAGE, { recursive: true });
  writeFileSync(join(STAGE, "results.json"), JSON.stringify(results, null, 2) + "\n");
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(dirname(OUT), { recursive: true });
  renameSync(STAGE, OUT);
}
const withTimeout = (p, ms, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timeout after ${ms} ms: ${what}`)), ms); })]).finally(() => clearTimeout(t));
};
async function poll(fn, ms, what, abort = () => null) {
  const t = Date.now();
  for (;;) {
    const stop = abort();
    if (stop) throw new Error(`${what}: ${stop}`);
    try { const v = await withTimeout(Promise.resolve().then(fn), 3000, what); if (v) return v; } catch {}
    if (Date.now() - t > ms) throw new Error(`timeout after ${ms} ms: ${what}`);
    await sleep(200);
  }
}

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
const css2rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const rgbHex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return +((x + 0.05) / (y + 0.05)).toFixed(2); };

// ---------- pixel measurements ----------
// Band scans start at the first device pixel outside a fragment's (rounded) edge and walk outward 8px. Each pixel is
// classified against a palette: I inner band, O outer band, B page, M diagnostic colour, x anything else (anti-aliasing,
// neighbouring text). Samples cover the whole straight part of each edge (corners excluded: radius 6px + 1px).
const CORNER = 7;
const classify = (c, pal) => { for (const [k, col] of pal) if (dist(c, col) < 48) return k; return "x"; };
function bandScan(img, x, y, dx, dy, pal) {
  let s = "";
  for (let k = 0; k < 8; k++) { const X = x + dx * k, Y = y + dy * k; s += X < 0 || Y < 0 || X >= img.w || Y >= img.h ? "-" : classify(img.at(X, Y), pal); }
  return s;
}
function edgeScans(img, r, pal) {
  const L = Math.round(r.left), R = Math.round(r.right), T = Math.round(r.top), B = Math.round(r.bottom);
  const span = (a, b) => { const o = []; for (let v = a + CORNER; v < b - CORNER; v++) o.push(v); return o; };
  return {
    left: span(T, B).map((y) => bandScan(img, L - 1, y, -1, 0, pal)),
    right: span(T, B).map((y) => bandScan(img, R, y, 1, 0, pal)),
    top: span(L, R).map((x) => bandScan(img, x, T - 1, 0, -1, pal)),
    bottom: span(L, R).map((x) => bandScan(img, x, B, 0, 1, pal)),
  };
}
// Edges that face the surroundings: left and right of every fragment, top of the first, bottom of the last. Where two
// fragments meet (bottom of one, top of the next) the neighbouring ring overlaps; those scans are recorded only.
const facing = (i, n, side) => side === "left" || side === "right" || (side === "top" && i === 0) || (side === "bottom" && i === n - 1);
const summarise = (seqs, re) => ({ samples: seqs.length, matched: seqs.filter((s) => re.test(s)).length, patterns: Object.entries(seqs.reduce((m, s) => ((m[s] = (m[s] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 6) });

// Normal colours with the diagnostic inner colour: inner band exactly 2px against the edge, then outer band 2px.
// One anti-aliased pixel (x) is tolerated at each transition for subpixel fragment edges.
const RING_NORMAL = /^(II|xI|Ix|IIx)(OO|xO|Ox)(?!O)/;
// Forced colours: no inner band, a 2px gap of page colour (outline-offset), then the 2px outline.
const RING_FORCED = /^(BB|xB|Bx|BBx)(OO|xO|Ox)(?!O)/;
function measureBands(img, rects, pal, re) {
  const n = rects.length, fragments = [];
  let allFacingPass = true, facingSides = 0;
  rects.forEach((r, i) => {
    const scans = edgeScans(img, r, pal), sides = {};
    for (const [side, seqs] of Object.entries(scans)) {
      const sum = summarise(seqs, re), isFacing = facing(i, n, side);
      sum.facing = isFacing;
      if (isFacing) { facingSides++; sum.pass = seqs.length > 0 && sum.matched === seqs.length; if (!sum.pass) allFacingPass = false; }
      sides[side] = sum;
    }
    fragments.push({ fragment: i, rect: r, sides });
  });
  return { pass: allFacingPass && facingSides >= 4, fragments };
}
// Count pixels of a colour in each fragment rectangle grown by 6px (catches any inner shadow painted in forced colours).
function countColour(img, rects, hex, grow = 6) {
  const col = hex2rgb(hex);
  return rects.map((r) => {
    let n = 0;
    for (let y = Math.max(0, Math.floor(r.top) - grow); y < Math.min(img.h, Math.ceil(r.bottom) + grow); y++)
      for (let x = Math.max(0, Math.floor(r.left) - grow); x < Math.min(img.w, Math.ceil(r.right) + grow); x++) if (dist(img.at(x, y), col) < 80) n++;
    return n;
  });
}
// Outer band in normal colours (no diagnostic): first outer-coloured pixel at a side midpoint, for the contrast sample.
function sampleOuter(img, r, outerHex) {
  const outer = hex2rgb(outerHex), y = Math.round((r.top + r.bottom) / 2);
  for (let k = 0; k < 8; k++) { const x = Math.round(r.left) - 1 - k; if (x >= 0 && dist(img.at(x, y), outer) < 48) return rgbHex(img.at(x, y)); }
  return null;
}

// Underline in pixels: in the lower 40% of each label fragment, the row with the highest share of pixels in the label's
// computed colour. A drawn underline covers >= 80% of the label width (skip-ink gaps included); glyph rows do not. Rows
// stay inside the fragment box, so the focus ring's horizontal edges (outside the box) cannot pass as an underline.
const UNDERLINE_MIN = 0.8;
function measureUnderline(img, rects, colorCss) {
  const col = css2rgb(colorCss);
  return rects.map((r) => {
    let best = { row: null, coverage: 0 };
    for (let y = Math.floor(r.top + (r.bottom - r.top) * 0.6); y < Math.floor(r.bottom) && y < img.h; y++) {
      let n = 0, tot = 0;
      for (let x = Math.ceil(r.left); x < Math.floor(r.right); x++) { tot++; if (dist(img.at(x, y), col) < 40) n++; }
      const cov = tot ? n / tot : 0;
      if (cov > best.coverage) best = { row: y, coverage: +cov.toFixed(2) };
    }
    return { ...best, found: best.coverage >= UNDERLINE_MIN };
  });
}

// ---------- in-page probe ----------
const PROBE = `(() => {
  const props = ["color","font-family","font-size","line-height","font-weight","letter-spacing","text-decoration-line",
    "text-decoration-color","text-decoration-thickness","text-decoration-skip-ink","text-underline-offset","outline-style",
    "outline-width","outline-color","outline-offset","box-shadow","border-top-left-radius","box-decoration-break",
    "-webkit-box-decoration-break","transition-property","transition-duration","transition-timing-function","display",
    "background-color","cursor","--io-context-link-inline-weight"];
  const pick = (el) => { const cs = getComputedStyle(el); const o = {}; for (const p of props) o[p] = cs.getPropertyValue(p).trim(); return o; };
  const parse = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
  const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126*l[0]+0.7152*l[1]+0.0722*l[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return +((x + .05) / (y + .05)).toFixed(2); };
  const bg = parse(getComputedStyle(document.body).backgroundColor);
  const sys = {};
  for (const k of ["LinkText", "Canvas", "CanvasText"]) { const s = document.createElement("span"); s.style.color = k; document.body.append(s); sys[k] = getComputedStyle(s).color; s.remove(); }
  // Declared (not computed) PAGE value through the CSSOM; file:// stylesheets may be opaque to the page in some engines.
  let pageDeclared;
  try {
    pageDeclared = null;
    for (const sh of document.styleSheets) for (const r of sh.cssRules) if (r.selectorText === ':root, [data-surface="page"]') pageDeclared = r.style.getPropertyValue("--io-context-link-inline-weight").trim();
  } catch (e) { pageDeclared = "unreadable: " + e.name; }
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
    bodyBg: getComputedStyle(document.body).backgroundColor, systemColors: sys, pageDeclared,
    diagnosticInner: document.documentElement.style.getPropertyValue("--io-color-focus-inner") || null,
    fonts: { sofiaSansAvailable: sofiaAvailable, fontsApiCheck: document.fonts.check('16px "Sofia Sans"') },
    destinationTop: Math.round(document.getElementById("usloviya").getBoundingClientRect().top), links,
  });
})()`;

// ---------- drivers ----------
async function wsConnect(url) {
  const ws = new WebSocket(url);
  try { await withTimeout(new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("websocket error " + url)); }), CMD_MS, "websocket open"); }
  catch (e) { try { ws.close(); } catch {} throw e; }
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); (m.error ? rej(new Error(JSON.stringify(m.error) + " " + (m.message ?? ""))) : res(m.result)); }
    else listeners.forEach((l) => l(m));
  };
  ws.onclose = () => { for (const { rej } of pending.values()) rej(new Error("socket closed")); pending.clear(); };
  const send = (method, params = {}, extra = {}) => {
    const i = ++id;
    return withTimeout(new Promise((res, rej) => { pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, ...extra })); }), CMD_MS, method).finally(() => pending.delete(i));
  };
  const waitEvent = (pred, ms, what) => {
    let l;
    return withTimeout(new Promise((r) => { l = (m) => { if (pred(m)) r(m); }; listeners.push(l); }), ms, what).finally(() => listeners.splice(listeners.indexOf(l), 1));
  };
  return { ws, listeners, send, waitEvent, close: () => { try { ws.close(); } catch {} } };
}
// Launch a browser process and register it for the watchdog before anything can stall; on setup failure, kill it.
function launchProcess(exe, argv, prefix, pipe = false) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  profiles.add(dir);
  const proc = spawn(exe, argv(dir), { stdio: pipe ? ["ignore", "pipe", "pipe"] : "ignore" });
  children.add(proc.pid);
  // A missing executable or a browser that exits during startup fails the launch at once instead of waiting for a deadline.
  let failure = null;
  proc.on("error", (e) => { failure = "spawn failed: " + e.message; });
  proc.on("exit", (code, sig) => { failure ??= `browser exited during the run (code ${code}, signal ${sig})`; });
  let log = "";
  if (pipe) { proc.stdout.on("data", (d) => { log += d; }); proc.stderr.on("data", (d) => { log += d; }); }
  const cleanup = async () => { killTree(proc.pid); children.delete(proc.pid); await sleep(500); removeDir(dir); if (!existsSync(dir)) profiles.delete(dir); };
  return { dir, proc, log: () => log, failure: () => failure, cleanup };
}

async function chromium({ forcedColors = false } = {}) {
  // Port 0: Chrome picks a free port and writes it to <profile>/DevToolsActivePort (no fixed ports, parallel-safe).
  const p = launchProcess(CHROME, (dir) => ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run",
    "--no-default-browser-check", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${W},${H}`, "about:blank"], "io-link-chrome-");
  let c;
  try {
    const port = await poll(() => { const f = join(p.dir, "DevToolsActivePort"); const v = existsSync(f) && readFileSync(f, "utf8").split("\n")[0].trim(); return /^\d+$/.test(v || "") && v; }, STARTUP_MS, "Chrome DevToolsActivePort", p.failure);
    const version = await poll(async () => (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(2000) })).json(), STARTUP_MS, "Chrome /json/version", p.failure);
    const target = await poll(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) })).json()).find((t) => t.type === "page"), STARTUP_MS, "Chrome page target", p.failure);
    c = await wsConnect(target.webSocketDebuggerUrl);
    for (const d of ["Page", "Runtime", "DOM", "CSS", "Accessibility"]) await c.send(`${d}.enable`);
    // Forced colors: CDP media emulation for this target; it persists across navigations.
    if (forcedColors) await c.send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
    let mouse = { x: 0, y: 0 };
    const api = {
      name: "chromium", tabsToLinks: true, version: version.Browser, ua: version["User-Agent"],
      forcedColorsConfig: forcedColors ? "CDP Emulation.setEmulatedMedia forced-colors=active (Chromium's built-in forced-colors palette; not Windows Contrast Themes)" : null,
      async viewport(w, h) { await c.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }); },
      async goto(url) { const loaded = c.waitEvent((m) => m.method === "Page.loadEventFired", CMD_MS, "Page.loadEventFired"); await c.send("Page.navigate", { url }); await loaded; await sleep(150); },
      async eval(expr) { const r = await c.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; },
      async key(name, shift = false) {
        const K = { Tab: [9, "Tab", "Tab", ""], Enter: [13, "Enter", "Enter", "\r"], Space: [32, " ", "Space", " "] }[name];
        const base = { key: K[1], code: K[2], windowsVirtualKeyCode: K[0], nativeVirtualKeyCode: K[0], modifiers: shift ? 8 : 0 };
        if (shift) await c.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16, modifiers: 8 });
        await c.send("Input.dispatchKeyEvent", { type: K[3] ? "keyDown" : "rawKeyDown", text: K[3] || undefined, ...base });
        await c.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
        if (shift) await c.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16 });
      },
      async move(x, y, pressed = false) { mouse = { x, y }; await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: pressed ? "left" : "none", buttons: pressed ? 1 : 0 }); },
      async down() { await c.send("Input.dispatchMouseEvent", { type: "mousePressed", ...mouse, button: "left", buttons: 1, clickCount: 1 }); },
      async up() { await c.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...mouse, button: "left", buttons: 0, clickCount: 1 }); },
      async shot() { return Buffer.from((await c.send("Page.captureScreenshot", { format: "png" })).data, "base64"); },
      async axNames(ids) {
        const { root } = await c.send("DOM.getDocument", { depth: 0 }), out = {};
        for (const id of ids) {
          const { nodeId } = await c.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#" + id });
          const { nodes } = await c.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
          out[id] = { role: nodes[0].role?.value, name: nodes[0].name?.value, focusable: nodes[0].properties?.find((q) => q.name === "focusable")?.value?.value };
        }
        return out;
      },
      async platformFonts(selectors) {
        const { root } = await c.send("DOM.getDocument", { depth: 0 }), out = {};
        for (const s of selectors) { const { nodeId } = await c.send("DOM.querySelector", { nodeId: root.nodeId, selector: s }); out[s] = (await c.send("CSS.getPlatformFontsForNode", { nodeId })).fonts; }
        return out;
      },
      async close() { try { await withTimeout(c.send("Browser.close"), 3000, "Browser.close"); } catch {} c.close(); await p.cleanup(); },
    };
    return api;
  } catch (e) { c?.close(); await p.cleanup(); throw e; }
}

async function firefox({ forcedColors = false } = {}) {
  // Port 0: Firefox picks a free port and prints the WebDriver BiDi address on stderr.
  const p = launchProcess(FIREFOX, (dir) => {
    // Harness only: a headless window never has OS focus; test mode lets document.hasFocus() and :focus behave as focused.
    // Forced colors: Firefox's own high-contrast override ("Override the colors specified by the page: Always"), which is
    // what makes (forced-colors: active) match in Firefox; it uses the browser's colour prefs, not a Windows theme.
    writeFileSync(join(dir, "user.js"), 'user_pref("focusmanager.testmode", true);\n' + (forcedColors ? 'user_pref("browser.display.document_color_use", 2);\n' : ""));
    return ["--headless", "--remote-debugging-port", "0", "--profile", dir, "--no-remote", "--width", String(W), "--height", String(H), "about:blank"];
  }, "io-link-ff-", true);
  let c;
  try {
    const wsUrl = await poll(() => (p.log().match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/) || [])[1], STARTUP_MS, "Firefox BiDi address", p.failure);
    c = await wsConnect(wsUrl.replace(/\/$/, "") + "/session");
    const sess = await c.send("session.new", { capabilities: {} });
    // A new foreground tab: the initial about:blank tab of a headless window never gets document focus.
    const ctx = (await c.send("browsingContext.create", { type: "tab", background: false })).context;
    const act = (actions) => c.send("input.performActions", { context: ctx, actions });
    const api = {
      name: "firefox", tabsToLinks: true, version: `${sess.capabilities.browserName} ${sess.capabilities.browserVersion}`, ua: sess.capabilities.userAgent,
      forcedColorsConfig: forcedColors ? 'profile pref browser.display.document_color_use=2 (Firefox colour override "Always"; default browser.display foreground/background/anchor colours; not Windows Contrast Themes)' : null,
      async viewport(w, h) { await c.send("browsingContext.setViewport", { context: ctx, viewport: { width: w, height: h }, devicePixelRatio: 1 }); },
      // activate: a headless window is not focused by default, so :focus/:focus-visible would never match.
      async goto(url) { await c.send("browsingContext.navigate", { context: ctx, url, wait: "complete" }); await c.send("browsingContext.activate", { context: ctx }); await sleep(150); },
      async eval(expr) { const r = await c.send("script.evaluate", { expression: expr, target: { context: ctx }, awaitPromise: true, resultOwnership: "none" }); if (r.type === "exception") throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; },
      async key(name, shift = false) {
        const v = { Tab: "\uE004", Enter: "\uE007", Space: " " }[name];
        const seq = [...(shift ? [{ type: "keyDown", value: "\uE008" }] : []), { type: "keyDown", value: v }, { type: "keyUp", value: v }, ...(shift ? [{ type: "keyUp", value: "\uE008" }] : [])];
        await act([{ type: "key", id: "kb", actions: seq }]);
      },
      async move(x, y) { await act([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerMove", x: Math.round(x), y: Math.round(y) }] }]); },
      async down() { await act([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerDown", button: 0 }] }]); },
      async up() { await act([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerUp", button: 0 }] }]); },
      async shot() { return Buffer.from((await c.send("browsingContext.captureScreenshot", { context: ctx, origin: "viewport" })).data, "base64"); },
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
      async close() { try { await withTimeout(c.send("browser.close", {}), 3000, "browser.close"); } catch {} c.close(); await p.cleanup(); },
    };
    return api;
  } catch (e) { c?.close(); await p.cleanup(); throw e; }
}

// WebKit: Playwright's WebKit build (approved validation-only tooling in experiments/001-native-link/tooling).
async function webkit({ forcedColors = false } = {}) {
  const { createRequire } = await import("node:module");
  const req = createRequire(join(EXP, "tooling", "package.json"));
  const { webkit: wk } = req("playwright");
  const browser = await wk.launch({ headless: true, timeout: STARTUP_MS });
  const T = (p, what) => withTimeout(p, CMD_MS, what);
  try {
    // Forced colors: Playwright's context option, which WebKit honours (emulated media plus WebKit's forced-colors rendering).
    const context = await T(browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: false, ...(forcedColors ? { forcedColors: "active" } : {}) }), "newContext");
    const page = await T(context.newPage(), "newPage");
    page.setDefaultTimeout(CMD_MS); page.setDefaultNavigationTimeout(CMD_MS);
    const pwVersion = req("playwright/package.json").version;
    const api = {
      name: "webkit", tabsToLinks: false, version: `WebKit ${browser.version()} (Playwright ${pwVersion})`, ua: await T(page.evaluate(() => navigator.userAgent), "ua"),
      forcedColorsConfig: forcedColors ? 'Playwright browser.newContext({ forcedColors: "active" }) (WebKit emulation; not Windows Contrast Themes)' : null,
      async viewport(w, h) { await T(page.setViewportSize({ width: w, height: h }), "setViewportSize"); },
      async goto(url) { await page.goto(url, { waitUntil: "load" }); await sleep(150); },
      async eval(expr) { return T(page.evaluate(expr), "evaluate"); },
      async key(name, shift = false) { await T(page.keyboard.press((shift ? "Shift+" : "") + name), "key " + name); },
      async move(x, y) { await T(page.mouse.move(x, y), "mouse.move"); },
      async down() { await T(page.mouse.down(), "mouse.down"); },
      async up() { await T(page.mouse.up(), "mouse.up"); },
      async shot() { return page.screenshot(); },
      async axNames(ids) {
        const out = {};
        for (const id of ids) {
          const name = await T(page.evaluate((i) => document.getElementById(i).textContent, id), "textContent");
          const loc = page.getByRole("link", { name, exact: true });
          const matchedIds = await T(loc.evaluateAll((els) => els.map((e) => e.id)), "getByRole");
          out[id] = { queriedRole: "link", queriedName: name, matchedIds, matched: matchedIds.includes(id), method: "Playwright getByRole (injected ARIA computation)" };
        }
        return out;
      },
      platformFonts: null,
      async close() { try { await withTimeout(browser.close(), 5000, "browser.close"); } catch {} },
    };
    return api;
  } catch (e) { try { await withTimeout(browser.close(), 5000, "browser.close"); } catch {} throw e; }
}

// ---------- scenario ----------
const checks = [], observations = [];
const check = (name, ok, detail) => { checks.push({ name, pass: !!ok, status: ok ? "pass" : "fail", detail }); };
// A behaviour the engine decides by its own default, which the fixture's native <a href> cannot change (WebKit tabsToLinks).
const engineDefault = (name, detail) => { checks.push({ name, pass: null, status: "engine-default", detail }); };
// Recorded facts that are not pass/fail evidence (not counted).
const observe = (name, detail) => { observations.push({ name, detail }); };

// The literal ADR-0041 declaration in the exact tokens.css this run serves (the computed value cannot tell `initial` from an
// unresolved var(): both are the guaranteed-invalid value, and the label then falls back to `inherit` either way).
function pageInitialInSource() {
  const css = readFileSync(join(FIXTURE_DIR, "tokens.css"), "utf8");
  const block = css.match(/:root, \[data-surface="page"\] \{([^}]*)\}/);
  const decl = block && block[1].match(/--io-context-link-inline-weight:\s*([^;]*);/);
  return { block: !!block, value: decl ? decl[1].trim() : null };
}

async function run() {
  if (!["chromium", "firefox", "webkit"].includes(BROWSER)) { console.error("usage: validate.mjs chromium|firefox|webkit [--out <dir>] [--fixture <dir>]"); process.exit(2); }
  rmSync(STAGE, { recursive: true, force: true });
  mkdirSync(STAGE, { recursive: true });
  const t0 = Date.now();
  const launch = { chromium, firefox, webkit }[BROWSER];
  const results = RESULTS = {
    browser: BROWSER, fixture: FIXTURE, date: new Date().toISOString(), modes: {}, forcedColors: {}, checks, observations,
    harness: { startupTimeoutMs: STARTUP_MS, commandTimeoutMs: CMD_MS, runDeadlineMs: RUN_MS, ports: "dynamic (0)", diagnosticInner: DIAG,
      out: relative(process.cwd(), OUT) || ".", tokenSource: TOKENS.source.legacy_revision ?? null },
  };
  const ids = ["link-body-md", "link-body-md-strong", "link-wrapped"];
  const center = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
  let b;
  try {
    // Token evidence must come from the pinned legacy revision.
    check("token evidence built from the pinned legacy revision", TOKENS.source.legacy_revision === LEGACY_REV, TOKENS.source.legacy_revision ?? "not recorded");
    const src = pageInitialInSource();
    check("PAGE declares --io-context-link-inline-weight: initial (literal, served tokens.css)", src.block && src.value === "initial", src);

    b = await launch();
    Object.assign(results, { browser: b.name, version: b.version, userAgent: b.ua });
    const probe = async () => JSON.parse(await b.eval(PROBE));
    const save = async (name) => { const png = await b.shot(); writeFileSync(join(STAGE, name + ".png"), png); return decodePng(png); };
    const diag = (on) => b.eval(`(document.documentElement.style.${on ? `setProperty("--io-color-focus-inner", "${DIAG}")` : `removeProperty("--io-color-focus-inner")`}, true)`);
    // Keyboard focus: Tab where the engine tabs to links; otherwise scripted focus (still matches :focus-visible in WebKit).
    const reach = async (id, tabs) => {
      if (b.tabsToLinks) for (let i = 0; i < tabs; i++) await b.key("Tab");
      else await b.eval(`document.getElementById(${JSON.stringify(id)}).focus()`);
      await sleep(150);
    };
    // Underline: computed on the label only (none on the container) and drawn under every label fragment in its own colour.
    const underline = (state, mode, snap, img, id = "link-body-md") => {
      const l = snap.links[id], px = measureUnderline(img, l.labelRects, l.label.color);
      check(`${mode}: ${state}: underline on label (computed), none on container`, l.label["text-decoration-line"] === "underline" && l.container["text-decoration-line"] === "none", [l.label["text-decoration-line"], l.container["text-decoration-line"]]);
      check(`${mode}: ${state}: underline drawn under the label (pixels, >= ${UNDERLINE_MIN * 100}% of a row)`, px.every((u) => u.found), px);
      return px;
    };

    for (const mode of ["light", "dark"]) {
      const url = `${FIXTURE}?mode=${mode}`, m = (results.modes[mode] = {});
      const exp = { def: hexOf(mode, "color.text.link.default"), hov: hexOf(mode, "color.text.link.hover"), outer: hexOf(mode, "color.focus.outer"), inner: hexOf(mode, "color.focus.inner"), bg: hexOf(mode, "color.bg.default") };
      const rgb = (h) => `rgb(${hex2rgb(h).join(", ")})`;
      // Exact computed ring: one outer (not inset) shadow of exactly 2px spread in the given colour, plus the 2px outline.
      const ring = (l, innerHex = exp.inner) => l.container["outline-style"] === "solid" && l.container["outline-width"] === "2px" && l.container["outline-offset"] === "2px"
        && l.container["outline-color"] === rgb(exp.outer) && l.container["box-shadow"] === `${rgb(innerHex)} 0px 0px 0px 2px`;
      const ringDetail = (l) => [l.container["outline-style"], l.container["outline-width"], l.container["outline-offset"], l.container["outline-color"], l.container["box-shadow"]];
      const pal = [["M", hex2rgb(DIAG)], ["O", hex2rgb(exp.outer)], ["B", hex2rgb(exp.bg)]];
      const bands = (img, rects) => measureBands(img, rects, pal.map(([k, c]) => [k === "M" ? "I" : k, c]), RING_NORMAL);
      const bandSeqs = (r) => r.fragments.map((f) => Object.fromEntries(Object.entries(f.sides).map(([k, v]) => [k, `${v.matched}/${v.samples}${v.facing ? "" : " (meeting edge, recorded)"} ${v.patterns.map(([s, n]) => `${s}x${n}`).join(" ")}`])));
      await b.viewport(W, H); await b.goto(url); await b.move(5, 5);

      // default
      m.default = await probe();
      let img = await save(`${mode}-default`);
      const L = m.default.links["link-body-md"];
      check(`${mode}: data-mode applied`, m.default.mode === mode && m.default.colorScheme === mode, m.default.colorScheme);
      check(`${mode}: default colour = context/link/default ${exp.def}`, L.label.color === rgb(exp.def), L.label.color);
      m.default.underlinePixels = underline("default", mode, m.default, img);
      check(`${mode}: Body/M link inherits weight 400`, L.label["font-weight"] === "400" && L.paragraph["font-weight"] === "400", L.label["font-weight"]);
      const S = m.default.links["link-body-md-strong"];
      check(`${mode}: Body/M Strong link inherits weight 600`, S.label["font-weight"] === "600" && S.paragraph["font-weight"] === "600", S.label["font-weight"]);
      const follow = JSON.parse(await b.eval(`(() => { const p = document.getElementById("p-body-md"), l = p.querySelector(".io-link__label"), o = {}; for (const w of ["300", "700", "900"]) { p.style.fontWeight = w; o[w] = getComputedStyle(l).fontWeight; } p.style.removeProperty("font-weight"); return JSON.stringify(o); })()`));
      check(`${mode}: label weight follows its paragraph (300/700/900)`, Object.entries(follow).every(([k, v]) => k === v), follow);
      if (/^unreadable/.test(m.default.pageDeclared ?? "")) observe(`${mode}: PAGE declaration through the CSSOM`, m.default.pageDeclared);
      else check(`${mode}: PAGE declares initial (CSSOM, as loaded)`, m.default.pageDeclared === "initial", m.default.pageDeclared);
      observe(`${mode}: computed --io-context-link-inline-weight on the label`, JSON.stringify(L.label["--io-context-link-inline-weight"]));
      check(`${mode}: Body/M size/line-height 16px/24px`, L.label["font-size"] === "16px" && L.label["line-height"] === "24px", [L.label["font-size"], L.label["line-height"]]);
      check(`${mode}: font-family token`, /Sofia Sans/.test(L.label["font-family"]), L.label["font-family"]);
      check(`${mode}: transition = color 120ms cubic-bezier(0.2, 0, 0, 1)`, L.container["transition-property"] === "color" && L.container["transition-duration"] === "0.12s" && /cubic-bezier\(0\.2, 0, 0, 1\)/.test(L.container["transition-timing-function"]), [L.container["transition-property"], L.container["transition-duration"], L.container["transition-timing-function"]]);
      check(`${mode}: radius/inline 6px, box-decoration-break clone`, L.container["border-top-left-radius"] === "6px" && (L.container["box-decoration-break"] === "clone" || L.container["-webkit-box-decoration-break"] === "clone"), [L.container["border-top-left-radius"], L.container["box-decoration-break"], L.container["-webkit-box-decoration-break"]]);
      check(`${mode}: no background, no outline at rest`, L.container["background-color"] === "rgba(0, 0, 0, 0)" && L.container["outline-style"] === "none", [L.container["background-color"], L.container["outline-style"]]);
      check(`${mode}: same-tab target and same-document href`, Object.values(m.default.links).every((l) => l.attrs.target === "_self" && l.attrs.href === "#usloviya" && l.attrs.appearance === "inline"), null);
      check(`${mode}: text contrast >= 4.5:1 (default)`, L.contrast.textOnBg >= 4.5, L.contrast);

      // hover
      await b.move(...center(L.rects[0])); await sleep(400);
      m.hover = await probe(); img = await save(`${mode}-hover`);
      const Lh = m.hover.links["link-body-md"];
      check(`${mode}: hover colour = context/link/hover ${exp.hov}`, Lh.matches.hover && Lh.label.color === rgb(exp.hov), [Lh.matches.hover, Lh.label.color, m.hover.hoverMedia]);
      m.hover.underlinePixels = underline("hover", mode, m.hover, img);
      check(`${mode}: text contrast >= 4.5:1 (hover)`, Lh.contrast.textOnBg >= 4.5, Lh.contrast);

      // pressed while hovered
      await b.down(); await sleep(400);
      m.pressed = await probe(); img = await save(`${mode}-pressed`);
      const Lp = m.pressed.links["link-body-md"];
      check(`${mode}: pressed colour = context/link/hover`, Lp.matches.active && Lp.label.color === rgb(exp.hov), [Lp.matches.active, Lp.matches.hover, Lp.label.color]);
      check(`${mode}: pressed does not move the link`, JSON.stringify(Lp.rects) === JSON.stringify(L.rects), null);
      m.pressed.underlinePixels = underline("pressed", mode, m.pressed, img);

      // pressed without hover: keep the button down and move the pointer off the link, so only :active can set the colour
      await b.move(5, 5, true); await sleep(400);
      m.activeNoHover = await probe(); img = await save(`${mode}-pressed-no-hover`);
      const La = m.activeNoHover.links["link-body-md"];
      check(`${mode}: pressed without hover: :active matches, :hover does not`, La.matches.active && !La.matches.hover, La.matches);
      check(`${mode}: pressed without hover: colour = context/link/hover (from :active alone)`, La.matches.active && !La.matches.hover && La.label.color === rgb(exp.hov), [La.matches, La.label.color]);
      m.activeNoHover.underlinePixels = underline("pressed without hover", mode, m.activeNoHover, img);
      await b.up(); await sleep(200);
      check(`${mode}: releasing off the link does not follow it`, (await probe()).hash === "", null);

      // keyboard focus, single line
      await b.goto(url); await b.move(5, 5);
      if (!b.tabsToLinks) {
        await b.key("Tab"); await sleep(150);
        engineDefault(`${mode}: Tab reaches the first link (WebKit tabsToLinks is off by default, as in Safari)`, { activeAfterTab: (await probe()).active });
        await b.goto(url); await b.move(5, 5);
      }
      await reach("link-body-md", 1);
      m.focus = await probe(); img = await save(`${mode}-focus`);
      const Lf = m.focus.links["link-body-md"];
      check(b.tabsToLinks ? `${mode}: Tab reaches the first link with :focus-visible` : `${mode}: scripted focus on the first link matches :focus-visible`, m.focus.active === "link-body-md" && Lf.matches.focusVisible, m.focus.active);
      check(`${mode}: focus ring computed: outline 2px solid outer at 2px + exactly one outer 0 0 0 2px inner shadow (no inset)`, ring(Lf), ringDetail(Lf));
      check(`${mode}: focus keeps default colour`, Lf.label.color === rgb(exp.def), Lf.label.color);
      m.focus.underlinePixels = underline("focus", mode, m.focus, img);
      const outerPx = sampleOuter(img, Lf.rects[0], exp.outer);
      m.focus.outerSample = outerPx && { outerPixel: outerPx, vsInner: ratio(hex2rgb(outerPx), hex2rgb(exp.inner)), vsBg: ratio(hex2rgb(outerPx), hex2rgb(exp.bg)) };
      check(`${mode}: focus outer band contrast >= 3:1 vs inner band and page (sampled pixel)`, m.focus.outerSample && m.focus.outerSample.vsInner >= 3 && m.focus.outerSample.vsBg >= 3, m.focus.outerSample);
      check(`${mode}: focused link visible and unobscured`, Lf.inViewport && Lf.unobscured, null);
      await diag(true); await sleep(100);
      const LfD = (await probe()).links["link-body-md"];
      check(`${mode}: diagnostic inner colour reaches the computed shadow`, ring(LfD, DIAG), ringDetail(LfD));
      img = await save(`${mode}-focus-diagnostic`);
      m.focus.bands = bands(img, LfD.rects);
      check(`${mode}: focus bands in pixels, single line: 2px inner then 2px outer along every edge`, m.focus.bands.pass, bandSeqs(m.focus.bands));
      await diag(false);

      // keyboard focus, wrapped
      await reach("link-wrapped", 2);
      m.focusWrapped = await probe(); img = await save(`${mode}-focus-wrapped`);
      const Lw = m.focusWrapped.links["link-wrapped"];
      check(b.tabsToLinks ? `${mode}: Tab order reaches the wrapped link` : `${mode}: scripted focus reaches the wrapped link`, m.focusWrapped.active === "link-wrapped", m.focusWrapped.active);
      check(`${mode}: wrapped link spans >= 2 lines`, Lw.lineCount >= 2, Lw.lineCount);
      check(`${mode}: wrapped focus ring computed (no inset)`, ring(Lw), ringDetail(Lw));
      m.focusWrapped.underlinePixels = underline("wrapped focus", mode, m.focusWrapped, img, "link-wrapped");
      await diag(true); await sleep(100);
      img = await save(`${mode}-focus-wrapped-diagnostic`);
      m.focusWrapped.bands = bands(img, Lw.rects);
      check(`${mode}: focus bands in pixels, every wrapped fragment: closed 2px inner band at both fragment ends, 2px outer on facing edges`, m.focusWrapped.bands.pass, bandSeqs(m.focusWrapped.bands));
      await diag(false);

      // focus + hover keeps the ring (S2)
      await b.move(...center(Lw.rects[0])); await sleep(400);
      m.focusHover = await probe(); img = await save(`${mode}-focus-hover-wrapped`);
      const Lfh = m.focusHover.links["link-wrapped"];
      check(`${mode}: focused + hovered keeps ring and takes hover colour`, ring(Lfh) && Lfh.label.color === rgb(exp.hov), [...ringDetail(Lfh), Lfh.label.color]);
      m.focusHover.underlinePixels = underline("focused + hovered", mode, m.focusHover, img, "link-wrapped");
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
      m.reflow320 = await probe(); await save(`${mode}-reflow-320-focus-wrapped`);
      const v = m.reflow320.viewport;
      check(`${mode}: reflow at 320px without horizontal scroll`, v.w === 320 && v.scrollWidth <= v.clientWidth, v);
      await diag(true); await sleep(100);
      img = await save(`${mode}-reflow-320-focus-wrapped-diagnostic`);
      m.reflow320.bands = bands(img, m.reflow320.links["link-wrapped"].rects);
      check(`${mode}: focus bands in pixels at 320px, every wrapped fragment`, m.reflow320.bands.pass, bandSeqs(m.reflow320.bands));
      await diag(false);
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
      observe(`${mode}: Sofia Sans availability (width probe) and platform fonts`, { sofiaSansAvailable: m.default.fonts.sofiaSansAvailable, fontsApiCheck: m.default.fonts.fontsApiCheck, platformFonts: m.platformFonts ?? "n/a" });
    }
    await b.close(); b = null;

    // ---------- forced colors: a separate browser instance per engine (see forcedColorsConfig) ----------
    b = await launch({ forcedColors: true });
    results.forcedColorsConfig = b.forcedColorsConfig;
    const probe2 = async () => JSON.parse(await b.eval(PROBE));
    const save2 = async (name) => { const png = await b.shot(); writeFileSync(join(STAGE, name + ".png"), png); return decodePng(png); };
    const reach2 = async (id, tabs) => {
      if (b.tabsToLinks) for (let i = 0; i < tabs; i++) await b.key("Tab");
      else await b.eval(`document.getElementById(${JSON.stringify(id)}).focus()`);
      await sleep(150);
    };
    for (const mode of ["light", "dark"]) {
      const url = `${FIXTURE}?mode=${mode}`, f = (results.forcedColors[mode] = {});
      await b.viewport(W, H); await b.goto(url); await b.move(5, 5);
      // Diagnostic inner colour on: any inner shadow the engine still paints shows up as magenta.
      await b.eval(`(document.documentElement.style.setProperty("--io-color-focus-inner", "${DIAG}"), true)`);
      for (const [key, id, tabs] of [["single", "link-body-md", 1], ["wrapped", "link-wrapped", 2]]) {
        await reach2(id, tabs);
        const snap = (f[key] = await probe2());
        const img = await save2(`${mode}-forced-colors-focus${key === "wrapped" ? "-wrapped" : ""}`);
        const l = snap.links[id], st = `forced colors, ${key}`;
        check(`${mode}: ${st}: (forced-colors: active) matches`, snap.forcedColors, snap.forcedColors);
        check(`${mode}: ${st}: link has :focus-visible`, snap.active === id && l.matches.focusVisible, [snap.active, l.matches.focusVisible]);
        check(`${mode}: ${st}: label colour = LinkText`, l.label.color === snap.systemColors.LinkText, [l.label.color, snap.systemColors.LinkText]);
        check(`${mode}: ${st}: underline on label (computed)`, l.label["text-decoration-line"] === "underline" && l.container["text-decoration-line"] === "none", [l.label["text-decoration-line"], l.container["text-decoration-line"]]);
        const ul = measureUnderline(img, l.labelRects, l.label.color);
        check(`${mode}: ${st}: underline drawn under the label in LinkText (pixels)`, ul.every((u) => u.found), ul);
        check(`${mode}: ${st}: outline 2px solid at 2px (computed)`, l.container["outline-style"] === "solid" && l.container["outline-width"] === "2px" && l.container["outline-offset"] === "2px", [l.container["outline-style"], l.container["outline-width"], l.container["outline-offset"], l.container["outline-color"]]);
        check(`${mode}: ${st}: inner shadow removed (computed box-shadow none)`, l.container["box-shadow"] === "none", l.container["box-shadow"]);
        const magenta = countColour(img, l.rects, DIAG);
        check(`${mode}: ${st}: no inner band painted (0 diagnostic pixels around every fragment)`, magenta.every((n) => n === 0), magenta);
        const outline = css2rgb(l.container["outline-color"]), canvas = css2rgb(snap.bodyBg);
        const fb = measureBands(img, l.rects, [["M", hex2rgb(DIAG)], ["O", outline], ["B", canvas]], RING_FORCED);
        snap.bands = fb;
        check(`${mode}: ${st}: outline painted: page gap 2px then 2px outline on every facing edge (pixels)`, fb.pass, fb.fragments.map((fr) => Object.fromEntries(Object.entries(fr.sides).map(([k, v]) => [k, `${v.matched}/${v.samples}${v.facing ? "" : " (meeting edge, recorded)"} ${v.patterns.map(([s, n]) => `${s}x${n}`).join(" ")}`]))));
        check(`${mode}: ${st}: outline contrast >= 3:1 against the page (forced palette)`, ratio(outline, canvas) >= 3, { outline: l.container["outline-color"], page: snap.bodyBg, ratio: ratio(outline, canvas) });
      }
    }
    await b.close(); b = null;
  } catch (e) {
    results.error = String(e?.stack || e);
    throw e;
  } finally {
    if (b) await b.close();
    results.durationMs = Date.now() - t0;
    finalize(results);
  }
  console.log(`${results.browser} ${results.version}: ${results.summary.passed}/${results.summary.total - results.summary.engineDefault.length} checks passed, ${results.summary.engineDefault.length} engine-default, in ${results.durationMs} ms -> ${relative(process.cwd(), OUT)}`);
  for (const c of checks) if (c.status === "engine-default") console.log("  ENGINE-DEFAULT", c.name, JSON.stringify(c.detail));
  for (const c of checks) if (c.status === "fail") console.log("  FAIL", c.name, JSON.stringify(c.detail)?.slice(0, 600));
  clearTimeout(watchdog);
  for (const d of profiles) removeDir(d);
  process.exit(results.summary.failed.length ? 1 : 0);
}
run().catch((e) => { console.error("HARNESS ERROR", e?.stack || e); clearTimeout(watchdog); for (const pid of children) killTree(pid); for (const d of profiles) removeDir(d); process.exit(2); });
