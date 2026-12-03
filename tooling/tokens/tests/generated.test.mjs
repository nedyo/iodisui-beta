// Phase 2C: the tracked artifacts in src/tokens/, the non-destructive freshness check and safe publication. Every write
// goes to a scratch directory; src/tokens/ is only read. Publication faults are injected through publish()'s fs argument.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { CompileError, GENERATED, OUTPUTS, build, check, compile, differences, publish } from "../compile.mjs";
import { get, mutatedInputs, scratch } from "./helpers.mjs";

// The reviewed Phase 2B output (Audit 011). A change here needs explicit justification and approval.
const AUDIT_011 = {
  "tokens.css": "29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a",
  "media.css": "c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495",
  "properties.json": "1f2928fa11275ae3728575b7e4f77dd0802ff0806079f535bc884c64b1724ccb",
};
const COMPILE = join(import.meta.dirname, "..", "compile.mjs");
const sha = (b) => createHash("sha256").update(b).digest("hex");
const snapshot = (d) => Object.fromEntries(readdirSync(d).sort().map((f) => [f, { sha: sha(readFileSync(join(d, f))), mtime: statSync(join(d, f)).mtimeMs }]));
const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const tmp = (tag) => { const d = scratch(tag); dirs.push(d); return d; };
// A previous valid output in a scratch directory: a copy of the tracked artifacts.
const previousOutput = (tag) => { const out = join(tmp(tag), "out"); cpSync(GENERATED, out, { recursive: true }); return out; };
const leftovers = (out) => readdirSync(dirname(out)).filter((f) => f.startsWith("out."));
const rejects = async (p, stage) => { const e = await p.then(() => null, (x) => x); assert.ok(e instanceof CompileError && e.stage === stage, String(e)); return e; };

let fresh, tracked;
before(async () => {
  tracked = snapshot(GENERATED);
  fresh = (await build()).files;
});
after(() => assert.deepEqual(snapshot(GENERATED), tracked, "src/tokens/ changed during the tests"));

test("tracked artifacts: exactly the three files, LF only, Audit 011 hashes, 205 properties", () => {
  assert.deepEqual(readdirSync(GENERATED).sort(), [...OUTPUTS].sort());
  for (const f of OUTPUTS) {
    const bytes = readFileSync(join(GENERATED, f));
    assert.equal(sha(bytes), AUDIT_011[f], f);
    assert.ok(!bytes.includes(13), `${f} contains CR`);
  }
  assert.equal(Object.keys(JSON.parse(readFileSync(join(GENERATED, "properties.json"), "utf8"))).length, 205);
});

test("a fresh build matches every tracked artifact byte for byte", () => {
  for (const f of OUTPUTS) assert.ok(Buffer.from(fresh[f], "utf8").equals(readFileSync(join(GENERATED, f))), f);
  assert.deepEqual(differences(GENERATED, fresh), []);
});

test("CLI --check passes on the tracked artifacts and writes nothing", () => {
  const r = spawnSync(process.execPath, [COMPILE, "--check"], { encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /src\/tokens\/ matches a fresh build/);
  for (const f of OUTPUTS) assert.match(r.stdout, new RegExp(`${AUDIT_011[f]}  ${f.replace(".", "\\.")}`));
  assert.deepEqual(snapshot(GENERATED), tracked);
  assert.deepEqual(readdirSync(dirname(GENERATED)), ["tokens"]);
});

test("the freshness check detects modified, CRLF, missing and unexpected artifacts", () => {
  const cases = [
    ["modified", (o) => writeFileSync(join(o, "tokens.css"), readFileSync(join(o, "tokens.css"), "utf8").replace("--io-radius-full: 9999px", "--io-radius-full: 999px")), /^tokens\.css differs from a fresh build/],
    ["CRLF line endings", (o) => writeFileSync(join(o, "media.css"), readFileSync(join(o, "media.css"), "utf8").replaceAll("\n", "\r\n")), /^media\.css differs from a fresh build/],
    ["missing file", (o) => unlinkSync(join(o, "properties.json")), /^properties\.json is missing$/],
    ["missing directory", (o) => rmSync(o, { recursive: true }), /^tokens\.css is missing$/],
    ["unexpected file", (o) => writeFileSync(join(o, "legacy.css"), ""), /^legacy\.css is not a generated artifact$/],
  ];
  for (const [name, mutate, pattern] of cases) {
    const out = previousOutput("fresh");
    mutate(out);
    const problems = differences(out, fresh);
    assert.ok(problems.some((p) => pattern.test(p)), `${name}: ${problems}`);
  }
});

test("the freshness check detects artifacts made stale by an input change, and changes nothing", async () => {
  const dir = tmp("stale"), out = previousOutput("stale-out"), before = snapshot(out);
  const tokens = mutatedInputs(dir, (f) => { get(f.primitives, "primitive.duration.280").$value.value = 300; });
  const e = await rejects(check({ out, tokens, provenance: false }), "freshness");
  assert.deepEqual(e.problems, ["tokens.css differs from a fresh build (modified or stale)"]);
  assert.deepEqual(snapshot(out), before);
  assert.deepEqual(leftovers(out), []);
});

test("CLI --check fails with exit 1 on a modified copy and leaves it unchanged", () => {
  const out = previousOutput("cli");
  writeFileSync(join(out, "properties.json"), "{}\n");
  const before = snapshot(out);
  const r = spawnSync(process.execPath, [COMPILE, "--check", "--out", out], { encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /FAIL freshness failed:\n  - properties\.json differs from a fresh build/);
  assert.match(r.stderr, /npm run build --prefix tooling\/tokens/);
  assert.deepEqual(snapshot(out), before);
});

test("a failed compilation preserves the previous output", async () => {
  const dir = tmp("compile-fail"), out = previousOutput("compile-fail-out"), before = snapshot(out);
  const tokens = mutatedInputs(dir, (f) => { get(f.primitives, "primitive.space.4").$value.unit = "em"; });
  await rejects(compile({ out, tokens, provenance: false }), "input validation");
  assert.deepEqual(snapshot(out), before);
  assert.deepEqual(leftovers(out), []);
});

// publish(): inject a fault into one file-system step and check what is left.
const faulty = (fails) => {
  const wrap = (op, fn) => (...a) => { if (fails(op, ...a)) throw new Error(`injected ${op} fault`); return fn(...a); };
  return { mkdirSync: wrap("mkdir", mkdirSync), renameSync: wrap("rename", renameSync), rmSync: wrap("rm", rmSync), writeFileSync: wrap("write", writeFileSync) };
};
const next = () => ({ ...fresh, "tokens.css": fresh["tokens.css"] + "/* next */\n" });
const PUBLICATION_FAULTS = [
  ["writing a staged file", (op, p) => op === "write" && p.endsWith("media.css")],
  ["creating the staging directory", (op) => op === "mkdir"],
  ["moving the previous output aside", (op, from) => op === "rename" && !from.includes(".partial-")],
  ["moving the new output into place", (op, from) => op === "rename" && from.includes(".partial-")],
];

for (const [name, fails] of PUBLICATION_FAULTS) {
  test(`a publication failure while ${name} preserves the previous output`, () => {
    const out = previousOutput("publish"), before = snapshot(out);
    assert.throws(() => publish(out, next(), faulty(fails)), (e) => e instanceof CompileError && e.stage === "publication" && /previous output is unchanged/.test(e.message));
    assert.deepEqual(snapshot(out), before);
    assert.deepEqual(leftovers(out), []);
  });
}

test("a failed restore is reported with the location of the previous output", () => {
  const out = previousOutput("restore"), before = snapshot(out);
  let renames = 0;
  assert.throws(() => publish(out, next(), faulty((op) => op === "rename" && ++renames >= 2)),
    (e) => e.stage === "publication" && /could not restore the previous output, kept in .*out\.previous-\d+/.test(e.message));
  const kept = join(dirname(out), leftovers(out).find((f) => f.startsWith("out.previous-")));
  assert.deepEqual(snapshot(kept), before);
  assert.ok(!existsSync(out));
});

test("publication replaces the previous output, or creates it, with no leftovers", () => {
  const out = previousOutput("replace");
  assert.equal(publish(out, next()), undefined);
  assert.equal(readFileSync(join(out, "tokens.css"), "utf8"), next()["tokens.css"]);
  assert.deepEqual(leftovers(out), []);
  const created = join(tmp("create"), "a", "out");
  publish(created, fresh);
  assert.deepEqual(differences(created, fresh), []);
  assert.deepEqual(leftovers(created), []);
});

test("a failed clean-up after a successful swap is a warning, and the new output is in place", () => {
  const out = previousOutput("cleanup");
  const warning = publish(out, next(), faulty((op, p) => op === "rm" && p.includes(".previous-") && existsSync(p)));
  assert.match(warning, /published, but could not remove .*out\.previous-\d+/);
  assert.deepEqual(differences(out, next()), []);
});
