// Phase 2D.2: browser regression validation of the tracked packages/tokens/generated/tokens.css in Chromium, Firefox and WebKit.
//
// Expected values, attribute fallbacks, viewport ranges and nearest surfaces come only from the independent resolver,
// through `python -I packages/tokens/independent/export.py` (provenance first). This harness looks values up and
// compares; it never reads compiler code, compiler configuration or properties.json.
//
// Each engine loads the CSS under test in plain HTML, as served and with its top-level rules reversed, and is checked for:
//   load         the stylesheet parses into the expected rules with every declaration kept
//   blocks       each rule holds exactly one owner's complete set; the fallback rule declares iodis Light
//   surface-rules  the five surface rules declare the expected var() targets and the literal `initial` (ADR-0041)
//   fallback     the plain :root fallback on its own computes iodis Light
//   environment  the emulated width, default font size (as media-query em and as `medium`) and colour-scheme preference
//                really apply (harness precondition; a context whose environment fails is not evaluated)
//   exclusivity  exactly one colour, density, viewport, base, fallback and root surface rule matches in each context
//   values       every raw custom property (exact units and numbers, narrow serialization equivalence) and every typed
//                computed value equals the expectation, and color-scheme is the effective mode
//   shadows      the three composite shadows: two layers in order, exact px geometry and rgb, alpha exact to four
//                decimals in the custom property and within one 8-bit step in the computed box-shadow
//   surfaces     every role on every ADR-0038 tree leaf, the root, nested, unknown and sibling surfaces, and the ADR-0041
//                inline weight fallback
//   author-font  an author font size on <html> does not move the viewport ranges
//   plain        values from the markup attributes, over HTTP before any script changes them and from a file:// page
//   order        computed results are identical with the rules reversed
//
// Usage: node packages/tokens/browser/regression.mjs [--browsers chromium,firefox,webkit] [--css <tokens.css>]
//          [--out <report.json>] [--chrome <exe>] [--firefox <exe>] [--deadline <ms>] [--examples <n>]
//          [--firefox-font-groups <g1,g2>]   (harness self-control only: emulate the default font size in these groups)
// Exit: 0 every check passed, 1 a check failed, 2 harness error, 3 run deadline exceeded.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as drivers from "./drivers.mjs";

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, "..", "..", "..");
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const BROWSERS = opt("--browsers", "chromium,firefox,webkit").split(",");
const CSS = resolve(opt("--css", join(ROOT, "packages", "tokens", "generated", "tokens.css")));
const OUT = opt("--out", null);
const RUN_MS = Number(opt("--deadline", 1800000));
const MAX_EXAMPLES = Number(opt("--examples", 8));
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");

// ---------- report ----------
const report = { css: CSS, browsers: [], notCovered: [] };
const groups = new Map();
function check(browser, group, ok, detail) {
  const k = `${browser} ${group}`;
  const g = groups.get(k) ?? { browser, group, checks: 0, failures: 0, examples: [] };
  groups.set(k, g);
  g.checks++;
  if (!ok) { g.failures++; if (g.examples.length < MAX_EXAMPLES) g.examples.push(typeof detail === "function" ? detail() : detail); }
  return ok;
}
function finish(code) {
  const list = [...groups.values()];
  for (const g of list) {
    console.log(`${g.failures ? "FAIL" : "PASS"} ${g.browser} ${g.group}: ${g.checks - g.failures}/${g.checks}`);
    for (const e of g.examples.slice(0, 8)) console.log(`  - ${String(typeof e === "string" ? e : JSON.stringify(e)).slice(0, 400)}`);
  }
  for (const n of report.notCovered) console.log(`NOT COVERED ${n.browser} ${n.what}: ${n.reason}`);
  for (const b of report.browsers) console.log(`browser ${b.name}: ${b.version}`);
  const total = list.reduce((a, g) => a + g.checks, 0), failed = list.reduce((a, g) => a + g.failures, 0);
  if (code === 0 && failed) code = 1;
  report.groups = list; report.total = total; report.failed = failed; report.ok = code === 0;
  console.log(`${code === 0 ? "OK" : code === 1 ? "FAIL" : "ERROR"}: ${total - failed}/${total} browser checks passed`);
  if (OUT) { mkdirSync(dirname(resolve(OUT)), { recursive: true }); writeFileSync(resolve(OUT), JSON.stringify(report, null, 2) + "\n"); }
  process.exit(code);
}

// ---------- expectations (independent resolver) ----------
function expectations() {
  const r = spawnSync(PYTHON, ["-I", join(ROOT, "packages", "tokens", "independent", "export.py")], { encoding: "utf8", timeout: 120000, maxBuffer: 64 << 20 });
  if (r.status !== 0) { check("all", "expectations", false, (r.stderr || String(r.error)).trim().slice(-400)); finish(1); }
  return JSON.parse(r.stdout);
}

// Narrow serialization equivalence approved in Phase 1A and applied in 2D.1: hex case, quote style and whitespace.
// An empty computed custom property is the guaranteed-invalid value (null).
export function canonical(v) {
  if (v === null || v === undefined) return null;
  const s = v.replace(/#[0-9A-Fa-f]{6}\b/g, (m) => m.toLowerCase()).replace(/'([^'"]*)'/g, '"$1"').split(/\s+/).filter(Boolean).join(" ");
  return s === "" ? null : s;
}

// Reversed rule order: the top-level blocks of the CSS under test, last first (comments dropped).
export function topLevelBlocks(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ""), out = [];
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") depth++;
    if (text[i] === "}" && --depth === 0) { out.push(text.slice(start, i + 1).trim()); start = i + 1; }
  }
  return out;
}

// Computed box-shadow layers: colour first or last, four lengths; colour as rgb()/rgba() in comma or space syntax.
const splitTop = (s) => s.split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean);
export function shadowLayers(text) {
  return splitTop(text ?? "").map((layer) => {
    const color = layer.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)/);
    const lengths = layer.replace(/rgba?\([^)]*\)/, " ").trim().split(/\s+/).filter(Boolean);
    if (!color) return { lengths, rgb: null, alpha: null };
    const alpha = color[4] === undefined ? 1 : color[5] ? Number(color[4]) / 100 : Number(color[4]);
    return { lengths, rgb: color.slice(1, 4).map(Number), alpha, alphaText: color[4] ?? null };
  });
}

// ---------- rule classification (owners from the resolver) ----------
function classify(rules, E) {
  return rules.map((r) => {
    if (r.type !== "CSSStyleRule") return "other";
    const owners = new Set(Object.keys(r.props).filter((p) => p.startsWith("--")).map((p) => E.owners[p] ?? "unknown"));
    if (owners.size !== 1) return "mixed";
    const o = [...owners][0];
    return o === "color" && r.selector === ":root" && !r.media ? "fallback" : o;
  });
}

async function suite(b, E, server, cssText) {
  const name = b.name;
  const ck = (group, ok, detail) => check(name, group, ok, detail);
  const sorted = Object.keys(E.owners).sort();
  const ownerSet = (o) => sorted.filter((n) => E.owners[n] === o);
  const viewportNames = ownerSet("viewport");
  const surfaceRoles = Object.keys(E.surfaces.page).sort();
  const want = (key, range) => ({ ...E.theme[key], ...E.ranges[range] });
  const snapshots = new Map();
  const topLevelBlocksCount = topLevelBlocks(cssText.normal).length;
  const surfaceRange = E.widths.find((w) => w.width === E.surface_width.width && w.font === E.surface_width.font).range;
  const label = (s) => `brand=${s.brand ?? "-"}/mode=${s.mode ?? "-"}/system=${s.system}/density=${s.density ?? "-"}`;
  const attrs = (s) => ({ brand: s.brand, mode: s.mode, density: s.density });
  const order = (variant, k, value) => {
    if (variant === "normal") snapshots.set(k, value);
    else ck("order", snapshots.get(k) === value, `${k}: reversed rules change computed results`);
  };
  const readRaw = (names) => `(() => { const c = getComputedStyle(document.documentElement); return { raw: ${JSON.stringify(names)}.map((n) => c.getPropertyValue(n)), scheme: c.colorScheme }; })()`;
  const compareRaw = (group, where, names, got, expected) => names.forEach((n, i) => {
    const g = canonical(got[i]); ck(group, g === (expected[n] ?? null), () => `${where} ${n}: ${g} != ${expected[n]}`);
  });

  // file:// plain HTML: the CSS as served, linked from a page with only the markup attributes and no script.
  {
    const dir = mkdtempSync(join(tmpdir(), "io-2d2-plain-"));
    try {
      writeFileSync(join(dir, "tokens.css"), cssText.normal);
      writeFileSync(join(dir, "plain.html"), `<!doctype html><html lang="en" data-brand="${E.markup.brand}" data-mode="${E.markup.mode}" data-density="${E.markup.density}"><head><meta charset="utf-8"><title>plain</title><link rel="stylesheet" href="tokens.css"></head><body></body></html>`);
      await b.group({ scheme: "light", font: 16 });
      await b.viewport(E.surface_width.width);
      await b.goto(pathToFileURL(join(dir, "plain.html")).href);
      const exp = want(E.markup.key, surfaceRange), names = Object.keys(exp).sort();
      const r = await b.eval(readRaw(names));
      compareRaw("plain", "file:// markup", names, r.raw, exp);
      ck("plain", r.scheme === E.markup.key.split("/")[1], `file:// color-scheme ${r.scheme}`);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }

  for (const font of [16, 32]) {
    for (const scheme of ["light", "dark"]) {
      const supported = await b.group({ scheme, font });
      const widths = E.widths.filter((w) => w.font === font);
      if (!supported) {
        const states = E.states.filter((s) => !s.edge && s.system === scheme).length;
        report.notCovered.push({ browser: name, what: `default font ${font}px, system ${scheme}`, contexts: widths.length * states,
          reason: "the engine driver cannot emulate this default font size" });
        continue;
      }
      for (const variant of ["normal", "reversed"]) {
        const tag = `${variant} ${font}px ${scheme}`;
        await b.viewport(E.surface_width.width);
        await b.goto(`${server}/${variant}/`);
        if (font === 16 && scheme === "light") { // plain HTML over HTTP: markup attributes, before any probe code runs
          const exp = want(E.markup.key, surfaceRange), names = Object.keys(exp).sort();
          const r = await b.eval(readRaw(names));
          compareRaw("plain", `${variant} markup`, names, r.raw, exp);
          ck("plain", r.scheme === E.markup.key.split("/")[1], `${variant} markup color-scheme ${r.scheme}`);
        }
        const info = await b.eval("__io.load()");
        if (!ck("load", info.sheetHref && info.rules, `${tag}: tokens.css not loaded`)) continue;
        const rules = info.rules, kinds = classify(rules, E);

        if (font === 16 && scheme === "light") staticChecks(variant, rules, kinds);

        // Computed literals (expected side of the typed probes), once per loaded page: every theme key and range.
        const pairs = new Map();
        for (const table of [...Object.values(E.theme), ...Object.values(E.ranges)])
          for (const [n, lit] of Object.entries(table)) pairs.set(`${n}\u0000${lit}`, [n, lit]);
        const keys = [...pairs.keys()], lits = await b.eval(`__io.literals(${JSON.stringify([...pairs.values()])})`);
        const literal = new Map(keys.map((k, i) => [k, lits[i]]));

        for (const w of widths) {
          await b.viewport(w.width);
          let env;
          const settled = (e) => e.widthMatches && e.innerWidth === w.width && e.vw === `${w.width}px`;
          for (let t = 0; t < 50; t++) { env = await b.eval(`__io.env(${w.width}, ${font})`); if (settled(env)) break; await new Promise((r) => setTimeout(r, 100)); }
          const where = `${tag} @${w.width}px`;
          const envOk = ck("environment", settled(env) && env.mediaEm && env.medium === `${font}px` && env.rootFont === `${font}px`
            && env[scheme] && !env[scheme === "light" ? "dark" : "light"], () => `${where}: ${JSON.stringify(env)}`);
          if (!envOk) continue;
          const surfaceEnv = w.width === E.surface_width.width && font === E.surface_width.font;
          const states = E.states.filter((s) => s.system === scheme && (!s.edge || surfaceEnv));
          const res = await b.eval(`__io.root(${JSON.stringify(states.map(attrs))})`);
          states.forEach((s, si) => {
            const r = res[si], at = `${where} ${label(s)}`;
            const exp = want(s.key, w.range);
            // exclusivity
            const count = (k) => r.matched.filter((i) => kinds[i] === k).length;
            for (const k of ["color", "density", "viewport", "base", "fallback", "surface"])
              ck("exclusivity", count(k) === 1, () => `${at}: ${count(k)} ${k} rules match`);
            // values: raw (exact) and typed (engine-computed literal vs var())
            sorted.forEach((n, i) => {
              if (!(n in exp)) return;
              const g = canonical(r.raw[i]);
              ck("values", g === exp[n], () => `${at} ${n}: raw ${g} != ${exp[n]}`);
              const lit = literal.get(`${n}\u0000${exp[n]}`);
              ck("values", lit && lit.accepted && r.typed[i] === lit.computed, () => `${at} ${n}: computed ${r.typed[i]} != ${lit?.computed} (literal accepted ${lit?.accepted})`);
            });
            ck("values", r.scheme === s.key.split("/")[1], () => `${at}: color-scheme ${r.scheme}`);
            // shadows: the three composite levels
            sorted.forEach((n, i) => {
              if (E.types[n] !== "shadow") return;
              const expL = shadowLayers(exp[n]), rawL = shadowLayers(r.raw[i]), gotL = shadowLayers(r.typed[i]);
              ck("shadows", rawL.length === expL.length && rawL.every((l, j) => l.alphaText === expL[j].alphaText && JSON.stringify(l.lengths) === JSON.stringify(expL[j].lengths)),
                () => `${at} ${n}: custom property ${r.raw[i]} != ${exp[n]}`);
              ck("shadows", gotL.length === expL.length && gotL.every((l, j) => l.rgb && JSON.stringify(l.rgb) === JSON.stringify(expL[j].rgb)
                && JSON.stringify(l.lengths) === JSON.stringify(expL[j].lengths) && Math.round(l.alpha * 255) === Math.round(expL[j].alpha * 255)),
                () => `${at} ${n}: computed ${r.typed[i]} != ${exp[n]}`);
            });
            if (!s.edge) order(variant, `${font}px ${scheme} @${w.width}px ${label(s)}`, JSON.stringify([r.raw, r.typed, r.scheme, r.matched.map((i) => kinds[i]).sort()]));
          });

          if (surfaceEnv) {
            const sstates = states.filter((s) => !s.edge);
            const sres = await b.eval(`__io.surfaces(${JSON.stringify(sstates.map(attrs))})`);
            const leafOrder = [...E.trees.filter((t) => t.chain.length), ...E.trees.filter((t) => !t.chain.length)];
            sstates.forEach((s, si) => {
              const r = sres[si], theme = E.theme[s.key], at = `${where} ${label(s)}`;
              const roleWant = (surface, n) => { const e = E.surfaces[surface][n]; return e.declared === "initial" ? null : theme[e.target]; };
              surfaceRoles.forEach((n, i) => { const g = canonical(r.htmlRaw[i]); ck("surfaces", g === roleWant("page", n), () => `${at} <html> ${n}: ${g} != ${roleWant("page", n)}`); });
              leafOrder.forEach((t, li) => {
                const leaf = r.leaves[li], tree = `[${t.chain.join(" > ")}]`;
                surfaceRoles.forEach((n, i) => {
                  const exp = roleWant(t.nearest, n), g = canonical(leaf.raw[i]);
                  ck("surfaces", g === exp, () => `${at} ${tree} ${n}: ${g} != ${exp}`);
                  if (exp === null) return; // guaranteed-invalid: covered by the weight probe below
                  const lit = literal.get(`${E.surfaces[t.nearest][n].target}\u0000${exp}`);
                  ck("surfaces", lit && leaf.typed[i] === lit.computed, () => `${at} ${tree} ${n}: computed ${leaf.typed[i]} != ${lit?.computed}`);
                });
                // ADR-0041: on page the inline weight is guaranteed-invalid, so the fallback inherits the parent's 500.
                const wt = roleWant(t.nearest, "--io-context-link-inline-weight");
                ck("surfaces", leaf.parentWeight === "500" && leaf.weight === (wt === null ? "500" : wt), () => `${at} ${tree}: inline weight ${leaf.weight} (parent ${leaf.parentWeight}), want ${wt ?? "inherit 500"}`);
              });
              order(variant, `${font}px ${scheme} surfaces ${label(s)}`, JSON.stringify(r));
            });
          }

          if (font === E.author_font.font && E.author_font.widths.includes(w.width)) {
            const range = E.author_font.ranges[String(w.width)];
            const a = await b.eval(`__io.authorFont(${E.author_font.author_root_px}, ${JSON.stringify(viewportNames)})`);
            const vp = a.matched.filter((i) => kinds[i] === "viewport").length;
            ck("author-font", a.rootFont === `${E.author_font.author_root_px}px` && vp === 1, () => `${where}: root ${a.rootFont}, ${vp} viewport rules`);
            compareRaw("author-font", `${where} author root ${E.author_font.author_root_px}px`, viewportNames, a.raw, E.ranges[range]);
          }
        }
      }
    }
  }

  function staticChecks(variant, rules, kinds) {
    const at = (r) => `${variant} ${r.media ? "@media " + r.media + " " : ""}${r.selector}`;
    ck("load", rules.length === topLevelBlocksCount && rules.every((r) => r.type === "CSSStyleRule"), `${variant}: ${rules.length} rules (${rules.map((r) => r.type).join(",")})`);
    const counts = Object.fromEntries(["base", "fallback", "density", "viewport", "surface", "mixed", "other"].map((k) => [k, kinds.filter((x) => x === k).length]));
    const wantCounts = { base: 1, fallback: 1, density: Object.keys(E.theme).map((k) => k.split("/")[2]).filter((v, i, a) => a.indexOf(v) === i).length,
      viewport: E.viewport_table.length, surface: Object.keys(E.surfaces).length, mixed: 0, other: 0 };
    ck("blocks", JSON.stringify(counts) === JSON.stringify(wantCounts), `${variant}: rule kinds ${JSON.stringify(counts)} != ${JSON.stringify(wantCounts)}`);
    rules.forEach((r, i) => {
      if (r.type !== "CSSStyleRule" || kinds[i] === "mixed") return;
      const owner = kinds[i] === "fallback" ? "color" : kinds[i];
      const custom = Object.keys(r.props).filter((p) => p.startsWith("--")).sort(), others = Object.keys(r.props).filter((p) => !p.startsWith("--"));
      ck("blocks", JSON.stringify(custom) === JSON.stringify(ownerSet(owner)), () => `${at(r)}: declares ${custom.length}, missing ${ownerSet(owner).filter((n) => !custom.includes(n)).slice(0, 5)}`);
      ck("blocks", JSON.stringify(others) === JSON.stringify(owner === "color" ? ["color-scheme"] : []), `${at(r)}: non-custom properties ${others}`);
      if (kinds[i] === "fallback") {
        ck("blocks", r.props["color-scheme"] === "light", `${at(r)}: color-scheme ${r.props["color-scheme"]}`);
        for (const n of custom) ck("blocks", canonical(r.props[n]) === E.theme[E.default_key][n], () => `${at(r)} ${n}: ${r.props[n]} != ${E.theme[E.default_key][n]}`);
      }
      if (kinds[i] === "surface") {
        const hits = Object.entries(r.surfaceMatches).filter(([s, m]) => m && s in E.surfaces).map(([s]) => s);
        if (!ck("surface-rules", hits.length === 1 && !r.surfaceMatches.unknown, `${at(r)}: matches surfaces ${hits}, unknown ${r.surfaceMatches.unknown}`)) return;
        for (const n of surfaceRoles) ck("surface-rules", canonical(r.props[n]) === E.surfaces[hits[0]][n].declared, () => `${at(r)} ${n}: ${r.props[n]} != ${E.surfaces[hits[0]][n].declared}`);
      }
    });
  }

  // The fallback rule on its own (normal order; the rule text is the engine's own serialization).
  await b.group({ scheme: "light", font: 16 });
  await b.viewport(E.surface_width.width);
  await b.goto(`${server}/normal/`);
  const info = await b.eval("__io.load()");
  const fi = classify(info.rules, E).indexOf("fallback");
  if (ck("fallback", fi >= 0, "no fallback rule")) {
    const f = await b.eval(`__io.fallback(${fi})`);
    ck("fallback", f.scheme === "light", `fallback alone: color-scheme ${f.scheme}`);
    for (const n of ownerSet("color")) ck("fallback", canonical(f.raw[n]) === E.theme[E.default_key][n], () => `fallback alone ${n}: ${f.raw[n]} != ${E.theme[E.default_key][n]}`);
  }
}

async function main() {
  const watchdog = setTimeout(() => { console.error(`WATCHDOG: run exceeded ${RUN_MS} ms`); drivers.killAll(); report.error = "deadline"; finish(3); }, RUN_MS);
  const E = expectations();
  const css = readFileSync(CSS, "utf8");
  const blocks = topLevelBlocks(css);
  const cssText = { normal: css, reversed: [...blocks].reverse().join("\n\n") + "\n" };
  report.sha256 = createHash("sha256").update(readFileSync(CSS)).digest("hex");
  report.topLevelBlocks = blocks.length;
  report.expectations = { source: E.source, provenance_checks: E.provenance_checks, properties: Object.keys(E.owners).length,
    states: E.states.filter((s) => !s.edge).length, edge_states: E.states.filter((s) => s.edge).length, widths: E.widths.length, trees: E.trees.length, gaps: E.gaps };
  const page = readFileSync(join(HERE, "page.html")), probe = readFileSync(join(HERE, "probe.js")), expect = JSON.stringify(E);
  const server = createServer((req, res) => {
    const url = req.url.split("?")[0], m = url.match(/^\/(normal|reversed)\/(tokens\.css)?$/);
    const body = m ? (m[2] ? cssText[m[1]] : page) : url === "/probe.js" ? probe : url === "/expect.json" ? expect : null;
    const type = !body ? "text/plain" : url.endsWith(".css") ? "text/css" : url.endsWith(".js") ? "text/javascript" : url.endsWith(".json") ? "application/json" : "text/html";
    res.writeHead(body ? 200 : 404, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" });
    res.end(body ?? "");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  let code = 0;
  for (const name of BROWSERS) {
    let b;
    try {
      b = await (name === "chromium" ? drivers.chromium({ exe: opt("--chrome") }) : name === "firefox" ? drivers.firefox({ exe: opt("--firefox"), ...(opt("--firefox-font-groups") ? { fontGroups: opt("--firefox-font-groups").split(",") } : {}) })
        : name === "webkit" ? drivers.webkit({ packageDir: HERE }) : Promise.reject(new Error(`unknown browser ${name}`)));
      const t0 = Date.now();
      await suite(b, E, base, cssText);
      report.browsers.push({ name, version: b.version, emulation: b.emulation, seconds: Math.round((Date.now() - t0) / 1000) });
    } catch (e) {
      console.error(`HARNESS ERROR ${name}: ${e.stack ?? e}`);
      check(name, "harness", false, String(e.message ?? e).slice(0, 400));
      report.browsers.push({ name, version: b?.version ?? null, error: String(e.message ?? e).slice(0, 400) });
      code = 2;
    } finally { await b?.close(); }
  }
  server.close();
  clearTimeout(watchdog);
  finish(code);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) main().catch((e) => { console.error("HARNESS ERROR", e); drivers.killAll(); finish(2); });
