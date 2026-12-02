// Negative controls for tests/chromium.mjs: each applies one regression to a copy of generated/tokens.css and requires
// the probe to exit 1 with the named checks failing. Test harness, not candidate code.
// Usage: node experiments/002-token-compiler/tests/negative-controls.mjs [--out <results.json>]
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : join(EXP, "evidence", "negative-controls.json"));
const css = readFileSync(join(EXP, "generated", "tokens.css"), "utf8");
const once = (from, to) => (s) => { if (!s.includes(from)) throw new Error(`control text not found: ${from}`); return s.replace(from, to); };
const all = (from, to) => (s) => { if (!s.includes(from)) throw new Error(`control text not found: ${from}`); return s.replaceAll(from, to); };
const CONTROLS = [
  ["brand selector overlap", once(`:root:not([data-brand="synthetic"])[data-mode="dark"] {`, `:root[data-mode="dark"] {`), /brand synthetic, mode dark, .*-> synthetic\/dark/],
  ["density block without exclusivity", once(`:root:not([data-density="compact"]) {`, `:root {`), /density compact -> .*\/compact/],
  ["PAGE inline weight 400", once(`--io-context-link-inline-weight: initial;`, `--io-context-link-inline-weight: 400;`), /surface page --io-context-link-inline-weight = initial|surface inheritance/],
  ["overlapping viewport interval", once(`(40em <= width < 48em)`, `(39em <= width < 48em)`), /639px at 16px default font/],
  ["compact gap equals default", once(`--io-space-gap-sm: 0.25rem;`, `--io-space-gap-sm: 0.5rem;`), /density compact -> /],
  ["wrong color-scheme", once(`[data-mode="dark"] {\n  color-scheme: dark;`, `[data-mode="dark"] {\n  color-scheme: light;`), /mode dark, .*-> iodis\/dark/],
  ["alpha within one 8-bit step", all(`0.0588`, `0.0600`), /-> .*\/light\//],
  ["surface var() to a non-emitted property", once(`var(--io-color-status-info-text)`, `var(--io-primitive-color-blue-light-11)`), /surface info --io-context-link-default|surface inheritance/],
];
const results = [];
for (const [name, mutate, expect] of CONTROLS) {
  const dir = mkdtempSync(join(tmpdir(), "io-sd-neg-"));
  writeFileSync(join(dir, "tokens.css"), mutate(css));
  const r = spawnSync(process.execPath, [join(EXP, "tests", "chromium.mjs"), "--css", join(dir, "tokens.css"), "--out", join(dir, "r.json")], { encoding: "utf8", timeout: 330000 });
  let failed = [], harness = null;
  try { failed = JSON.parse(readFileSync(join(dir, "r.json"), "utf8")).summary.failed; } catch (e) { harness = `no results file (${e.code ?? e.message}); stderr: ${(r.stderr || "").trim().slice(-400)}; stdout: ${(r.stdout || "").trim().slice(-200)}`; }
  rmSync(dir, { recursive: true, force: true });
  const ok = r.status === 1 && failed.some((n) => expect.test(n));
  results.push({ control: name, status: ok ? "pass" : "fail", exit: r.status, failedChecks: failed.length, sample: failed.slice(0, 4), ...(harness ? { harness } : {}) });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: exit ${r.status}, ${failed.length} checks failed${harness ? " | " + harness : ""}`);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ baseline: "generated/tokens.css", results }, null, 2) + "\n");
process.exit(results.every((r) => r.status === "pass") ? 0 : 1);
