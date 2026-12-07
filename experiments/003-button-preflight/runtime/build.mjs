// Task 009B.4 Chunk 2: builds the native React fixture bundle with the pinned esbuild 0.28.2 on the production React
// build. One entry, no candidate engine. Output: dist/native-fixture.js (generated, not committed). Returns build
// information the probe asserts: the bundle's inputs, so that only production React modules and no candidate package
// are bundled, and the output hash, so that a rebuild is identical.
// Task 009B.4 Chunk 3: buildCandidates() builds one bundle per candidate (native control, React Aria Components, Base
// UI) from src/candidate-*.jsx with the same options, each built on its own so that its inputs show exactly its own
// candidate. Output: dist/candidate-<id>.js. The Chunk 2 build is unchanged.
// Button Minimal Behavior Engine Experiment: buildCandidates(ENGINE_CANDIDATES) builds the guarded native control and
// Base UI with loading the same way, and also reports each bundle's minified and gzip sizes (in memory only).
//   node experiments/003-button-preflight/runtime/build.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import * as esbuild from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
export const runtimeDir = here;
export const bundlePath = join(here, "dist/native-fixture.js");
export const fixturePageUrl = pathToFileURL(join(here, "fixture.html")).href;
export const candidatePageUrl = pathToFileURL(join(here, "candidates.html")).href;
export const CANDIDATES = ["native", "rac", "base"];
export const ENGINE_CANDIDATES = ["native-guard", "base-loading"];

const OPTIONS = {
  absWorkingDir: here,
  entryPoints: ["src/native-fixture.jsx"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  minify: false,
  sourcemap: false,
  legalComments: "inline",
  metafile: true,
  write: false,
  logLevel: "silent",
};

const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const pkgVersion = (name) => JSON.parse(readFileSync(join(here, "node_modules", name, "package.json"), "utf8")).version;

// Builds in memory, writes the bundle, and returns the build information. The installed versions are read from
// node_modules, so a tree that departs from the lockfile pins is visible to the probe.
export async function build() {
  const result = await esbuild.build(OPTIONS);
  const out = result.outputFiles[0];
  mkdirSync(dirname(bundlePath), { recursive: true });
  writeFileSync(bundlePath, out.contents);
  const inputs = Object.keys(result.metafile.inputs).sort();
  return {
    esbuild: esbuild.version,
    nodeEnv: "production",
    installed: Object.fromEntries(["react", "react-dom", "scheduler", "react-aria-components", "@base-ui/react", "esbuild"].map((n) => [n, pkgVersion(n)])),
    inputs,
    bytes: out.contents.length,
    sha256: sha256(out.contents),
  };
}

// The same build again, in memory only: its hash must equal the written bundle's.
export async function rebuildHash() {
  const result = await esbuild.build(OPTIONS);
  return sha256(result.outputFiles[0].contents);
}

// Chunk 3: one bundle per candidate, each built separately, then rebuilt in memory for the reproducibility hash.
const candidateOptions = (id) => ({ ...OPTIONS, entryPoints: [`src/candidate-${id}.jsx`] });
export async function buildCandidates(ids = CANDIDATES) {
  const out = { esbuild: esbuild.version, nodeEnv: "production",
    installed: Object.fromEntries(["react", "react-dom", "scheduler", "react-aria-components", "@base-ui/react", "esbuild"].map((n) => [n, pkgVersion(n)])), bundles: {} };
  for (const id of ids) {
    const result = await esbuild.build(candidateOptions(id));
    const file = result.outputFiles[0];
    const path = join(here, `dist/candidate-${id}.js`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.contents);
    const again = await esbuild.build(candidateOptions(id));
    out.bundles[id] = { inputs: Object.keys(result.metafile.inputs).sort(), bytes: file.contents.length, sha256: sha256(file.contents),
      rebuilt: sha256(again.outputFiles[0].contents) };
    if (ids !== CANDIDATES) {
      const min = (await esbuild.build({ ...candidateOptions(id), minify: true, legalComments: "none" })).outputFiles[0].contents;
      Object.assign(out.bundles[id], { gzip: gzipSync(file.contents).length, minified: min.length, minifiedGzip: gzipSync(min).length });
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const info = process.argv.includes("--engine") ? await buildCandidates(ENGINE_CANDIDATES)
    : process.argv.includes("--candidates") ? await buildCandidates() : await build();
  console.log(JSON.stringify(info, (k, v) => (k === "inputs" ? v.length : v), 2));
}
