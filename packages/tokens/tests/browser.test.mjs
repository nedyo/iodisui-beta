// Phase 2D.2: fast checks of the browser regression tooling, without launching a browser. The browser suite itself runs
// with `npm run browsers` and its negative controls with `npm run browsers:controls` (see Audit 014).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { canonical, shadowLayers, topLevelBlocks } from "../browser/regression.mjs";
import { CONTROLS, CSS } from "../browser/negative-controls.mjs";

const HERE = import.meta.dirname;
const TOOLING = join(HERE, "..");
const BROWSER = join(TOOLING, "browser");
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");

function exportJSON(...args) {
  const r = spawnSync(PYTHON, ["-I", join(TOOLING, "independent", "export.py"), ...args], { encoding: "utf8", timeout: 120000, maxBuffer: 64 << 20 });
  assert.equal(r.error, undefined, String(r.error));
  return r;
}

test("export.py gives the independent expectations and the 2D.1 contexts plus the browser contexts", () => {
  const r = exportJSON();
  assert.equal(r.status, 0, r.stderr);
  const E = JSON.parse(r.stdout);
  assert.equal(E.provenance_checks, 20);
  assert.equal(Object.keys(E.owners).length, 205);
  assert.deepEqual(Object.keys(E.types).sort(), Object.keys(E.owners).sort());
  assert.deepEqual(Object.keys(E.theme).sort(), ["iodis/dark/compact", "iodis/dark/default", "iodis/light/compact", "iodis/light/default"]);
  assert.equal(E.states.filter((s) => !s.edge).length, 96);
  assert.ok(E.states.filter((s) => s.edge).every((s) => [s.brand, s.mode, s.density].some((v) => ["", "IODIS", "DARK", "Light", "COMPACT"].includes(v))));
  for (const font of [16, 32]) assert.deepEqual([...new Set(E.widths.filter((w) => w.font === font).map((w) => w.range))], ["base", "sm", "md", "lg", "xl", "2xl"]);
  // every ADR-0013 boundary, at both default font sizes: the last px below it and the first px at it
  for (const [font, bounds] of [[16, [640, 768, 1024, 1280, 1536]], [32, [1280, 1536, 2048, 2560, 3072]]])
    for (const b of bounds) assert.ok(E.widths.some((w) => w.font === font && w.width === b) && E.widths.some((w) => w.font === font && w.width === b - 1), `${b - 1}/${b} at ${font}px`);
  assert.equal(E.trees.length, 28);
  assert.equal(E.markup.key, "iodis/dark/compact");
  assert.deepEqual(E.gaps.length, 4);
});

test("export.py refuses --skip-provenance for the canonical inputs", () => {
  const r = exportJSON("--skip-provenance");
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /refused for the canonical tokens\/ directory/);
});

test("every negative control applies to the tracked tokens.css exactly as written", () => {
  assert.equal(CONTROLS.length, 22);
  for (const c of CONTROLS) {
    const out = c.mutate(CSS); // throws when the anchor text does not occur the declared number of times
    if (c.id.startsWith("H")) assert.equal(out, CSS, c.id); else assert.notEqual(out, CSS, c.id);
    assert.ok(c.expect.pass || Object.keys(c.expect.groups).length, c.id);
  }
});

test("narrow serialization equivalence, shadow parsing and rule reversal", () => {
  assert.equal(canonical("#ABCDEF"), "#abcdef");
  assert.equal(canonical(`'Sofia Sans',  system-ui`), `"Sofia Sans", system-ui`);
  assert.equal(canonical(""), null);
  assert.notEqual(canonical("0.12s"), canonical("120ms"));
  assert.notEqual(canonical("1.5rem"), canonical("24px"));
  const want = [{ lengths: ["0px", "1px", "2px", "0px"], rgb: [12, 12, 16], alpha: 0.06, alphaText: "0.06" }];
  assert.deepEqual(shadowLayers("rgba(12, 12, 16, 0.06) 0px 1px 2px 0px"), want);
  assert.deepEqual(shadowLayers("0px 1px 2px 0px rgba(12, 12, 16, 0.06)"), want);
  assert.deepEqual(shadowLayers("rgb(12 12 16 / 0.06) 0px 1px 2px 0px"), want);
  assert.equal(shadowLayers("rgba(0, 0, 0, 0.48) 0px 1px 2px 0px, rgba(0, 0, 0, 0.32) 0px 2px 8px 0px").length, 2);
  const blocks = topLevelBlocks(CSS);
  assert.equal(blocks.length, 19);
  assert.equal(blocks.join("\n").replace(/\s+/g, ""), CSS.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""));
});

test("the browser tooling reads no compiler code or compiler output and pins Playwright 1.65.1 exactly", () => {
  const code = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1").replace(/^\s*#.*$/gm, "");
  for (const f of ["regression.mjs", "drivers.mjs", "probe.js", "negative-controls.mjs", "page.html"].map((f) => join(BROWSER, f)).concat(join(TOOLING, "independent", "export.py"))) {
    const text = code(f);
    for (const banned of ["compile.mjs", "rules.mjs", "validate.mjs", "style-dictionary", "properties.json"])
      assert.ok(!text.includes(banned), `${f} mentions ${banned}`);
  }
  const imports = [...readFileSync(join(BROWSER, "regression.mjs"), "utf8").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.every((m) => m.startsWith("node:") || m === "./drivers.mjs"), imports.join(", "));
  const pkg = JSON.parse(readFileSync(join(BROWSER, "package.json"), "utf8"));
  assert.deepEqual(pkg.devDependencies, { playwright: "1.65.1" });
  assert.equal(pkg.dependencies, undefined);
  const lock = JSON.parse(readFileSync(join(BROWSER, "package-lock.json"), "utf8"));
  assert.deepEqual(Object.keys(lock.packages).sort(), ["", "node_modules/playwright", "node_modules/playwright-core"]);
  assert.equal(lock.packages["node_modules/playwright"].version, "1.65.1");
  assert.equal(lock.packages["node_modules/playwright-core"].version, "1.65.1");
});
