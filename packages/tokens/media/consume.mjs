// Phase 2D.3: custom-media validation of the tracked packages/tokens/generated/media.css (legacy ADR-0013).
//
// A minimal fixture, not an application build: two authored stylesheets in fixture/ (a global stylesheet and a page CSS
// Module) use the five @custom-media aliases. chain.mjs runs the ADR-0013 PostCSS chain on them in a development and a
// production build. Every expectation comes from the independent resolver through
// `python -I packages/tokens/independent/export.py` (provenance first): the five alias queries, the viewport ranges of
// the test widths and the tokens.css grid values. This file reads the output text with its own parser, never calls
// PostCSS and reads no compiler code or compiler output other than the two tracked artifacts under test.
//
// Static groups (always run):
//   definitions   media.css holds exactly the five resolver queries and nothing else
//   fixture       precondition: each fixture file authors every alias once, and only aliases, in its width queries
//   expansion     each build turns every authored alias into exactly the resolver's query and changes nothing else;
//                 the chain reports no warning
//   output        the ADR-0013 build check: no browser-facing output holds @custom-media or --io-breakpoint-
//   sourcemap     development outputs carry an inline map of their own source; the production bundle carries none
//   build-parity  the production bundle has the same rules as the development outputs, in import order
// Browser groups (per engine; the 2D.2 drivers, with their startup, command and run deadlines):
//   load          every sheet loads; each fixture media rule is the engine's parse of the expected query, in order
//   environment   the emulated width and default font size really apply (2D.2 precondition, as media-query em)
//   breakpoints   at each ADR-0013 width and default font size, each alias marker is on exactly when its range applies,
//                 and the mobile-first cumulative range equals the resolver's range, in both files
//   consistency   at the same width, tokens.css computes the resolver's grid values for that range
//   dev-prod      the development and production pages compute identical results in every context
//   author-font   an author font size on <html> does not move the aliased ranges
//
// Usage: node packages/tokens/media/consume.mjs [--browsers chromium,firefox,webkit|none] [--out <report.json>]
//          [--media <media.css>] [--tokens-css <tokens.css>] [--fixture <dir>] [--chrome <exe>] [--firefox <exe>]
//          [--deadline <ms>] [--examples <n>]
//          [--chain <variant>] [--firefox-font-groups <g1,g2>]   (negative controls only)
// Exit: 0 every check passed, 1 a check failed, 2 harness error, 3 run deadline exceeded.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import * as drivers from "../browser/drivers.mjs";
import { canonical } from "../browser/regression.mjs";

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, "..", "..", "..");
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const BROWSERS = opt("--browsers", "chromium,firefox,webkit").split(",").filter((b) => b && b !== "none");
const MEDIA = resolve(opt("--media", join(ROOT, "packages", "tokens", "generated", "media.css")));
const TOKENS_CSS = resolve(opt("--tokens-css", join(ROOT, "packages", "tokens", "generated", "tokens.css")));
const FIXTURE = resolve(opt("--fixture", join(HERE, "fixture")));
const VARIANT = opt("--chain", "adr");
const OUT = opt("--out", null);
const RUN_MS = Number(opt("--deadline", 900000));
const MAX_EXAMPLES = Number(opt("--examples", 8));
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");
export const FILES = ["global.css", "page.module.css"]; // import order
const SELECTORS = { "global.css": ".fixture-global", "page.module.css": ".fixture-page" };
const BROWSER_DIR = join(HERE, "..", "browser");

// ---------- report ----------
const report = { media: MEDIA, tokensCss: TOKENS_CSS, chain: VARIANT, browsers: [], notCovered: [], native: [] };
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
  for (const n of report.native) console.log(`INFO ${n.browser} unprocessed aliases at 1280px (not counted): ${JSON.stringify(n)}`);
  for (const b of report.browsers) console.log(`browser ${b.name}: ${b.version}`);
  const total = list.reduce((a, g) => a + g.checks, 0), failed = list.reduce((a, g) => a + g.failures, 0);
  if (code === 0 && failed) code = 1;
  report.groups = list; report.total = total; report.failed = failed; report.ok = code === 0;
  console.log(`${code === 0 ? "OK" : code === 1 ? "FAIL" : "ERROR"}: ${total - failed}/${total} custom-media checks passed`);
  if (OUT) { mkdirSync(dirname(resolve(OUT)), { recursive: true }); writeFileSync(resolve(OUT), JSON.stringify(report, null, 2) + "\n"); }
  process.exit(code);
}

// ---------- expectations (independent resolver) ----------
function expectations() {
  const r = spawnSync(PYTHON, ["-I", join(ROOT, "packages", "tokens", "independent", "export.py")], { encoding: "utf8", timeout: 120000, maxBuffer: 64 << 20 });
  if (r.status !== 0) { check("static", "expectations", false, (r.stderr || String(r.error)).trim().slice(-400)); finish(1); }
  return JSON.parse(r.stdout);
}

// ---------- text helpers: the checker's own reading of CSS text (no PostCSS) ----------
const MAP = /\/\*# sourceMappingURL=data:application\/json;base64,([A-Za-z0-9+/=]+) \*\/\s*$/;
export const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
export const squash = (css) => stripComments(css).replace(/\s+/g, " ").replace(/\s*([{};:,])\s*/g, "$1").trim();
export const preludes = (css) => [...stripComments(css).matchAll(/@media\s+([^{;]+?)\s*\{/g)].map((m) => m[1].replace(/\s+/g, " "));
export const ALIAS = /\((--io-breakpoint-[a-z0-9-]+)\)/g;
// Each authored alias replaced by the expected query; an unknown alias stays as written.
export const expand = (css, queries) => css.replace(ALIAS, (m, name) => queries[name] ?? m);
export function definitions(css) {
  const stmts = stripComments(css).split(";").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  return stmts.map((s) => { const m = s.match(/^@custom-media (--[a-z0-9-]+) (\(.+\))$/); return m ? { name: m[1], query: m[2] } : { other: s }; });
}

async function staticChecks(E) {
  const ck = (group, ok, detail) => check("static", group, ok, detail);
  const Q = E.custom_media, aliases = Object.keys(Q);
  // definitions
  const defs = definitions(readFileSync(MEDIA, "utf8"));
  for (const d of defs) ck("definitions", !d.other, () => `media.css holds a statement that is not @custom-media: ${d.other}`);
  const named = defs.filter((d) => d.name);
  ck("definitions", new Set(named.map((d) => d.name)).size === named.length, () => `duplicate definition in ${named.map((d) => d.name)}`);
  for (const a of aliases) {
    const d = named.find((x) => x.name === a);
    ck("definitions", d && d.query === Q[a], () => `media.css ${a}: ${d?.query ?? "missing"} != ${Q[a]}`);
  }
  for (const d of named.filter((x) => !(x.name in Q))) ck("definitions", false, `media.css defines ${d.name}, not an ADR-0013 alias`);

  // fixture (precondition)
  const inputs = FILES.map((f) => ({ path: join(FIXTURE, f), css: readFileSync(join(FIXTURE, f), "utf8") }));
  for (const f of inputs) {
    const used = preludes(f.css);
    for (const p of used) ck("fixture", /^\(--io-breakpoint-[a-z0-9-]+\)$/.test(p) && p.slice(1, -1) in Q, () => `${f.path}: width query ${p} is not one ADR-0013 alias`);
    ck("fixture", JSON.stringify(used.map((p) => p.slice(1, -1)).sort()) === JSON.stringify([...aliases].sort()), () => `${f.path}: aliases used ${used} != each of ${aliases} once`);
  }

  // the chain under test
  const { build, versions } = await import("./chain.mjs");
  report.versions = versions();
  const out = await build({ files: inputs, mediaFile: MEDIA, variant: VARIANT });
  ck("expansion", out.warnings.length === 0, () => `chain warnings: ${out.warnings.join(" | ")}`);
  const bundleIn = inputs.map((f) => f.css).join("\n");
  const targets = [
    ...inputs.map((f, i) => ({ where: `development ${FILES[i]}`, input: f.css, output: out.development[FILES[i]] })),
    { where: "production bundle.css", input: bundleIn, output: out.production["bundle.css"] },
  ];
  for (const t of targets) {
    const want = preludes(t.input).map((p) => expand(p, Q)), got = preludes(t.output);
    ck("expansion", got.length === want.length, () => `${t.where}: ${got.length} media preludes != ${want.length}`);
    want.forEach((w, i) => ck("expansion", got[i] === w, () => `${t.where}: prelude ${i + 1} ${got[i]} != ${w}`));
    ck("expansion", squash(t.output) === squash(expand(t.input, Q)), () => `${t.where}: output differs from the input beyond the expanded preludes`);
    // ADR-0013 build check: no alias and no definition reaches a browser
    const text = stripComments(t.output);
    ck("output", !/@custom-media\b/.test(text), () => `${t.where}: @custom-media in browser-facing output`);
    ck("output", !preludes(t.output).some((p) => p.includes("--io-breakpoint-")), () => `${t.where}: --io-breakpoint- in a media prelude: ${preludes(t.output).filter((p) => p.includes("--io-breakpoint-"))}`);
    ck("output", !text.includes("--io-breakpoint-"), () => `${t.where}: --io-breakpoint- in browser-facing output`);
  }
  // development source maps; none in production
  inputs.forEach((f, i) => {
    const m = out.development[FILES[i]].match(MAP);
    let map = null;
    try { map = m && JSON.parse(Buffer.from(m[1], "base64").toString("utf8")); } catch {}
    ck("sourcemap", map && map.sources?.length === 1 && map.sources[0].endsWith(FILES[i]) && map.sourcesContent?.[0] === f.css,
      () => `development ${FILES[i]}: no inline source map of its own source`);
  });
  ck("sourcemap", !/sourceMappingURL/.test(out.production["bundle.css"]), "production bundle.css carries a source map");
  ck("build-parity", squash(out.production["bundle.css"]) === squash(FILES.map((f) => out.development[f]).join("\n")),
    "production bundle.css differs from the development outputs in import order");
  report.outputs = Object.fromEntries([...Object.entries(out.development), ...Object.entries(out.production)].map(([k, v]) =>
    [k, { sha256: createHash("sha256").update(v).digest("hex"), preludes: preludes(v) }]));
  return { inputs, out };
}

// ---------- browsers ----------
const pageHtml = (sheets) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>iodisUI custom-media probe</title>
${sheets.map((s) => `<link rel="stylesheet" href="${s}">`).join("\n")}
<script src="/probe.js"></script></head>
<body><div class="fixture-global"></div><div class="fixture-page"></div></body></html>
`;

async function suite(b, E, server, expectedMedia) {
  const name = b.name, ck = (group, ok, detail) => check(name, group, ok, detail);
  const Q = E.custom_media, ranges = E.viewport_table.map((r) => r.range);
  const aliasRange = (a) => a.replace("--io-breakpoint-", "");
  const viewportNames = Object.keys(E.owners).filter((n) => E.owners[n] === "viewport").sort();
  const markers = ["--fixture-range", ...Object.keys(Q).map((a) => `--fixture-${aliasRange(a)}`)];
  const READ = `(() => { const out = {}; for (const [f, sel] of Object.entries(${JSON.stringify(SELECTORS)})) {
      const c = getComputedStyle(document.querySelector(sel)); out[f] = ${JSON.stringify(markers)}.map((m) => c.getPropertyValue(m).trim() || null); }
    const r = getComputedStyle(document.documentElement); out.grid = ${JSON.stringify(viewportNames)}.map((n) => r.getPropertyValue(n)); return out; })()`;
  const LOAD = `(() => [...document.styleSheets].map((s) => { const media = []; const walk = (rules) => { for (const r of rules) {
      if (r instanceof CSSMediaRule) media.push(r.media.mediaText); if (r.cssRules) walk(r.cssRules); } }; walk(s.cssRules);
      return { file: new URL(s.href).pathname.split("/").pop(), media }; }))()`;
  const engineQuery = (q) => b.eval(`matchMedia(${JSON.stringify(q)}).media`);
  // expected markers in one file at one range: each alias on exactly when its range is at or below the current range
  const want = (range) => [range, ...Object.keys(Q).map((a) => (ranges.indexOf(range) >= ranges.indexOf(aliasRange(a)) ? "on" : null))];
  const compare = (group, where, got, range) => {
    for (const f of FILES) {
      const w = want(range);
      markers.forEach((m, i) => ck(group, got[f][i] === w[i], () => `${where} ${f} ${m}: ${got[f][i]} != ${w[i]}`));
    }
  };
  const devResults = new Map();

  for (const font of [16, 32]) {
    const supported = await b.group({ scheme: "light", font });
    const widths = E.widths.filter((w) => w.font === font);
    if (!supported) {
      report.notCovered.push({ browser: name, what: `default font ${font}px`, contexts: widths.length * 2, reason: "the engine driver cannot emulate this default font size" });
      continue;
    }
    for (const build of ["development", "production"]) {
      const tag = `${build} ${font}px`;
      await b.viewport(E.surface_width.width);
      await b.goto(`${server}/${build}/`);
      const sheets = await b.eval(LOAD);
      const wantSheets = build === "development" ? ["tokens.css", ...FILES] : ["tokens.css", "bundle.css"];
      if (!ck("load", JSON.stringify(sheets.map((s) => s.file)) === JSON.stringify(wantSheets), `${tag}: sheets ${sheets.map((s) => s.file)}`)) continue;
      for (const s of sheets.filter((x) => x.file !== "tokens.css")) {
        const exp = expectedMedia[s.file];
        ck("load", s.media.length === exp.length, () => `${tag} ${s.file}: ${s.media.length} media rules != ${exp.length}`);
        for (let i = 0; i < exp.length; i++) {
          const engine = await engineQuery(exp[i]);
          ck("load", s.media[i] === engine && engine !== "not all", () => `${tag} ${s.file}: media rule ${i + 1} ${s.media[i]} != ${engine} (${exp[i]})`);
        }
      }
      for (const w of widths) {
        await b.viewport(w.width);
        let env;
        const settled = (e) => e.widthMatches && e.innerWidth === w.width && e.vw === `${w.width}px`;
        for (let t = 0; t < 50; t++) { env = await b.eval(`__io.env(${w.width}, ${font})`); if (settled(env)) break; await new Promise((r) => setTimeout(r, 100)); }
        const where = `${tag} @${w.width}px`;
        if (!ck("environment", settled(env) && env.mediaEm && env.medium === `${font}px` && env.rootFont === `${font}px`, () => `${where}: ${JSON.stringify(env)}`)) continue;
        const got = await b.eval(READ);
        compare("breakpoints", `${where} (range ${w.range})`, got, w.range);
        viewportNames.forEach((n, i) => { const g = canonical(got.grid[i]); ck("consistency", g === E.ranges[w.range][n], () => `${where} tokens.css ${n}: ${g} != ${E.ranges[w.range][n]} (range ${w.range})`); });
        const k = `${font}px @${w.width}px`, snap = JSON.stringify(got);
        if (build === "development") devResults.set(k, snap);
        else ck("dev-prod", devResults.get(k) === snap, () => `${k}: production ${snap} != development ${devResults.get(k)}`);
        if (font === E.author_font.font && E.author_font.widths.includes(w.width)) {
          await b.eval(`(document.documentElement.style.fontSize = "${E.author_font.author_root_px}px", 0)`);
          const a = await b.eval(READ), root = await b.eval("getComputedStyle(document.documentElement).fontSize");
          await b.eval(`(document.documentElement.style.fontSize = "", 0)`);
          ck("author-font", root === `${E.author_font.author_root_px}px`, `${where}: author root font ${root}`);
          compare("author-font", `${where} author root ${E.author_font.author_root_px}px (range ${E.author_font.ranges[String(w.width)]})`, a, E.author_font.ranges[String(w.width)]);
        }
      }
    }
  }
  // Information only: the unprocessed aliases and media.css loaded directly (ADR-0013: no engine ships @custom-media).
  await b.group({ scheme: "light", font: 16 });
  await b.viewport(E.surface_width.width);
  await b.goto(`${server}/native/`);
  const nat = await b.eval(READ), sheets = await b.eval(LOAD);
  report.native.push({ browser: name, width: E.surface_width.width, expectedRange: E.widths.find((w) => w.width === E.surface_width.width && w.font === 16).range,
    global: nat["global.css"], page: nat["page.module.css"], mediaText: sheets.filter((s) => FILES.includes(s.file)).map((s) => s.media) });
}

async function main() {
  const watchdog = setTimeout(() => { console.error(`WATCHDOG: run exceeded ${RUN_MS} ms`); drivers.killAll(); report.error = "deadline"; finish(3); }, RUN_MS);
  const E = expectations();
  report.expectations = { source: E.source, provenance_checks: E.provenance_checks, custom_media: E.custom_media, widths: E.widths.length };
  report.sha256 = Object.fromEntries([["media.css", MEDIA], ["tokens.css", TOKENS_CSS]].map(([k, p]) => [k, createHash("sha256").update(readFileSync(p)).digest("hex")]));
  const { inputs, out } = await staticChecks(E);
  if (BROWSERS.length) {
    const files = {
      development: { "tokens.css": readFileSync(TOKENS_CSS, "utf8"), ...out.development },
      production: { "tokens.css": readFileSync(TOKENS_CSS, "utf8"), ...out.production },
      native: { "tokens.css": readFileSync(TOKENS_CSS, "utf8"), "media.css": readFileSync(MEDIA, "utf8"), ...Object.fromEntries(inputs.map((f, i) => [FILES[i], f.css])) },
    };
    const pages = { development: pageHtml(["tokens.css", ...FILES]), production: pageHtml(["tokens.css", "bundle.css"]), native: pageHtml(["tokens.css", "media.css", ...FILES]) };
    // Expected media rules per served sheet, in order: the authored aliases mapped to the resolver queries.
    const expectedMedia = Object.fromEntries([...inputs.map((f, i) => [FILES[i], preludes(f.css)]), ["bundle.css", inputs.flatMap((f) => preludes(f.css))]]
      .map(([k, ps]) => [k, ps.map((p) => expand(p, E.custom_media))]));
    const probe = readFileSync(join(BROWSER_DIR, "probe.js"));
    const server = createServer((req, res) => {
      const url = req.url.split("?")[0], m = url.match(/^\/(development|production|native)\/([\w.]*)$/);
      const body = url === "/probe.js" ? probe : m ? (m[2] ? files[m[1]][m[2]] : pages[m[1]]) : null;
      const type = !body ? "text/plain" : url.endsWith(".css") ? "text/css" : url.endsWith(".js") ? "text/javascript" : "text/html";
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
          : name === "webkit" ? drivers.webkit({ packageDir: BROWSER_DIR }) : Promise.reject(new Error(`unknown browser ${name}`)));
        const t0 = Date.now();
        await suite(b, E, base, expectedMedia);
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
  clearTimeout(watchdog);
  finish(0);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) main().catch((e) => { console.error("HARNESS ERROR", e); drivers.killAll(); check("all", "harness", false, String(e.message ?? e)); finish(2); });
