// Task 009B.4 Chunk 2: builds the native React fixture bundle with the pinned esbuild 0.28.2 on the production React
// build. One entry, no candidate engine (React Aria and Base UI bundles are Chunk 3). Output: dist/native-fixture.js
// (generated, not committed). Returns build information the probe asserts: the bundle's inputs, so that only
// production React modules and no candidate package are bundled, and the output hash, so that a rebuild is identical.
//   node experiments/003-button-preflight/runtime/build.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
export const runtimeDir = here;
export const bundlePath = join(here, "dist/native-fixture.js");
export const fixturePageUrl = pathToFileURL(join(here, "fixture.html")).href;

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

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const info = await build();
  console.log(JSON.stringify(info, null, 2));
}
