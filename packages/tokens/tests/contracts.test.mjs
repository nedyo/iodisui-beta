// Positive checks on a build of the canonical inputs: provenance and validation pass, repeated builds are byte-identical,
// and the output meets the approved contracts (selectors, owners, unit rules, surface rules, media.css). Literal
// expectations come from the legacy ADR tables, not from compiler output. This is not the independent resolver of
// checkpoint 2D.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import * as R from "../rules.mjs";
import { CANONICAL, CompileError, ARTIFACTS, GENERATED, compile } from "../compile.mjs";
import { flatten } from "../validate.mjs";
import { scratch } from "./helpers.mjs";

const dir = scratch("build");
const COMPILE = join(import.meta.dirname, "..", "compile.mjs");
const cli = (out) => spawnSync(process.execPath, [COMPILE, "--out", out], { encoding: "utf8", timeout: 120000 });
let css, media, props, blocks;
const input = (f) => flatten(JSON.parse(readFileSync(join(CANONICAL, `${f}.json`), "utf8")));

before(() => {
  for (const run of ["a", "b"]) {
    const r = cli(join(dir, run));
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^OK: 205 properties, 19 blocks, 15 Style Dictionary runs/);
  }
  const read = (f) => readFileSync(join(dir, "a", f), "utf8");
  [css, media, props] = [read("tokens.css"), read("media.css"), JSON.parse(read("properties.json"))];
  // block name -> { selector prelude, declarations { --name: value } }
  blocks = new Map([...css.matchAll(/\/\* ([a-z0-9-]+) \*\/\n([\s\S]*?)(?=\n\/\* |\s*$)/g)].map(([, name, body]) => [name, {
    prelude: body.match(/^.*\{$/gm).map((l) => l.trim().slice(0, -1).trim()).join(" { "),
    decls: Object.fromEntries([...body.matchAll(/^\s*(--io-[a-z0-9-]+): (.+);$/gm)].map((m) => [m[1], m[2]])),
    colorScheme: body.match(/color-scheme: (\w+);/)?.[1],
  }]));
});
after(() => rmSync(dir, { recursive: true, force: true }));

test("repeated builds are byte-identical", () => {
  for (const f of ARTIFACTS) assert.ok(readFileSync(join(dir, "a", f)).equals(readFileSync(join(dir, "b", f))), f);
});

test("blocks, order and selectors (ADR-0006, ADR-0013, ADR-0038)", () => {
  const brand = ':root:is([data-brand], :not([data-brand]))', auto = ':not([data-mode="light"], [data-mode="dark"])';
  assert.deepEqual([...blocks].map(([n, b]) => [n, b.prelude]), [
    ["base", ":root"], ["fallback", ":root"],
    ["color-iodis-light", `${brand}[data-mode="light"]`], ["color-iodis-light-auto", `@media (prefers-color-scheme: light) { ${brand}${auto}`],
    ["color-iodis-dark", `${brand}[data-mode="dark"]`], ["color-iodis-dark-auto", `@media (prefers-color-scheme: dark) { ${brand}${auto}`],
    ["density-default", ':root:not([data-density="compact"])'], ["density-compact", ':root[data-density="compact"]'],
    ...R.VIEWPORTS.map((v) => [`viewport-${v.name}`, `@media ${v.interval} { :root`]),
    ["surface-page", ':root, [data-surface="page"]'], ...R.STATUSES.map((s) => [`surface-${s}`, `[data-surface="${s}"]`]),
  ]);
  for (const [n, b] of blocks) if (n.startsWith("color-") || n === "fallback") assert.equal(b.colorScheme, n.includes("dark") ? "dark" : "light", n);
});

test("every property has one owner and appears in exactly its owner's blocks", () => {
  const count = (o) => Object.values(props).filter((x) => x === o).length;
  assert.deepEqual(["color", "base", "density", "viewport", "surface"].map(count), [97, 65, 19, 3, 21]);
  const where = { base: ["base"], color: ["fallback", "color-iodis-light", "color-iodis-light-auto", "color-iodis-dark", "color-iodis-dark-auto"],
    density: ["density-default", "density-compact"], viewport: R.VIEWPORTS.map((v) => `viewport-${v.name}`), surface: R.SURFACES.map((s) => `surface-${s}`) };
  for (const [name, owner] of Object.entries(props))
    assert.deepEqual([...blocks].filter(([, b]) => name in b.decls).map(([n]) => n), where[owner], name);
  const declared = new Set([...blocks.values()].flatMap((b) => Object.keys(b.decls)));
  assert.deepEqual([...declared].sort(), Object.keys(props).sort());
  assert.ok(![...declared].some((n) => /^--io-(primitive|brand)-|^--io-breakpoint-min$|^--io-grid-offset$/.test(n)));
  assert.doesNotMatch(css, /@custom-media|@import|--io-breakpoint-|\/\*\*/);
});

test("owners named by the ADRs", () => {
  for (const [p, o] of [["font-body-md-size", "density"], ["font-label-md-line-height", "density"], ["radius-control-sm", "density"], ["size-control-md", "density"],
    ["size-target-min", "base"], ["size-container-page", "base"], ["radius-full", "base"], ["stroke-default", "base"], ["font-weight-semibold", "base"],
    ["grid-columns", "viewport"], ["grid-gutter", "viewport"], ["grid-margin", "viewport"], ["shadow-raised", "color"], ["color-bg-scrim", "color"]])
    assert.equal(props[`--io-${p}`], o, p);
});

test("unit rules for every emitted Density and Viewport value (ADR-0009, 0010, 0012, 0013, 0020)", () => {
  const value = (n) => [...blocks.values()].find((b) => n in b.decls)?.decls[n];
  const prim = input("primitives");
  for (const f of ["density.default", "density.compact", ...R.VIEWPORTS.map((v) => `viewport.${v.name}`)]) {
    const block = f.startsWith("viewport") ? `viewport-${f.split(".")[1]}` : null;
    for (const [p, t] of input(f)) {
      const n = `--${R.cssName(p)}`, density = f.startsWith("density") ? f.split(".")[1] : null;
      const v = block ? blocks.get(block).decls[n] : props[n] === "density" ? blocks.get(`density-${density}`).decls[n] : value(n);
      const src = prim.get(t.$value.slice(1, -1)).$value;
      const want = { dimension: () => ({ px: `${src.value}px`, unitless: `${src.value}`, rem: `${+(src.value / 16).toFixed(4)}rem` })[R.dimensionUnit(p)],
        duration: () => `${src.value}ms`, cubicBezier: () => `cubic-bezier(${src.join(", ")})`, fontWeight: () => `${src}`, number: () => `${src}`,
        fontFamily: () => [`'${src}'`, ...prim.get(t.$value.slice(1, -1)).$extensions["io.iodis.fallback"]].join(", ") }[t.$type]();
      assert.equal(v, want, `${f} ${p}`);
    }
  }
});

test("literal values from the ADR tables", () => {
  const base = blocks.get("base").decls;
  assert.equal(base["--io-size-target-min"], "24px"); // ADR-0009
  assert.equal(base["--io-radius-full"], "9999px"); // ADR-0010
  for (const s of ["default", "strong", "focus-inner", "focus-outer", "focus-total"]) assert.match(base[`--io-stroke-${s}`], /^\dpx$/); // ADR-0010
  assert.equal(base["--io-font-letter-spacing-default"], "0"); // ADR-0020
  assert.deepEqual(["regular", "medium", "semibold"].map((w) => base[`--io-font-weight-${w}`]), ["400", "500", "600"]);
  assert.deepEqual(["fast", "medium", "slow"].map((d) => base[`--io-motion-duration-${d}`]), ["120ms", "200ms", "280ms"]); // ADR-0012
  assert.deepEqual(["standard", "enter", "exit"].map((e) => base[`--io-motion-easing-${e}`]),
    ["cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0, 0, 0.2, 1)", "cubic-bezier(0.4, 0, 1, 1)"]);
  assert.deepEqual([base["--io-size-container-page"], base["--io-size-container-prose"]], ["80rem", "40rem"]); // ADR-0013
  const grid = (k) => R.VIEWPORTS.map((v) => blocks.get(`viewport-${v.name}`).decls[`--io-grid-${k}`]);
  assert.deepEqual(grid("columns"), ["4", "8", "8", "12", "12", "12"]);
  assert.deepEqual(grid("gutter"), ["1rem", "1.5rem", "1.5rem", "1.5rem", "1.5rem", "2rem"]);
  assert.deepEqual(grid("margin"), ["1rem", "1.5rem", "1.5rem", "2rem", "2rem", "2rem"]);
  for (const level of ["raised", "floating", "overlay"]) for (const m of ["light", "dark"]) // ADR-0011: two layers, px geometry
    assert.match(blocks.get(`color-iodis-${m}`).decls[`--io-shadow-${level}`], /^0px \d+px \d+px 0px rgba\([^)]+\), 0px \d+px \d+px 0px rgba\([^)]+\)$/);
  assert.equal(blocks.get("color-iodis-light").decls["--io-font-family-text"], undefined);
  assert.equal(base["--io-font-family-text"], "'Sofia Sans', system-ui, sans-serif");
});

test("surface rules: one validated var() per role, page inline weight initial (ADR-0038, ADR-0041)", () => {
  for (const s of R.SURFACES) {
    const decls = blocks.get(`surface-${s}`).decls, roles = input(`surface.${s}`);
    assert.equal(Object.keys(decls).length, roles.size, s);
    for (const [p, t] of roles) {
      const v = decls[`--${R.cssName(p)}`], target = `--${R.cssName(t.$value.slice(1, -1))}`;
      if (s === "page" && p === R.PAGE_INITIAL) { assert.equal(v, "initial"); continue; }
      assert.equal(v, `var(${target})`, `${s} ${p}`);
      assert.ok(["color", "density", "base"].includes(props[target]), `${s} ${p} -> ${target} (${props[target]})`);
    }
  }
});

test("media.css holds exactly the five ADR-0013 aliases", () => {
  assert.deepEqual(media.split("\n").filter((l) => l && !l.startsWith("/*")), R.VIEWPORTS.filter((v) => v.lower).map((v) => `@custom-media --io-breakpoint-${v.name} (width >= ${v.lower});`));
});

test("output guards: packages/tokens/generated/ only from the verified canonical inputs; never below it, tokens/ or packages/tokens/; never a foreign directory", async () => {
  const copy = join(dir, "tokens-copy");
  cpSync(CANONICAL, copy, { recursive: true });
  const refused = [
    [{ out: GENERATED, provenance: false }, /provenance-verified canonical inputs/], // Phase 2C: the canonical destination needs provenance
    [{ out: GENERATED, tokens: copy }, /provenance-verified canonical inputs/], // and the canonical inputs, not a copy
    [{ out: join(GENERATED, "nested") }, /below packages\/tokens\/generated\//],
    [{ out: CANONICAL }, /refusing to write into tokens/],
    [{ out: join(CANONICAL, "out") }, /refusing to write into tokens/],
    [{ out: join(import.meta.dirname, "..", "out") }, /refusing to write into packages[\\/]tokens/],
    ...(["win32", "darwin"].includes(process.platform) ? [[{ out: GENERATED.toUpperCase(), provenance: false }, /provenance-verified canonical inputs/]] : []),
  ];
  for (const [options, pattern] of refused) {
    const e = await compile(options).then(() => null, (x) => x);
    assert.ok(e instanceof CompileError && e.stage === "output" && pattern.test(e.message), `${JSON.stringify(options)}: ${e}`);
  }
  const foreign = join(dir, "foreign");
  mkdirSync(foreign);
  writeFileSync(join(foreign, "keep.txt"), "x");
  const e = await compile({ out: foreign, provenance: false }).then(() => null, (x) => x);
  assert.ok(e instanceof CompileError && e.stage === "output", String(e));
  assert.equal(readFileSync(join(foreign, "keep.txt"), "utf8"), "x");
});
