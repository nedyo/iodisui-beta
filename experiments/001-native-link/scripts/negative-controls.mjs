// Negative controls for the Link pilot validator. Each control copies the fixture to a private temp directory, applies one
// targeted regression, runs validate.mjs against the copy with its own output directory, and checks that the corrected
// assertions for that regression fail. The committed fixture and evidence are never touched.
//
// Usage: node experiments/001-native-link/scripts/negative-controls.mjs [chromium] [firefox] [webkit] [--out <file>]
// Default: all three engines in parallel; writes evidence/negative-controls.json. Exit 0 only if every control is detected.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXP = resolve(HERE, "..");
const args = process.argv.slice(2);
const OUTFILE = resolve(args.includes("--out") ? args[args.indexOf("--out") + 1] : join(EXP, "evidence", "negative-controls.json"));
const ENGINES = args.filter((a, i) => ["chromium", "firefox", "webkit"].includes(a) && args[i - 1] !== "--out");
const RUN_BOUND_MS = 300000; // external wall-clock bound per validator run (the validator's own watchdog is 240 s)

// file: path inside fixture/; find: exact text that must occur exactly once (line endings normalised); replace: new text.
// expect: check-name patterns that must fail (per engine when an object). Every other failure is reported as collateral.
const CONTROLS = [
  { id: "baseline", note: "Unmodified copy: the harness itself must pass.", edits: [], expect: [] },
  {
    id: "active-rule-removed", note: "Delete the :active colour rule. Pressed-with-hover still gets the colour from :hover.",
    edits: [{ file: "link.css", find: ".io-link:active {\n  color: var(--io-context-link-hover);\n}\n", replace: "" }],
    expect: [/pressed without hover: colour/],
  },
  {
    id: "underline-removed-in-states", note: "Remove the label underline on hover, press and focus in normal colours only.",
    edits: [{ file: "link.css", append: "\n@media (forced-colors: none) {\n  .io-link:is(:hover, :active, :focus-visible) .io-link__label { text-decoration-line: none; }\n}\n" }],
    expect: [/: hover: underline/, /: pressed: underline/, /pressed without hover: underline/, /: focus: underline/, /wrapped focus: underline/, /focused \+ hovered: underline/],
  },
  {
    id: "underline-removed-forced-colors", note: "Remove the label underline in forced colors only.",
    edits: [{ file: "link.css", append: "\n@media (forced-colors: active) {\n  .io-link__label { text-decoration-line: none; }\n}\n" }],
    expect: [/forced colors, single: underline/, /forced colors, wrapped: underline/],
  },
  {
    id: "inset-shadow", note: "Make the inner focus shadow inset.",
    edits: [{ file: "link.css", find: "box-shadow: 0 0 0 var(--io-stroke-focus-inner) var(--io-color-focus-inner);", replace: "box-shadow: inset 0 0 0 var(--io-stroke-focus-inner) var(--io-color-focus-inner);" }],
    expect: [/focus ring computed/, /focus bands in pixels, single line/, /focus bands in pixels, every wrapped fragment/],
  },
  {
    id: "inner-band-page-colour", note: "Paint the inner band with the PAGE background token. On PAGE both resolve to the same colour, so computed values and natural-colour pixels cannot tell; the diagnostic colour can.",
    edits: [{ file: "link.css", find: "box-shadow: 0 0 0 var(--io-stroke-focus-inner) var(--io-color-focus-inner);", replace: "box-shadow: 0 0 0 var(--io-stroke-focus-inner) var(--io-color-bg-default);" }],
    expect: [/diagnostic inner colour reaches the computed shadow/, /focus bands in pixels, single line/, /focus bands in pixels, every wrapped fragment/],
  },
  {
    id: "clone-removed", note: "Remove both box-decoration-break declarations, so wrapped fragments lose the inner band at their inner ends.",
    edits: [
      { file: "link.css", find: "  -webkit-box-decoration-break: clone;\n", replace: "" },
      { file: "link.css", find: "  box-decoration-break: clone; /* every wrapped fragment gets its own closed inner band */\n", replace: "" },
    ],
    expect: [/box-decoration-break clone/, /focus bands in pixels, every wrapped fragment/, /focus bands in pixels at 320px/],
  },
  {
    id: "page-initial-unresolved", note: "Replace PAGE's literal initial with an unresolved custom property. The label still falls back to inherit, so weights cannot tell.",
    edits: [{ file: "tokens.css", find: "--io-context-link-inline-weight: initial;", replace: "--io-context-link-inline-weight: var(--io-unresolved-control);" }],
    expect: [/PAGE declares/],
  },
  {
    id: "forced-colors-shadow-kept", note: "Remove the explicit forced-colors shadow suppression (the audit 003 defect). Chromium and Firefox drop author shadows by themselves; the WebKit emulation does not.",
    edits: [{ file: "link.css", find: "\n  .io-link:focus-visible {\n    box-shadow: none;\n  }\n", replace: "\n" }],
    expect: { webkit: [/forced colors, single: inner shadow removed/, /forced colors, single: no inner band painted/, /forced colors, wrapped: inner shadow removed/, /forced colors, wrapped: no inner band painted/] },
  },
];

const killTree = (pid) => { if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore", timeout: 10000 }); else try { process.kill(pid, "SIGKILL"); } catch {} };
const norm = (s) => s.replace(/\r\n/g, "\n");

function prepare(control) {
  const dir = mkdtempSync(join(tmpdir(), `io-link-neg-${control.id}-`));
  const fixture = join(dir, "fixture");
  cpSync(join(EXP, "fixture"), fixture, { recursive: true });
  for (const e of control.edits) {
    const f = join(fixture, e.file);
    let s = norm(readFileSync(f, "utf8"));
    if (e.append) s += e.append;
    else {
      const n = s.split(e.find).length - 1;
      if (n !== 1) throw new Error(`${control.id}: expected exactly one match in ${e.file}, found ${n}`);
      s = s.replace(e.find, e.replace);
    }
    writeFileSync(f, s);
  }
  return { dir, fixture, out: join(dir, "out") };
}

function runValidator(engine, fixture, out) {
  return new Promise((res) => {
    const t0 = Date.now();
    const p = spawn(process.execPath, [join(HERE, "validate.mjs"), engine, "--fixture", fixture, "--out", out], { stdio: ["ignore", "pipe", "pipe"] });
    let log = ""; p.stdout.on("data", (d) => { log += d; }); p.stderr.on("data", (d) => { log += d; });
    const timer = setTimeout(() => { log += `\nEXTERNAL BOUND: killed after ${RUN_BOUND_MS} ms`; killTree(p.pid); }, RUN_BOUND_MS);
    p.on("close", (code) => { clearTimeout(timer); res({ code, log, ms: Date.now() - t0 }); });
  });
}

async function engineControls(engine) {
  const rows = [];
  for (const c of CONTROLS) {
    const prep = prepare(c);
    const r = await runValidator(engine, prep.fixture, prep.out);
    let results = null;
    try { results = JSON.parse(readFileSync(join(prep.out, "results.json"), "utf8")); } catch {}
    const failed = results ? results.checks.filter((k) => k.status === "fail").map((k) => k.name) : [];
    const expect = Array.isArray(c.expect) ? c.expect : c.expect[engine] ?? [];
    const targeted = expect.map((re) => ({ pattern: re.source, failing: failed.filter((n) => re.test(n)) }));
    const collateral = failed.filter((n) => !expect.some((re) => re.test(n)));
    const harnessOk = results && !results.error && (r.code === 0 || r.code === 1);
    const detected = c.id === "baseline" ? harnessOk && r.code === 0 && failed.length === 0 : harnessOk && expect.length > 0 && targeted.every((t) => t.failing.length > 0);
    const informational = c.id !== "baseline" && expect.length === 0;
    rows.push({
      control: c.id, note: c.note, exitCode: r.code, durationMs: r.ms,
      counted: results ? `${results.summary.passed}/${results.summary.total - results.summary.engineDefault.length}` : null,
      expectation: c.id === "baseline" ? "all counted checks pass" : informational ? "informational for this engine (no targeted failure expected)" : "targeted checks fail",
      result: informational ? "recorded" : detected ? (c.id === "baseline" ? "pass" : "detected") : "NOT DETECTED",
      targeted, collateral, harnessError: results?.error ?? (results ? null : r.log.slice(-800)),
    });
    console.log(`${engine.padEnd(8)} ${c.id.padEnd(32)} exit ${r.code} ${rows.at(-1).counted ?? "-"} -> ${rows.at(-1).result}${collateral.length ? ` (+${collateral.length} collateral)` : ""}`);
    rmSync(prep.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  return rows;
}

const engines = ENGINES.length ? ENGINES : ["chromium", "firefox", "webkit"];
const t0 = Date.now();
const perEngine = await Promise.all(engines.map(async (e) => [e, await engineControls(e)]));
const report = {
  date: new Date().toISOString(), durationMs: Date.now() - t0, fixtureSource: "experiments/001-native-link/fixture (copied per control)",
  controls: CONTROLS.map((c) => ({ id: c.id, note: c.note, edits: c.edits.map((e) => ({ file: e.file, ...(e.append ? { append: e.append } : { find: e.find, replace: e.replace }) })) })),
  engines: Object.fromEntries(perEngine),
};
const failures = perEngine.flatMap(([e, rows]) => rows.filter((r) => r.result === "NOT DETECTED").map((r) => `${e}: ${r.control}`));
report.summary = { allDetected: failures.length === 0, notDetected: failures };
writeFileSync(OUTFILE, JSON.stringify(report, null, 2) + "\n");
console.log(`${failures.length ? "FAIL" : "OK"}: ${relative(process.cwd(), OUTFILE)} in ${Math.round(report.durationMs / 1000)} s${failures.length ? "; not detected: " + failures.join(", ") : ""}`);
process.exit(failures.length ? 1 : 0);
