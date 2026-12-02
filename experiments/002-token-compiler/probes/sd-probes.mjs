// Audit 008 probe questions 1 and 2, answered against Style Dictionary 5.8.0 with minimal inline token sets.
// Records observed behaviour only; the build (compiler/build.mjs) applies the conclusions.
// Usage: node experiments/002-token-compiler/probes/sd-probes.mjs [--out <results.json>]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import StyleDictionary from "style-dictionary";

const EXP = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : join(EXP, "evidence", "sd-probes.json"));
const color = (hex, components) => ({ $type: "color", $value: { colorSpace: "srgb", components, hex } });
const ref = (type, r) => ({ $type: type, $value: `{${r}}` });
const base = () => ({
  primitive: { violet: color("#482EC7", [0.2824, 0.1804, 0.7804]), weight: { $type: "fontWeight", $value: 600 } },
  brand: { accent: ref("color", "primitive.violet") },
  color: { text: { link: { default: ref("color", "brand.accent") } } },
  font: { weight: { semibold: ref("fontWeight", "primitive.weight") } },
  context: { link: { default: ref("color", "color.text.link.default") } },
});
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
async function run(tokens, files, warnings = "error") {
  const sd = new StyleDictionary({ tokens, usesDtcg: true, log: { verbosity: "silent", warnings },
    platforms: { css: { prefix: "io", transformGroup: "css", files: files.map((f) => ({ format: "css/variables", ...f, options: { showFileHeader: false, ...f.options } })) } } });
  try { return { ok: true, out: Object.fromEntries((await sd.formatPlatform("css")).map((f) => [f.destination, f.output])) }; }
  catch (e) { return { ok: false, error: strip(e.message).trim().split("\n").filter(Boolean).slice(0, 2).join(" ") }; }
}
const isCtx = (t) => t.path[0] === "context", isSem = (t) => t.path[0] === "color";
const results = {};

// Probe 1: references to tokens outside the file, and CSS name collisions, both governed by log.warnings.
results["1a surface var() to a filtered token, warnings=error"] = await run(base(), [{ destination: "s", filter: isCtx, options: { outputReferences: true } }]);
results["1b same, warnings=disabled"] = await run(base(), [{ destination: "s", filter: isCtx, options: { outputReferences: true } }], "disabled");
results["1c semantic file without outputReferences resolves Semantic -> Brand -> Primitive to a literal"] = await run(base(), [{ destination: "c", filter: isSem }]);
results["1d outputReferences as a function: false for one token gives its literal"] = await run(base(), [{ destination: "s", filter: isCtx, options: { outputReferences: () => false } }], "disabled");
const collide = () => ({ ...base(), color: { text: { link: { default: ref("color", "brand.accent") }, "link-default": ref("color", "brand.accent") } } });
results["1e CSS name collision in one file, warnings=error"] = await run(collide(), [{ destination: "c", filter: isSem }]);
results["1f same, warnings=warn"] = await run(collide(), [{ destination: "c", filter: isSem }], "warn");
results["1g colliding tokens in two files of one platform, warnings=error"] = await run(collide(), [
  { destination: "a", filter: (t) => t.path.join(".") === "color.text.link.default" }, { destination: "b", filter: (t) => t.path.join(".") === "color.text.link-default" }]);
const wrong = base(); wrong.color.text.link.default = ref("color", "font.weight.semibold");
results["1h wrong-type alias (color -> fontWeight) is not checked"] = await run(wrong, [{ destination: "c", filter: isSem }]);

// Observation: when components and hex disagree, color/css follows the components (the fixture's always agree).
const disagree = base(); disagree.primitive.violet = color("#482EC7", [0, 0, 0]);
results["obs colour source: components [0,0,0] with hex #482EC7"] = await run(disagree, [{ destination: "c", filter: isSem }]);

// Probe 2: nested selector arrays for the ADR-0006 model; color-scheme is not a token.
results["2a css/variables with a nested selector array (0,3,0) inside prefers-color-scheme"] = await run(base(), [{ destination: "c", filter: isSem,
  options: { selector: ["@media (prefers-color-scheme: dark)", `:root:not([data-brand="synthetic"]):not([data-mode="light"], [data-mode="dark"])`] } }]);
results["2b css/variables ignores an unknown colorScheme option (no non-token declarations)"] = await run(base(), [{ destination: "c", filter: isSem, options: { selector: [":root"], colorScheme: "dark" } }]);

const doc = { styleDictionary: JSON.parse(readFileSync(join(EXP, "node_modules", "style-dictionary", "package.json"), "utf8")).version, results };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(doc, null, 2) + "\n");
for (const [k, v] of Object.entries(results)) console.log(`${k}\n  ${v.ok ? JSON.stringify(v.out) : "THROWS: " + v.error}`);
