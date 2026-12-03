// Task 009B.1 corrective maintenance: regression checks for the false-pass conditions found by the independent Codex
// review (PASS WITH FINDINGS). Each check feeds the harness logic a condition that used to pass, or reads the probe
// evidence, and requires the guarded result. Writes evidence/selftest.json; exit 0 only if every check holds.
// Run after the probes (run-probes.mjs does), from the workspace root:
//   node experiments/003-button-preflight/scripts/selftest.mjs
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROUTES, experiment, ordered, routeVerdict, selectRoutes } from "./lib/engines.mjs";
import { APPROVED, checkApproved } from "./lib/approved.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const evidenceDir = join(experiment, "evidence");
const checks = [];
const check = (id, finding, claim, pass, detail = undefined) => checks.push({ id, finding, claim, pass: !!pass, ...(detail === undefined ? {} : { detail }) });
// A check whose computation throws is recorded as failed, never skipped.
const checkFn = (id, finding, claim, fn) => { try { const [pass, detail] = fn(); check(id, finding, claim, pass, detail); } catch (e) { check(id, finding, claim, false, `threw: ${e.message}`); } };
const throws = (fn) => { try { fn(); return null; } catch (e) { return e.message; } };
const ev = (...pairs) => pairs.map(([type, target]) => ({ type, target }));

// Finding 1: order checks must require every event. legacy() is the pre-correction expression, kept only to show
// that each condition below did pass before.
const legacyEnter = (e, t) => { const i = (ty) => e.findIndex((x) => x.type === ty && x.target === t); return i("keydown") < i("click") && i("click") < i("keyup"); };
const legacySpace = (e, t) => { const i = (ty) => e.findIndex((x) => x.type === ty && x.target === t); return i("keyup") < i("click"); };
{
  const noKeydown = ev(["click", "b"], ["keyup", "b"]);
  check("order.enter-missing-keydown", 1, "Enter order fails when keydown is absent", legacyEnter(noKeydown, "b") && !ordered(noKeydown, ["keydown", "b"], ["click", "b"], ["keyup", "b"]));
  const noKeyupEnter = ev(["keydown", "b"], ["click", "b"]);
  check("order.enter-missing-keyup", 1, "Enter order fails when keyup is absent", !ordered(noKeyupEnter, ["keydown", "b"], ["click", "b"], ["keyup", "b"]));
  const noKeyup = ev(["keydown", "b"], ["click", "b"]);
  check("order.space-missing-keyup", 1, "Space order fails when keyup is absent", legacySpace(noKeyup, "b") && !ordered(noKeyup, ["keydown", "b"], ["keyup", "b"], ["click", "b"]));
  const noKeydownSpace = ev(["keyup", "b"], ["click", "b"]);
  check("order.space-missing-keydown", 1, "Space order fails when keydown is absent", !ordered(noKeydownSpace, ["keydown", "b"], ["keyup", "b"], ["click", "b"]));
  const noSubmit = ev(["keydown", "f"], ["click", "d"]);
  check("order.implicit-missing-submit", 1, "implicit-submission order fails when submit is absent", !ordered(noSubmit, ["keydown", "f"], ["click", "d"], ["submit"]));
  const noImplicitKeydown = ev(["click", "d"], ["submit", "F"]);
  check("order.implicit-missing-keydown", 1, "implicit-submission order fails when keydown is absent", !ordered(noImplicitKeydown, ["keydown", "f"], ["click", "d"], ["submit"]));
  check("order.wrong-order", 1, "a present but reversed order fails", !ordered(ev(["keyup", "b"], ["click", "b"], ["keydown", "b"]), ["keydown", "b"], ["click", "b"], ["keyup", "b"]));
  check("order.positive", 1, "a complete trace in order passes", ordered(ev(["keydown", "b"], ["click", "b"], ["keyup", "b"]), ["keydown", "b"], ["click", "b"], ["keyup", "b"]));
}

// Finding 2: both R1 click hit-test proofs are persisted in the focus-sequence evidence, for every route and target.
for (const r of ROUTES) {
  const f = join(evidenceDir, r.id, "focus-sequence.json");
  if (!existsSync(f)) { check(`proofs.${r.id}`, 2, "focus-sequence evidence exists", false); continue; }
  let j; try { j = JSON.parse(readFileSync(f, "utf8")); } catch (e) { check(`proofs.${r.id}`, 2, "focus-sequence evidence parses", false, e.message); continue; }
  for (const T of ["sp1", "c5"]) {
    const steps = j.cases?.find((c) => c.id === `r1.${T}`)?.steps ?? [];
    for (const [name, target] of [["click-sp2", "sp2"], ["click-target", T]]) {
      const a = steps.find((s) => s.step === name)?.attempt;
      check(`proofs.${r.id}.${T}.${name}`, 2, `the ${name} step of r1.${T} stores a hit-test proof for #${target} that holds`,
        a && a.target === target && a.hit === target && a.proof === true && Number.isFinite(a.x) && Number.isFinite(a.y), a ?? null);
    }
  }
}

// Finding 3: unmatched route filters and zero-case execution fail.
check("routes.unknown", 3, "an unknown route name is rejected", throws(() => selectRoutes(["chromuim"])) !== null);
check("routes.partly-unknown", 3, "one unknown name among known ones is rejected", throws(() => selectRoutes(["webkit", "fierfox"])) !== null);
check("routes.all", 3, "no filter selects all four routes", selectRoutes([]).length === 4);
check("routes.engine", 3, "an engine name selects its routes", selectRoutes(["chromium"]).length === 2 && selectRoutes(["firefox"]).length === 1);
const assertion = { id: "a", kind: "assert", pass: true };
check("verdict.no-cases", 3, "a route with no case fails", routeVerdict([assertion], []).failed.includes("no-cases"));
check("verdict.cases-missing", 3, "a route whose probe returned no case list fails", routeVerdict([assertion], undefined).failed.includes("no-cases"));
check("verdict.no-assertions", 3, "a route with cases but no assertion fails", routeVerdict([{ id: "o", kind: "observe" }], [{}]).failed.includes("no-assertions"));
check("verdict.positive", 3, "a route with cases and passing assertions passes", routeVerdict([assertion], [{}]).failed.length === 0);
{
  // CLI: a mistyped route exits non-zero before any browser starts or evidence is written.
  const summary = join(evidenceDir, "focus-sequence.summary.json");
  const before = existsSync(summary) ? statSync(summary).mtimeMs : null;
  const run = spawnSync(process.execPath, [join(here, "probe-focus-sequence.mjs"), "chromuim"], { encoding: "utf8" });
  const after = existsSync(summary) ? statSync(summary).mtimeMs : null;
  check("cli.unknown-route", 3, "probe-focus-sequence.mjs chromuim exits 2 and writes no evidence",
    run.status === 2 && before === after && !existsSync(join(evidenceDir, "chromuim")), { status: run.status, stderr: run.stderr.trim() });
}

// Finding 4: the readiness check enforces the approved versions.
{
  checkFn("approved.current", 4, "the recorded readiness evidence complies with the approved versions", () => {
    const env = JSON.parse(readFileSync(join(evidenceDir, "environment.json"), "utf8"));
    const d = checkApproved(env);
    return [d.length === 0 && Array.isArray(env.departures) && env.departures.length === 0, { departures: d, recorded: env.departures ?? null }];
  });
  // Mutations of a synthetic compliant record built from APPROVED: each single departure must be reported once.
  const p = APPROVED.playwright;
  const compliant = {
    playwright: { pinned: p, locked: p, lockedCore: p, installed: p, coreInstalled: p },
    expectedBuilds: Object.entries(APPROVED.builds).map(([name, b]) => ({ name, ...b, present: true })),
    routes: Object.entries(APPROVED.routes).map(([id, version]) => ({ id, version })),
  };
  check("approved.synthetic", 4, "the synthetic compliant record has no departure", checkApproved(compliant).length === 0);
  const mutate = (fn) => { const c = structuredClone(compliant); fn(c); return checkApproved(c); };
  check("approved.playwright", 4, "an installed Playwright other than 1.65.1 is a departure", mutate((c) => { c.playwright.installed = "1.66.0"; }).length === 1);
  check("approved.lock", 4, "a locked playwright-core other than 1.65.1 is a departure", mutate((c) => { c.playwright.lockedCore = "1.64.0"; }).length === 1);
  check("approved.route-version", 4, "a route reporting another browser version is a departure", mutate((c) => { c.routes.find((r) => r.id === "firefox").version = "160.0"; }).length === 1);
  check("approved.route-missing", 4, "a missing route is a departure", mutate((c) => { c.routes = c.routes.filter((r) => r.id !== "webkit"); }).length === 1);
  check("approved.build-revision", 4, "another build revision is a departure", mutate((c) => { c.expectedBuilds.find((b) => b.name === "chromium").revision = "1256"; }).length === 1);
  check("approved.build-absent", 4, "an absent managed build is a departure", mutate((c) => { c.expectedBuilds.find((b) => b.name === "webkit").present = false; }).length === 1);
}

const failed = checks.filter((c) => !c.pass);
writeFileSync(join(evidenceDir, "selftest.json"), JSON.stringify({ task: "009B.1 corrective maintenance", checks, passed: checks.length - failed.length, total: checks.length }, null, 2) + "\n");
for (const c of failed) console.log(`FAIL selftest ${c.id}: ${c.claim}`);
console.log(`${failed.length ? "FAIL" : "PASS"} selftest ${checks.length - failed.length}/${checks.length}`);
process.exitCode = failed.length ? 1 : 0;
