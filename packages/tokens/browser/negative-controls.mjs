// Phase 2D.2 negative controls for regression.mjs. Each control applies one regression to a scratch copy of the tracked
// packages/tokens/generated/tokens.css (or, for the harness self-control, weakens the Firefox emulation) and runs the browser suite.
// A control passes only when, in each engine, the run exits as expected, the set of failing check groups equals the
// expected set exactly, and every recorded failure matches the control's pattern.
//
// Retained from the Phase 1B pilot (tests/negative-controls.mjs in experiments/002), adapted to the full snapshot: P1-P8.
// Added for full-snapshot coverage: N1-N13. Harness self-control: H1.
//
// Usage: node packages/tokens/browser/negative-controls.mjs [--browsers chromium,firefox,webkit] [--only P1,N4]
//          [--out <results.json>] [--jobs <n>]
// Exit: 0 every control behaved as expected, 1 otherwise.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, "..", "..", "..");
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const ENGINES = opt("--browsers", "chromium,firefox,webkit").split(",");
const ONLY = opt("--only", null)?.split(",");
const OUT = opt("--out", null);
const JOBS = Number(opt("--jobs", 3));
export const CSS = readFileSync(join(ROOT, "packages", "tokens", "generated", "tokens.css"), "utf8");

// Replace `from` once; it must occur exactly `count` times (default 1) and `nth` picks the occurrence. all() replaces
// every occurrence and requires `count` of them.
export const once = (from, to, { count = 1, nth = 0 } = {}) => (s) => {
  const parts = s.split(from);
  if (parts.length - 1 !== count) throw new Error(`control text occurs ${parts.length - 1} times, expected ${count}: ${from}`);
  return parts.slice(0, nth + 1).join(from) + to + parts.slice(nth + 1).join(from);
};
export const all = (from, to, count) => (s) => {
  const n = s.split(from).length - 1;
  if (n !== count) throw new Error(`control text occurs ${n} times, expected ${count}: ${from}`);
  return s.replaceAll(from, to);
};
const AUTO = `:root:is([data-brand], :not([data-brand])):not([data-mode="light"], [data-mode="dark"]) {`;
const DARK = `:root:is([data-brand], :not([data-brand]))[data-mode="dark"] {`;
const PAGE = `:root, [data-surface="page"] {`;
const OVERLAY = `--io-shadow-overlay: 0px 4px 8px 0px rgba(12, 12, 16, 0.0588), 0px 16px 48px 0px rgba(12, 12, 16, 0.0784);`;

// expect: { groups: { group: pattern every recorded failure must match } }, optionally per engine; { pass: true } means
// the engine is expected not to detect the control (with the reason in `note`).
export const CONTROLS = [
  // ---- retained pilot controls ----
  { id: "P1", name: "brand fallback removed from the explicit dark rule", mutate: once(DARK, `:root[data-brand="iodis"][data-mode="dark"] {`),
    expect: { groups: { exclusivity: /brand=(-|acme|IODIS|)\/mode=dark\/.*0 color rules/, values: /brand=(-|acme|IODIS|)\/mode=dark\//, shadows: /brand=(-|acme|IODIS|)\/mode=dark\//, surfaces: /brand=(-|acme)\/mode=dark\// } } },
  { id: "P2", name: "density default rule without the compact exclusion", mutate: once(`:root:not([data-density="compact"]) {`, `:root {`),
    expect: { groups: { exclusivity: /density=compact.*: 2 density rules match/ } } },
  { id: "P3", name: "PAGE inline weight 400 instead of initial", mutate: once(`--io-context-link-inline-weight: initial;`, `--io-context-link-inline-weight: 400;`),
    expect: { groups: { "surface-rules": /--io-context-link-inline-weight: 400 != initial/, surfaces: /inline-weight: 400 != null|inline weight 400/ } } },
  { id: "P4", name: "overlapping viewport interval (39em lower bound for sm)", mutate: once(`(40em <= width < 48em)`, `(39em <= width < 48em)`),
    expect: { groups: { exclusivity: /(16px .* @639px|32px .* @1279px) .*: 2 viewport rules match/, values: /(16px .* @639px|32px .* @1279px) .*--io-grid-/, order: /(16px .* @639px|32px .* @1279px)/,
      "author-font": /16px .* @639px(: root 32px, 2 viewport rules| author root 32px --io-grid-)/ } },
    webkit: { groups: { exclusivity: /16px .* @639px .*: 2 viewport rules match/, values: /16px .* @639px .*--io-grid-/, order: /16px .* @639px/,
      "author-font": /16px .* @639px(: root 32px, 2 viewport rules| author root 32px --io-grid-)/ } } },
  { id: "P5", name: "compact gap-sm equal to default", mutate: once(`--io-space-gap-sm: 0.25rem;`, `--io-space-gap-sm: 0.5rem;`),
    expect: { groups: { values: /density=compact.*--io-space-gap-sm/, plain: /--io-space-gap-sm: 0\.5rem != 0\.25rem/ } } },
  { id: "P6", name: "wrong color-scheme in the explicit dark rule", mutate: once(`${DARK}\n  color-scheme: dark;`, `${DARK}\n  color-scheme: light;`),
    expect: { groups: { values: /mode=dark\/.*: color-scheme light/, plain: /color-scheme light/ } } },
  { id: "P7", name: "shadow alpha 0.0588 -> 0.0600 (within one 8-bit step)", mutate: all(`0.0588`, `0.0600`, 12),
    expect: { groups: { values: /--io-(color-shadow-key|shadow-\w+): raw .*0\.0600/, shadows: /custom property/, blocks: /0\.0600/, fallback: /0\.0600/ } } },
  { id: "P8", name: "surface var() to a non-emitted Primitive", mutate: once(`--io-context-link-default: var(--io-color-status-info-text);`, `--io-context-link-default: var(--io-primitive-color-blue-light-11);`),
    expect: { groups: { "surface-rules": /--io-context-link-default: var\(--io-primitive-color-blue-light-11\)/, surfaces: /\[[^\]]*info[^\]]*\] --io-context-link-default/ } } },
  // ---- targeted full-snapshot mutations ----
  { id: "N1", name: "dark-auto rule under prefers-color-scheme: light", mutate: once(`@media (prefers-color-scheme: dark) {`, `@media (prefers-color-scheme: light) {`),
    expect: { groups: { exclusivity: /system=(light|dark)\/.*: (2|0) color rules match/, values: /mode=(-|sepia|DARK|Light|)\//, shadows: /mode=(-|sepia|DARK|Light|)\//, surfaces: /mode=(-|sepia)\//, order: /mode=(-|sepia)\// } } },
  { id: "N2", name: "light-auto rule without the explicit-mode exclusion", mutate: once(AUTO, `:root:is([data-brand], :not([data-brand])) {`, { count: 2, nth: 0 }),
    expect: { groups: { exclusivity: /system=light\/.*: 2 color rules match/ } } },
  { id: "N3", name: "2xl lower bound exclusive (width > 96em)", mutate: once(`(width >= 96em)`, `(width > 96em)`),
    expect: { groups: { exclusivity: /(16px .* @1536px|32px .* @3072px) .*: 0 viewport rules match/, values: /(16px .* @1536px|32px .* @3072px) .*--io-grid-/ } },
    webkit: { groups: { exclusivity: /16px .* @1536px .*: 0 viewport rules match/, values: /16px .* @1536px .*--io-grid-/ } } },
  { id: "N4", name: "lg interval in px instead of em", mutate: once(`(64em <= width < 80em)`, `(1024px <= width < 1280px)`),
    expect: { groups: { exclusivity: / 32px .*viewport rules match/, values: / 32px .*--io-grid-/, order: /^32px / } },
    webkit: { pass: true, note: "only the 32px default font contexts can detect it, and the WebKit driver cannot emulate them" } },
  { id: "N5", name: "overlay shadow layers swapped in the light rules", mutate: all(OVERLAY, `--io-shadow-overlay: 0px 16px 48px 0px rgba(12, 12, 16, 0.0784), 0px 4px 8px 0px rgba(12, 12, 16, 0.0588);`, 3),
    expect: { groups: { values: /--io-shadow-overlay/, shadows: /--io-shadow-overlay/, blocks: /--io-shadow-overlay/, fallback: /--io-shadow-overlay/ } } },
  // At a 16px default font the rem geometry computes to the same px, so only the exact-unit checks see it; at 32px the
  // rem geometry doubles and the computed checks see it too (ADR-0011: shadow geometry stays in px).
  { id: "N6", name: "raised shadow geometry in rem (same computed px at 16px)", mutate: all(`0px 1px 2px 0px`, `0rem 0.0625rem 0.125rem 0rem`, 5),
    expect: { groups: { values: /--io-shadow-raised: raw | 32px .*--io-shadow-raised: computed /, shadows: /--io-shadow-raised: custom property| 32px .*--io-shadow-raised: computed /,
      blocks: /--io-shadow-raised/, fallback: /--io-shadow-raised/, plain: /--io-shadow-raised/ } },
    webkit: { groups: { values: /--io-shadow-raised: raw /, shadows: /--io-shadow-raised: custom property/, blocks: /--io-shadow-raised/, fallback: /--io-shadow-raised/, plain: /--io-shadow-raised/ } } },
  { id: "N7", name: "unknown surface resets to page", mutate: once(PAGE, `:root, [data-surface]:not([data-surface="info"], [data-surface="success"], [data-surface="warning"], [data-surface="danger"]) {`),
    expect: { groups: { "surface-rules": /unknown true/, surfaces: /\[(info|success|warning|danger) > unknown\]/ } } },
  { id: "N8", name: "info surface leaks to following siblings", mutate: once(`[data-surface="info"] {`, `[data-surface="info"], [data-surface="info"] ~ * {`),
    expect: { groups: { surfaces: /--io-context-|inline weight/, order: /surfaces/ } } },
  { id: "N9", name: "page rule no longer resets nested page surfaces", mutate: once(PAGE, `:root {`),
    expect: { groups: { "surface-rules": /matches surfaces ,/, surfaces: /> page\]|\[page|\[page > unknown\]/ } } },
  { id: "N10", name: "fallback rule not iodis Light", mutate: once(`--io-color-bg-default: #ffffff;`, `--io-color-bg-default: #0e0e10;`, { count: 3, nth: 0 }),
    expect: { groups: { blocks: /--io-color-bg-default: #0e0e10 != #ffffff/, fallback: /--io-color-bg-default: #0e0e10 != #ffffff/ } } },
  { id: "N11", name: "density default only for an explicit default attribute", mutate: once(`:root:not([data-density="compact"]) {`, `:root[data-density="default"] {`),
    expect: { groups: { exclusivity: /density=(-|cozy|COMPACT|): 0 density rules match/, values: /density=(-|cozy|COMPACT|) --io-/ } } },
  { id: "N12", name: "declaration dropped from the compact rule", mutate: once(`  --io-space-gap-sm: 0.25rem;\n`, ``),
    expect: { groups: { blocks: /missing --io-space-gap-sm/, values: /density=compact.*--io-space-gap-sm/, plain: /--io-space-gap-sm: null != 0\.25rem/ } } },
  { id: "N13", name: "explicit dark selector case-insensitive", mutate: once(DARK, `:root:is([data-brand], :not([data-brand]))[data-mode="dark" i] {`),
    expect: { groups: { exclusivity: /mode=DARK\//, values: /mode=DARK\//, shadows: /mode=DARK\// } } },
  // ---- harness self-control ----
  { id: "H1", name: "Firefox default font emulated in the Western group only", engines: ["firefox"], args: ["--firefox-font-groups", "x-western"], mutate: (s) => s,
    expect: { groups: { environment: / 32px .*"mediaEm":false/ } } },
];

function run(control, engine, dir) {
  const css = join(dir, "tokens.css"), out = join(dir, `${engine}.json`);
  writeFileSync(css, control.mutate(CSS));
  return new Promise((res) => {
    const p = spawn(process.execPath, [join(HERE, "regression.mjs"), "--browsers", engine, "--css", css, "--out", out, "--examples", "1000000", ...(control.args ?? [])], { stdio: ["ignore", "pipe", "pipe"] });
    let log = "";
    p.stdout.on("data", (d) => { log += d; }); p.stderr.on("data", (d) => { log += d; });
    const t = setTimeout(() => p.kill(), 900000);
    p.on("exit", (code) => {
      clearTimeout(t);
      let report = null;
      try { report = JSON.parse(readFileSync(out, "utf8")); } catch {}
      res({ code, report, log });
    });
  });
}

function judge(control, engine, { code, report, log }) {
  const expect = control[engine] ?? control.expect;
  if (!report) return { ok: false, why: `no report (exit ${code}): ${log.trim().slice(-300)}` };
  const failing = report.groups.filter((g) => g.failures);
  const got0 = failing.map((g) => g.group).sort();
  if (code === 2) return { ok: false, why: `harness error: ${JSON.stringify(report.groups.find((g) => g.group === "harness")?.examples ?? log.trim().slice(-300))}`, got: got0 };
  if (expect.pass) return { ok: code === 0 && !failing.length, why: code === 0 ? `undetected as expected: ${expect.note}` : `exit ${code}, failing ${failing.map((g) => g.group)}`, expectedUndetected: true };
  const want = Object.keys(expect.groups).sort(), got = failing.map((g) => g.group).sort();
  if (code !== 1) return { ok: false, why: `exit ${code}${code === 2 ? ": " + JSON.stringify(report.groups.find((g) => g.group === "harness")?.examples ?? log.trim().slice(-300)) : ""}`, got };
  if (JSON.stringify(want) !== JSON.stringify(got)) return { ok: false, why: `failing groups ${got.join(",")} != ${want.join(",")}`, got };
  for (const g of failing) {
    const bad = g.examples.filter((e) => !expect.groups[g.group].test(typeof e === "string" ? e : JSON.stringify(e)));
    if (bad.length) return { ok: false, why: `${g.group}: ${bad.length}/${g.examples.length} failures outside ${expect.groups[g.group]}: ${String(bad[0]).slice(0, 300)}`, got };
  }
  return { ok: true, why: got.map((x) => `${x} ${failing.find((g) => g.group === x).failures}`).join(", "), got };
}

async function main() {
  const jobs = [];
  for (const c of CONTROLS.filter((c) => !ONLY || ONLY.includes(c.id)))
    for (const e of ENGINES.filter((e) => !c.engines || c.engines.includes(e))) jobs.push({ c, e });
  const results = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const { c, e } = jobs[next++];
      const dir = mkdtempSync(join(tmpdir(), `io-2d2-neg-${c.id}-`));
      try {
        const r = judge(c, e, await run(c, e, dir));
        results.push({ id: c.id, control: c.name, engine: e, status: r.ok ? "pass" : "fail", ...r });
        console.log(`${r.ok ? "ok  " : "FAIL"} ${c.id} ${e}: ${c.name} | ${r.why}`);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
  }
  await Promise.all(Array.from({ length: JOBS }, worker));
  results.sort((a, b) => a.id.localeCompare(b.id) || a.engine.localeCompare(b.engine));
  const failed = results.filter((r) => r.status !== "pass");
  console.log(`${failed.length ? "FAIL" : "OK"}: ${results.length - failed.length}/${results.length} control runs behaved as expected`);
  if (OUT) { mkdirSync(dirname(resolve(OUT)), { recursive: true }); writeFileSync(resolve(OUT), JSON.stringify({ baseline: "packages/tokens/generated/tokens.css", results }, null, 2) + "\n"); }
  process.exit(failed.length ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) main();
