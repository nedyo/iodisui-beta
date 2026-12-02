// Disposable Phase 1B experiment: Style Dictionary 5.8.0 compiling the Audit 007 reduced fixture. Not a production compiler.
// iodisUI integration layer: run orchestration, validation Style Dictionary lacks, owner assignment, selectors, the
// surface rules, media.css and the property list. Style Dictionary parses DTCG, resolves aliases (missing and circular
// aliases throw), transforms values and formats every CSS block.
//
// Usage: node experiments/002-token-compiler/compiler/build.mjs [--tokens <dir>] [--out <dir>]
// Writes <out>/tokens.css, media.css and properties.json only after every run and check has passed. Exit 1 on failure.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import StyleDictionary from "style-dictionary";
import { formattedVariables } from "style-dictionary/utils";

const EXP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => (process.argv.includes(n) ? resolve(process.argv[process.argv.indexOf(n) + 1]) : d);
const TOKENS = arg("--tokens", join(EXP, "fixture", "tokens"));
const OUT = arg("--out", join(EXP, "generated"));

// ---- pinned build rules (legacy ADR-0006, 0009, 0013, 0020, 0038, 0041) ----
const DEFAULT_BRAND = "iodis";
const MODES = ["light", "dark"];
const DENSITIES = ["default", "compact"];
// ADR-0013 literal table: [range, exclusive interval, @custom-media lower bound]
const VIEWPORTS = Object.fromEntries([["base", "(width < 40em)"], ["sm", "(40em <= width < 48em)", "40em"], ["md", "(48em <= width < 64em)", "48em"],
  ["lg", "(64em <= width < 80em)", "64em"], ["xl", "(80em <= width < 96em)", "80em"], ["2xl", "(width >= 96em)", "96em"]].map(([v, q, lo]) => [v, { q, lo }]));
const SURFACES = ["page", "info", "success", "warning", "danger"];
const PX_PATHS = new Set(["size.target.min"]); // ADR-0009: WCAG 2.5.8 measures CSS px
const UNITLESS_PATHS = new Set(["font.letter-spacing.default"]); // ADR-0020
const PAGE_INITIAL = "context.link.inline-weight"; // ADR-0041
const nameOf = (path) => ["io", ...path].join("-"); // ADR-0005: --io- + path with "/" -> "-" (legacy css_name)

// ---- inputs ----
const read = (file) => JSON.parse(readFileSync(join(TOKENS, file), "utf8"));
const BRANDS = readdirSync(TOKENS).map((f) => f.match(/^brand\.(.+)\.json$/)?.[1]).filter(Boolean).sort((a, b) => (a === DEFAULT_BRAND ? -1 : b === DEFAULT_BRAND ? 1 : a < b ? -1 : 1));
const src = { primitives: read("primitives.json") };
for (const b of BRANDS) src[`brand.${b}`] = read(`brand.${b}.json`);
for (const m of MODES) src[`semantic.${m}`] = read(`semantic.${m}.json`);
for (const d of DENSITIES) src[`density.${d}`] = read(`density.${d}.json`);
for (const v of Object.keys(VIEWPORTS)) src[`viewport.${v}`] = read(`viewport.${v}.json`);
for (const s of SURFACES) src[`surface.${s}`] = read(`surface.${s}.json`);

// ---- validation Style Dictionary does not do (fixture: wrong-type alias, segment prefix, CSS name, owners) ----
const errors = [];
const REF = /^\{([^{}]+)\}$/;
function flatten(tree, prefix = [], out = new Map()) {
  for (const [k, v] of Object.entries(tree)) {
    if (k.startsWith("$") || typeof v !== "object") continue;
    if ("$value" in v) out.set([...prefix, k].join("."), v);
    flatten(v, [...prefix, k], out); // descend into tokens too, so a token with children is seen as a prefix conflict
  }
  return out;
}
function merge(label, names) {
  const flat = new Map();
  for (const n of names) for (const [p, t] of flatten(src[n])) {
    if (flat.has(p)) errors.push(`${label}: ${p} is defined in two files`);
    flat.set(p, t);
  }
  const paths = [...flat.keys()];
  for (const p of paths) for (const q of paths) if (q.startsWith(p + ".")) errors.push(`${label}: ${p} is a segment prefix of ${q}`);
  const typeOf = (ref) => flat.get(REF.exec(ref)?.[1])?.$type;
  for (const [p, t] of flat) {
    if (t.$type === "shadow") for (const [i, layer] of t.$value.entries()) for (const [f, r] of Object.entries(layer)) {
      const want = f === "color" ? "color" : "dimension";
      if (REF.test(r) && typeOf(r) && typeOf(r) !== want) errors.push(`${label}: ${p}[${i}].${f} references a ${typeOf(r)} token`);
    }
    else if (typeof t.$value === "string" && REF.test(t.$value) && typeOf(t.$value) && typeOf(t.$value) !== t.$type)
      errors.push(`${label}: ${p} ($type ${t.$type}) references ${t.$value} ($type ${typeOf(t.$value)})`);
  }
  return names.reduce((acc, n) => deepMerge(acc, src[n]), {});
}
const deepMerge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === "object" && !Array.isArray(v) && !("$value" in v) && out[k] ? deepMerge(out[k], v) : v;
  return out;
};
const fail = () => {
  if (!errors.length) return;
  console.error("FAIL\n" + [...new Set(errors)].join("\n"));
  process.exit(1);
};

// ---- Style Dictionary hooks ----
StyleDictionary.registerPreprocessor({
  name: "io/font-fallback", // ADR-0020: the family stack lives in $extensions["io.iodis.fallback"]
  preprocessor: (tree) => {
    for (const [, t] of flatten(tree)) {
      const fb = t.$type === "fontFamily" && t.$extensions?.["io.iodis.fallback"];
      if (fb) t.$value = [t.$value, ...fb];
    }
    return tree;
  },
});
StyleDictionary.registerTransform({
  name: "io/dimension", // primitives keep their objects; each emitted dimension gets its unit after resolution
  type: "value",
  transitive: true,
  filter: (t) => t.$type === "dimension" && t.path[0] !== "primitive",
  transform: (t) => {
    const { value, unit } = t.$value;
    if (unit !== "px") throw new Error(`${t.path.join(".")}: unit ${unit}`);
    const key = t.path.join(".");
    return PX_PATHS.has(key) ? `${value}px` : UNITLESS_PATHS.has(key) ? `${value}` : `${+(value / 16).toFixed(4)}rem`;
  },
});
StyleDictionary.registerTransform({
  name: "io/initial", // ADR-0041: only the PAGE inline weight is emitted as `initial`
  type: "value",
  transitive: true, // the role is an alias, so only a transitive transform reaches it
  filter: (t) => t.path.join(".") === PAGE_INITIAL,
  transform: () => "initial",
});
StyleDictionary.registerFormat({
  name: "io/color-block", // css/variables cannot emit color-scheme, which is not a token (Audit 008 probe 2)
  format: ({ dictionary, options }) => {
    const sel = options.selector, pad = "  ".repeat(sel.length);
    const body = `${pad}color-scheme: ${options.colorScheme};\n` + formattedVariables({ format: "css", dictionary, usesDtcg: true, formatting: { indentation: pad } });
    return sel.reduceRight((inner, s, i) => `${"  ".repeat(i)}${s} {\n${inner}\n${"  ".repeat(i)}}`, body) + "\n";
  },
});
const TRANSFORMS = ["name/kebab", "color/css", "io/dimension", "fontFamily/css", "shadow/css/shorthand"];
const block = (destination, selector, filter, extra = {}) => ({ destination, format: extra.format ?? "css/variables", filter, options: { selector, showFileHeader: false, ...extra.options } });
async function compile(tokens, files, { transforms = TRANSFORMS, warnings = "error", outputReferences = false } = {}, verbosity = "silent") {
  const sd = new StyleDictionary({
    tokens, usesDtcg: true, preprocessors: ["io/font-fallback"], log: { verbosity, warnings },
    platforms: { css: { prefix: "io", transforms, files: files.map((f) => ({ ...f, options: { ...f.options, outputReferences } })) } },
  });
  try {
    return { sd, all: (await sd.getPlatformTokens("css")).allTokens };
  } catch (e) { // Style Dictionary names cycles and missing references only at "verbose", which also logs every file
    if (verbosity === "silent") return compile(tokens, files, { transforms, warnings, outputReferences }, "verbose");
    errors.push(e.message.replace(/\x1b\[[0-9;]*m/g, "").trim());
    fail();
  }
}

// ---- theme runs: one per brand x mode x density (ADR-0005), never merged ----
const isPublic = (t) => t.path[0] !== "primitive" && t.path[0] !== "brand";
const owners = new Map(); // css name -> owner, filled after every theme run has resolved
const owned = (o) => (t) => isPublic(t) && owners.get(t.name) === o;
const brandSel = (b) => b === DEFAULT_BRAND ? (BRANDS.length > 1 ? `:not(${BRANDS.filter((x) => x !== b).map((x) => `[data-brand="${x}"]`).join(", ")})` : `:is([data-brand], :not([data-brand]))`) : `[data-brand="${b}"]`;
const runs = [];
for (const b of BRANDS) for (const m of MODES) for (const d of DENSITIES) {
  const tokens = merge(`${b}/${m}/${d}`, ["primitives", `brand.${b}`, `semantic.${m}`, `density.${d}`]);
  const files = [];
  if (d === "default") {
    const color = (sel, dest) => block(dest, sel, owned("color"), { format: "io/color-block", options: { colorScheme: m } });
    files.push(color([`:root${brandSel(b)}[data-mode="${m}"]`], `color-${b}-${m}`));
    files.push(color([`@media (prefers-color-scheme: ${m})`, `:root${brandSel(b)}:not([data-mode="light"], [data-mode="dark"])`], `color-${b}-${m}-auto`));
    if (b === DEFAULT_BRAND && m === "light") files.push(color([":root"], "fallback"));
  }
  if (b === DEFAULT_BRAND && m === "light") {
    files.push(block(`density-${d}`, [d === "compact" ? `:root[data-density="compact"]` : `:root:not([data-density="compact"])`], owned("density")));
    if (d === "default") files.push(block("base", [":root"], owned("base")));
  }
  runs.push({ key: `${b}/${m}/${d}`, b, m, d, files, ...(await compile(tokens, files)) });
}
fail();

// ---- owners (ADR-0006, ADR-0013): colour, viewport, density, base; a public path belongs to exactly one collection ----
const collections = { semantic: MODES.map((m) => `semantic.${m}`), density: DENSITIES.map((d) => `density.${d}`), viewport: Object.keys(VIEWPORTS).map((v) => `viewport.${v}`), surface: SURFACES.map((s) => `surface.${s}`) };
const claims = new Map();
for (const [c, names] of Object.entries(collections)) for (const n of names) for (const p of flatten(src[n]).keys()) claims.set(p, new Set([...(claims.get(p) ?? []), c]));
for (const [p, cs] of claims) if (cs.size > 1) errors.push(`${p} is claimed by two owners: ${[...cs].join(", ")}`);
const valueIn = (run, name) => run.all.find((t) => t.name === name)?.$value;
for (const t of runs[0].all.filter(isPublic)) {
  const vals = (pred) => new Set(runs.filter(pred).map((r) => JSON.stringify(valueIn(r, t.name))));
  const byDensity = DENSITIES.map((d) => vals((r) => r.d === d));
  const owner = ["color", "shadow"].includes(t.$type) ? "color" : byDensity[0].size === 1 && byDensity[1].size === 1 && [...byDensity[0]][0] !== [...byDensity[1]][0] ? "density" : "base";
  if (owner === "color" && BRANDS.some((b) => MODES.some((m) => vals((r) => r.b === b && r.m === m).size > 1))) errors.push(`${t.name} varies by colour and density`);
  if (owner !== "color" && byDensity.some((s) => s.size > 1)) errors.push(`${t.name} (${owner}) varies by brand or mode`);
  owners.set(t.name, owner);
}

// ---- viewport runs: one block per exclusive em interval (ADR-0013) ----
const viewportRuns = [];
for (const [v, { q }] of Object.entries(VIEWPORTS)) {
  const files = [block(`viewport-${v}`, [`@media ${q}`, ":root"], isPublic)];
  const run = await compile(merge(`viewport ${v}`, ["primitives", `viewport.${v}`]), files);
  for (const t of run.all.filter(isPublic)) {
    if (t.$type === "color") errors.push(`viewport ${v}: ${t.name} resolves to a colour`);
    owners.set(t.name, "viewport");
  }
  viewportRuns.push({ ...run, files });
}

// ---- surface runs: five complete rules, each value one var() to an emitted property (ADR-0038, ADR-0041) ----
const surfaceRuns = [];
const surfacePaths = SURFACES.map((s) => [...flatten(src[`surface.${s}`]).keys()].sort().join());
if (new Set(surfacePaths).size !== 1) errors.push("surface files do not define the same roles");
for (const s of SURFACES) {
  for (const [p, t] of flatten(src[`surface.${s}`])) {
    const target = REF.exec(t.$value)?.[1];
    if (!target || !["color", "density", "base"].includes(owners.get(nameOf(target.split("."))))) errors.push(`surface ${s}: ${p} must alias one emitted Semantic or Density token, got ${t.$value}`);
  }
  const selector = [s === "page" ? `:root, [data-surface="page"]` : `[data-surface="${s}"]`];
  const files = [block(`surface-${s}`, selector, (t) => t.path[0] === "context")];
  const tokens = merge(`surface ${s}`, ["primitives", `brand.${DEFAULT_BRAND}`, "semantic.light", "density.default", `surface.${s}`]);
  // `warnings: "disabled"`: references to tokens outside this file raise Style Dictionary's filtered-reference warning,
  // which `"error"` would make fatal (Audit 008 probe 1). CSS name collisions are checked below instead.
  const outputReferences = (t) => !(s === "page" && t.path.join(".") === PAGE_INITIAL);
  const run = await compile(tokens, files, { transforms: s === "page" ? [...TRANSFORMS, "io/initial"] : TRANSFORMS, warnings: "disabled", outputReferences });
  for (const t of run.all.filter((t) => t.path[0] === "context")) owners.set(t.name, "surface");
  surfaceRuns.push({ ...run, files });
}

// ---- CSS name collisions across every emitted property (ADR-0005) ----
const byName = new Map();
for (const r of [...runs, ...viewportRuns, ...surfaceRuns]) for (const t of r.all.filter(isPublic)) {
  if (t.name !== nameOf(t.path)) errors.push(`${t.path.join(".")}: name/kebab gave ${t.name}, ADR-0005 requires ${nameOf(t.path)}`);
  byName.set(t.name, new Set([...(byName.get(t.name) ?? []), t.path.join(".")]));
}
for (const [n, ps] of byName) if (ps.size > 1) errors.push(`CSS name collision: ${[...ps].join(" and ")} -> --${n}`);
fail();

// ---- format every block in memory, then write all outputs at once ----
const css = new Map();
for (const r of [...runs, ...viewportRuns, ...surfaceRuns]) for (const f of await r.sd.formatPlatform("css")) css.set(f.destination, f.output);
const order = ["base", "fallback", ...BRANDS.flatMap((b) => MODES.flatMap((m) => [`color-${b}-${m}`, `color-${b}-${m}-auto`])), ...DENSITIES.map((d) => `density-${d}`), ...Object.keys(VIEWPORTS).map((v) => `viewport-${v}`), ...SURFACES.map((s) => `surface-${s}`)];
const missing = order.filter((k) => !css.get(k));
if (missing.length) errors.push(`no output for ${missing.join(", ")}`);
fail();
const header = "/* GENERATED by experiments/002-token-compiler/compiler/build.mjs (Style Dictionary 5.8.0). Do not edit. */\n";
const media = Object.entries(VIEWPORTS).filter(([, { lo }]) => lo).map(([v, { lo }]) => `@custom-media --io-breakpoint-${v} (width >= ${lo});`).join("\n");
const props = Object.fromEntries([...owners].map(([n, o]) => [`--${n}`, o]).sort(([a], [b]) => (a < b ? -1 : 1)));
const stage = `${OUT}.partial-${process.pid}`;
mkdirSync(stage, { recursive: true });
writeFileSync(join(stage, "tokens.css"), header + order.map((k) => `\n/* ${k} */\n` + css.get(k)).join(""));
writeFileSync(join(stage, "media.css"), header + media + "\n");
writeFileSync(join(stage, "properties.json"), JSON.stringify(props, null, 2) + "\n");
if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
renameSync(stage, OUT);
console.log(`OK: ${Object.keys(props).length} properties, ${order.length} blocks, ${runs.length + viewportRuns.length + surfaceRuns.length} Style Dictionary runs -> ${OUT}`);
