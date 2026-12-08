// Negative controls: each mutation of a scratch copy of the canonical inputs must fail with its own specific message,
// before any Style Dictionary run, and leave no output. Provenance controls run the CLI, so the real
// verify-provenance.py step is exercised; the other controls call compile() with provenance off, because a mutated
// copy would otherwise stop at the provenance check before reaching the rule under test.
// Run: node --test packages/tokens/tests/
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { CANONICAL, CompileError, compile } from "../compile.mjs";
import { del, get, mutatedInputs, scratch, set } from "./helpers.mjs";

const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const both = (files, prefix, fn) => Object.keys(files).filter((f) => f.startsWith(prefix)).forEach((f) => fn(files[f], f.split(".")[1]));
const alias = ($type, ref) => ({ $type, $value: `{${ref}}` });

async function expectFailure(mutate, stage, pattern, transformDir) {
  const dir = scratch("neg");
  dirs.push(dir);
  const tokens = mutatedInputs(dir, mutate);
  transformDir?.(tokens);
  const out = join(dir, "out");
  const error = await compile({ out, tokens, provenance: false }).then(() => null, (e) => e);
  assert.ok(error instanceof CompileError, `expected a CompileError, got ${error}`);
  assert.equal(error.stage, stage, error.message);
  assert.ok(error.problems.some((p) => pattern.test(p)), `no problem matches ${pattern}:\n${error.message}`);
  assert.deepEqual(readdirSync(dir).filter((f) => f.startsWith("out")), [], "output or staging directory was written");
}

const V = "input validation";
const CONTROLS = [
  // DTCG 2025.10 value forms (legacy literal_ok) and the px input rule
  ["value form: colour hex", (f) => { get(f.primitives, "primitive.color.gray.light.1").$value.hex = "#zzzzzz"; },
    /primitives: primitive\.color\.gray\.light\.1 literal .* is not a DTCG 2025\.10 color/],
  ["value form: dimension unit", (f) => { get(f.primitives, "primitive.space.4").$value.unit = "em"; }, /primitive\.space\.4 literal .* is not a DTCG 2025\.10 dimension/],
  ["value form: rem input has no unit rule", (f) => { get(f.primitives, "primitive.space.4").$value.unit = "rem"; }, /primitive\.space\.4 unit rem: the unit rules convert px inputs only/],
  ["value form: unknown $type", (f) => { both(f, "semantic.", (t) => { get(t, "color.text.link.default").$type = "colour"; }); }, /semantic\.light: color\.text\.link\.default has \$type colour/],
  ["literal outside Primitives", (f) => { set(f["density.default"], "space.gap.md", { $type: "dimension", $value: { value: 12, unit: "px" } }); },
    /density\.default: space\.gap\.md is a literal; only Primitives hold literal values/],
  // references
  ["missing alias", (f) => { set(f["semantic.light"], "color.text.link.default", alias("color", "brand.accent.light.99")); },
    /color\.text\.link\.default references missing \{brand\.accent\.light\.99\}/],
  ["wrong-type alias", (f) => { set(f["density.default"], "space.gap.md", alias("dimension", "primitive.font.weight.400")); },
    /space\.gap\.md \(\$type dimension\) references \{primitive\.font\.weight\.400\} \(\$type fontWeight\)/],
  ["wrong-type shadow layer alias", (f) => { get(f["semantic.light"], "shadow.raised").$value[0].blur = "{primitive.layer.0}"; },
    /shadow\.raised\[0\]\.blur \(\$type dimension\) references \{primitive\.layer\.0\} \(\$type number\)/],
  ["shadow layer literal", (f) => { get(f["semantic.dark"], "shadow.overlay").$value[1].blur = "4px"; }, /shadow\.overlay\[1\]\.blur must reference a dimension token, got "4px"/],
  ["alias cycle", (f) => {
    set(f["semantic.light"], "color.status.info.text", alias("color", "color.status.danger.text"));
    set(f["semantic.light"], "color.status.danger.text", alias("color", "color.status.info.text"));
  }, /alias cycle: color\.status\.danger\.text -> color\.status\.info\.text -> color\.status\.danger\.text/],
  // allowed aliases
  ["ADR-0013: Viewport aliases a non-Primitive", (f) => { set(f["viewport.md"], "grid.gutter", alias("dimension", "space.gap.lg")); },
    /viewport\.md: grid\.gutter aliases \{space\.gap\.lg\}, not allowed: ADR-0013: Viewport aliases Primitives only/],
  ["ADR-0013: Viewport resolves to a colour", (f) => { both(f, "viewport.", (t) => set(t, "grid.gutter", alias("color", "primitive.color.gray.light.1"))); },
    /ADR-0013: viewport token grid\.gutter resolves to a colour/],
  ["ADR-0013: build metadata exported", (f) => { both(f, "viewport.", (t) => set(t, "breakpoint.min", alias("dimension", "primitive.breakpoint.0"))); },
    /ADR-0013: breakpoint\.min is build metadata and must not be exported/],
  ["Density aliases a non-Primitive", (f) => { set(f["density.compact"], "space.gap.md", alias("dimension", "space.gap.sm")); },
    /density\.compact: space\.gap\.md aliases \{space\.gap\.sm\}, not allowed: Density aliases Primitives only/],
  ["Brand aliases a non-Primitive", (f) => { set(f["brand.iodis"], "brand.accent.light.11", alias("color", "color.text.default")); },
    /brand\.iodis: brand\.accent\.light\.11 aliases \{color\.text\.default\}, not allowed: Brand aliases colour Primitives only/],
  ["ADR-0038: page role aliases a token outside the role tables", (f) => { set(f["surface.page"], "context.link.default", alias("color", "color.text.default")); },
    /surface\.page: context\.link\.default aliases \{color\.text\.default\}, not allowed: ADR-0038/],
  ["ADR-0038: status role aliases another status", (f) => { set(f["surface.info"], "context.link.default", alias("color", "color.status.danger.text")); },
    /surface\.info: context\.link\.default aliases \{color\.status\.danger\.text\}, not allowed: ADR-0038/],
  ["ADR-0038: role aliases another role", (f) => { set(f["surface.warning"], "context.link.hover", alias("color", "context.link.default")); },
    /surface\.warning: context\.link\.hover aliases \{context\.link\.default\}, not allowed: ADR-0038/],
  ["ADR-0038: text-hover loses its surface pair", (f) => { delete get(f["semantic.dark"], "color.status.warning.text-hover").$extensions; },
    /ADR-0038: semantic\.dark: color\.status\.warning\.text-hover lacks its color\.status\.warning\.surface pair at 4\.5/],
  // mode-file path parity
  ["parity: Semantic modes", (f) => { del(f["semantic.dark"], "color.text.link.hover"); }, /mode-file path parity: semantic\.dark and semantic\.light differ at color\.text\.link\.hover/],
  ["parity: Surface modes", (f) => { del(f["surface.danger"], "context.action.ghost.text.hover"); },
    /mode-file path parity: surface\.danger and surface\.info differ at context\.action\.ghost\.text\.hover/],
  ["parity: Viewport ranges", (f) => { set(f["viewport.xl"], "grid.extra", alias("dimension", "primitive.space.4")); }, /mode-file path parity: viewport\.2xl and viewport\.xl differ at grid\.extra/],
  ["parity: Density $type", (f) => { set(f["density.compact"], "layer.base", alias("dimension", "primitive.space.4")); }, /mode-file path parity: density\.compact and density\.default differ at layer\.base/],
  // names, prefixes, owners
  ["CSS name collision", (f) => { both(f, "semantic.", (t, m) => set(t, "color.text.link-default", alias("color", `brand.accent.${m}.11`))); },
    /CSS name collision: color\.text\.link-default and color\.text\.link\.default -> --io-color-text-link-default/],
  ["segment-prefix conflict", (f) => { both(f, "semantic.", (t, m) => Object.assign(get(t, "color.text.link"), alias("color", `brand.accent.${m}.11`))); },
    /color\.text\.link is a segment prefix of color\.text\.link\.default/],
  ["path claimed by two owners", (f) => { both(f, "density.", (t) => set(t, "grid.columns", alias("number", "primitive.grid.columns.4"))); },
    /grid\.columns is claimed by two owners: density, viewport/],
  ["path defined twice in one build run", (f) => { both(f, "semantic.", (t) => set(t, "motion.duration.fast", alias("duration", "primitive.duration.120"))); },
    /motion\.duration\.fast is defined in two files of one build run/],
  ["ADR-0016: naming", (f) => { both(f, "semantic.", (t, m) => set(t, "color.text.linkVisited", alias("color", `brand.accent.${m}.11`))); },
    /segment "linkVisited" of color\.text\.linkVisited breaks the ADR-0016 naming rule/],
  ["ADR-0016: collection namespace", (f) => { both(f, "semantic.", (t) => set(t, "primitive.extra", alias("color", "primitive.color.gray.light.1"))); },
    /semantic\.dark: primitive\.extra is outside the namespace of its collection/],
  ["ADR-0023: focus ring total", (f) => { set(f["density.compact"], "stroke.focus.total", alias("dimension", "primitive.stroke.2")); },
    /ADR-0023: density\.compact: stroke\.focus\.total 2 != inner 2 \+ outer 2/],
];

for (const [name, mutate, pattern] of CONTROLS) test(`negative control: ${name}`, () => expectFailure(mutate, V, pattern));

test("negative control: missing input file", () => expectFailure(() => {}, "inputs", /missing viewport\.md\.json/, (t) => unlinkSync(join(t, "viewport.md.json"))));
test("negative control: invalid JSON", () => expectFailure(() => {}, "inputs", /surface\.info\.json: /, (t) => writeFileSync(join(t, "surface.info.json"), "{")));

// Provenance through the CLI: a changed byte or an extra file in a scratch copy fails verify-provenance.py.
const cli = (tokens, out) => spawnSync(process.execPath, [join(import.meta.dirname, "..", "compile.mjs"), "--tokens", tokens, "--out", out], { encoding: "utf8", timeout: 120000 });
for (const [name, edit, pattern] of [
  ["changed byte", (t) => writeFileSync(join(t, "density.compact.json"), "\n", { flag: "a" }), /FAIL tokens\/density\.compact\.json: mismatch: bytes, sha256, git_blob/],
  ["extra file", (t) => writeFileSync(join(t, "brand.extra.json"), "{}\n"), /FAIL directory: extra \['brand\.extra\.json'\]/],
]) test(`negative control: provenance, ${name}`, () => {
  const dir = scratch("prov");
  dirs.push(dir);
  const tokens = join(dir, "tokens");
  cpSync(CANONICAL, tokens, { recursive: true }); // byte-identical copy
  const ok = cli(tokens, join(dir, "ok")); // the unmodified copy verifies (git index check skipped) and compiles
  assert.equal(ok.status, 0, ok.stderr);
  edit(tokens);
  const r = cli(tokens, join(dir, "out"));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /FAIL provenance failed/);
  assert.match(r.stderr, pattern);
  assert.ok(!existsSync(join(dir, "out")));
});
