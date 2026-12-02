// Shared test helpers: scratch copies of the canonical inputs and in-place token edits. Test code, not compiler code.
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CANONICAL } from "../compile.mjs";

export const scratch = (tag) => mkdtempSync(join(tmpdir(), `io-tokens-${tag}-`));

// Copy tokens/ into <dir>/tokens, let `mutate` edit the parsed inputs ({ "semantic.light": tree, ... }), write them back.
export function mutatedInputs(dir, mutate) {
  const tokens = join(dir, "tokens");
  cpSync(CANONICAL, tokens, { recursive: true });
  const files = Object.fromEntries(readdirSync(tokens).filter((f) => f.endsWith(".json") && f !== "provenance.json")
    .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(tokens, f), "utf8"))]));
  mutate(files);
  for (const [f, tree] of Object.entries(files)) writeFileSync(join(tokens, `${f}.json`), JSON.stringify(tree, null, 2) + "\n");
  return tokens;
}

const parent = (tree, path) => { const ks = path.split("."); let n = tree; for (const k of ks.slice(0, -1)) n = n[k] ??= {}; return [n, ks.at(-1)]; };
export const set = (tree, path, token) => { const [n, k] = parent(tree, path); n[k] = token; };
export const get = (tree, path) => { const [n, k] = parent(tree, path); return n[k]; };
export const del = (tree, path) => { const [n, k] = parent(tree, path); delete n[k]; };
