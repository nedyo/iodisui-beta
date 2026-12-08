// Phase 2D: the independent resolver and verifier in packages/tokens/independent/. These tests do not import the
// compiler: they run the Python verifier on the tracked artifacts, on mutated scratch copies of the artifacts and on
// mutated scratch copies of the inputs. Every negative control must fail in its named check group.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const HERE = import.meta.dirname;
const ROOT = join(HERE, "..", "..", "..");
const VERIFY = join(HERE, "..", "independent", "verify.py");
const TOKENS = join(ROOT, "tokens");
const ARTIFACTS = join(ROOT, "packages", "tokens", "generated");
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");

const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const tmp = (tag) => { const d = mkdtempSync(join(tmpdir(), `io-independent-${tag}-`)); dirs.push(d); return d; };

function verify(...args) {
  const r = spawnSync(PYTHON, ["-I", VERIFY, ...args], { encoding: "utf8", timeout: 180000 });
  assert.equal(r.error, undefined, String(r.error));
  return { status: r.status, out: r.stdout + r.stderr };
}
const failedGroups = (out) => [...out.matchAll(/^FAIL (\S+):/gm)].map((m) => m[1]);

// Replace `from` in a copy of one artifact. `nth` picks an occurrence; without it the text must occur exactly once.
function artifacts(tag, edits) {
  const dir = join(tmp(tag), "artifacts");
  cpSync(ARTIFACTS, dir, { recursive: true });
  for (const [file, from, to, nth] of edits) {
    const path = join(dir, file);
    const text = readFileSync(path, "utf8");
    const parts = text.split(from);
    if (nth === undefined) assert.equal(parts.length, 2, `${file}: ${JSON.stringify(from)} must occur exactly once`);
    else assert.ok(parts.length > nth + 1, `${file}: occurrence ${nth} of ${JSON.stringify(from)}`);
    const i = nth ?? 0;
    writeFileSync(path, parts.slice(0, i + 1).join(from) + to + parts.slice(i + 1).join(from));
  }
  return dir;
}

// Copy tokens/ and edit parsed inputs: mutate({ "semantic.light": tree, ... }).
function inputs(tag, mutate) {
  const dir = join(tmp(tag), "tokens");
  cpSync(TOKENS, dir, { recursive: true });
  const names = ["primitives", "brand.iodis", "semantic.light", "semantic.dark", "density.default", "density.compact"];
  const files = Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync(join(dir, `${n}.json`), "utf8"))]));
  mutate(files);
  for (const [n, tree] of Object.entries(files)) writeFileSync(join(dir, `${n}.json`), JSON.stringify(tree, null, 2) + "\n");
  return dir;
}
const node = (tree, path) => path.split(".").reduce((n, k) => n[k], tree);

test("the tracked artifacts pass every independent check", () => {
  const { status, out } = verify();
  assert.equal(status, 0, out);
  assert.match(out, /^PASS provenance: 1\/1$/m);
  assert.match(out, /^public_properties: 205$/m);
  assert.match(out, /^owners: \{'base': 65, 'color': 97, 'density': 19, 'surface': 21, 'viewport': 3\}$/m);
  assert.match(out, /^states: 96$/m);
  for (const group of ["inventory", "private", "media", "blocks", "surface-rules", "exclusivity", "order", "values", "surfaces"])
    assert.match(out, new RegExp(`^PASS ${group}: (\\d+)/\\1$`, "m"), group);
  for (const p of ["primitive.duration.1000", "primitive.easing.linear", "motion.duration.spin", "motion.easing.linear"])
    assert.match(out, new RegExp(`^GAP ${p.replaceAll(".", "\\.")} is absent`, "m"));
});

test("serialization equivalence: hex case and quote style only", () => {
  const dir = artifacts("equivalent", [
    ["tokens.css", "--io-font-family-code: 'JetBrains Mono', monospace;", '--io-font-family-code: "JetBrains Mono", monospace;'],
    ["tokens.css", "\n  --io-color-bg-default: #0e0e10;", "\n  --io-color-bg-default: #0E0E10;"],
  ]);
  const { status, out } = verify("--artifacts", dir);
  assert.equal(status, 0, out);
});

const ARTIFACT_CONTROLS = [
  ["dark colour value", [["tokens.css", "\n  --io-color-bg-default: #0e0e10;", "\n  --io-color-bg-default: #0e0e11;"]], ["values"]],
  ["alpha precision", [["tokens.css", "\n  --io-color-shadow-key: rgba(0, 0, 0, 0.4784);", "\n  --io-color-shadow-key: rgba(0, 0, 0, 0.478);"]], ["values"]],
  ["target size in rem", [["tokens.css", "--io-size-target-min: 24px;", "--io-size-target-min: 1.5rem;"]], ["values"]],
  ["radius/full in rem", [["tokens.css", "--io-radius-full: 9999px;", "--io-radius-full: 624.9375rem;"]], ["values"]],
  ["stroke in rem", [["tokens.css", "--io-stroke-strong: 2px;", "--io-stroke-strong: 0.125rem;"]], ["values"]],
  ["letter spacing with a unit", [["tokens.css", "--io-font-letter-spacing-default: 0;", "--io-font-letter-spacing-default: 0rem;"]], ["values"]],
  ["duration in s", [["tokens.css", "--io-motion-duration-fast: 120ms;", "--io-motion-duration-fast: 0.12s;"]], ["values"]],
  ["easing", [["tokens.css", "--io-motion-easing-exit: cubic-bezier(0.4, 0, 1, 1);", "--io-motion-easing-exit: cubic-bezier(0.4, 0, 0.2, 1);"]], ["values"]],
  ["font fallback order", [["tokens.css", "--io-font-family-code: 'JetBrains Mono', monospace;", "--io-font-family-code: monospace, 'JetBrains Mono';"]], ["values"]],
  ["shadow layer dropped", [["tokens.css", "rgba(0, 0, 0, 0.4784), 0px 8px 24px 0px rgba(0, 0, 0, 0.4);", "rgba(0, 0, 0, 0.4784);", 0]], ["values"]],
  ["shadow geometry in rem", [["tokens.css", "0px 2px 4px 0px rgba(12, 12, 16, 0.0588)", "0rem 0.125rem 0.25rem 0rem rgba(12, 12, 16, 0.0588)", 1]], ["values"]],
  ["fallback not iodis light", [["tokens.css", "--io-color-bg-default: #ffffff;", "--io-color-bg-default: #0e0e10;", 0]], ["blocks"]],
  ["surface alias", [["tokens.css", "--io-context-link-default: var(--io-color-status-info-text);", "--io-context-link-default: var(--io-color-text-link-default);"]], ["surface-rules", "surfaces"]],
  ["page inline weight not initial", [["tokens.css", "--io-context-link-inline-weight: initial;", "--io-context-link-inline-weight: var(--io-font-weight-regular);"]], ["surface-rules", "surfaces"]],
  ["status inline weight literal", [["tokens.css", "--io-context-link-inline-weight: var(--io-font-weight-semibold);", "--io-context-link-inline-weight: 600;", 0]], ["surface-rules"]],
  ["primitive leaked", [["tokens.css", "  --io-size-target-min: 24px;\n", "  --io-size-target-min: 24px;\n  --io-primitive-space-0: 0rem;\n"]], ["private", "blocks", "inventory"]],
  ["brand leaked", [["tokens.css", "\n  --io-color-bg-default: #0e0e10;", "\n  --io-color-bg-default: #0e0e10;\n  --io-brand-accent-dark-9: #5a3ff0;"]], ["private", "blocks"]],
  ["Figma-only grid offset", [["tokens.css", "    --io-grid-columns: 4;\n", "    --io-grid-columns: 4;\n    --io-grid-offset: 0rem;\n"]], ["private", "blocks"]],
  ["property missing from a block", [["tokens.css", "  --io-space-inset-xl: 1.25rem;\n", ""]], ["blocks"]],
  ["density selectors overlap", [["tokens.css", ':root[data-density="compact"] {', ":root[data-density] {"]], ["exclusivity"]],
  ["viewport interval not ADR-0013", [["tokens.css", "@media (48em <= width < 64em)", "@media (47em <= width < 64em)"]], ["blocks"]],
  ["colour rules tie on order", [["tokens.css", ':root:is([data-brand], :not([data-brand])):not([data-mode="light"], [data-mode="dark"]) {', ":root:is([data-brand], :not([data-brand]))[data-mode] {", 1]], ["exclusivity", "order"]],
  ["inventory owner", [["properties.json", '"--io-radius-full": "base"', '"--io-radius-full": "density"']], ["inventory"]],
  ["inventory missing", [["properties.json", '  "--io-radius-none": "base",\n', ""]], ["inventory"]],
  ["custom media bound", [["media.css", "(width >= 48em)", "(width >= 47em)"]], ["media"]],
  ["custom media missing", [["media.css", "@custom-media --io-breakpoint-2xl (width >= 96em);\n", ""]], ["media"]],
  ["custom media extra", [["media.css", "@custom-media --io-breakpoint-sm", "@custom-media --io-breakpoint-base (width >= 0em);\n@custom-media --io-breakpoint-sm"]], ["media"]],
];

for (const [name, edits, groups] of ARTIFACT_CONTROLS) {
  test(`artifact control: ${name}`, () => {
    const { status, out } = verify("--artifacts", artifacts(name.replace(/\W+/g, "-"), edits));
    assert.equal(status, 1, out);
    const failed = failedGroups(out);
    for (const g of groups) assert.ok(failed.includes(g), `expected FAIL ${g}, got ${failed.join(", ")}\n${out}`);
  });
}

const INPUT_CONTROLS = [
  ["primitive value changed", (f) => { node(f.primitives, "primitive.color.white").$value.hex = "#FEFEFE"; }, ["values"], /values/],
  ["alias cycle", (f) => {
    node(f["semantic.light"], "color.text.default").$value = "{color.text.muted}";
    node(f["semantic.light"], "color.text.muted").$value = "{color.text.default}";
  }, ["resolver"], /alias cycle/],
  ["wrong-type alias", (f) => { node(f["density.default"], "space.gap.sm").$value = "{primitive.color.white}"; }, ["resolver"], /aliases a color/],
  ["mode files differ", (f) => { delete node(f["semantic.dark"], "color.text").muted; }, ["resolver"], /differ in paths or types/],
  ["Spinner tokens added to the inputs only", (f) => {
    node(f.primitives, "primitive.duration")["1000"] = { $type: "duration", $value: { value: 1000, unit: "ms" } };
    for (const d of ["density.default", "density.compact"])
      node(f[d], "motion.duration").spin = { $type: "duration", $value: "{primitive.duration.1000}" };
  }, ["inventory"], /--io-motion-duration-spin/],
];

for (const [name, mutate, groups, message] of INPUT_CONTROLS) {
  test(`input control: ${name}`, () => {
    const { status, out } = verify("--tokens", inputs(name.replace(/\W+/g, "-"), mutate), "--skip-provenance");
    assert.equal(status, 1, out);
    const failed = failedGroups(out);
    for (const g of groups) assert.ok(failed.includes(g), `expected FAIL ${g}, got ${failed.join(", ")}\n${out}`);
    assert.match(out, message);
  });
}

test("a mutated input fails provenance unless provenance is explicitly skipped", () => {
  const dir = inputs("provenance", (f) => { node(f.primitives, "primitive.color.white").$value.hex = "#FEFEFE"; });
  const { status, out } = verify("--tokens", dir);
  assert.equal(status, 1, out);
  assert.deepEqual(failedGroups(out), ["provenance"]);
});

test("--skip-provenance is refused for the canonical inputs", () => {
  const { status, out } = verify("--skip-provenance");
  assert.equal(status, 1, out);
  assert.match(out, /refused for the canonical tokens\/ directory/);
});

test("the resolver and cascade reader share nothing with the compiler or its output", () => {
  for (const f of ["resolver.py", "cascade.py"]) {
    const text = readFileSync(join(HERE, "..", "independent", f), "utf8");
    assert.doesNotMatch(text, /\.mjs|style-dictionary|src[\\/]tokens|properties\.json|tokens\.css|^\s*(import|from) (?!re\b|json\b|os\b)/m, f);
  }
});
