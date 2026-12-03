// Phase 2D.3: fast checks of the custom-media tooling, without PostCSS or a browser. The check itself runs with
// `npm run media` (static and browser groups) and its negative controls with `npm run media:controls` (see Audit 015).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { FILES, definitions, expand, preludes, squash } from "../media/consume.mjs";
import { CONTROLS, FIXTURE, MEDIA, TOKENS_CSS } from "../media/negative-controls.mjs";

const HERE = import.meta.dirname;
const TOOLING = join(HERE, "..");
const DIR = join(TOOLING, "media");
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");
// ADR-0013 alias table (legacy 8ec83455, Rules for agents), restated as the contract this check must keep.
const ADR_0013 = { "--io-breakpoint-sm": "(width >= 40em)", "--io-breakpoint-md": "(width >= 48em)", "--io-breakpoint-lg": "(width >= 64em)",
  "--io-breakpoint-xl": "(width >= 80em)", "--io-breakpoint-2xl": "(width >= 96em)" };

test("export.py gives the resolver's five alias queries, equal to the ADR-0013 table and to the tracked media.css", () => {
  const r = spawnSync(PYTHON, ["-I", join(TOOLING, "independent", "export.py")], { encoding: "utf8", timeout: 120000, maxBuffer: 64 << 20 });
  assert.equal(r.status, 0, r.stderr);
  const E = JSON.parse(r.stdout);
  assert.deepEqual(E.custom_media, ADR_0013);
  const defs = definitions(MEDIA);
  assert.ok(defs.every((d) => d.name), JSON.stringify(defs));
  assert.deepEqual(Object.fromEntries(defs.map((d) => [d.name, d.query])), ADR_0013);
});

test("each fixture file authors every alias exactly once, and only aliases, in its width queries", () => {
  for (const f of FILES) {
    const css = readFileSync(join(FIXTURE, f), "utf8");
    assert.deepEqual(preludes(css).sort(), Object.keys(ADR_0013).map((a) => `(${a})`).sort(), f);
    assert.ok(!/\d+(em|px|rem)\)/.test(preludes(css).join(" ")), `${f}: literal width`);
  }
});

test("the checker's own CSS reading: preludes, expansion and normalization", () => {
  const css = "/* c */ .a { --x: 1; }\n@media (--io-breakpoint-sm) {\n  .a { --x: 2; }\n}\n@supports (display: grid) { @media (--io-breakpoint-3xl) { .a { } } }";
  assert.deepEqual(preludes(css), ["(--io-breakpoint-sm)", "(--io-breakpoint-3xl)"]);
  const out = expand(css, ADR_0013);
  assert.deepEqual(preludes(out), ["(width >= 40em)", "(--io-breakpoint-3xl)"]); // an unknown alias stays as written
  assert.equal(squash(".a{--x:1}\n@media (width >= 40em) { .a { --x: 2; } }"), squash(".a { --x: 1 }@media (width >= 40em){.a{--x:2;}}"));
  assert.notEqual(squash("@media (width >= 40em) {}"), squash("@media (width >= 41em) {}"));
  assert.deepEqual(definitions("@custom-media --io-breakpoint-sm (width >= 40em);\n.a { }"), [{ name: "--io-breakpoint-sm", query: "(width >= 40em)" }, { other: ".a { }" }]);
});

test("every negative control applies to the tracked artifacts and fixture exactly as written", () => {
  assert.deepEqual(CONTROLS.map((c) => c.id), ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "H1"]);
  for (const c of CONTROLS) {
    if (c.media) assert.notEqual(c.media(MEDIA), MEDIA, c.id);
    if (c.tokensCss) assert.notEqual(c.tokensCss(TOKENS_CSS), TOKENS_CSS, c.id);
    for (const [f, m] of Object.entries(c.fixture ?? {})) { const css = readFileSync(join(FIXTURE, f), "utf8"); assert.notEqual(m(css), css, `${c.id} ${f}`); }
    assert.ok(c.media || c.tokensCss || c.fixture || c.args?.length, c.id);
    assert.ok(Object.keys(c.expect.groups).length, c.id);
  }
});

test("the custom-media tooling reads no compiler code or output, loads PostCSS only in chain.mjs and pins the approved versions", () => {
  const code = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  for (const f of ["consume.mjs", "chain.mjs", "negative-controls.mjs", ...FILES.map((x) => join("fixture", x))].map((f) => join(DIR, f))) {
    const text = code(f);
    for (const banned of ["compile.mjs", "rules.mjs", "validate.mjs", "style-dictionary", "properties.json"])
      assert.ok(!text.includes(banned), `${f} mentions ${banned}`);
  }
  const imports = [...readFileSync(join(DIR, "consume.mjs"), "utf8").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.every((m) => m.startsWith("node:") || ["../browser/drivers.mjs", "../browser/regression.mjs"].includes(m)), imports.join(", "));
  for (const f of ["consume.mjs", "negative-controls.mjs"]) assert.ok(!/postcss/.test(code(join(DIR, f)).replace(/postcss-custom-media|postcss-global-data/g, "")), `${f} loads PostCSS`);
  const pkg = JSON.parse(readFileSync(join(DIR, "package.json"), "utf8"));
  assert.deepEqual(pkg.devDependencies, { "@csstools/postcss-global-data": "4.0.0", postcss: "8.5.34", "postcss-custom-media": "12.0.4" });
  assert.equal(pkg.dependencies, undefined);
  const lock = JSON.parse(readFileSync(join(DIR, "package-lock.json"), "utf8"));
  const pkgs = Object.fromEntries(Object.entries(lock.packages).filter(([k]) => k).map(([k, v]) => [k.replace("node_modules/", ""), v]));
  assert.deepEqual(Object.keys(pkgs).sort(), ["@csstools/cascade-layer-name-parser", "@csstools/css-parser-algorithms", "@csstools/css-tokenizer",
    "@csstools/media-query-list-parser", "@csstools/postcss-global-data", "nanoid", "picocolors", "postcss", "postcss-custom-media", "source-map-js"]);
  assert.equal(pkgs.postcss.version, "8.5.34");
  assert.equal(pkgs["postcss-custom-media"].version, "12.0.4");
  assert.equal(pkgs["@csstools/postcss-global-data"].version, "4.0.0");
  for (const [k, v] of Object.entries(pkgs)) assert.match(v.integrity ?? "", /^sha512-/, k);
  // Style Dictionary's package is unchanged: the custom-media pins live only in media/.
  assert.deepEqual(JSON.parse(readFileSync(join(TOOLING, "package.json"), "utf8")).devDependencies, { "style-dictionary": "5.8.0" });
});
