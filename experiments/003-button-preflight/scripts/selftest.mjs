// Task 009B.1 corrective maintenance: regression checks for the false-pass conditions found by the independent Codex
// review (PASS WITH FINDINGS). Task 009B.2 adds checks of the readiness gate, the route statuses and the classifiers;
// Task 009B.3 adds the render-run and accessible-name classifiers, the gate on its two probes and its evidence; Task
// 009B.4 Chunk 2 adds the React L2 run classifier, the gate on its probe and its evidence; Chunk 3 adds the candidate row
// classifier, the reference comparator, the gate on its probe and its evidence. Each check feeds the harness logic a condition that used to pass, or reads the probe
// evidence, and requires the guarded result. Writes evidence/selftest.json; exit 0 only if every check holds.
// Run after the probes (run-probes.mjs does), from the workspace root:
//   node experiments/003-button-preflight/scripts/selftest.mjs
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROUTES, experiment, ordered, readinessBlock, routeVerdict, selectRoutes, versionBlock } from "./lib/engines.mjs";
import { APPROVED, READINESS_CHECKS, checkApproved, readinessFailures, routeReady } from "./lib/approved.mjs";
import { EXPECTED_BATCHES, EXPECTED_CLOCK, alphaOf, callbackBatches, candidateMeasurement, classifyCandidateRow, classifyForced, classifyReactL2, compareToReference, classifyRenderRun, insertedNodes, classifyTouchHover, clockMatches, isAuthor, isForced, nameVerdict, recordsMatchActions } from "./lib/classify.mjs";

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

// Task 009B.2: the readiness gate, the route statuses and the classifiers, each fed the conditions that must not pass.
{
  const F = "009B.2";
  // A complete compliant record, as environment-check.mjs writes it (009B.2 correction: the gate revalidates all of it).
  const p = APPROVED.playwright;
  const compliantEnv = {
    playwright: { pinned: p, locked: p, lockedCore: p, installed: p, coreInstalled: p },
    expectedBuilds: Object.entries(APPROVED.builds).map(([name, b]) => ({ name, ...b, present: true })),
    // Second correction: each route row carries the underlying checks the gate rederives readiness from.
    routes: Object.entries(APPROVED.routes).map(([id, version]) => ({ id, version, harness: true, buttons: 6, tokensLoaded: true, ready: true })),
    approved: structuredClone(APPROVED), departures: [],
  };
  const block = (fn, routeId = "firefox", pw = APPROVED.playwright) => { const c = structuredClone(compliantEnv); fn(c); return readinessBlock(c, routeId, pw); };
  check("gate.compliant", F, "a compliant readiness record admits every route", ROUTES.every((r) => readinessBlock(compliantEnv, r.id, APPROVED.playwright) === null));
  checkFn("gate.recorded", F, "the recorded readiness evidence admits every route", () => {
    const env = JSON.parse(readFileSync(join(evidenceDir, "environment.json"), "utf8"));
    const blocks = ROUTES.map((r) => readinessBlock(env, r.id)); return [blocks.every((b) => b === null), blocks];
  });
  check("gate.no-record", F, "no readiness record blocks the route", readinessBlock(null, "firefox", APPROVED.playwright) !== null);
  check("gate.no-check", F, "a record without the approved-version check blocks", block((c) => { delete c.departures; }) !== null);
  check("gate.departure", F, "a recorded departure blocks every route", block((c) => { c.departures = ["synthetic"]; }) !== null);
  check("gate.playwright", F, "a Playwright other than the approved one blocks", block(() => {}, "firefox", "1.66.0") !== null);
  check("gate.build-absent", F, "an absent managed build blocks", block((c) => { c.expectedBuilds[0].present = false; }) !== null);
  check("gate.route-not-ready", F, "a route that was not ready is blocked", block((c) => { c.routes.find((r) => r.id === "firefox").ready = false; }) !== null);
  check("gate.route-missing", F, "a route missing from the record is blocked", block((c) => { c.routes = c.routes.filter((r) => r.id !== "firefox"); }) !== null);
  check("gate.route-version", F, "a route recorded at another version is blocked", block((c) => { c.routes.find((r) => r.id === "firefox").version = "160.0"; }) !== null);

  // 009B.2 correction (independent Codex FAIL): the gate fails closed. Each record below has an empty departures list,
  // or is malformed, and must be refused with a reason, without throwing, for every route.
  const refusedEverywhere = (env) => { const r = ROUTES.map((x) => { try { return readinessBlock(env, x.id, APPROVED.playwright); } catch (e) { return { threw: e.message }; } });
    return [r.every((b) => typeof b === "string" && b.length > 0), r]; };
  const variant = (fn) => { const c = structuredClone(compliantEnv); fn(c); return c; };
  const codexEmptyBuilds = { departures: [], expectedBuilds: [], routes: [{ id: "chromium-headless-shell", version: APPROVED.routes["chromium-headless-shell"], ready: true }] };
  for (const [id, claim, env] of [
    ["codex-empty-builds", "Codex case: empty departures, empty build list, one ready route and no Playwright details", codexEmptyBuilds],
    ["codex-routes-object", "Codex case: a parseable record whose routes is an object", variant((c) => { c.routes = {}; })],
    ["empty-object", "an empty record", {}],
    ["array", "a record that is an array", []],
    ["string", "a record that is a string", "ready"],
    ["departures-string", "a departures value that is not a list", variant((c) => { c.departures = ""; })],
    ["no-playwright", "no Playwright versions", variant((c) => { delete c.playwright; })],
    ["playwright-locked", "a locked Playwright other than the approved one, with no departure recorded", variant((c) => { c.playwright.locked = "1.66.0"; })],
    ["no-approved", "no approved block", variant((c) => { delete c.approved; })],
    ["approved-altered", "an approved block other than the canonical values", variant((c) => { c.approved.routes.webkit = "27.3"; })],
    ["builds-empty", "an empty build list", variant((c) => { c.expectedBuilds = []; })],
    ["builds-object", "a build list that is an object", variant((c) => { c.expectedBuilds = {}; })],
    ["build-missing", "a missing build", variant((c) => { c.expectedBuilds.pop(); })],
    ["build-duplicate", "a duplicated build", variant((c) => { c.expectedBuilds.push(structuredClone(c.expectedBuilds[0])); })],
    ["build-extra", "an unapproved build", variant((c) => { c.expectedBuilds.push({ name: "chromium-tip-of-tree", revision: "1", browserVersion: "1", present: true }); })],
    ["build-revision", "another build revision, with no departure recorded", variant((c) => { c.expectedBuilds[0].revision = "1256"; })],
    ["build-null", "a null build entry", variant((c) => { c.expectedBuilds.push(null); })],
    ["routes-empty", "an empty route list", variant((c) => { c.routes = []; })],
    ["route-duplicate", "a duplicated route", variant((c) => { c.routes.push(structuredClone(c.routes[0])); })],
    ["route-extra", "an unapproved route", variant((c) => { c.routes.push({ id: "chrome-stable", version: "1", ready: true }); })],
    ["route-version", "another route version, with no departure recorded", variant((c) => { c.routes[3].version = "27.3"; })],
    ["route-null", "a null route entry", variant((c) => { c.routes.push(null); })],
    ["ready-missing", "a route row without a readiness result", variant((c) => { delete c.routes[2].ready; })],
  ]) checkFn(`gate.refuse.${id}`, F, `refused for every route, with a reason and without throwing: ${claim}`, () => refusedEverywhere(env));
  check("gate.unknown-route", F, "a route id outside the approved set is refused", typeof readinessBlock(compliantEnv, "chrome-stable", APPROVED.playwright) === "string");
  // Second correction: every approved route must be ready, so one route that was not ready blocks every route (it
  // used to block only itself, which let a probe run on a record from a failed environment check).
  checkFn("gate.other-not-ready", F, "another route that was not ready (consistently recorded) blocks every route",
    () => refusedEverywhere(variant((x) => { Object.assign(x.routes.find((r) => r.id === "webkit"), { harness: false, buttons: 0, tokensLoaded: false, ready: false }); })));
  // 009B.2 second correction (independent Codex FAIL of the corrective pass): readiness is derived from the underlying
  // checks by the shared predicate, never trusted from the stored ready value. Each required field is removed,
  // invalidated or contradicted individually, on each approved route in turn; every record is refused for every route,
  // with a reason that names the field, without throwing.
  check("ready.predicate", F, "the shared predicate requires exactly harness === true, buttons === 6 and tokensLoaded === true",
    JSON.stringify(READINESS_CHECKS) === JSON.stringify({ harness: true, buttons: 6, tokensLoaded: true }) && routeReady({ harness: true, buttons: 6, tokensLoaded: true })
      && !routeReady(null) && !routeReady([]) && !routeReady({}) && readinessFailures({ harness: true, buttons: 6 }).length === 1);
  checkFn("ready.environment-check", F, "environment-check.mjs stores the shared predicate's result as ready and gates its exit on it", () => {
    const src = readFileSync(join(here, "environment-check.mjs"), "utf8");
    const got = [/import \{[^}]*\brouteReady\b[^}]*\} from "\.\/lib\/approved\.mjs"/.test(src), /row\.ready = routeReady\(row\);/.test(src),
      /results\.every\(routeReady\)/.test(src), (src.match(/row\.ready =/g) || []).length === 1, !/row\.buttons === 6/.test(src)];
    return [got.every(Boolean), got];
  });
  checkFn("ready.recorded-consistent", F, "in the recorded readiness evidence every route's ready equals the shared predicate and is true", () => {
    const env = JSON.parse(readFileSync(join(evidenceDir, "environment.json"), "utf8"));
    const got = env.routes.map((r) => [r.id, r.ready, routeReady(r)]); return [got.length === 4 && got.every(([, a, b]) => a === true && b === true), got];
  });
  const REMOVE = "<removed>";
  const setField = (row, field, value) => { if (value === REMOVE) delete row[field]; else row[field] = value; };
  const routeIds = Object.keys(APPROVED.routes);
  const readinessCases = [];
  for (const [field, values] of [["harness", [REMOVE, false, "true", 1, null]], ["buttons", [REMOVE, 0, 5, 7, "6", null]], ["tokensLoaded", [REMOVE, false, "true", 1, null]]]) {
    for (const value of values) {
      const label = value === REMOVE ? "removed" : JSON.stringify(value);
      // contradicted: the field fails but ready stays true; invalid: the field fails and ready is consistently false.
      readinessCases.push([`${field}.contradicted.${label}`, `${field} ${value === REMOVE ? "removed" : `= ${label}`} with ready: true`, field, (row) => { setField(row, field, value); }]);
      readinessCases.push([`${field}.invalid.${label}`, `${field} ${value === REMOVE ? "removed" : `= ${label}`} with ready: false`, field, (row) => { setField(row, field, value); row.ready = false; }]);
    }
  }
  for (const value of ["true", 1, null, "false"]) readinessCases.push([`ready.invalid.${JSON.stringify(value)}`, `ready = ${JSON.stringify(value)} with every check passing`, "readiness result", (row) => { row.ready = value; }]);
  readinessCases.push(["ready.contradicted.false", "ready: false with every check passing", "contradicting", (row) => { row.ready = false; }]);
  for (const [id, claim, names, fn] of readinessCases) {
    checkFn(`ready.refuse.${id}`, F, `refused for every route on whichever approved route it occurs, with a reason naming it, without throwing: ${claim}`, () => {
      const out = routeIds.map((mutated) => {
        const c = variant((x) => fn(x.routes.find((r) => r.id === mutated)));
        return [mutated, routeIds.map((x) => { try { return readinessBlock(c, x, APPROVED.playwright); } catch (e) { return { threw: e.message }; } })];
      });
      return [out.every(([mutated, bs]) => bs.every((b) => typeof b === "string" && b.includes(`route ${mutated}`) && b.includes(names))), out];
    });
  }
  // The two new Codex bypass records, reconstructed from the reported defect (the gate trusted the stored ready value):
  // complete, approved records whose routes are ready: true while the underlying checks are absent or contradict it.
  // At c61c8ea each gave PASS 20/20 and exit 0 for probe-touch-hover.mjs on Chrome Headless Shell.
  const codexReadyOnly = variant((c) => { for (const r of c.routes) { delete r.harness; delete r.buttons; delete r.tokensLoaded; } });
  const codexReadyContradicted = variant((c) => { for (const r of c.routes) Object.assign(r, { harness: false, buttons: 0, tokensLoaded: false }); });
  checkFn("ready.refuse.codex-ready-only", F, "Codex case: every route ready: true with no harness, buttons or tokensLoaded check is refused for every route", () => refusedEverywhere(codexReadyOnly));
  checkFn("ready.refuse.codex-ready-contradicted", F, "Codex case: every route ready: true contradicting failed harness, buttons and tokensLoaded checks is refused for every route", () => refusedEverywhere(codexReadyContradicted));

  check("gate.live-version", F, "a launched browser at another version is blocked; the approved one is admitted",
    versionBlock("webkit", "27.3") !== null && versionBlock("webkit", APPROVED.routes.webkit) === null);

  const a = { id: "a", kind: "assert", pass: true }, u = { id: "u", kind: "unsupported" }, x = { id: "x", kind: "assert", pass: false };
  check("status.pass", F, "passing assertions give PASS", routeVerdict([a], [{}]).status === "PASS");
  check("status.unsupported", F, "an unsupported capability with passing assertions gives UNSUPPORTED", routeVerdict([a, u], [{}]).status === "UNSUPPORTED");
  check("status.fail-wins", F, "a failed assertion gives FAIL even with an unsupported capability", routeVerdict([x, u], [{}]).status === "FAIL");
  check("status.unsupported-only", F, "a route with only an unsupported capability and no assertion fails", routeVerdict([u], [{}]).status === "FAIL");
  check("status.not-run", F, "a gated route is NOT RUN, with its reason", (() => { const v = routeVerdict([], undefined, "no readiness"); return v.status === "NOT RUN" && v.notRun === "no readiness"; })());

  // End to end: a probe run against a failed readiness record launches no browser, reports every route NOT RUN,
  // exits non-zero and leaves the committed evidence untouched.
  // 009B.2 correction: both readiness bypasses reported by the independent Codex review are reproduced end to end, with
  // a malformed record; each must give NOT RUN on every route and a non-zero exit, with no browser launched.
  const e2e = [
    ["departure", "a recorded departure", JSON.stringify({ departures: ["synthetic departure"], expectedBuilds: [], routes: [] })],
    ["no-record", "no readiness record", null],
    ["codex-empty-builds", "the Codex record (empty departures and builds, one ready route, no Playwright details)", JSON.stringify(codexEmptyBuilds)],
    ["codex-routes-object", "the Codex record whose routes is an object", JSON.stringify(variant((c) => { c.routes = {}; }))],
    ["malformed-json", "an unparseable record", "{ \"departures\": [] "],
    // Second correction: both new Codex records, the other-route case, and every readiness-field case (each on one
    // approved route, in rotation), as complete approved records that would otherwise launch the browsers.
    ["codex-ready-only", "the Codex record whose routes are ready: true with no underlying checks", JSON.stringify(codexReadyOnly)],
    ["codex-ready-contradicted", "the Codex record whose routes are ready: true contradicting failed checks", JSON.stringify(codexReadyContradicted)],
    ["other-not-ready", "a record in which only webkit was not ready", JSON.stringify(variant((x) => { Object.assign(x.routes.find((r) => r.id === "webkit"), { harness: false, buttons: 0, tokensLoaded: false, ready: false }); }))],
    ...readinessCases.map(([id, claim, , fn], k) => [`ready.${id}`, `${claim} on ${routeIds[k % 4]}`, JSON.stringify(variant((x) => fn(x.routes.find((r) => r.id === routeIds[k % 4]))))]),
  ];
  for (const [label, what, raw] of e2e) {
    const dir = mkdtempSync(join(tmpdir(), "preflight-selftest-"));
    try {
      if (raw !== null) writeFileSync(join(dir, "environment.json"), raw);
      const committed = join(evidenceDir, "touch-hover.summary.json");
      const before = existsSync(committed) ? statSync(committed).mtimeMs : null;
      const run = spawnSync(process.execPath, [join(here, "probe-touch-hover.mjs")], { encoding: "utf8", env: { ...process.env, PREFLIGHT_EVIDENCE_DIR: dir } });
      let s = null; try { s = JSON.parse(readFileSync(join(dir, "touch-hover.summary.json"), "utf8")); } catch {}
      const after = existsSync(committed) ? statSync(committed).mtimeMs : null;
      check(`gate.e2e.${label}`, F, `with ${what}, the probe exits 1, every route is NOT RUN with a reason, no browser starts and the committed evidence is untouched`,
        run.status === 1 && s?.routes?.length === 4 && s.routes.every((r) => r.status === "NOT RUN" && r.browserVersion === null && typeof r.notRun === "string" && r.notRun.length > 0)
          && !/PASS/.test(run.stdout) && before === after,
        { status: run.status, routes: s?.routes?.map((r) => [r.route, r.status, r.notRun]) ?? null });
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }

  // Hover classifier.
  const mm = (hoverNone) => ({ mm: { hoverNone, hoverHover: !hoverNone }, css: { hoverNone: hoverNone ? "1" : "0" } });
  const good = { media: mm(true), hoveredPseudo: true, hoveredAny: "1", hoveredGated: "0", hoveredNoneRule: "1", hoveredUnderline: "none" };
  check("hover.pass", F, "(hover: none) with the gated look off and the none rule on is PASS", classifyTouchHover(good).status === "PASS");
  check("hover.unsupported", F, "no (hover: none) in a hasTouch context is UNSUPPORTED, not PASS", classifyTouchHover({ ...good, media: mm(false), hoveredGated: "1", hoveredNoneRule: "0", hoveredUnderline: "underline" }).status === "UNSUPPORTED");
  check("hover.gated-look", F, "the (hover: hover) look under (hover: none) is FAIL", classifyTouchHover({ ...good, hoveredGated: "1" }).status === "FAIL");
  check("hover.underline", F, "the gated underline under (hover: none) is FAIL", classifyTouchHover({ ...good, hoveredUnderline: "underline" }).status === "FAIL");
  check("hover.none-rule", F, "a missing (hover: none) rule is FAIL", classifyTouchHover({ ...good, hoveredNoneRule: "0" }).status === "FAIL");
  check("hover.ungated-off", F, "the ungated :hover marker off (gate not isolated) is FAIL, not PASS", classifyTouchHover({ ...good, hoveredAny: "0" }).status === "FAIL");
  check("hover.pseudo-off", F, "no :hover under the mouse (gate not isolated) is FAIL, not PASS", classifyTouchHover({ ...good, hoveredPseudo: false }).status === "FAIL");
  check("hover.lost-hover", F, "a lost :hover with every gated value off is FAIL", classifyTouchHover({ ...good, hoveredPseudo: false, hoveredAny: "0" }).status === "FAIL");
  check("hover.css-disagrees", F, "matchMedia and CSS disagreeing is FAIL", classifyTouchHover({ ...good, media: { mm: { hoverNone: true, hoverHover: false }, css: { hoverNone: "0" } } }).status === "FAIL");
  check("hover.both-match", F, "hover and none both matching is FAIL", classifyTouchHover({ ...good, media: { mm: { hoverNone: true, hoverHover: true }, css: { hoverNone: "1" } } }).status === "FAIL");

  // Forced-colours classifier.
  const AUTHOR = { color: "rgb(1, 2, 3)", backgroundColor: "rgb(4, 5, 6)", boxShadow: "rgb(7, 8, 9) 0px 0px 0px 2px" };
  const authored = { ...AUTHOR, borderTopColor: "rgba(0, 0, 0, 0)" };
  const forcedFc = { color: "rgb(0, 0, 0)", backgroundColor: "rgb(255, 255, 255)", borderTopColor: "rgb(0, 0, 0)", boxShadow: "none" };
  const fm = (active) => ({ mm: { forcedActive: active, forcedNone: !active }, css: { forcedColors: active ? "1" : "0" } });
  const cf = (media, fc, fcNone = authored) => classifyForced({ media, fc, fcNone }, AUTHOR);
  const eq = (v, media, computed) => v.media === media && v.computed === computed;
  check("forced.full", F, "media match and forced colours are PASS for both", eq(cf(fm(true), forcedFc), "PASS", "PASS"));
  check("forced.media-only", F, "media match without forcing is media PASS, computed UNSUPPORTED", eq(cf(fm(true), authored), "PASS", "UNSUPPORTED"));
  check("forced.none", F, "no match and no forcing is UNSUPPORTED for both", eq(cf(fm(false), authored), "UNSUPPORTED", "UNSUPPORTED"));
  check("forced.without-media", F, "forced colours without the media match are FAIL", eq(cf(fm(false), forcedFc), "FAIL", "FAIL"));
  check("forced.partial", F, "partial forcing (box-shadow kept) is FAIL", eq(cf(fm(true), { ...forcedFc, boxShadow: AUTHOR.boxShadow }), "FAIL", "FAIL"));
  check("forced.border-kept", F, "forcing that leaves the transparent border invisible is FAIL", eq(cf(fm(true), { ...forcedFc, borderTopColor: "rgba(0, 0, 0, 0)" }), "FAIL", "FAIL"));
  // 009B.2 correction: a transparent border is rejected whatever its serialization; an unreadable one is not visible.
  for (const border of ["rgba(1, 2, 3, 0)", "rgb(1 2 3 / 0)", "rgb(1 2 3 / 0%)", "color(srgb 0 0 0 / 0)", "hsl(0 0% 0% / 0.0)", "TRANSPARENT", "rgba(0,0,0,0)"]) {
    check(`forced.zero-alpha.${border}`, F, `a forced border of ${border} is not visible: FAIL`,
      alphaOf(border) === 0 && !isForced({ ...forcedFc, borderTopColor: border }, AUTHOR) && eq(cf(fm(true), { ...forcedFc, borderTopColor: border }), "FAIL", "FAIL"));
    check(`forced.author-zero-alpha.${border}`, F, `an author border of ${border} counts as transparent`, isAuthor({ ...AUTHOR, borderTopColor: border }, AUTHOR));
  }
  check("forced.unreadable-border", F, "an unreadable border value is neither visible nor transparent",
    alphaOf("rgba(1, 2, 3, none)") === null && !isForced({ ...forcedFc, borderTopColor: "rgba(1, 2, 3, none)" }, AUTHOR) && !isAuthor({ ...AUTHOR, borderTopColor: "bogus" }, AUTHOR));
  check("forced.visible-alpha", F, "a border with non-zero alpha stays visible", isForced({ ...forcedFc, borderTopColor: "rgba(1, 2, 3, 0.5)" }, AUTHOR) && isForced({ ...forcedFc, borderTopColor: "rgb(0 0 0 / 1%)" }, AUTHOR));
  check("forced.adjust-none-forced", F, "a forced-color-adjust: none element that is forced is FAIL", eq(cf(fm(true), forcedFc, forcedFc), "FAIL", "FAIL"));
  check("forced.css-disagrees", F, "matchMedia and CSS disagreeing is FAIL", eq(cf({ mm: { forcedActive: true, forcedNone: false }, css: { forcedColors: "0" } }, forcedFc), "FAIL", "FAIL"));

  // Mutation-order comparator.
  const acts = [{ type: "childList", target: "F" }, { type: "attributes", target: "region", attributeName: "data-k" }, { type: "characterData", target: "region/#text" }];
  const recs = acts.map((x) => ({ ...x, attributeName: x.attributeName ?? null }));
  check("order.match", F, "records matching the actions one to one pass", recordsMatchActions(recs, acts));
  check("order.swapped", F, "two records swapped fail", !recordsMatchActions([recs[1], recs[0], recs[2]], acts));
  check("order.missing", F, "a missing record fails", !recordsMatchActions(recs.slice(0, 2), acts));
  check("order.extra", F, "an extra record fails", !recordsMatchActions([...recs, recs[0]], acts));
  check("order.attribute", F, "a record for another attribute fails", !recordsMatchActions([recs[0], { ...recs[1], attributeName: "data-x" }, recs[2]], acts));

  // 009B.2 correction: performance.now() advancement and the callback batch boundaries.
  const cps = EXPECTED_CLOCK.map(([label, ms]) => ({ label, at: ms, perfAt: ms }));
  check("clock.match", F, "checkpoints at the expected emulated times in Date.now() and performance.now() pass", clockMatches(cps, EXPECTED_CLOCK));
  check("clock.perf-frozen", F, "performance.now() not advancing fails", !clockMatches(cps.map((c) => ({ ...c, perfAt: 0 })), EXPECTED_CLOCK));
  check("clock.perf-off", F, "performance.now() off by 1 ms at one checkpoint fails", !clockMatches(cps.map((c) => c.label === "100" ? { ...c, perfAt: 101 } : c), EXPECTED_CLOCK));
  check("clock.perf-real", F, "performance.now() advancing with real time while paused fails", !clockMatches(cps.map((c) => c.label === "paused-real-wait" ? { ...c, perfAt: 300 } : c), EXPECTED_CLOCK));
  check("clock.missing", F, "a missing checkpoint fails", !clockMatches(cps.slice(1), EXPECTED_CLOCK));
  check("clock.reordered", F, "reordered checkpoints fail", !clockMatches([cps[1], cps[0], ...cps.slice(2)], EXPECTED_CLOCK));
  const bActs = EXPECTED_BATCHES.flatMap(([at, labels]) => labels.map((label, k) => ({ label, at, type: "attributes", target: "region", attributeName: `${label}.${k}` })));
  const bRecs = (batchOf) => bActs.map((a, i) => ({ type: a.type, target: a.target, attributeName: a.attributeName, at: a.at, batch: batchOf(i) }));
  const goodBatch = (i) => [1, 2, 3, 3, 4, 4, 5, 5][i];
  check("batches.match", F, "records in one callback per task give the expected batches", JSON.stringify(callbackBatches(bRecs(goodBatch), bActs)) === JSON.stringify(EXPECTED_BATCHES));
  check("batches.merged", F, "A and B merged into one callback fail", JSON.stringify(callbackBatches(bRecs((i) => [1, 2, 3, 3, 4, 4, 4, 4][i]), bActs)) !== JSON.stringify(EXPECTED_BATCHES));
  check("batches.split", F, "one task's mutations split across two callbacks fail", JSON.stringify(callbackBatches(bRecs((i) => [1, 2, 3, 4, 5, 5, 6, 6][i]), bActs)) !== JSON.stringify(EXPECTED_BATCHES));
  check("batches.skipped", F, "a skipped batch number is rejected", callbackBatches(bRecs((i) => [1, 2, 3, 3, 4, 4, 6, 6][i]), bActs) === null);
  check("batches.time", F, "one batch delivered at two emulated times is rejected", callbackBatches(bRecs(goodBatch).map((r, i) => i === 3 ? { ...r, at: 111 } : r), bActs) === null);
  check("batches.mismatch", F, "records that do not match the actions are rejected", callbackBatches(bRecs(goodBatch).slice(1), bActs) === null);

  // The committed evidence holds the corrective assertions, passing, on every route.
  for (const [probe, ids] of [["touch-hover", ["touch-context.ungated-hover", "touch-context.gate-isolated"]], ["clock-mutations", ["clock.performance-now", "order.batches"]]]) {
    for (const r of ROUTES) checkFn(`evidence.${probe}.${r.id}.corrective`, F, `the ${probe} evidence of ${r.id} asserts ${ids.join(" and ")}, passing`, () => {
      const j = JSON.parse(readFileSync(join(evidenceDir, r.id, `${probe}.json`), "utf8"));
      const got = ids.map((id) => j.results.find((x) => x.id === id && x.kind === "assert")?.pass === true); return [got.every(Boolean), got];
    });
  }

  // The committed 009B.2 evidence records a status for every route, and no FAIL or NOT RUN.
  for (const p of ["touch-hover", "forced-colors", "clock-mutations"]) {
    checkFn(`evidence.${p}`, F, `the ${p} summary has a PASS or UNSUPPORTED status for each of the four routes`, () => {
      const s = JSON.parse(readFileSync(join(evidenceDir, `${p}.summary.json`), "utf8"));
      return [s.routes.length === 4 && s.routes.every((r) => ["PASS", "UNSUPPORTED"].includes(r.status)), s.routes.map((r) => [r.route, r.status])];
    });
  }
}

// Task 009B.3: the T4 render-run classifier and the N1 name verdict, each fed the conditions that must not pass; the
// readiness gate on the two new probes, end to end; and the committed evidence.
{
  const F = "009B.3";
  const O = { color: "rgb(250, 250, 250)", background: "rgb(10, 80, 160)" }, D = { color: "rgb(20, 20, 20)", background: "rgb(240, 200, 40)" };
  const mk = (n = 20, pair = () => D) => ({ before: O, commitAt: 100, samples: Array.from({ length: n }, (_, i) => ({ frame: i + 1, ts: 110 + 16 * i, now: 116 + 16 * i, ...pair(i) })) });
  const good = mk();
  const v = (run, o = O, d = D) => classifyRenderRun(run, o, d, 300);
  check("t4.compliant", F, "a valid run whose every sample is the destination is compliant", v(good).valid && v(good).compliant && v(good).firstIsDestination);
  check("t4.stale-first", F, "the old pair in the first sample is non-compliant", (() => { const r = v(mk(20, (i) => i === 0 ? O : D)); return r.valid && !r.compliant && r.oldPairIntactFirst && r.firstOffIndex === 0; })());
  check("t4.intermediate", F, "an intermediate value in the first sample is non-compliant", (() => { const r = v(mk(20, (i) => i === 0 ? { color: "rgb(100, 100, 100)", background: D.background } : D)); return r.valid && !r.compliant && !r.oldPairIntactFirst; })());
  check("t4.late-regression", F, "one off-destination sample late in the run is non-compliant", (() => { const r = v(mk(20, (i) => i === 15 ? { ...D, background: O.background } : D)); return !r.compliant && r.firstIsDestination && r.lastOffIndex === 15 && !r.offComponents.color && r.offComponents.background; })());
  check("t4.color-only", F, "a foreground-only delay is reported on the colour component only", (() => { const r = v(mk(20, (i) => i < 3 ? { ...D, color: O.color } : D)); return !r.compliant && r.offComponents.color && !r.offComponents.background && r.settled; })());
  check("t4.not-settled", F, "a run that never reaches the destination is non-compliant and not settled", (() => { const r = v(mk(20, () => O)); return !r.compliant && !r.settled; })());
  check("t4.empty", F, "a run with no sample is invalid, never compliant", (() => { const r = v({ before: O, commitAt: 100, samples: [] }); return !r.valid && !r.compliant; })());
  check("t4.no-samples-field", F, "a run without a samples list is invalid, never compliant", (() => { const r = v({ before: O, commitAt: 100 }); return !r.valid && !r.compliant; })());
  check("t4.one-sample", F, "a single sample is invalid", !v({ ...good, samples: [{ ...good.samples[0], now: 420 }] }).valid);
  check("t4.before-commit", F, "a sample taken at or before the commit is invalid", !v({ ...good, samples: good.samples.map((x, i) => i === 0 ? { ...x, now: 100 } : x) }).valid);
  check("t4.no-commit", F, "a run without a commit time is invalid", !v({ ...good, commitAt: undefined }).valid);
  check("t4.repeated-frame", F, "two samples with the same frame timestamp are invalid (one sample per frame)", !v({ ...good, samples: good.samples.map((x, i) => i === 5 ? { ...x, ts: good.samples[4].ts } : x) }).valid);
  check("t4.time-decreases", F, "a sample time that decreases is invalid", !v({ ...good, samples: good.samples.map((x, i) => i === 5 ? { ...x, now: good.samples[4].now - 1 } : x) }).valid);
  check("t4.time-repeats", F, "a repeated whole-millisecond sample time (Firefox) with distinct frame timestamps stays valid", v({ ...good, samples: good.samples.map((x, i) => i === 5 ? { ...x, now: good.samples[4].now } : x) }).valid);
  check("t4.short-span", F, "samples spanning less than 300 ms after the commit are invalid", !v(mk(12)).valid && !v(mk(12)).compliant);
  check("t4.late-first-frame", F, "a first sample 100 ms or more after the commit is invalid, so a 120 ms delay cannot pass behind a late frame",
    (() => { const late = { ...good, samples: good.samples.map((x) => ({ ...x, ts: x.ts + 110, now: x.now + 110 })) }; const r = v(late); return !r.valid && !r.compliant; })());
  check("t4.same-pair", F, "an origin equal to the destination is invalid (a switch that changes nothing proves nothing)", !v(good, D, D).valid);
  check("t4.one-component", F, "an origin differing in one component only is invalid", !v(good, { ...D, color: O.color }, D).valid);
  check("t4.origin-not-rendered", F, "a run whose origin was not rendered before the commit is invalid, never compliant", (() => { const r = v({ ...good, before: D }); return !r.valid && !r.compliant; })());
  // Codex review of 009B.3 at 76ae9f5: a blank first foreground followed by the destination pair was valid, foreground-only
  // non-compliant and settled, which met NC3's assertion without measuring a foreground transition. Missing, empty or
  // whitespace-only readings in any sample, in the pre-commit read, or in the expected pairs make the run invalid.
  const blanks = { missing: undefined, empty: "", whitespace: " \t" };
  const withSample = (i, k, val) => ({ ...good, samples: good.samples.map((x, j) => { if (j !== i) return x; const y = { ...x, [k]: val }; if (val === undefined) delete y[k]; return y; }) });
  for (const [b, val] of Object.entries(blanks)) {
    check(`t4.blank-first-fg.${b}`, F, `a ${b} first foreground reading, then the destination pair, is invalid, never compliant, and not reported as a foreground-only transition`,
      (() => { const r = v(withSample(0, "color", val)); return !r.valid && !r.compliant && r.reasons.includes("a sample has a missing or blank colour reading"); })());
    check(`t4.blank-first-bg.${b}`, F, `a ${b} first background reading, then the destination pair, is invalid, never compliant`, (() => { const r = v(withSample(0, "background", val)); return !r.valid && !r.compliant; })());
    check(`t4.blank-later.${b}`, F, `a ${b} foreground reading in a later sample is invalid`, !v(withSample(7, "color", val)).valid);
    check(`t4.blank-before.${b}`, F, `a ${b} colour in the pre-commit read is invalid, even when the origin is blank in the same component`,
      !v({ ...good, before: { ...O, color: val } }).valid && !v({ ...good, before: { ...O, color: val } }, { ...O, color: val }, D).valid);
    check(`t4.blank-expected.${b}`, F, `a ${b} colour in the origin or destination pair is invalid`, !v(good, { ...O, background: val }, D).valid && !v(good, O, { ...D, color: val }).valid);
  }
  check("t4.null-sample", F, "a null sample in the list is invalid", !v({ ...good, samples: good.samples.map((x, i) => i === 3 ? null : x) }).valid);
  check("t4.non-string-reading", F, "a non-string colour reading is invalid", !v(withSample(0, "color", 0)).valid);

  check("n1.match", F, "the expected name is a match", nameVerdict({ name: "Save changes" }, "Save changes") === "match");
  check("n1.wrong", F, "an incorrect expected name is a mismatch", nameVerdict({ name: "Save changes" }, "Save change") === "mismatch" && nameVerdict({ name: "Save changes" }, "Cancel") === "mismatch");
  check("n1.case", F, "a name differing in case is a mismatch", nameVerdict({ name: "Save changes" }, "save changes") === "mismatch");
  check("n1.null", F, "a sample with no name is invalid, never a match", nameVerdict({ name: null }, "Save changes") === "invalid");
  check("n1.error", F, "a sample whose source threw is invalid, even with a name", nameVerdict({ name: "Save changes", error: "x" }, "Save changes") === "invalid");
  check("n1.missing", F, "a missing sample is invalid", nameVerdict(undefined, "Save changes") === "invalid" && nameVerdict(null, "Save changes") === "invalid");
  check("n1.non-string", F, "a non-string name is invalid", nameVerdict({ name: 0 }, "0") === "invalid");

  // The readiness gate on the new probes: with no readiness record each exits 1, every route NOT RUN, no browser starts.
  for (const probe of ["render-clock", "accessible-name"]) {
    const dir = mkdtempSync(join(tmpdir(), "preflight-selftest-"));
    try {
      const committed = join(evidenceDir, `${probe}.summary.json`);
      const before = existsSync(committed) ? statSync(committed).mtimeMs : null;
      const run = spawnSync(process.execPath, [join(here, `probe-${probe}.mjs`)], { encoding: "utf8", env: { ...process.env, PREFLIGHT_EVIDENCE_DIR: dir } });
      let s = null; try { s = JSON.parse(readFileSync(join(dir, `${probe}.summary.json`), "utf8")); } catch {}
      const after = existsSync(committed) ? statSync(committed).mtimeMs : null;
      check(`gate.e2e.${probe}.no-record`, F, `with no readiness record, probe-${probe}.mjs exits 1, every route is NOT RUN with a reason, no browser starts and the committed evidence is untouched`,
        run.status === 1 && s?.routes?.length === 4 && s.routes.every((r) => r.status === "NOT RUN" && r.browserVersion === null && typeof r.notRun === "string" && r.notRun.length > 0)
          && before === after, { status: run.status, routes: s?.routes?.map((r) => [r.route, r.status, r.notRun]) ?? null });
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }

  // Evidence: statuses, preserved frame data and layer labels.
  const read = (p) => JSON.parse(readFileSync(join(evidenceDir, p), "utf8"));
  checkFn("evidence.render-clock", F, "the render-clock summary is PASS on each of the four routes", () => {
    const s = read("render-clock.summary.json"); return [s.routes.length === 4 && s.routes.every((r) => r.status === "PASS"), s.routes.map((r) => [r.route, r.status])];
  });
  checkFn("evidence.accessible-name", F, "the accessible-name summary is PASS on both Chromium routes and UNSUPPORTED only for the browser tree on Firefox and WebKit", () => {
    const s = read("accessible-name.summary.json"); const by = Object.fromEntries(s.routes.map((r) => [r.route, r]));
    return [s.routes.length === 4 && by["chromium-headless-shell"]?.status === "PASS" && by["chromium-cft"]?.status === "PASS"
      && ["firefox", "webkit"].every((id) => by[id]?.status === "UNSUPPORTED" && JSON.stringify(by[id].unsupported) === JSON.stringify(["tree.unavailable"]) && by[id].failed.length === 0),
      s.routes.map((r) => [r.route, r.status, r.unsupported])];
  });
  for (const r of ROUTES) {
    checkFn(`evidence.render-clock.${r.id}.frames`, F, `every render-clock sampling run of ${r.id} keeps its commit time and, per sample, the frame timestamp, sample time and measured pair`, () => {
      const j = read(join(r.id, "render-clock.json")); const runs = j.cases.filter((c) => Array.isArray(c.samples));
      const ok = runs.length === 21 && runs.every((c) => Number.isFinite(c.commitAt) && c.samples.length >= 2
        && c.samples.every((x) => Number.isFinite(x.ts) && Number.isFinite(x.now) && typeof x.color === "string" && typeof x.background === "string"));
      return [ok, { runs: runs.length, samples: runs.reduce((n, c) => n + c.samples.length, 0) }];
    });
    checkFn(`evidence.accessible-name.${r.id}.layers`, F, `every accessible-name sample of ${r.id} labels its layer, and only Chromium holds browser-tree samples`, () => {
      const j = read(join(r.id, "accessible-name.json")); const samples = j.cases.flatMap((c) => c.samples);
      const chromium = r.engine === "chromium";
      const ok = samples.length === 6 && samples.every((x) => x.computed?.layer === "computed" && typeof x.computed.name === "string"
        && (chromium ? x.tree?.layer === "browser-tree" && typeof x.tree.name === "string" : x.tree === null));
      return [ok, samples.map((x) => [x.label, x.computed?.name, x.tree?.name ?? null])];
    });
  }
}

// Task 009B.4 Chunk 2: the React L2 run classifier fed every condition that must not pass, starting from a committed
// passing run; the readiness gate on the new probe, end to end; and the committed evidence.
{
  const F = "009B.4";
  const read = (p) => JSON.parse(readFileSync(join(evidenceDir, p), "utf8"));
  let b = null, c = null;
  try { const j = read("firefox/react-commits.json"); b = j.cases.find((x) => x.id === "l2b.r1"); c = j.cases.find((x) => x.id === "l2c.r1"); } catch {}
  const mut = (base, f) => { const r = structuredClone(base); f(r); return r; };
  const cpOf = (r, l) => r.checkpoints.find((x) => x.label === l);
  const text = (r) => r.log.commits.find((x) => x.records.some((y) => y.target === "region" && y.type === "childList"));
  const inv = (id, claim, f, base = b) => checkFn(`react.invalid.${id}`, F, `${claim}: the run is invalid and never passes`, () => {
    const v = classifyReactL2(mut(base, f)); return [v.valid === false && v.pass === false, v.reasons]; });
  const fails = (id, claim, f, want, base = b) => checkFn(`react.fails.${id}`, F, `${claim}: classified failing through ${want.join(", ")}`, () => {
    const v = classifyReactL2(mut(base, f)); return [v.valid === true && v.pass === false && JSON.stringify(v.failures) === JSON.stringify(want), v.failures]; });
  checkFn("react.base", F, "the committed L2b and L2c runs classify as valid and passing (the base of the conditions below)", () => {
    const vb = classifyReactL2(b), vc = classifyReactL2(c); return [vb.pass && vc.pass, [vb.reasons, vc.reasons]]; });
  inv("unflushed", "a checkpoint whose flush was not verified", (r) => { cpOf(r, "+100").flush.verified = false; });
  inv("clock-moved", "a flush during which the emulated time moved", (r) => { cpOf(r, "+99").flush.timeUnchanged = false; });
  inv("no-flush-record", "a checkpoint with no flush record", (r) => { delete cpOf(r, "origin").flush; });
  inv("missing-99", "no +99 checkpoint", (r) => { r.checkpoints = r.checkpoints.filter((x) => x.label !== "+99"); });
  inv("late-100", "a +100 checkpoint at 101 ms", (r) => { cpOf(r, "+100").at = 101; });
  inv("origin-off", "an origin checkpoint that is not at the region's mount commit", (r) => { cpOf(r, "origin").at = 1; });
  inv("merged", "two commits merged in one task", (r) => { r.log.commits[0].merged = true; });
  inv("no-region", "no commit inserts the region", (r) => { r.log.commits[0].records = []; });
  inv("no-log", "no commit or outside log", (r) => { delete r.log; });
  fails("role", "the region inserted without role=status", (r) => { insertedNodes(r.log.commits[0].records).find((a) => a.id === "region").role = null; }, ["region-mount-empty"]);
  fails("mount-text", "the region inserted with text", (r) => { insertedNodes(r.log.commits[0].records).find((a) => a.id === "region").text = "Saving"; }, ["region-mount-empty"]);
  fails("text-at-99", "the text commit at 99 ms", (r) => { text(r).at = 99; }, ["empty-99", "saving-100"]);
  fails("region-99", "text visible at +99", (r) => { cpOf(r, "+99").region = "Saving"; }, ["empty-99"]);
  fails("empty-100", "the region empty at +100", (r) => { cpOf(r, "+100").region = ""; }, ["saving-100"]);
  fails("no-text-commit", "Saving at +100 with no text commit", (r) => { r.log.commits = r.log.commits.filter((x) => x !== text(r)); cpOf(r, "+100").commits -= 1; }, ["saving-100"]);
  fails("two-text-commits", "two text commits up to +100", (r) => { const t = structuredClone(text(r)); t.n = 99; r.log.commits.push(t); cpOf(r, "+100").commits = 99; }, ["saving-100"]);
  fails("outside", "a mutation outside a commit", (r) => { r.log.outside.push({ type: "childList", target: "region", added: [], removed: [], at: 100 }); }, ["no-outside"]);
  fails("button-replaced", "the button not the same node", (r) => { r.buttonSame = false; }, ["button-identity"], c);
  fails("button-reinserted", "the form reinserted after the first commit", (r) => { r.log.commits[1].records.push({ type: "childList", target: "root", added: [{ id: "F", contains: [] }], removed: ["F"] }); }, ["button-identity"], c);
  check("react.inserted-nested", F, "insertedNodes finds an element inserted inside another", insertedNodes([{ type: "childList", added: [{ id: "F", contains: [{ id: "region" }] }] }]).some((a) => a.id === "region"));

  // The readiness gate on the new probe, end to end, with no readiness record.
  const dir = mkdtempSync(join(tmpdir(), "preflight-react-"));
  try {
    const committed = join(evidenceDir, "react-commits.summary.json");
    const before = existsSync(committed) ? statSync(committed).mtimeMs : null;
    const run = spawnSync(process.execPath, [join(here, "probe-react-commits.mjs")], { encoding: "utf8", env: { ...process.env, PREFLIGHT_EVIDENCE_DIR: dir } });
    let s = null; try { s = JSON.parse(readFileSync(join(dir, "react-commits.summary.json"), "utf8")); } catch {}
    const after = existsSync(committed) ? statSync(committed).mtimeMs : null;
    check("gate.e2e.react-commits.no-record", F, "with no readiness record, probe-react-commits.mjs exits 1, every route is NOT RUN with a reason, no browser starts, no cross-route agreement is claimed and the committed evidence is untouched",
      run.status === 1 && s?.routes?.length === 4 && s.routes.every((r) => r.status === "NOT RUN" && r.browserVersion === null && typeof r.notRun === "string" && r.notRun.length > 0)
        && s.crossRoute?.identicalCanonicalLogs === null && before === after, { status: run.status, crossRoute: s?.crossRoute ?? null });
  } finally { rmSync(dir, { recursive: true, force: true }); }

  checkFn("evidence.react-commits", F, "the react-commits summary is PASS on each of the four routes, with identical canonical logs on all four", () => {
    const s = read("react-commits.summary.json");
    return [s.routes.length === 4 && s.routes.every((r) => r.status === "PASS") && s.crossRoute?.identicalCanonicalLogs === true && s.crossRoute.routes.length === 4,
      { routes: s.routes.map((r) => [r.route, r.status]), crossRoute: s.crossRoute }];
  });
  for (const r of ROUTES) {
    checkFn(`evidence.react-commits.${r.id}.build`, F, `the ${r.id} evidence records a production-only bundle of the approved pins`, () => {
      const bld = read(join(r.id, "react-commits.json")).cases.find((x) => x.id === "build");
      const reactInputs = bld.inputs.filter((i) => /node_modules\/(react|react-dom|scheduler)\/cjs\//.test(i));
      return [bld.installed.react === "19.3.1" && bld.installed["react-dom"] === "19.3.1" && reactInputs.length > 0 && reactInputs.every((i) => i.includes(".production.")) && bld.sha256 === bld.rebuilt, reactInputs];
    });
  }
}

// Task 009B.4 Chunk 3: the candidate row classifier and the reference comparator fed every condition that must not
// classify as meeting, starting from committed measurements (native C0 and C3, Base UI C5), including the false passes
// the Codex review of Chunk 3 reproduced at 38ba81f; the readiness gate on the new probe, end to end; and the committed
// evidence.
{
  const F = "009B.4 Chunk 3";
  const read = (p) => JSON.parse(readFileSync(join(evidenceDir, p), "utf8"));
  let run = null;
  try { run = read("chromium-cft/candidate-capabilities.json").cases.find((x) => x.id === "run-a").candidates; } catch {}
  const measured = candidateMeasurement;
  const c0 = run && measured("C0", run.native.configs.C0), c5raw = run && measured("C5", run.base.configs.C5), c3 = run && measured("C3", run.native.configs.C3);
  const mut = (base, f) => { const r = structuredClone(base); f(r); return r; };
  const crit = (m, k) => classifyCandidateRow(m).criteria[k];
  // Trace edits: drop the events of a type on a target, or change them.
  const drop = (m, k, type, target = "cand") => { m.inputs[k].trace = m.inputs[k].trace.filter((e) => !(e[0] === type && e[1] === target)); };
  const edit = (m, k, type, f, target = "cand") => { for (const e of m.inputs[k].trace) if (e[0] === type && e[1] === target) f(e); };
  // Base UI C5 as measured departs AD3's written mouse-click trace only (its pointerdown cancellation suppresses mousedown).
  // c5 adds a trusted mousedown after the pointerdown, so that the conditions below start from a row meeting everything.
  const c5 = c5raw && mut(c5raw, (m) => { const t = m.inputs.click.trace; t.splice(t.findIndex((e) => e[0] === "pointerdown") + 1, 0, ["mousedown", "cand", false, null, true]); });
  checkFn("capability.base", F, "the committed native C0 measurement meets every criterion and native C3 meets activation, K1 and the AD3 trace (it departs AD2 and D2 as measured); the committed Base UI C5 measurement meets every criterion except AD3's mouse-click trace, for the missing mousedown, and meets it with a mousedown added (the base of the conditions below)", () => {
    const a = classifyCandidateRow(c0), n3 = classifyCandidateRow(c3), raw = classifyCandidateRow(c5raw), b = classifyCandidateRow(c5);
    const all = (v) => v.valid && Object.values(v.criteria).every((x) => x.status !== "departs");
    const rawOk = raw.valid && Object.entries(raw.criteria).every(([k, x]) => (k === "AD3trace" ? x.status === "departs" && JSON.stringify(x.failures) === '["click"]'
      && JSON.stringify(x.details.click) === '["no trusted mousedown"]' : x.status !== "departs"));
    const n3ok = n3.valid && ["activation", "K1", "AD3trace"].every((k) => n3.criteria[k]?.status === "meets");
    return [all(a) && n3ok && all(b) && rawOk, [a, n3, raw, b]];
  });
  const inv = (id, claim, base, f) => checkFn(`capability.invalid.${id}`, F, `${claim}: the measurement is invalid and classifies nothing`, () => {
    const v = classifyCandidateRow(mut(base, f)); return [v.valid === false && Object.keys(v.criteria).length === 0, v.reasons]; });
  const dep = (id, claim, base, f, key, want) => checkFn(`capability.departs.${id}`, F, `${claim}: ${key} departs through ${want.join(", ")}`, () => {
    const x = crit(mut(base, f), key); return [x?.status === "departs" && JSON.stringify(x.failures) === JSON.stringify(want), x]; });
  inv("proof", "a click without its attempt proof", c0, (m) => { m.inputs.click.proof = false; });
  inv("not-attempted", "an implicit submission not attempted", c0, (m) => { m.inputs.implicit.attempted = false; });
  inv("key-skipped", "a button reached by Tab whose Space was not attempted", c5, (m) => { m.inputs.space = { attempted: false }; });
  inv("no-tab", "no Tab result", c0, (m) => { delete m.tab.reverse; });
  inv("row", "an unknown row", c0, (m) => { m.row = "C9"; });
  inv("no-trace", "an attempted input without its event trace", c5, (m) => { delete m.inputs.implicit.trace; });
  inv("trace-untrusted-unknown", "a trace entry without isTrusted (the pre-correction trace shape)", c0, (m) => { m.inputs.click.trace = m.inputs.click.trace.map((e) => e.slice(0, 4)); });
  inv("no-reference", "a natively disabled row without the native reference's tap", c3, (m) => { delete m.reference.tap; });
  inv("reference-proof", "a natively disabled row whose native reference click lacks its attempt proof", c3, (m) => { m.reference.click.proof = false; });
  dep("double", "two onClick for one mouse click", c0, (m) => { m.inputs.click.onClick = 2; }, "activation", ["click"]);
  dep("enter-on-up", "Enter activating on key up", c0, (m) => { m.inputs.enter.clicksAfterDown = 0; }, "activation", ["enter"]);
  dep("space-on-down", "Space activating on key down", c0, (m) => { m.inputs.space.clicksAfterDown = 1; }, "activation", ["space"]);
  dep("submitter", "an implicit submission without SP1 as submitter", c0, (m) => { m.inputs.implicit.submits[0].submitter = null; m.inputs.implicit.submits[0].intent = false; }, "activation", ["implicit"]);
  dep("no-submit", "a tap that submits nothing", c0, (m) => { m.inputs.tap.submits = []; }, "activation", ["tap"]);
  // Codex review of Chunk 3 at 38ba81f: enabled activation conditions that passed before the correction.
  dep("untrusted-click", "an untrusted click (passed before the correction)", c0, (m) => { edit(m, "click", "click", (e) => { e[4] = false; }); }, "activation", ["click"]);
  dep("untrusted-implicit", "an untrusted implicit-submission click (passed before the correction)", c0, (m) => { edit(m, "implicit", "click", (e) => { e[4] = false; }); }, "activation", ["implicit"]);
  dep("cancelled-click", "a cancelled click with a submit (passed before the correction)", c0, (m) => { edit(m, "tap", "click", (e) => { e[2] = true; }); }, "activation", ["tap"]);
  dep("formdata-control", "FormData(form) without submitter that has intent (passed before the correction)", c0, (m) => { m.inputs.implicit.submits[0].intentWithoutSubmitter = true; }, "activation", ["implicit"]);
  dep("formdata-note", "FormData(form, submitter) without note=x (passed before the correction)", c0, (m) => { m.inputs.click.submits[0].note = false; }, "activation", ["click"]);
  dep("formdata-form", "a submit of a form other than F (passed before the correction)", c0, (m) => { m.inputs.space.submits[0].form = "G"; }, "activation", ["space"]);
  dep("enter-submit-late", "Enter whose submit comes only after key up (passed before the correction)", c0, (m) => { m.inputs.enter.submitsAfterDown = 0; }, "activation", ["enter"]);
  dep("enter-no-keydown", "Enter with no keydown on the button (passed before the correction)", c0, (m) => { drop(m, "enter", "keydown"); }, "activation", ["enter"]);
  dep("space-no-keyup", "Space with no keyup on the button (passed before the correction)", c0, (m) => { drop(m, "space", "keyup"); }, "activation", ["space"]);
  dep("click-no-mousedown", "a mouse click with no mousedown (passed before the correction)", c0, (m) => { drop(m, "click", "mousedown"); }, "activation", ["click"]);
  dep("implicit-no-onclick", "an implicit submission that invokes no onClick (passed before the correction)", c0, (m) => { m.inputs.implicit.onClick = 0; }, "activation", ["implicit"]);
  dep("state-c0", "aria-disabled=\"false\" in C0", c0, (m) => { m.attrs["aria-disabled"] = "false"; }, "AD2", ["state-attribute"]);
  dep("data-c0", "data-disabled in C0", c0, (m) => { m.attrs["data-disabled"] = ""; }, "AD2", ["data-disabled"]);
  dep("tab-c0", "C0 not reached by Tab", c0, (m) => { m.tab.forward = false; }, "K1", ["tab"]);
  dep("blocked-submit", "a submit in C5", c5, (m) => { m.inputs.implicit.submits = [{ submitter: null, intent: false }]; }, "activation", ["implicit"]);
  dep("blocked-press", "onPress in C5", c5, (m) => { m.inputs.enter.onPress = 1; }, "activation", ["enter"]);
  dep("guarded", "onPointerDown invoked in C5", c5, (m) => { m.inputs.tap.guarded.onPointerDown = 1; }, "D2", ["tap"]);
  dep("uncancelled", "a click delivered and not cancelled in C5", c5, (m) => { edit(m, "click", "click", (e) => { e[2] = false; }); }, "AD3trace", ["click"]);
  // Codex review of Chunk 3 at 38ba81f: AD3 trace conditions that passed before the correction.
  dep("implicit-uncancelled", "an implicit-submission click on SP1 not cancelled in C5 (passed before the correction: implicit submission was skipped)", c5, (m) => { edit(m, "implicit", "click", (e) => { e[2] = false; }); }, "AD3trace", ["implicit"]);
  dep("implicit-no-click", "no implicit-submission click on SP1 in C5 (passed before the correction)", c5, (m) => { drop(m, "implicit", "click"); }, "AD3trace", ["implicit"]);
  dep("missing-click", "a mouse click in C5 that delivers no click (passed before the correction)", c5, (m) => { drop(m, "click", "click"); }, "AD3trace", ["click"]);
  dep("missing-pointerdown", "a tap in C5 that delivers no pointerdown (passed before the correction)", c5, (m) => { drop(m, "tap", "pointerdown"); }, "AD3trace", ["tap"]);
  dep("missing-mousedown", "a mouse click in C5 that delivers no mousedown (passed before the correction)", c5, (m) => { drop(m, "click", "mousedown"); }, "AD3trace", ["click"]);
  dep("missing-keyup", "Enter in C5 that delivers no keyup (passed before the correction)", c5, (m) => { drop(m, "enter", "keyup"); }, "AD3trace", ["enter"]);
  dep("key-uncancelled-no-click", "Space in C5 whose keydown is not cancelled and is followed by no click (passed before the correction)", c5, (m) => { edit(m, "space", "keydown", (e) => { e[2] = false; }); }, "AD3trace", ["space"]);
  dep("key-click-uncancelled", "Enter in C5 followed by an uncancelled click", c5, (m) => { m.inputs.enter.trace.splice(1, 0, ["click", "cand", false, null, true]); }, "AD3trace", ["enter"]);
  dep("untrusted-pointerdown", "an untrusted pointerdown in C5 (passed before the correction)", c5, (m) => { edit(m, "tap", "pointerdown", (e) => { e[4] = false; }); }, "AD3trace", ["tap"]);
  dep("disabled-click", "a click delivered in a natively disabled row", c3, (m) => { m.inputs.click.trace.push(["click", "cand", true, "mouse", true]); }, "AD3trace", ["click"]);
  dep("disabled-cancelled-down", "a natively disabled row cancelling the pointerdown the native reference delivers uncancelled (Base UI C3; passed before the correction)", c3, (m) => { edit(m, "click", "pointerdown", (e) => { e[2] = true; }); edit(m, "tap", "pointerdown", (e) => { e[2] = true; }); }, "AD3trace", ["click", "tap"]);
  dep("disabled-extra-mousedown", "a natively disabled row delivering a mousedown the native reference does not", c3, (m) => { m.inputs.click.trace.splice(1, 0, ["mousedown", "cand", false, null, true]); }, "AD3trace", ["click"]);
  dep("disabled-implicit-click", "an implicit-submission click on a natively disabled SP1 (passed before the correction: implicit submission was skipped)", c3, (m) => { m.inputs.implicit.trace.splice(1, 0, ["click", "cand", true, null, true]); }, "AD3trace", ["implicit"]);
  dep("disabled-implicit-submit", "an implicit submission of F in a natively disabled row (React Aria C4's type switch)", c3, (m) => { m.inputs.implicit.submits = [{ form: "F", submitter: null, intent: false }]; m.inputs.implicit.trace.splice(1, 0, ["submit", "F", true, null, true]); }, "AD3trace", ["implicit"]);
  // Codex review of the corrective pass at 0180923: key and pointer order, event provenance and onClick timing.
  const swap = (m, k, a, b) => { const t = m.inputs[k].trace, i = t.findIndex((e) => e[0] === a && e[1] === "cand"), j = t.findIndex((e) => e[0] === b && e[1] === "cand"); [t[i], t[j]] = [t[j], t[i]]; };
  dep("blocked-keyup-first", "Enter in C5 with the keyup before the keydown (passed before this correction)", c5, (m) => { swap(m, "enter", "keydown", "keyup"); }, "AD3trace", ["enter"]);
  dep("blocked-space-keyup-first", "Space in C5 with the keyup before the keydown (passed before this correction)", c5, (m) => { swap(m, "space", "keydown", "keyup"); }, "AD3trace", ["space"]);
  dep("blocked-escape-cancels", "Enter in C5 whose keydown is not cancelled, with an untrusted, cancelled Escape keydown as the only cancellation (passed before this correction)", c5, (m) => {
    edit(m, "enter", "keydown", (e) => { e[2] = false; }); m.inputs.enter.trace.unshift(["keydown", "cand", true, "Escape", false]); }, "AD3trace", ["enter"]);
  dep("blocked-click-order", "a mouse click in C5 whose trusted mousedown precedes the trusted pointerdown, with an untrusted pointerdown before both (passed before this correction)", c5, (m) => {
    swap(m, "click", "pointerdown", "mousedown"); m.inputs.click.trace.unshift(["pointerdown", "cand", false, "mouse", false]); }, "AD3trace", ["click"]);
  dep("blocked-implicit-order", "an implicit submission in C5 whose cancelled click on SP1 precedes the trusted keydown on #field, after an untrusted keydown there (passed before this correction)", c5, (m) => {
    const t = m.inputs.implicit.trace, c = t.splice(t.findIndex((e) => e[0] === "click" && e[1] === "cand"), 1)[0]; t.unshift(["keydown", "field", false, "Enter", false], c); }, "AD3trace", ["implicit"]);
  // Codex review at 7a63aee: the cancellation was not bound to the input's own single keydown.
  dep("blocked-enter-second-keydown", "Enter in C5 whose trusted keydown is not cancelled, with a second trusted, cancelled Enter keydown after the keyup as the only cancellation (passed before this correction)", c5, (m) => {
    edit(m, "enter", "keydown", (e) => { e[2] = false; }); m.inputs.enter.trace.push(["keydown", "cand", true, "Enter", true]); }, "AD3trace", ["enter"]);
  dep("blocked-space-second-keydown", "Space in C5 whose trusted keydown is not cancelled, with a second trusted, cancelled Space keydown after the keyup as the only cancellation (passed before this correction)", c5, (m) => {
    edit(m, "space", "keydown", (e) => { e[2] = false; }); m.inputs.space.trace.push(["keydown", "cand", true, " ", true]); }, "AD3trace", ["space"]);
  dep("enter-onclick-late", "Enter whose onClick runs only after key up, while the DOM click and submit come on key down (passed before this correction)", c0, (m) => { m.inputs.enter.onClickAfterDown = 0; }, "activation", ["enter"]);
  dep("space-onclick-early", "Space whose onClick runs on key down, while the DOM click and submit wait for key up (passed before this correction)", c0, (m) => { m.inputs.space.onClickAfterDown = 1; }, "activation", ["space"]);
  inv("keys-unreached-c0", "C0 whose Enter and Space were skipped because Tab missed the button (passed before this correction: activation met)", c0, (m) => { m.tab.forward = false; m.tab.reverse = false; m.inputs.enter = { attempted: false }; m.inputs.space = { attempted: false }; });
  inv("keys-unreached-c5", "C5 whose Enter and Space were skipped because Tab missed the button (passed before this correction: D1, D2 and the AD3 trace met)", c5, (m) => { m.tab.forward = false; m.tab.reverse = false; m.inputs.enter = { attempted: false }; m.inputs.space = { attempted: false }; });
  inv("no-onclick-after-down", "Enter in C0 without its onClick count after key down", c0, (m) => { delete m.inputs.enter.onClickAfterDown; });
  dep("state-c5", "native disabled in C5", c5, (m) => { m.attrs.disabled = ""; }, "AD2", ["state-attribute"]);
  dep("data-c5", "no data-disabled in C5", c5, (m) => { delete m.attrs["data-disabled"]; }, "AD2", ["data-disabled"]);
  dep("tab-c5", "C5 not reached by Shift+Tab", c5, (m) => { m.tab.reverse = false; }, "K1", ["shift-tab"]);
  const st = { active: "target", focus: true, focusVisible: true, hover: false, pressed: false };
  check("capability.reference.identical", F, "identical step states give no difference", compareToReference([["a", st]], [["a", { ...st }]]).length === 0);
  check("capability.reference.field", F, "a different :active match is a difference", JSON.stringify(compareToReference([["a", st]], [["a", { ...st, pressed: true }]])) === JSON.stringify([{ step: "a", field: "pressed", candidate: false, reference: true }]));
  check("capability.reference.active", F, "focus elsewhere is a difference", compareToReference([["a", st]], [["a", { ...st, active: "BODY" }]]).some((d) => d.field === "active"));
  check("capability.reference.missing", F, "a step missing on one side is a difference", compareToReference([["a", st], ["b", st]], [["a", st]]).some((d) => d.step === "b" && d.field === "missing"));

  // The readiness gate on the new probe, end to end, with no readiness record.
  const dir = mkdtempSync(join(tmpdir(), "preflight-capabilities-"));
  try {
    const committed = join(evidenceDir, "candidate-capabilities.summary.json");
    const before = existsSync(committed) ? statSync(committed).mtimeMs : null;
    const r = spawnSync(process.execPath, [join(here, "probe-candidate-capabilities.mjs")], { encoding: "utf8", env: { ...process.env, PREFLIGHT_EVIDENCE_DIR: dir } });
    let s = null; try { s = JSON.parse(readFileSync(join(dir, "candidate-capabilities.summary.json"), "utf8")); } catch {}
    const after = existsSync(committed) ? statSync(committed).mtimeMs : null;
    check("gate.e2e.candidate-capabilities.no-record", F, "with no readiness record, probe-candidate-capabilities.mjs exits 1, every route is NOT RUN with a reason, no browser starts, no cross-route matrix agreement is claimed and the committed evidence is untouched",
      r.status === 1 && s?.routes?.length === 4 && s.routes.every((x) => x.status === "NOT RUN" && x.browserVersion === null && typeof x.notRun === "string" && x.notRun.length > 0)
        && s.crossRoute?.identicalMatrix === null && before === after, { status: r.status, crossRoute: s?.crossRoute ?? null });
  } finally { rmSync(dir, { recursive: true, force: true }); }

  checkFn("evidence.candidate-capabilities", F, "the candidate-capabilities summary is PASS on each of the four routes, with the capability matrix compared across all four", () => {
    const s = read("candidate-capabilities.summary.json");
    return [s.routes.length === 4 && s.routes.every((x) => x.status === "PASS") && s.crossRoute?.routes?.length === 4 && Array.isArray(s.crossRoute.differences),
      { routes: s.routes.map((x) => [x.route, x.status]), crossRoute: s.crossRoute }];
  });
}

const failed = checks.filter((c) => !c.pass);
writeFileSync(join(evidenceDir, "selftest.json"), JSON.stringify({ task: "009B.1 corrective maintenance, 009B.2, 009B.3 and 009B.4 Chunks 2–3", checks, passed: checks.length - failed.length, total: checks.length }, null, 2) + "\n");
for (const c of failed) console.log(`FAIL selftest ${c.id}: ${c.claim}`);
console.log(`${failed.length ? "FAIL" : "PASS"} selftest ${checks.length - failed.length}/${checks.length}`);
process.exitCode = failed.length ? 1 : 0;
