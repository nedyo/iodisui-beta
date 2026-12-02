// Deterministic acceptance checks without a browser. Test harness, not candidate code. No dependencies beyond the build.
// - repeatability: two fresh builds and the tracked generated/ outputs are byte-identical;
// - property list: generated/properties.json equals the independent owner list in expected/expected.json;
// - media.css: exactly the five ADR-0013 aliases; tokens.css: no Primitive or Brand property;
// - mutations (Audit 007): each fails the build with its own error and writes no output.
// With --legacy <repo>, also re-derives fixture/tokens and expected/expected.json from the pinned legacy revision.
//
// Usage: node experiments/002-token-compiler/tests/static.mjs [--legacy <legacy-repo-root>] [--out <results.json>]
// Exit: 0 all checks pass, 1 a check failed.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const opt = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const OUT = resolve(opt("--out") ?? join(EXP, "evidence", "static.json"));
const BUILD = join(EXP, "compiler", "build.mjs");
const FILES = ["tokens.css", "media.css", "properties.json"];
const E = JSON.parse(readFileSync(join(EXP, "expected", "expected.json"), "utf8"));
const TMP = mkdtempSync(join(tmpdir(), "io-sd-static-"));
const checks = [];
const check = (name, pass, detail) => checks.push({ name, status: pass ? "pass" : "fail", ...(pass ? {} : { detail }) });
const build = (tokens, out) => spawnSync(process.execPath, [BUILD, "--tokens", tokens, "--out", out], { encoding: "utf8", timeout: 120000 });
const FIXTURE = join(EXP, "fixture", "tokens");

try {
  if (opt("--legacy")) for (const s of ["extract-fixture.py", "expected.py"]) {
    const r = spawnSync("python", ["-I", join(EXP, "scripts", s), resolve(opt("--legacy")), "--check"], { encoding: "utf8", timeout: 120000 });
    check(`${s} --check reproduces the tracked file(s) from the pinned legacy revision`, r.status === 0, (r.stdout + r.stderr).trim());
  }

  // Repeatability: identical inputs give byte-identical outputs (and match the tracked generated/ files).
  const runs = ["a", "b"].map((k) => { const out = join(TMP, `run-${k}`); return { out, r: build(FIXTURE, out) }; });
  check("two fresh builds succeed", runs.every(({ r }) => r.status === 0), runs.map(({ r }) => r.stderr));
  for (const f of FILES) {
    const [a, b] = runs.map(({ out }) => existsSync(join(out, f)) ? readFileSync(join(out, f)) : null);
    const tracked = existsSync(join(EXP, "generated", f)) ? readFileSync(join(EXP, "generated", f)) : null;
    check(`${f}: byte-identical across two runs and equal to generated/${f}`, a && b && a.equals(b) && tracked && a.equals(tracked), { a: a?.length, b: b?.length, tracked: tracked?.length });
  }

  // Property list: exactly the fixture's public names and owners.
  const props = JSON.parse(readFileSync(join(runs[0].out, "properties.json"), "utf8"));
  check("properties.json equals the independent public names and owners", JSON.stringify(props) === JSON.stringify(E.owners), { props, expected: E.owners });

  // media.css: the five @custom-media aliases (ADR-0013), nothing else.
  const media = readFileSync(join(runs[0].out, "media.css"), "utf8").split("\n").filter((l) => l && !l.startsWith("/*"));
  const wantMedia = Object.entries(E.media_aliases).map(([n, q]) => `@custom-media ${n} ${q};`);
  check("media.css holds exactly the five breakpoint aliases", JSON.stringify(media) === JSON.stringify(wantMedia), { media, wantMedia });

  // tokens.css: browser-ready (no @custom-media, @import or alias in a media prelude) and only public properties.
  const css = readFileSync(join(runs[0].out, "tokens.css"), "utf8");
  const declared = [...new Set([...css.matchAll(/(--io-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))].sort();
  check("tokens.css declares exactly the public properties", JSON.stringify(declared) === JSON.stringify(Object.keys(E.owners).sort()), declared);
  check("tokens.css has no @custom-media, @import or --io-breakpoint- reference", !/@custom-media|@import|--io-breakpoint-/.test(css));

  // Mutations: each must fail before any output is written, with the check that detects it.
  const set = (tree, path, token) => { const ks = path.split("."); let n = tree; for (const k of ks.slice(0, -1)) n = n[k] ??= {}; n[ks.at(-1)] = token; };
  const MUTATIONS = [
    ["missing alias", /could not be found/i, (f) => set(f["semantic.light.json"], "color.text.link.default", { $type: "color", $value: "{brand.accent.light.99}" })],
    ["wrong-type alias", /color\.text\.link\.default \(\$type color\) references \{font\.weight\.semibold\}/, (f) => set(f["semantic.light.json"], "color.text.link.default", { $type: "color", $value: "{font.weight.semibold}" })],
    ["same-type cycle", /circular/i, (f) => {
      set(f["semantic.light.json"], "color.status.info.text", { $type: "color", $value: "{color.status.danger.text}" });
      set(f["semantic.light.json"], "color.status.danger.text", { $type: "color", $value: "{color.status.info.text}" });
    }],
    ["CSS-name collision", /CSS name collision: .*color\.text\.link-default/, (f) => { for (const m of ["light", "dark"]) set(f[`semantic.${m}.json`], "color.text.link-default", { $type: "color", $value: `{brand.accent.${m}.11}` }); }],
    ["segment-prefix conflict", /color\.text\.link is a segment prefix of color\.text\.link\.default/, (f) => {
      for (const m of ["light", "dark"]) Object.assign(f[`semantic.${m}.json`].color.text.link, { $type: "color", $value: `{brand.accent.${m}.11}` });
    }],
    ["path claimed by two owners", /grid\.columns is claimed by two owners: density, viewport/, (f) => { for (const d of ["default", "compact"]) set(f[`density.${d}.json`], "grid.columns", { $type: "number", $value: "{primitive.grid.columns.4}" }); }],
  ];
  for (const [name, expect, mutate] of MUTATIONS) {
    const dir = join(TMP, `mut-${name.replace(/\W+/g, "-")}`), out = join(dir, "out");
    cpSync(FIXTURE, join(dir, "tokens"), { recursive: true });
    const files = Object.fromEntries(readdirSync(join(dir, "tokens")).map((f) => [f, JSON.parse(readFileSync(join(dir, "tokens", f), "utf8"))]));
    mutate(files);
    for (const [f, t] of Object.entries(files)) writeFileSync(join(dir, "tokens", f), JSON.stringify(t, null, 2) + "\n");
    const r = build(join(dir, "tokens"), out);
    const msg = (r.stderr + r.stdout).replace(/\x1b\[[0-9;]*m/g, "");
    const leftovers = readdirSync(dir).filter((f) => f.startsWith("out"));
    check(`mutation: ${name} fails before output is written`, r.status === 1 && expect.test(msg) && !leftovers.length,
      { status: r.status, leftovers, message: msg.trim().split("\n").slice(0, 6) });
  }
} finally {
  rmSync(TMP, { recursive: true, force: true });
}
const failed = checks.filter((c) => c.status === "fail");
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ node: process.version, legacy_revision: E.legacy_revision, checks, summary: { total: checks.length, passed: checks.length - failed.length, failed: failed.map((c) => c.name) } }, null, 2) + "\n");
console.log(`${failed.length ? "FAIL" : "OK"}: ${checks.length - failed.length}/${checks.length} static checks`);
for (const c of failed) console.log("  FAIL", c.name, JSON.stringify(c.detail ?? null).slice(0, 800));
process.exit(failed.length ? 1 : 0);
