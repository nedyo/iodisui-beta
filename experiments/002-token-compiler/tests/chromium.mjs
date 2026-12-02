// Bounded Chromium probes for the Audit 007 reduced fixture. Test harness, not candidate code. No dependencies.
// System Chrome over CDP (pattern from experiments/001-native-link/scripts/validate.mjs). Expected values come from
// expected/expected.json (scripts/expected.py, resolved from the pinned legacy snapshot), never from the build output.
//
// Usage: node experiments/002-token-compiler/tests/chromium.mjs [--css <tokens.css>] [--out <results.json>] [--chrome <exe>]
// Runs every check against the CSS as built and with its top-level rules in reverse order.
// Exit: 0 all checks pass, 1 a check failed, 2 harness error, 3 run deadline exceeded.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const opt = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const CSS = resolve(opt("--css", join(EXP, "generated", "tokens.css")));
const OUT = resolve(opt("--out", join(EXP, "evidence", "chromium.json")));
const CHROME = opt("--chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe");
const STARTUP_MS = 30000, CMD_MS = 15000, RUN_MS = 300000;
const E = JSON.parse(readFileSync(join(EXP, "expected", "expected.json"), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- bounded browser process ----------
let proc, profile;
const killTree = (pid) => pid && (process.platform === "win32" ? spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore", timeout: 10000 }) : process.kill(pid, "SIGKILL"));
const cleanup = () => { killTree(proc?.pid); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 800); if (profile) rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); };
const watchdog = setTimeout(() => { console.error(`WATCHDOG: run exceeded ${RUN_MS} ms`); cleanup(); process.exit(3); }, RUN_MS);
const withTimeout = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timeout ${ms} ms: ${what}`)), ms); })]).finally(() => clearTimeout(t)); };
async function poll(fn, what) {
  const t0 = Date.now();
  for (;;) { try { const v = await fn(); if (v) return v; } catch {} if (Date.now() - t0 > STARTUP_MS) throw new Error(`timeout: ${what}`); await sleep(200); }
}
async function chrome() {
  profile = mkdtempSync(join(tmpdir(), "io-sd-chrome-"));
  proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1280,800", "about:blank"], { stdio: "ignore" });
  const port = await poll(() => { const f = join(profile, "DevToolsActivePort"); return existsSync(f) && /^\d+$/.test(readFileSync(f, "utf8").split("\n")[0].trim()) && readFileSync(f, "utf8").split("\n")[0].trim(); }, "DevToolsActivePort");
  const version = await poll(async () => (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(2000) })).json(), "/json/version");
  const target = await poll(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) })).json()).find((t) => t.type === "page"), "page target");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await withTimeout(new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("websocket")); }), CMD_MS, "websocket");
  let id = 0; const pending = new Map(), events = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } else events.forEach((f) => f(m)); };
  const send = (method, params = {}) => { const i = ++id; return withTimeout(new Promise((res, rej) => { pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); }), CMD_MS, method); };
  await send("Page.enable"); await send("Runtime.enable");
  return {
    version: version.Browser, send,
    async goto(url) { let f; const loaded = withTimeout(new Promise((r) => events.push((f = (m) => m.method === "Page.loadEventFired" && r()))), CMD_MS, "load"); await send("Page.navigate", { url }); await loaded; events.splice(events.indexOf(f), 1); },
    async eval(expr) { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; },
    async viewport(width, fontSize = 16) { await send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false }); await send("Page.setFontSizes", { fontSizes: { standard: fontSize, fixed: 13 } }); },
    async scheme(s) { await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: s }] }); },
    close: () => { try { ws.close(); } catch {} },
  };
}

// ---------- in-page helpers ----------
// Typed probes: an element whose property reads var(--x) is compared with one that holds the expected literal, so any
// semantically equivalent serialization passes when the computed values match.
const TYPED = (n) => n.includes("shadow-raised") ? "box-shadow" : n.includes("-color-") || n.includes("context-link-default") ? "color"
  : n.includes("font-family") ? "font-family" : n.includes("letter-spacing") ? "letter-spacing" : n.includes("weight") ? "font-weight" : n.includes("grid-columns") ? "order" : "width";
const PAGE_JS = `(() => {
  const html = document.documentElement, probes = document.getElementById("probes");
  const sheet = [...document.styleSheets].find((s) => s.href && s.href.endsWith("tokens.css"));
  const rules = [];
  for (const r of sheet.cssRules) {
    const inner = r instanceof CSSMediaRule ? [...r.cssRules] : [r]; // style rules also expose (empty) nested cssRules
    for (const s of inner) rules.push({ media: r.media ? r.media.mediaText : null, selector: s.selectorText,
      props: Object.fromEntries([...s.style].map((p) => [p, s.style.getPropertyValue(p).trim()])) });
  }
  const matches = (r) => (!r.media || matchMedia(r.media).matches) && html.matches(r.selector);
  const typed = (prop, value) => { const el = document.createElement("div"); el.style.setProperty(prop, value); probes.append(el); const v = getComputedStyle(el).getPropertyValue(prop); el.remove(); return v; };
  return { rules, matches, typed, raw: (n, el = html) => getComputedStyle(el).getPropertyValue(n).trim() };
})()`;
const inPage = (body) => `(() => { const P = ${PAGE_JS}; ${body} })()`;
// Block kind by declared properties (colour blocks also set color-scheme); used in Node and, as source, in the page.
const KIND_SRC = `(r, own) => "color-scheme" in r.props ? (r.selector === ":root" && !r.media ? "fallback" : "color")
  : Object.keys(r.props).some((p) => own[p] === "viewport") ? "viewport" : Object.keys(r.props).some((p) => own[p] === "surface") ? "surface"
  : Object.keys(r.props).some((p) => own[p] === "density") ? "density" : "base"`;
const blockKind = (r) => (0, eval)(KIND_SRC)(r, E.owners);

// ---------- reversed rule order ----------
function topLevelBlocks(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ""), out = [];
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") depth++;
    if (text[i] === "}" && --depth === 0) { out.push(text.slice(start, i + 1).trim()); start = i + 1; }
  }
  return out;
}

// ---------- checks ----------
const checks = [];
const check = (name, pass, detail) => { checks.push({ name, status: pass ? "pass" : "fail", ...(pass ? {} : { detail }) }); return pass; };
const BRAND_STATES = [...E.brands, null, "acme"], MODE_STATES = ["light", "dark", null, "sepia"], DENSITY_STATES = ["default", "compact", null, "cozy"];
const expectedState = (b, m, sys, d) => `${E.brands.includes(b) ? b : E.default_brand}/${["light", "dark"].includes(m) ? m : sys}/${d === "compact" ? "compact" : "default"}`;
const AUDIT_007 = { "iodis/light": "rgb(72, 46, 199)", "iodis/dark": "rgb(177, 183, 254)", "synthetic/light": "rgb(94, 94, 104)", "synthetic/dark": "rgb(189, 189, 195)" };
const ALPHAS = { light: ["0.0588", "0.0392"], dark: ["0.4784", "0.3216"] };
const RAW_EXACT = (n) => !["color", "box-shadow", "font-family"].includes(TYPED(n)); // these may serialize differently

async function suite(b, variant) {
  const snapshot = {};
  const props = Object.keys(E.owners);
  const setAttrs = (attrs) => `for (const [k, v] of Object.entries(${JSON.stringify(attrs)})) v === null ? document.documentElement.removeAttribute(k) : document.documentElement.setAttribute(k, v);`;
  await b.viewport(1300); await b.scheme("light");

  // Plain HTML: page.html sets data-brand/mode/density in markup; read before any script changes them (above lg -> xl).
  const plain = await b.eval(inPage(`return { cols: P.raw("--io-grid-columns"), link: P.raw("--io-color-text-link-default"), gap: P.raw("--io-space-gap-sm") };`));
  check(`${variant}: plain HTML <link> at 1300px, iodis/dark/compact markup`, plain.cols === E.viewport.xl["--io-grid-columns"] && plain.gap === "0.25rem" && plain.link.toUpperCase() === "#B1B7FE", plain);

  // Static block structure (CSSOM): each block defines exactly its owner's properties; surface rules (ADR-0038/0041).
  const rules = await b.eval(inPage(`return P.rules;`));
  const ownerProps = (o) => props.filter((p) => E.owners[p] === o).sort().join();
  const kinds = rules.map(blockKind);
  check(`${variant}: block count by kind`, JSON.stringify(kinds.reduce((a, k) => ((a[k] = (a[k] || 0) + 1), a), {})) === JSON.stringify({ base: 1, fallback: 1, color: 8, density: 2, viewport: 6, surface: 5 }) || variant === "reversed", kinds);
  rules.forEach((r, i) => {
    const own = kinds[i] === "fallback" ? "color" : kinds[i];
    const declared = Object.keys(r.props).filter((p) => p !== "color-scheme").sort().join();
    check(`${variant}: ${r.media ?? ""} ${r.selector} defines exactly the ${own} set`, declared === ownerProps(own), { declared, expected: ownerProps(own) });
  });
  for (const [s, roles] of Object.entries(E.surface)) {
    const r = rules.find((x) => x.selector === (s === "page" ? `:root, [data-surface="page"]` : `[data-surface="${s}"]`));
    for (const [n, e] of Object.entries(roles)) {
      const v = r?.props[n];
      const ok = e.declared === "initial" ? v === "initial" : /^var\(--io-[a-z0-9-]+\)$/.test(v ?? "") && v === e.declared && ["color", "density", "base"].includes(E.owners[e.alias]);
      check(`${variant}: surface ${s} ${n} = ${e.declared}`, ok, v);
    }
  }
  for (const [range, q] of Object.entries(E.intervals)) check(`${variant}: viewport interval ${range} ${q} present`, rules.some((r) => r.media === q), rules.map((r) => r.media).filter(Boolean));

  // Theme matrix (ADR-0006 build test): brand x mode x system x density.
  for (const sys of ["light", "dark"]) {
    await b.scheme(sys);
    for (const br of BRAND_STATES) for (const m of MODE_STATES) for (const d of DENSITY_STATES) {
      const key = expectedState(br, m, sys, d), exp = E.states[key];
      const r = await b.eval(inPage(`${setAttrs({ "data-brand": br, "data-mode": m, "data-density": d })}
        const exp = ${JSON.stringify(exp)}, typedOf = ${JSON.stringify(Object.fromEntries(Object.keys(exp).map((n) => [n, TYPED(n)])))};
        const matched = P.rules.filter(P.matches).map((r) => r.selector + (r.media ? " @ " + r.media : ""));
        const kinds = P.rules.filter(P.matches).map((r) => (${KIND_SRC})(r, ${JSON.stringify(E.owners)}));
        const values = {}, bad = [];
        for (const [n, lit] of Object.entries(exp)) {
          const raw = P.raw(n), got = P.typed(typedOf[n], "var(" + n + ")"), want = P.typed(typedOf[n], lit);
          values[n] = { raw, computed: got };
          if (got !== want || !raw) bad.push({ n, raw, got, want });
        }
        const linkEl = document.getElementById("l-root");
        return { kinds, matched, values, bad, scheme: getComputedStyle(document.documentElement).colorScheme,
          link: getComputedStyle(linkEl).color, shadow: P.typed("box-shadow", "var(--io-shadow-raised)") };`));
      const count = (k) => r.kinds.filter((x) => x === k).length;
      const [eb, em] = key.split("/");
      const rawBad = Object.keys(exp).filter((n) => RAW_EXACT(n) && r.values[n].raw !== exp[n]);
      // Pinned alphas: exact in the custom property value; in the computed box-shadow Chromium keeps 8-bit alpha
      // (0.0588 -> 0.06), so each computed layer must hold the pinned alpha's 8-bit step and the expected geometry.
      const rawAlphas = (r.values["--io-shadow-raised"].raw.match(/rgba\([^)]*\)/g) ?? []).map((c) => c.split(", ").pop().slice(0, -1));
      const layers = r.shadow.split(/,(?![^(]*\))/).map((l) => l.trim().match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\) (\S+) (\S+) (\S+) (\S+)$/));
      const geometry = exp["--io-shadow-raised"].split(/,(?![^(]*\))/).map((l) => l.trim().split(" ").slice(0, 4)); // from expected.json
      const alphaOk = JSON.stringify(rawAlphas) === JSON.stringify(ALPHAS[em]) && layers.length === 2 && layers.every((l, i) => l
        && Math.round(+l[4] * 255) === Math.round(+ALPHAS[em][i] * 255) && JSON.stringify(l.slice(5, 9)) === JSON.stringify(geometry[i]));
      const name = `${variant}: system ${sys}, brand ${br ?? "missing"}, mode ${m ?? "missing"}, density ${d ?? "missing"} -> ${key}`;
      check(name, count("color") === 1 && count("density") === 1 && count("base") === 1 && count("viewport") === 1 && !r.bad.length && !rawBad.length
        && r.scheme === em && r.link === AUDIT_007[`${eb}/${em}`] && alphaOk, { colorBlocks: count("color"), densityBlocks: count("density"), matched: r.matched, bad: r.bad, rawBad, scheme: r.scheme, link: r.link, alphaOk, rawAlphas, shadow: r.shadow });
      snapshot[name.slice(variant.length)] = { values: r.values, scheme: r.scheme, shadow: r.shadow };
    }
  }

  // Surface inheritance (ADR-0038 build test, ADR-0041), in every brand x mode x density.
  const hosts = { root: "page", info: "info", "page-in-info": "page", "danger-in-page-in-info": "danger", "unknown-in-info": "info", "danger-beside-info": "danger", success: "success", warning: "warning" };
  await b.scheme("light");
  for (const key of Object.keys(E.states)) {
    const [br, m, d] = key.split("/");
    const r = await b.eval(inPage(`${setAttrs({ "data-brand": br, "data-mode": m, "data-density": d })}
      const out = {};
      for (const id of ${JSON.stringify(Object.keys(hosts))}) {
        const a = document.getElementById("l-" + id), w = document.getElementById("w-" + id);
        out[id] = { color: getComputedStyle(a).color, weight: getComputedStyle(w).fontWeight, parentWeight: getComputedStyle(a.parentElement).fontWeight,
          inlineWeight: P.raw("--io-context-link-inline-weight", a) };
      }
      out.html = { inlineWeight: P.raw("--io-context-link-inline-weight") };
      out.want = Object.fromEntries(${JSON.stringify(Object.entries(E.surface_resolved[key]).map(([s, v]) => [s, v["--io-context-link-default"]]))}.map(([s, lit]) => [s, P.typed("color", lit)]));
      return out;`));
    const bad = [];
    for (const [id, s] of Object.entries(hosts)) {
      const weight = s === "page" ? "500" : E.states[key][E.surface[s]["--io-context-link-inline-weight"].alias];
      if (r[id].color !== r.want[s]) bad.push({ id, color: r[id].color, want: r.want[s] });
      if (r[id].weight !== weight) bad.push({ id, weight: r[id].weight, want: weight });
      if (s === "page" && r[id].inlineWeight !== "") bad.push({ id, inlineWeight: r[id].inlineWeight, want: "empty" });
    }
    if (r.html.inlineWeight !== "") bad.push({ id: "html", inlineWeight: r.html.inlineWeight });
    check(`${variant}: surface inheritance in ${key}`, !bad.length, bad);
    snapshot[`surface ${key}`] = r;
  }

  // Viewport (ADR-0013 build test): exactly one block, values per range, em switch at a 16px and a 32px default font.
  await b.eval(inPage(`${setAttrs({ "data-brand": null, "data-mode": null, "data-density": null })} return 1;`));
  const widths = [[320, 16], [639, 16], [640, 16], [767, 16], [768, 16], [1023, 16], [1024, 16], [1279, 16], [1280, 16], [1535, 16], [1536, 16], [1920, 16], [1279, 32], [1280, 32]];
  const rangeAt = (w, f) => { const em = w / f; return em < 40 ? "base" : em < 48 ? "sm" : em < 64 ? "md" : em < 80 ? "lg" : em < 96 ? "xl" : "2xl"; };
  for (const [w, f] of widths) {
    await b.viewport(w, f);
    const exp = E.viewport[rangeAt(w, f)];
    const r = await b.eval(inPage(`
      const vp = P.rules.filter((r) => r.media && r.media.includes("width") && P.matches(r)).map((r) => r.media);
      const exp = ${JSON.stringify(exp)}, out = { vp, rootFont: getComputedStyle(document.documentElement).fontSize, values: {} , bad: [] };
      for (const [n, lit] of Object.entries(exp)) {
        const prop = n.includes("columns") ? "order" : "width", raw = P.raw(n), got = P.typed(prop, "var(" + n + ")"), want = P.typed(prop, lit);
        out.values[n] = { raw, computed: got };
        if (raw !== lit || got !== want) out.bad.push({ n, raw, got, want });
      }
      return out;`));
    check(`${variant}: ${w}px at ${f}px default font -> ${rangeAt(w, f)}`, r.vp.length === 1 && r.vp[0] === E.intervals[rangeAt(w, f)] && !r.bad.length && r.rootFont === `${f}px`, r);
    snapshot[`viewport ${w}/${f}`] = r.values;
  }
  await b.viewport(1300);
  return snapshot;
}

async function main() {
  const css = readFileSync(CSS, "utf8"), blocks = topLevelBlocks(css);
  const dirs = { normal: css, reversed: [...blocks].reverse().join("\n\n") + "\n" };
  const results = { browser: null, css: relative(EXP, CSS).replaceAll("\\", "/"), expected: "expected/expected.json", legacy_revision: E.legacy_revision, topLevelBlocks: blocks.length, checks };
  // Loopback HTTP (port 0): Chrome hides cssRules of file:// stylesheets. Serves only page.html and the CSS under test.
  let served = css;
  const page = readFileSync(join(EXP, "tests", "page.html"));
  const server = createServer((req, res) => {
    const body = req.url === "/tokens.css" ? served : req.url === "/" ? page : null;
    res.writeHead(body === null ? 404 : 200, { "content-type": req.url === "/tokens.css" ? "text/css" : "text/html", "cache-control": "no-store" });
    res.end(body ?? "");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const b = await chrome();
  results.browser = b.version;
  const snaps = {};
  try {
    for (const [variant, text] of Object.entries(dirs)) {
      served = text;
      await b.goto(`http://127.0.0.1:${server.address().port}/`);
      snaps[variant] = await suite(b, variant);
    }
    const keys = Object.keys(snaps.normal), diff = keys.filter((k) => JSON.stringify(snaps.normal[k]) !== JSON.stringify(snaps.reversed[k]));
    check(`reversed rule order gives identical computed results (${keys.length} snapshots)`, !diff.length && keys.length === Object.keys(snaps.reversed).length, diff.slice(0, 5));
    results.sample = { "iodis/light shadow computed": snaps.normal[Object.keys(snaps.normal)[0]].shadow };
  } finally { b.close(); cleanup(); server.close(); clearTimeout(watchdog); }
  const failed = checks.filter((c) => c.status === "fail");
  results.summary = { total: checks.length, passed: checks.length - failed.length, failed: failed.map((c) => c.name) };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(results, null, 2) + "\n");
  console.log(`${failed.length ? "FAIL" : "OK"}: ${results.summary.passed}/${checks.length} checks in ${results.browser}`);
  for (const c of failed.slice(0, 10)) console.log("  FAIL", c.name, String(JSON.stringify(c.detail)).slice(0, 600));
  process.exit(failed.length ? 1 : 0);
}
main().catch((e) => { console.error("HARNESS ERROR", e); cleanup(); process.exit(2); });
