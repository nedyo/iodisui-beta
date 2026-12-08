// Phase 2D.3 negative controls for consume.mjs. Each control breaks one thing in a scratch copy (the PostCSS chain, the
// tracked media.css or tokens.css, or the fixture) and runs the custom-media check in one engine. A control passes only
// when the run exits 1, the set of failing check groups equals the expected set exactly, and every recorded failure
// matches the control's pattern. H1 is the 2D.2 harness self-control, repeated here because this check reuses the
// Firefox default-font emulation.
//
// Usage: node packages/tokens/media/negative-controls.mjs [--browsers chromium,firefox,webkit] [--only M1,M5]
//          [--out <results.json>] [--jobs <n>]
// Exit: 0 every control behaved as expected, 1 otherwise.
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { once } from "../browser/negative-controls.mjs";

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, "..", "..", "..");
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const ENGINES = opt("--browsers", "chromium,firefox,webkit").split(",");
const ONLY = opt("--only", null)?.split(",");
const OUT = opt("--out", null);
const JOBS = Number(opt("--jobs", 2));
export const MEDIA = readFileSync(join(ROOT, "packages", "tokens", "generated", "media.css"), "utf8");
export const TOKENS_CSS = readFileSync(join(ROOT, "packages", "tokens", "generated", "tokens.css"), "utf8");
export const FIXTURE = join(HERE, "fixture");

// Failures that an unexpanded alias causes in the browser: the engine keeps the alias text, so no aliased rule applies.
const UNEXPANDED = { load: /media rule \d+ \(--io-breakpoint-\w+\) != \(width >= \d+em\)/, breakpoints: /--fixture-\w+: (base|sm|md|lg|xl|null) != (sm|md|lg|xl|2xl|on)/,
  "author-font": /author root 32px .*--fixture-\w+: (base|null) != (sm|md|lg|xl|on)/ };

// expect: { groups: { group: pattern every recorded failure must match } }, optionally per engine.
export const CONTROLS = [
  // ---- the chain ----
  { id: "M1", name: "postcss-custom-media without @csstools/postcss-global-data", args: ["--chain", "no-global-data"],
    expect: { groups: { expansion: /prelude \d+ \(--io-breakpoint-\w+\) != \(width >= \d+em\)|beyond the expanded preludes/, output: /--io-breakpoint-/, ...UNEXPANDED } } },
  { id: "M2", name: "plugins in the wrong order (custom-media before global-data)", args: ["--chain", "reversed"],
    expect: { groups: { expansion: /prelude \d+ \(--io-breakpoint-\w+\) != \(width >= \d+em\)|beyond the expanded preludes/, output: /--io-breakpoint-/, ...UNEXPANDED } } },
  { id: "M3", name: "production CSS Module processed without injection (review A13-01)", args: ["--chain", "production-module-alone"],
    expect: { groups: { expansion: /^production bundle\.css: /, output: /^production bundle\.css: /, "build-parity": /production bundle\.css differs/,
      load: /^production \d+px bundle\.css: media rule ([6-9]|10) \(--io-breakpoint-/, breakpoints: /^production .* page\.module\.css /,
      "author-font": /^production .* page\.module\.css /, "dev-prod": /production .* != development/ } } },
  { id: "M4", name: "custom-media with preserve: true (authored alias rules kept)", args: ["--chain", "preserve"],
    expect: { groups: { expansion: /media preludes != 5|media preludes != 10|prelude \d+ |beyond the expanded preludes/, output: /--io-breakpoint-/, load: /: (\d+ media rules != (5|10)|media rule \d+ \((--io-breakpoint-\w+|width >= \d+em)\) != \(width >= \d+em\))/ } } },
  // ---- the artifact under test ----
  { id: "M5", name: "media.css sm bound 41em instead of 40em", media: once(`--io-breakpoint-sm (width >= 40em)`, `--io-breakpoint-sm (width >= 41em)`),
    expect: { groups: { definitions: /--io-breakpoint-sm: \(width >= 41em\) != \(width >= 40em\)/, expansion: /\(width >= 41em\) != \(width >= 40em\)|beyond the expanded preludes/,
      load: /\(width >= 41em\) != \(width >= 40em\)/, breakpoints: /(16px @640px|32px @1280px) \(range sm\)/, "author-font": /@640px author root/ } } },
  { id: "M6", name: "media.css without the 2xl definition", media: once(`@custom-media --io-breakpoint-2xl (width >= 96em);\n`, ``),
    expect: { groups: { definitions: /--io-breakpoint-2xl: missing/, expansion: /\(--io-breakpoint-2xl\) != \(width >= 96em\)|beyond the expanded preludes/, output: /--io-breakpoint-/,
      load: /\(--io-breakpoint-2xl\) != \(width >= 96em\)/, breakpoints: /\(range 2xl\) .*--fixture-(range: xl != 2xl|2xl: null != on)/ } } },
  { id: "M7", name: "media.css md bound in px (768px) instead of em", media: once(`--io-breakpoint-md (width >= 48em)`, `--io-breakpoint-md (width >= 768px)`),
    expect: { groups: { definitions: /--io-breakpoint-md: \(width >= 768px\)/, expansion: /\(width >= 768px\) != \(width >= 48em\)|beyond the expanded preludes/,
      load: /\(width >= 768px\) != \(width >= 48em\)/, breakpoints: / 32px @\d+px \(range (sm|base)\) .*--fixture-(range: md != (sm|base)|md: on != null)/ } },
    webkit: { groups: { definitions: /--io-breakpoint-md: \(width >= 768px\)/, expansion: /\(width >= 768px\) != \(width >= 48em\)|beyond the expanded preludes/,
      load: /\(width >= 768px\) != \(width >= 48em\)/ }, note: "the px bound differs only at a 32px default font, which the WebKit driver cannot emulate; the static and load checks still fail" } },
  { id: "M8", name: "tokens.css lg interval starting at 65em while media.css says 64em", tokensCss: once(`(64em <= width < 80em)`, `(65em <= width < 80em)`),
    expect: { groups: { consistency: /(16px @1024px|32px @2048px) tokens\.css --io-grid-\w+: null != /} },
    webkit: { groups: { consistency: /16px @1024px tokens\.css --io-grid-\w+: null != / } } },
  // ---- the fixture (authoring rules) ----
  { id: "M9", name: "fixture uses an unknown alias (--io-breakpoint-3xl), which the plugin passes through silently",
    fixture: { "global.css": once(`@media (--io-breakpoint-2xl)`, `@media (--io-breakpoint-3xl)`) },
    expect: { groups: { fixture: /global\.css: (width query \(--io-breakpoint-3xl\) is not one ADR-0013 alias|aliases used)/, output: /development global\.css|production bundle\.css/,
      breakpoints: /\(range 2xl\) global\.css --fixture-(range: xl != 2xl|2xl: null != on)/ } } },
  { id: "M10", name: "fixture writes a literal width instead of the alias", fixture: { "page.module.css": once(`@media (--io-breakpoint-sm)`, `@media (width >= 40em)`) },
    expect: { groups: { fixture: /page\.module\.css: (width query \(width >= 40em\) is not one ADR-0013 alias|aliases used)/ } } },
  // ---- harness self-control ----
  { id: "H1", name: "Firefox default font emulated in the Western group only", engines: ["firefox"], args: ["--firefox-font-groups", "x-western"],
    expect: { groups: { environment: / 32px @\d+px: .*"mediaEm":false/ } } },
];

function run(control, engine, dir) {
  const out = join(dir, `${engine}.json`), extra = [...(control.args ?? [])];
  if (control.media) { writeFileSync(join(dir, "media.css"), control.media(MEDIA)); extra.push("--media", join(dir, "media.css")); }
  if (control.tokensCss) { writeFileSync(join(dir, "tokens.css"), control.tokensCss(TOKENS_CSS)); extra.push("--tokens-css", join(dir, "tokens.css")); }
  if (control.fixture) {
    const fx = join(dir, "fixture");
    cpSync(FIXTURE, fx, { recursive: true });
    for (const [f, m] of Object.entries(control.fixture)) writeFileSync(join(fx, f), m(readFileSync(join(fx, f), "utf8")));
    extra.push("--fixture", fx);
  }
  return new Promise((res) => {
    const p = spawn(process.execPath, [join(HERE, "consume.mjs"), "--browsers", engine, "--out", out, "--examples", "1000000", ...extra], { stdio: ["ignore", "pipe", "pipe"] });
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

export function judge(control, engine, { code, report, log }) {
  const expect = control[engine] ?? control.expect;
  if (!report) return { ok: false, why: `no report (exit ${code}): ${log.trim().slice(-300)}` };
  const failing = report.groups.filter((g) => g.failures);
  const got = failing.map((g) => g.group).sort(), want = Object.keys(expect.groups).sort();
  if (code !== 1) return { ok: false, why: `exit ${code}: ${JSON.stringify(report.groups.find((g) => g.group === "harness")?.examples ?? log.trim().slice(-300))}`, got };
  if (JSON.stringify(want) !== JSON.stringify(got)) return { ok: false, why: `failing groups ${got.join(",")} != ${want.join(",")}`, got };
  for (const g of failing) {
    const bad = g.examples.filter((e) => !expect.groups[g.group].test(typeof e === "string" ? e : JSON.stringify(e)));
    if (bad.length) return { ok: false, why: `${g.group}: ${bad.length}/${g.examples.length} failures outside ${expect.groups[g.group]}: ${String(bad[0]).slice(0, 300)}`, got };
  }
  return { ok: true, why: failing.map((g) => `${g.group} ${g.failures}`).join(", "), got, failures: Object.fromEntries(failing.map((g) => [g.group, g.failures])) };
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
      const dir = mkdtempSync(join(tmpdir(), `io-2d3-neg-${c.id}-`));
      try {
        const r = judge(c, e, await run(c, e, dir));
        results.push({ id: c.id, control: c.name, engine: e, status: r.ok ? "pass" : "fail", ...r });
        console.log(`${r.ok ? "ok  " : "FAIL"} ${c.id} ${e}: ${c.name} | ${r.why}`);
      } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
    }
  }
  await Promise.all(Array.from({ length: JOBS }, worker));
  results.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }) || a.engine.localeCompare(b.engine));
  const failed = results.filter((r) => r.status !== "pass");
  console.log(`${failed.length ? "FAIL" : "OK"}: ${results.length - failed.length}/${results.length} control runs behaved as expected`);
  if (OUT) { mkdirSync(dirname(resolve(OUT)), { recursive: true }); writeFileSync(resolve(OUT), JSON.stringify({ baseline: "packages/tokens/generated/media.css", results }, null, 2) + "\n"); }
  process.exit(failed.length ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) main();
