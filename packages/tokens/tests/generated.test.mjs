// Phase 2C: the tracked artifacts in packages/tokens/generated/, the non-destructive freshness check and safe publication. Every write
// goes to a scratch directory; packages/tokens/generated/ is only read. Publication faults are injected through publish()'s fs argument.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { CANONICAL, CompileError, ARTIFACTS, GENERATED, OUTPUTS, build, check, compile, differences, publish } from "../compile.mjs";
import { get, mutatedInputs, scratch } from "./helpers.mjs";

// The reviewed Phase 2B output (Audit 011). A change here needs explicit justification and approval.
const AUDIT_011 = {
  "tokens.css": "29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a",
  "media.css": "c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495",
  "properties.json": "1f2928fa11275ae3728575b7e4f77dd0802ff0806079f535bc884c64b1724ccb",
};
const COMPILE = join(import.meta.dirname, "..", "compile.mjs");
const sha = (b) => createHash("sha256").update(b).digest("hex");
const snapshot = (d) => Object.fromEntries(readdirSync(d).sort().map((f) => [f, statSync(join(d, f)).isDirectory() ? "directory" : { sha: sha(readFileSync(join(d, f))), mtime: statSync(join(d, f)).mtimeMs }]));
const dirs = [], links = [];
// Links are removed first, on their own, so that clean-up never depends on how recursive removal treats them.
after(() => { links.forEach((l) => { try { unlinkSync(l); } catch {} }); dirs.forEach((d) => rmSync(d, { recursive: true, force: true })); });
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
after(() => assert.deepEqual(snapshot(GENERATED), tracked, "packages/tokens/generated/ changed during the tests"));

test("tracked artifacts: the three reviewed files keep their Audit 011 hashes, plus the two bridges; LF only; 205 properties", () => {
  assert.deepEqual(readdirSync(GENERATED).sort(), [...ARTIFACTS].sort());
  for (const f of ARTIFACTS) {
    const bytes = readFileSync(join(GENERATED, f));
    if (AUDIT_011[f]) assert.equal(sha(bytes), AUDIT_011[f], f);
    assert.ok(!bytes.includes(13), `${f} contains CR`);
  }
  assert.equal(Object.keys(JSON.parse(readFileSync(join(GENERATED, "properties.json"), "utf8"))).length, 205);
});

test("a fresh build matches every tracked artifact byte for byte", () => {
  for (const f of ARTIFACTS) assert.ok(Buffer.from(fresh[f], "utf8").equals(readFileSync(join(GENERATED, f))), f);
  assert.deepEqual(differences(GENERATED, fresh), []);
});

test("CLI --check passes on the tracked artifacts and writes nothing", () => {
  const r = spawnSync(process.execPath, [COMPILE, "--check"], { encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /packages\/tokens\/generated\/ matches a fresh build/);
  for (const f of OUTPUTS) assert.match(r.stdout, new RegExp(`${AUDIT_011[f]}  ${f.replace(".", "\\.")}`));
  for (const f of ARTIFACTS) assert.match(r.stdout, new RegExp(`  [0-9a-f]{64}  ${f.replace(".", "\\.")}`));
  assert.deepEqual(snapshot(GENERATED), tracked);
  assert.deepEqual(readdirSync(dirname(GENERATED)).filter((f) => f.startsWith("generated.")), []); // no staging or backup leftovers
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
  assert.match(r.stderr, /pnpm --filter @iodisui\/tokens build/);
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
  return { mkdirSync: wrap("mkdir", mkdirSync), mkdtempSync: wrap("mkdtemp", mkdtempSync), renameSync: wrap("rename", renameSync),
    rmSync: wrap("rm", rmSync), rmdirSync: wrap("rmdir", rmdirSync), writeFileSync: wrap("write", writeFileSync) };
};
const next = () => ({ ...fresh, "tokens.css": fresh["tokens.css"] + "/* next */\n" });
const PUBLICATION_FAULTS = [
  ["creating the parent directory", (op) => op === "mkdir"],
  ["allocating the staging directory", (op, prefix) => op === "mkdtemp" && prefix.includes(".partial-")],
  ["writing a staged file", (op, p) => op === "write" && p.endsWith("media.css")],
  ["allocating the backup directory", (op, prefix) => op === "mkdtemp" && prefix.includes(".previous-")],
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

test("a failed restore keeps the previous output in a backup that later publications never touch", () => {
  const out = previousOutput("restore"), before = snapshot(out);
  let renames = 0;
  const e = (() => { try { publish(out, next(), faulty((op) => op === "rename" && ++renames >= 2)); } catch (x) { return x; } })();
  assert.ok(e?.stage === "publication" && /could not restore the previous output, kept in .*out\.previous-[^\\/]+[\\/]out/.test(e.message), String(e));
  assert.deepEqual(leftovers(out).length, 1);
  const holder = join(dirname(out), leftovers(out)[0]), kept = join(holder, "out");
  assert.deepEqual(snapshot(kept), before);
  assert.ok(!existsSync(out));
  // The next publication allocates its own paths, reports the retained backup and leaves it byte for byte.
  assert.match(publish(out, fresh), new RegExp(`left untouched: ${leftovers(out)[0].replaceAll(".", "\\.")}`));
  assert.deepEqual(differences(out, fresh), []);
  assert.deepEqual(snapshot(kept), before);
  // Documented recovery: put the retained directory back in place of the output.
  rmSync(out, { recursive: true });
  renameSync(kept, out);
  rmdirSync(holder);
  assert.deepEqual(snapshot(out), before);
  assert.deepEqual(leftovers(out), []);
});

test("publication replaces the previous output, or creates it, with no leftovers", () => {
  const out = previousOutput("replace");
  assert.equal(publish(out, next()), undefined);
  assert.equal(readFileSync(join(out, "tokens.css"), "utf8"), next()["tokens.css"]);
  assert.deepEqual(leftovers(out), []);
  const created = join(tmp("create"), "a", "out");
  assert.equal(publish(created, fresh), undefined);
  assert.deepEqual(differences(created, fresh), []);
  assert.deepEqual(leftovers(created), []);
});

test("a failed publication removes only the directories it created", () => {
  const root = tmp("parents"), out = join(root, "a", "b", "out");
  assert.throws(() => publish(out, fresh, faulty((op, p) => op === "write" && p.endsWith("media.css"))), (e) => e.stage === "publication" && /nothing was written/.test(e.message));
  assert.deepEqual(readdirSync(root), []);
  // An existing parent with other content stays.
  mkdirSync(join(root, "a"));
  writeFileSync(join(root, "a", "keep.txt"), "keep");
  assert.throws(() => publish(out, fresh, faulty((op, from) => op === "rename" && from.includes(".partial-"))), (e) => e.stage === "publication");
  assert.deepEqual(readdirSync(root), ["a"]);
  assert.deepEqual(readdirSync(join(root, "a")), ["keep.txt"]);
});

test("a failed clean-up after a successful swap is a warning, and the new output is in place", () => {
  const out = previousOutput("cleanup");
  const warning = publish(out, next(), faulty((op, p) => op === "rmdir" && p.includes(".previous-")));
  assert.match(warning, /published, but could not remove .*out\.previous-[^\\/]+/);
  assert.deepEqual(differences(out, next()), []);
});

// Audit 016, blocking reproduction 1: a pre-existing sibling with a backup or staging name was deleted by publication.
// The exact PID-based names used before the correction, a retained backup and an unrelated sibling must all survive
// publication that creates, replaces and fails, byte for byte.
const SIBLINGS = (out) => [`${out}.previous-${process.pid}`, `${out}.partial-${process.pid}`, `${out}.previous-retained`, `${out}.notes`];
const plantSiblings = (out) => {
  for (const d of SIBLINGS(out)) { mkdirSync(join(d, "out"), { recursive: true }); writeFileSync(join(d, "marker.txt"), d); writeFileSync(join(d, "out", "tokens.css"), "/* retained */\n"); }
  return Object.fromEntries(SIBLINGS(out).map((d) => [d, { top: snapshot(d), inner: snapshot(join(d, "out")) }]));
};
const siblingsIntact = (out, before) => { for (const d of SIBLINGS(out)) assert.deepEqual({ top: snapshot(d), inner: snapshot(join(d, "out")) }, before[d], d); };

test("Audit 016 reproduction 1: publication never deletes a pre-existing backup- or staging-named sibling", () => {
  // No previous output, as in the audit reproduction.
  const out = join(tmp("siblings-new"), "out"), planted = plantSiblings(out);
  const warning = publish(out, fresh);
  assert.deepEqual(differences(out, fresh), []);
  siblingsIntact(out, planted);
  for (const d of SIBLINGS(out).slice(0, 3)) assert.ok(warning.includes(basename(d)), `${d} not reported: ${warning}`);
  // Replacing a previous output.
  publish(out, next());
  assert.deepEqual(differences(out, next()), []);
  siblingsIntact(out, planted);
  // A failure at every fault point.
  for (const [name, fails] of PUBLICATION_FAULTS) {
    const before = snapshot(out);
    assert.throws(() => publish(out, fresh, faulty(fails)), (e) => e.stage === "publication", name);
    assert.deepEqual(snapshot(out), before, name);
    siblingsIntact(out, planted);
  }
  assert.deepEqual(leftovers(out).sort(), SIBLINGS(out).map((d) => basename(d)).sort());
});

// Audit 016, blocking reproduction 2: a Windows junction (a directory symbolic link elsewhere) let the CLI publish into a
// fresh subdirectory of packages/tokens/. Every protected tree must be refused through an alias, before any build.
const link = (target, tag) => { const p = join(tmp(tag), "alias"); symlinkSync(target, p, "junction"); links.push(p); return p; };
const TOOLING = join(import.meta.dirname, "..");

test("Audit 016 reproduction 2: the CLI refuses to publish into packages/tokens/ through a junction", () => {
  const alias = link(TOOLING, "alias-cli"), before = readdirSync(TOOLING).sort();
  const r = spawnSync(process.execPath, [COMPILE, "--out", join(alias, "fresh")], { encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /FAIL output failed:\n  - refusing to write into packages[\\/]tokens/);
  assert.deepEqual(readdirSync(TOOLING).sort(), before);
  assert.ok(!existsSync(join(TOOLING, "fresh")));
});

test("protected trees are refused through symbolic links and junctions", async () => {
  const tokens = mutatedInputs(tmp("alias-inputs"), () => {});
  const cases = [
    ["packages/tokens/ itself, through an aliased parent", () => join(link(dirname(TOOLING), "a1"), "tokens"), /refusing to write into packages[\\/]tokens/],
    ["below packages/tokens/", () => join(link(TOOLING, "a2"), "tests", "out"), /refusing to write into packages[\\/]tokens/],
    ["tokens/ itself, through an aliased parent", () => join(link(dirname(CANONICAL), "a3"), "tokens"), /refusing to write into tokens/],
    ["below tokens/", () => join(link(CANONICAL, "a4"), "out"), /refusing to write into tokens/],
    ["below packages/tokens/generated/", () => join(link(GENERATED, "a5"), "out"), /refusing to write below packages\/tokens\/generated\//],
    ["packages/tokens/generated/ from other inputs, through an aliased parent", () => join(link(dirname(GENERATED), "a6"), basename(GENERATED)), /packages\/tokens\/generated\/ is written only from the provenance-verified canonical inputs/],
    ["an output that is itself a link", () => link(tmp("a7-target"), "a7"), /is a symbolic link or junction/],
    ["a dangling link on the way", () => { const t = tmp("a8-target"), p = link(t, "a8"); rmSync(t, { recursive: true }); return join(p, "out"); }, /link that cannot be resolved/],
  ];
  const protectedBefore = [TOOLING, CANONICAL, GENERATED].map((d) => readdirSync(d).sort());
  for (const [name, path, pattern] of cases) {
    const e = await rejects(compile({ out: path(), tokens, provenance: false }), "output");
    assert.match(e.message, pattern, name);
  }
  assert.deepEqual([TOOLING, CANONICAL, GENERATED].map((d) => readdirSync(d).sort()), protectedBefore);
});

test("an aliased parent of an ordinary scratch output is allowed, and identical builds are not rewritten", async () => {
  const out = join(link(tmp("ok-target"), "ok"), "out");
  const first = await compile({ out, provenance: false });
  assert.ok(!first.unchanged);
  assert.deepEqual(differences(out, fresh), []);
  const before = snapshot(out);
  const second = await compile({ out, provenance: false });
  assert.equal(second.unchanged, true);
  assert.deepEqual(snapshot(out), before);
  assert.deepEqual(leftovers(out), []);
});
