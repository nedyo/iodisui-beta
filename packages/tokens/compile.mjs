// iodisUI token compiler (Phases 2B, 2C): the canonical DTCG inputs in tokens/ -> tokens.css, media.css, properties.json.
// Reuses the accepted Experiment 002 integration (Audits 009, 010) on the full snapshot. Order of work:
//   1. offline provenance verification of the inputs (verify-provenance.py, Phase 2A);
//   2. input validation (validate.mjs), before any Style Dictionary run;
//   3. Style Dictionary 5.8.0 runs: brand x mode x density, six viewport ranges, five surfaces, strict warnings;
//   4. iodisUI checks on the resolved tokens: owners, names, surface targets;
//   5. all five files formatted in memory, then published together (publish()). Nothing is written on any failure,
//      and the previous output is kept until the new one is in place. Publication assumes a single writer per output
//      directory; see publish() for the paths it allocates and for recovery after an interruption.
// $description is not emitted (no CSS comments), as in the accepted pilot output.
// Never reads the legacy repository, Figma or a network resource.
//
// Usage: node packages/tokens/compile.mjs --canonical                  build packages/tokens/generated/ from tokens/
//        node packages/tokens/compile.mjs --check [--out <dir>]        compare <dir> (default packages/tokens/generated/) with a fresh
//                                                                     build in memory; writes nothing
//        node packages/tokens/compile.mjs --out <dir> [--tokens <dir>] build elsewhere, e.g. a temporary directory
// Exit 0 on success, 1 on any failure. An output directory must not exist, or hold only a previous build's three files;
// it must not be a symbolic link or junction, and must not resolve into tokens/, packages/tokens/ or below packages/tokens/generated/.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import StyleDictionary from "style-dictionary";
import { formattedVariables } from "style-dictionary/utils";
import { bootstrap, tailwind } from "./bridges.mjs";
import * as R from "./rules.mjs";
import { REF, flatten, validateInputs } from "./validate.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
export const CANONICAL = join(ROOT, "tokens");
export const GENERATED = join(ROOT, "packages", "tokens", "generated"); // the canonical destination (Phase 2C)
export const OUTPUTS = ["tokens.css", "media.css", "properties.json"]; // the reviewed Phase 2B artifacts (hashes fixed by the tests)
export const BRIDGES = ["tailwind.css", "bootstrap.css"]; // Stage 0.5 framework bridges, derived from the property names
export const ARTIFACTS = [...OUTPUTS, ...BRIDGES];
const SD_VERSION = "5.8.0"; // exact pin (package.json, package-lock.json)

export class CompileError extends Error {
  constructor(stage, problems) {
    super(`${stage} failed:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.stage = stage;
    this.problems = problems;
  }
}
const stop = (stage, problems) => { if (problems.length) throw new CompileError(stage, [...new Set(problems)]); };

// ---- 1. provenance ----
function verifyProvenance(tokensDir) {
  const python = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");
  const args = ["-I", join(HERE, "verify-provenance.py"), ...(resolve(tokensDir) === CANONICAL ? [] : ["--tokens", tokensDir])];
  const r = spawnSync(python, args, { encoding: "utf8", timeout: 60000 });
  if (r.status !== 0) stop("provenance", [r.error?.message, ...(r.stdout + r.stderr).split("\n").filter((l) => /^(FAIL|FAILED)\b|Error|error:/.test(l))].filter(Boolean));
}

// ---- 2. inputs ----
function readInputs(tokensDir) {
  const want = ["primitives", "semantic.light", "semantic.dark", ...R.DENSITIES.map((d) => `density.${d}`),
    ...R.VIEWPORTS.map((v) => `viewport.${v.name}`), ...R.SURFACES.map((s) => `surface.${s}`), `brand.${R.DEFAULT_BRAND}`];
  const present = readdirSync(tokensDir).filter((f) => f.endsWith(".json") && f !== "provenance.json").map((f) => f.slice(0, -5)).sort();
  const extra = present.filter((f) => !want.includes(f) && !/^brand\.[a-z0-9-]+$/.test(f));
  stop("inputs", [...want.filter((f) => !present.includes(f)).map((f) => `missing ${f}.json`), ...extra.map((f) => `unexpected ${f}.json`)]);
  const src = {}, problems = [];
  for (const f of present) {
    try { src[f] = JSON.parse(readFileSync(join(tokensDir, `${f}.json`), "utf8")); } catch (e) { problems.push(`${f}.json: ${e.message}`); }
  }
  stop("inputs", problems);
  return src;
}

// ---- 3. Style Dictionary hooks ----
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
  name: "io/name", // ADR-0005, legacy css_name: --io- + path, independent of Style Dictionary's case conversion
  type: "name",
  transform: (t) => R.cssName(t.path),
});
StyleDictionary.registerTransform({
  name: "io/dimension", // Primitives keep their objects (shadow geometry stays px); each emitted dimension gets its unit
  type: "value",
  transitive: true,
  filter: (t) => t.$type === "dimension" && t.path[0] !== "primitive",
  transform: (t) => {
    const { value, unit } = t.$value, path = t.path.join(".");
    if (unit !== "px") throw new Error(`${path}: unit ${unit}`);
    const u = R.dimensionUnit(path);
    return u === "px" ? `${value}px` : u === "unitless" ? `${value}` : `${+(value / 16).toFixed(4)}rem`;
  },
});
StyleDictionary.registerTransform({
  name: "io/duration", // ADR-0012: durations in ms, as authored
  type: "value",
  transitive: true,
  filter: (t) => t.$type === "duration" && t.path[0] !== "primitive",
  transform: (t) => `${t.$value.value}${t.$value.unit}`,
});
const nest = (selectors, body) => selectors.reduceRight((inner, s, i) => `${"  ".repeat(i)}${s} {\n${inner}\n${"  ".repeat(i)}}`, body) + "\n";
StyleDictionary.registerFormat({
  name: "io/color-block", // css/variables cannot emit color-scheme, which is not a token (Audit 008 probe 2)
  format: ({ dictionary, options }) => {
    const pad = "  ".repeat(options.selector.length);
    return nest(options.selector, `${pad}color-scheme: ${options.colorScheme};\n` + formattedVariables({ format: "css", dictionary, usesDtcg: true, formatting: { indentation: pad, commentStyle: "none" } }));
  },
});
StyleDictionary.registerFormat({
  // Audit 010: the narrow surface formatter. Each role is one var() to the property its alias names, already validated
  // against the emitted owners; the page inline weight is the literal `initial` (ADR-0038, ADR-0041). Values are never
  // output references, so the filtered-reference warning cannot occur and strict warnings stay on.
  name: "io/surface-block",
  format: ({ dictionary, options }) => nest(options.selector, dictionary.allTokens.map((t) => {
    const target = REF.exec(t.original.$value)?.[1], name = target && R.cssName(target);
    if (!options.targets.has(name)) throw new Error(`surface ${options.surface}: ${t.path.join(".")} has no validated target`);
    return `  --${t.name}: ${options.surface === "page" && t.path.join(".") === R.PAGE_INITIAL ? "initial" : `var(--${name})`};`;
  }).join("\n")),
});
const TRANSFORMS = ["io/name", "color/css", "io/dimension", "io/duration", "cubicBezier/css", "fontFamily/css", "shadow/css/shorthand"];
const block = (destination, selector, filter, format = "css/variables", options = {}) => ({ destination, format, filter, options: { selector, showFileHeader: false, outputReferences: false, formatting: { commentStyle: "none" }, ...options } });

async function sdRun(tokens, files) {
  const sd = new StyleDictionary({
    tokens, usesDtcg: true, preprocessors: ["io/font-fallback"], log: { verbosity: "silent", warnings: "error" },
    platforms: { css: { prefix: "io", transforms: TRANSFORMS, files } },
  });
  try {
    return { sd, files, all: (await sd.getPlatformTokens("css")).allTokens };
  } catch (e) {
    stop("Style Dictionary", [e.message.replace(/\x1b\[[0-9;]*m/g, "").trim()]);
  }
}
const deepMerge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === "object" && !Array.isArray(v) && !("$value" in v) && out[k] ? deepMerge(out[k], v) : v;
  return out;
};

// ---- output safeguards ----
// packages/tokens/generated/ is written only from the verified canonical inputs; tokens/ and packages/tokens/ are never written; any
// other directory must not exist or hold only a previous build's three files. Paths are compared by their resolved
// location, with every symbolic link and junction followed (Audit 016), and case-insensitively where the file system
// usually is. The output itself must not be a link: publication renames the directory entry, not its target.
const fold = (p) => (["win32", "darwin"].includes(process.platform) ? p.toLowerCase() : p);
const missing = (e) => e.code === "ENOENT" || e.code === "ENOTDIR";
// The resolved location of a path that may not exist yet: the deepest existing ancestor with every link resolved,
// followed by the components still to be created. A link whose target cannot be resolved is refused.
function located(p) {
  const rest = [];
  for (let at = resolve(p); ;) {
    try { return join(realpathSync.native(at), ...rest.reverse()); } catch (e) { if (!missing(e)) throw e; }
    let entry;
    try { entry = lstatSync(at, { throwIfNoEntry: false }); } catch (e) { if (!missing(e)) throw e; }
    if (entry) stop("output", [`${p} passes through a link that cannot be resolved: ${at}`]);
    const up = dirname(at);
    if (up === at) return resolve(p);
    rest.push(basename(at));
    at = up;
  }
}
function guardOutput(out, tokens, provenance) {
  const entry = lstatSync(out, { throwIfNoEntry: false });
  if (entry?.isSymbolicLink()) stop("output", [`${out} is a symbolic link or junction: name the directory it points to`]);
  if (entry && !entry.isDirectory()) stop("output", [`${out} is not a directory`]);
  const real = fold(located(out));
  const inside = (d) => { const r = fold(located(d)); return real === r || real.startsWith(r + sep); };
  if (inside(GENERATED) && real !== fold(located(GENERATED))) stop("output", [`refusing to write below packages/tokens/generated/: the canonical destination is packages/tokens/generated/ itself`]);
  if (inside(GENERATED) && (fold(resolve(tokens)) !== fold(CANONICAL) || !provenance))
    stop("output", ["packages/tokens/generated/ is written only from the provenance-verified canonical inputs in tokens/"]);
  const guard = inside(GENERATED) ? undefined : [CANONICAL, HERE].find(inside); // the generated artifacts live inside the package directory (HERE)
  if (guard) stop("output", [`refusing to write into ${relative(ROOT, guard)}: inputs and tooling are never output locations`]);
  if (entry && readdirSync(out).some((f) => !ARTIFACTS.includes(f))) stop("output", [`${out} holds files other than a previous build's outputs`]);
}

// ---- publication ----
// The previous output is never removed before the new one is in place, and publication removes only what it created.
//   1. Missing parent directories are created; each is recorded.
//   2. A staging directory <out>.partial-XXXXXX is allocated exclusively next to <out> (mkdtemp never reuses an existing
//      name) and the artifact files are created in it, each exclusively.
//   3. If <out> exists, a backup directory <out>.previous-XXXXXX is allocated the same way and <out> is renamed into
//      it as <out>.previous-XXXXXX/<name>; then the staging directory is renamed to <out>.
//   4. The backup is removed file by file (only the three output names) and directory by directory, never recursively.
// On failure before the swap the previous output was never touched; a failure during the swap renames it back. Then
// the staging and backup directories this call allocated, and the parents it created, are removed if empty of
// anything but its own files. Any other directory, including staging or backup directories of an earlier run, is never
// removed or written; a successful publication reports them in its warning.
// Single writer: nothing locks <out>; one process at a time publishes a given output directory (CI or one developer).
// Interruption (process killed, power loss): <out> holds either the previous or the new output, except between the
// two renames of step 3, when <out> is absent and the previous output is intact in <out>.previous-XXXXXX/<name>.
// Recovery: rename that directory back to <out> (or rebuild), then remove the leftover directories by hand once their
// contents are no longer needed. A failed restore is reported with the same location.
// Returns a warning if only the final clean-up failed or earlier leftovers were found. `fs` lets tests inject faults.
export function publish(out, files, fs = { mkdirSync, mkdtempSync, renameSync, rmSync, rmdirSync, writeFileSync }) {
  out = resolve(out);
  const parent = dirname(out), name = basename(out), had = existsSync(out);
  const parents = [], ours = new Set(); // parents created by this call (innermost first); scratch directories allocated
  let stage, backup, moved = false;
  // Remove a directory this call created: only the named files, then the directory itself, which must then be empty.
  const discard = (dir, names = []) => { for (const f of names) fs.rmSync(join(dir, f), { force: true }); fs.rmdirSync(dir); };
  try {
    for (let d = parent; !existsSync(d) && dirname(d) !== d; d = dirname(d)) parents.push(d); // stops at the first that exists
    fs.mkdirSync(parent, { recursive: true });
    stage = fs.mkdtempSync(join(parent, `${name}.partial-`));
    ours.add(basename(stage));
    for (const f of ARTIFACTS) fs.writeFileSync(join(stage, f), files[f], { flag: "wx" });
    if (had) {
      backup = fs.mkdtempSync(join(parent, `${name}.previous-`));
      ours.add(basename(backup));
      fs.renameSync(out, join(backup, name));
      moved = true;
    }
    fs.renameSync(stage, out);
  } catch (e) {
    const problems = [e.message];
    if (moved) try { fs.renameSync(join(backup, name), out); moved = false; } catch (r) { problems.push(`could not restore the previous output, kept in ${join(backup, name)}: ${r.message}`); }
    const cleanup = [...(stage ? [[stage, ARTIFACTS]] : []), ...(backup && !moved ? [[backup]] : []), ...(had ? [] : parents.map((d) => [d]))];
    for (const [dir, names] of cleanup) try { discard(dir, names); } catch (r) { problems.push(`could not remove ${dir}, left in place: ${r.message}`); }
    if (problems.length === 1) problems.push(had ? "the previous output is unchanged" : "nothing was written");
    stop("publication", problems);
  }
  const warnings = [];
  if (moved) try { discard(join(backup, name), ARTIFACTS); discard(backup); } catch (e) { warnings.push(`published, but could not remove ${backup}: ${e.message}`); }
  const earlier = readdirSync(parent).filter((f) => !ours.has(f) && (f.startsWith(`${name}.partial-`) || f.startsWith(`${name}.previous-`)));
  if (earlier.length) warnings.push(`left untouched: ${earlier.sort().join(", ")} in ${parent} (earlier staging or backup directories; see publish() in compile.mjs for recovery)`);
  return warnings.length ? warnings.join("; ") : undefined;
}

// Byte comparison of a directory with a build in memory: missing, differing and unexpected files.
export function differences(out, files) {
  if (!existsSync(out)) return ARTIFACTS.map((f) => `${f} is missing`);
  return [
    ...ARTIFACTS.map((f) => !existsSync(join(out, f)) ? `${f} is missing`
      : !readFileSync(join(out, f)).equals(Buffer.from(files[f], "utf8")) ? `${f} differs from a fresh build (modified or stale)` : null),
    ...readdirSync(out).filter((f) => !ARTIFACTS.includes(f)).map((f) => `${f} is not a generated artifact`),
  ].filter(Boolean);
}

export async function compile({ out, tokens = CANONICAL, provenance = true }) {
  out = resolve(out);
  guardOutput(out, tokens, provenance);
  const r = await build({ tokens, provenance });
  if (existsSync(out) && !differences(out, r.files).length) return { ...r, out, unchanged: true }; // nothing to publish
  guardOutput(out, tokens, provenance); // again: the build takes seconds, and links can change meanwhile
  return { ...r, out, warning: publish(out, r.files) };
}

// Freshness check for CI: build in memory and compare with <out>. Never writes, never creates a directory.
export async function check({ out = GENERATED, tokens = CANONICAL, provenance = true } = {}) {
  out = resolve(out);
  const r = await build({ tokens, provenance });
  stop("freshness", differences(out, r.files));
  return { ...r, out };
}

export async function build({ tokens = CANONICAL, provenance = true } = {}) {
  if (JSON.parse(readFileSync(join(HERE, "node_modules", "style-dictionary", "package.json"), "utf8")).version !== SD_VERSION)
    stop("dependency", [`style-dictionary is not the pinned ${SD_VERSION}; run pnpm install --frozen-lockfile`]);

  if (provenance) verifyProvenance(tokens);
  const src = readInputs(tokens);
  stop("input validation", validateInputs(src));

  const BRANDS = Object.keys(src).filter((f) => f.startsWith("brand.")).map((f) => f.slice(6)).sort((a, b) => (a === R.DEFAULT_BRAND ? -1 : b === R.DEFAULT_BRAND ? 1 : a < b ? -1 : 1));
  const merge = (...names) => names.reduce((acc, n) => deepMerge(acc, src[n]), {});
  const isPublic = (t) => t.path[0] !== "primitive" && t.path[0] !== "brand";
  const owners = new Map(); // CSS name -> owner
  const owned = (o) => (t) => isPublic(t) && owners.get(t.name) === o;
  const problems = [];

  // Theme runs, one per brand x mode x density (ADR-0005), never merged. Selectors: ADR-0006.
  const brandSel = (b) => b === R.DEFAULT_BRAND
    ? (BRANDS.length > 1 ? `:not(${BRANDS.filter((x) => x !== b).map((x) => `[data-brand="${x}"]`).join(", ")})` : `:is([data-brand], :not([data-brand]))`)
    : `[data-brand="${b}"]`;
  const runs = [];
  for (const b of BRANDS) for (const m of R.MODES) for (const d of R.DENSITIES) {
    const files = [];
    if (d === "default") {
      const color = (sel, dest) => block(dest, sel, owned("color"), "io/color-block", { colorScheme: m });
      files.push(color([`:root${brandSel(b)}[data-mode="${m}"]`], `color-${b}-${m}`));
      files.push(color([`@media (prefers-color-scheme: ${m})`, `:root${brandSel(b)}:not([data-mode="light"], [data-mode="dark"])`], `color-${b}-${m}-auto`));
      if (b === R.DEFAULT_BRAND && m === "light") files.push(color([":root"], "fallback"));
    }
    if (b === R.DEFAULT_BRAND && m === "light") {
      files.push(block(`density-${d}`, [d === "compact" ? `:root[data-density="compact"]` : `:root:not([data-density="compact"])`], owned("density")));
      if (d === "default") files.push(block("base", [":root"], owned("base")));
    }
    runs.push({ b, m, d, ...(await sdRun(merge("primitives", `brand.${b}`, `semantic.${m}`, `density.${d}`), files)) });
  }

  // Owners (ADR-0006, ADR-0013): a value containing a colour -> color; Default != Compact -> density; else base.
  const valueIn = (run, name) => JSON.stringify(run.all.find((t) => t.name === name)?.$value);
  for (const t of runs[0].all.filter(isPublic)) {
    const vals = (pred) => new Set(runs.filter(pred).map((r) => valueIn(r, t.name)));
    const byDensity = R.DENSITIES.map((d) => vals((r) => r.d === d));
    const owner = ["color", "shadow"].includes(t.$type) ? "color"
      : byDensity.every((s) => s.size === 1) && new Set(byDensity.map((s) => [...s][0])).size > 1 ? "density" : "base";
    if (owner === "color" && BRANDS.some((b) => R.MODES.some((m) => vals((r) => r.b === b && r.m === m).size > 1))) problems.push(`${t.name} varies by colour and density`);
    if (owner !== "color" && byDensity.some((s) => s.size > 1)) problems.push(`${t.name} (${owner}) varies by brand or mode`);
    owners.set(t.name, owner);
  }

  // Viewport runs: one block per exclusive em interval (ADR-0013).
  const viewportRuns = [];
  for (const v of R.VIEWPORTS) {
    const run = await sdRun(merge("primitives", `viewport.${v.name}`), [block(`viewport-${v.name}`, [`@media ${v.interval}`, ":root"], isPublic)]);
    for (const t of run.all.filter(isPublic)) {
      if (owners.has(t.name) && owners.get(t.name) !== "viewport") problems.push(`${t.name} is owned by ${owners.get(t.name)} and viewport`);
      owners.set(t.name, "viewport");
    }
    viewportRuns.push(run);
  }

  // Surface runs: five complete rules, specificity (0,1,0), each value one var() to an emitted Semantic or Density
  // property (ADR-0038), the page inline weight `initial` (ADR-0041).
  const targets = new Set([...owners].filter(([, o]) => ["color", "density", "base"].includes(o)).map(([n]) => n));
  const surfaceRuns = [];
  for (const s of R.SURFACES) {
    for (const [p, t] of flatten(src[`surface.${s}`])) {
      const target = REF.exec(t.$value)?.[1];
      if (!target || !targets.has(R.cssName(target))) problems.push(`surface ${s}: ${p} must alias one emitted Semantic or Density property, got ${t.$value}`);
    }
    const selector = [s === "page" ? `:root, [data-surface="page"]` : `[data-surface="${s}"]`];
    const files = [block(`surface-${s}`, selector, (t) => t.path[0] === "context", "io/surface-block", { surface: s, targets })];
    const run = await sdRun(merge("primitives", `brand.${R.DEFAULT_BRAND}`, "semantic.light", "density.default", `surface.${s}`), files);
    for (const t of run.all.filter((t) => t.path[0] === "context")) {
      if (owners.has(t.name) && owners.get(t.name) !== "surface") problems.push(`${t.name} is owned by ${owners.get(t.name)} and surface`);
      owners.set(t.name, "surface");
    }
    surfaceRuns.push(run);
  }

  // CSS names across every emitted property (ADR-0005).
  const byName = new Map();
  for (const r of [...runs, ...viewportRuns, ...surfaceRuns]) for (const t of r.all.filter(isPublic)) byName.set(t.name, new Set([...(byName.get(t.name) ?? []), t.path.join(".")]));
  for (const [n, ps] of byName) if (ps.size > 1) problems.push(`CSS name collision: ${[...ps].join(" and ")} -> --${n}`);
  stop("compilation checks", problems);

  // Format every block in memory; compile() publishes all three files together.
  const css = new Map();
  for (const r of [...runs, ...viewportRuns, ...surfaceRuns]) for (const f of await r.sd.formatPlatform("css")) css.set(f.destination, f.output);
  const order = ["base", "fallback", ...BRANDS.flatMap((b) => R.MODES.flatMap((m) => [`color-${b}-${m}`, `color-${b}-${m}-auto`])),
    ...R.DENSITIES.map((d) => `density-${d}`), ...R.VIEWPORTS.map((v) => `viewport-${v.name}`), ...R.SURFACES.map((s) => `surface-${s}`)];
  stop("formatting", order.filter((k) => !css.get(k)).map((k) => `no output for ${k}`));
  const header = `/* GENERATED by tooling/tokens/compile.mjs (Style Dictionary ${SD_VERSION}) from tokens/. Do not edit. */\n`;
  const media = R.VIEWPORTS.filter((v) => v.lower).map((v) => `@custom-media --io-breakpoint-${v.name} (width >= ${v.lower});`).join("\n");
  const props = Object.fromEntries([...owners].map(([n, o]) => [`--${n}`, o]).sort(([a], [b]) => (a < b ? -1 : 1)));
  const files = {
    "tokens.css": header + order.map((k) => `\n/* ${k} */\n` + css.get(k)).join(""),
    "media.css": header + media + "\n",
    "properties.json": JSON.stringify(props, null, 2) + "\n",
    "tailwind.css": tailwind(Object.keys(props)),
    "bootstrap.css": bootstrap(Object.keys(props)),
  };
  return { files, properties: Object.keys(props).length, blocks: order.length, runs: runs.length + viewportRuns.length + surfaceRuns.length };
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), has = (n) => args.includes(n), opt = (n) => (has(n) ? args[args.indexOf(n) + 1] : undefined);
  const valid = has("--check") ? !has("--canonical") : has("--canonical") !== Boolean(opt("--out"));
  if (!valid || args.some((a, i) => a.startsWith("--") && !["--canonical", "--check", "--out", "--tokens"].includes(a) || (["--out", "--tokens"].includes(a) && !args[i + 1]))) {
    console.error("usage: node packages/tokens/compile.mjs --canonical | --check [--out <dir>] | --out <dir> [--tokens <dir>]");
    process.exit(1);
  }
  const tokens = opt("--tokens") ? resolve(opt("--tokens")) : CANONICAL, out = has("--canonical") ? GENERATED : opt("--out");
  const sha = (s) => createHash("sha256").update(s, "utf8").digest("hex");
  try {
    const r = has("--check") ? await check({ out: out ?? GENERATED, tokens }) : await compile({ out, tokens });
    const rel = relative(ROOT, r.out), where = isAbsolute(rel) || rel.startsWith("..") ? r.out : rel.replaceAll(sep, "/") + "/";
    console.log(`OK: ${r.properties} properties, ${r.blocks} blocks, ${r.runs} Style Dictionary runs; ${where} ${has("--check") ? "matches a fresh build" : r.unchanged ? "already up to date, not rewritten" : "published"}`);
    for (const f of ARTIFACTS) console.log(`  ${sha(r.files[f])}  ${f}`);
    if (r.warning) console.warn(`WARNING ${r.warning}`);
  } catch (e) {
    console.error(e instanceof CompileError ? `FAIL ${e.message}` : `FAIL ${e.stack}`);
    if (e.stage === "freshness") console.error("Regenerate with: pnpm --filter @iodisui/tokens build");
    process.exit(1);
  }
}
