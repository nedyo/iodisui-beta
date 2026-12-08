// Task 009B.1 probes: shared engine routes, fixture loading, input helpers, assertion recording and evidence writing.
// Loads the existing locked Playwright 1.65.1 from packages/tokens/browser. Installs nothing; no package.json here.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";
import { APPROVED, checkApproved, readinessFailures, sameJson } from "./approved.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const experiment = resolve(here, "../..");
const workspace = resolve(experiment, "../..");
const packageDir = join(workspace, "packages/tokens/browser");
const req = createRequire(join(packageDir, "package.json"));
const { chromium, firefox, webkit } = req("playwright");
export const playwrightVersion = JSON.parse(readFileSync(req.resolve("playwright/package.json"), "utf8")).version;

// Playwright-managed builds of the 1.65.1 pin only (Creative Director, December 3, 2026). Both Chromium builds run:
// the default headless launch (Chrome Headless Shell) and channel "chromium" (Chrome for Testing).
export const ROUTES = [
  { id: "chromium-headless-shell", engine: "chromium", type: chromium, opts: {} },
  { id: "chromium-cft", engine: "chromium", type: chromium, opts: { channel: "chromium" } },
  { id: "firefox", engine: "firefox", type: firefox, opts: {} },
  { id: "webkit", engine: "webkit", type: webkit, opts: {} },
];

// Evidence directory. PREFLIGHT_EVIDENCE_DIR is for the self-test only: it runs a probe against a synthetic failed
// readiness record in a temporary directory, so the committed evidence is never touched.
export const evidenceDir = process.env.PREFLIGHT_EVIDENCE_DIR || join(experiment, "evidence");

export const fixtureUrl = pathToFileURL(join(experiment, "fixture/index.html")).href;

// Optional route filter: node probe-x.mjs firefox webkit. Every argument must name a route id or an engine; an
// unmatched argument, or a selection of no route, is an error (a typo must not run nothing and exit 0).
export function selectRoutes(args) {
  const unmatched = args.filter((a) => !ROUTES.some((r) => r.id === a || r.engine === a));
  if (unmatched.length) throw new Error(`unknown route or engine: ${unmatched.join(", ")} (known: ${ROUTES.map((r) => r.id).join(", ")}, chromium)`);
  const routes = args.length ? ROUTES.filter((r) => args.includes(r.id) || args.includes(r.engine)) : ROUTES;
  if (!routes.length) throw new Error("no route selected");
  return routes;
}

// A fresh context and page per case, so no focus, hover or log state leaks between cases.
export async function openFixture(browser, contextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...contextOptions });
  const page = await context.newPage();
  await page.goto(fixtureUrl);
  await page.waitForFunction(() => typeof window.__preflight === "object");
  return { context, page };
}

// Lets queued tasks and one frame run, so events dispatched after the input step are in the log.
export const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))));
export const log = async (page) => { await settle(page); return page.evaluate(() => window.__preflight.log()); };
export const reset = (page) => page.evaluate(() => window.__preflight.reset());
export const state = (page) => page.evaluate(() => window.__preflight.state());
export const active = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.nodeName || null);
export const centre = (page, id) => page.evaluate((i) => window.__preflight.centre(i), id);

// A point inside main's padding that hit-tests to MAIN, BODY or HTML: the pointer's neutral start.
export const NEUTRAL = { x: 6, y: 6 };

// Attempt proof for coordinate input: the step's coordinates hit-test to the button. Taken before the step.
export async function attemptAt(page, id) {
  const c = await centre(page, id);
  return { target: id, x: c.x, y: c.y, hit: c.hit, proof: c.hit === id };
}

// One-shot canceller at window capture for the next matching event (probe-side; the harness itself cancels only submit).
export const cancelNext = (page, type, key = null) => page.evaluate(([t, k]) => {
  const h = (e) => { if (k === null || e.key === k) { e.preventDefault(); window.removeEventListener(t, h, true); } };
  window.addEventListener(t, h, true);
}, [type, key]);

// Trace helpers over the harness log.
export const count = (events, type, target = undefined) =>
  events.filter((e) => e.type === type && (target === undefined || e.target === target)).length;
export const types = (events, target) => events.filter((e) => e.target === target).map((e) => e.type);

// Trace order: true only when every step's event is present and they occur in the given order. A missing event
// (index -1) fails, so an absent keydown or keyup cannot pass an order check. steps: [[type, target?], ...]
export function ordered(events, ...steps) {
  const at = steps.map(([type, target]) => events.findIndex((e) => e.type === type && (target === undefined || e.target === target)));
  return at.every((i) => i >= 0) && at.every((i, k) => k === 0 || at[k - 1] < i);
}
const has = (entries, k, v) => !!entries?.some(([a, b]) => a === k && b === v);
const hasKey = (entries, k) => !!entries?.some(([a]) => a === k);
export const fd = { has, hasKey };

// Assertion recorder. assert: a pass/fail criterion. observe: recorded, not asserted. unsupported (Task 009B.2): the
// route lacks a capability the probe measures, established with passing controls; it is not a failure.
export function recorder() {
  const items = [];
  return {
    items,
    assert(id, claim, expected, actual, pass = JSON.stringify(expected) === JSON.stringify(actual)) {
      items.push({ id, kind: "assert", claim, expected, actual, pass: !!pass });
      return !!pass;
    },
    observe(id, claim, actual) { items.push({ id, kind: "observe", claim, actual }); },
    invalid(id, claim, detail) { items.push({ id, kind: "invalid", claim, detail, pass: false }); },
    unsupported(id, claim, detail) { items.push({ id, kind: "unsupported", claim, detail }); },
  };
}

// Verdict for one route. It fails on any failed assertion or invalid case, and also when the probe produced no case
// or no assertion, so a run that executed nothing cannot pass. status (Task 009B.2): NOT RUN when the readiness gate
// refused the route, FAIL on any failure, UNSUPPORTED when no failure but a capability is unsupported, else PASS.
export function routeVerdict(items, cases, notRun = null) {
  const asserts = items.filter((i) => i.kind === "assert");
  const failed = items.filter((i) => i.kind === "assert" || i.kind === "invalid").filter((i) => !i.pass).map((i) => i.id);
  const unsupported = items.filter((i) => i.kind === "unsupported").map((i) => i.id);
  if (notRun === null) {
    if (!Array.isArray(cases) || cases.length === 0) failed.push("no-cases");
    if (asserts.length === 0) failed.push("no-assertions");
  }
  const status = notRun !== null ? "NOT RUN" : failed.length ? "FAIL" : unsupported.length ? "UNSUPPORTED" : "PASS";
  return { status, assertions: asserts.length, passed: asserts.filter((i) => i.pass).length, failed, unsupported,
    observations: items.filter((i) => i.kind === "observe").length, cases: Array.isArray(cases) ? cases.length : 0,
    ...(notRun !== null ? { notRun } : {}) };
}

// Readiness gate (Task 009B.2): evidence is collected on a route only after a successful readiness check of the
// approved versions. Pure, so the self-test can feed it failing records. Returns null when the route may run, else
// the reason it is not run. env: evidence/environment.json as written by environment-check.mjs.
// Fails closed (009B.2 correction after the independent Codex FAIL): the record's own departures list is not trusted.
// The complete record is revalidated against the canonical APPROVED values: the approved block itself, every Playwright
// version, exactly the approved build set (each present) and exactly the approved route set (each at its approved
// version, each with a readiness result). A missing, empty, incomplete, malformed or inconsistent record blocks.
// Second correction: every approved route must pass the shared readiness predicate (approved.mjs routeReady) on its
// recorded harness, buttons and tokensLoaded checks, and its stored ready value must agree with it.
const isRecord = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export function readinessBlock(env, routeId, installedPlaywright = playwrightVersion, approved = APPROVED) {
  if (!isRecord(env)) return "no readable readiness record: run environment-check.mjs first";
  if (!Object.hasOwn(approved.routes, routeId)) return `${routeId} is not an approved route`;
  if (installedPlaywright !== approved.playwright) return `Playwright ${installedPlaywright} is not the approved ${approved.playwright}`;
  if (!Array.isArray(env.departures)) return "the readiness record has no approved-version check (departures list)";
  if (env.departures.length) return `readiness recorded departures: ${env.departures.join("; ")}`;
  if (!sameJson(env.approved, approved)) return "the readiness record was not checked against the canonical approved versions";
  if (!isRecord(env.playwright)) return "the readiness record has no Playwright versions";
  if (!Array.isArray(env.expectedBuilds) || env.expectedBuilds.length === 0) return "the readiness record lists no managed build";
  if (!Array.isArray(env.routes) || env.routes.length === 0) return "the readiness record lists no route";
  const d = checkApproved(env, approved);
  if (d.length) return `the readiness record departs from the approved versions although it records none: ${d.join("; ")}`;
  // 009B.2 second correction: readiness is derived from the underlying checks with the shared predicate, never trusted
  // from the stored ready value. Every approved route must hold a boolean result equal to the derived one and pass the
  // predicate, so a record from an environment check that did not succeed on every route admits no route.
  const rows = Object.keys(approved.routes).map((id) => env.routes.find((r) => r.id === id));
  for (const r of rows) {
    if (typeof r.ready !== "boolean") return `route ${r.id} in the readiness record has no readiness result`;
    const failures = readinessFailures(r);
    if (r.ready !== (failures.length === 0)) return `route ${r.id} records ready: ${r.ready}, contradicting its readiness checks${failures.length ? ` (${failures.join("; ")})` : " (all pass)"}`;
    if (failures.length) return `route ${r.id} was not ready: ${failures.join("; ")}`;
  }
  return null;
}
// Live check after launch: the browser this run actually launched reports the approved version.
export function versionBlock(routeId, version) {
  return version === APPROVED.routes[routeId] ? null : `launched ${routeId} reports ${version}, not the approved ${APPROVED.routes[routeId]}`;
}
export function readEnvironment() {
  try { return JSON.parse(readFileSync(join(evidenceDir, "environment.json"), "utf8")); } catch { return null; }
}

// Runs a probe on every selected route. The probe function receives (browser, rec, route) and returns case traces.
// Writes evidence/<route>/<probe>.json and evidence/<probe>.summary.json. A route runs only if the readiness gate
// passes and the launched browser reports its approved version; otherwise it is NOT RUN, with the reason. Exit 0 only
// if every route is PASS or UNSUPPORTED (every assertion passes, no case is invalid, at least one case and one
// assertion). An invalid route filter exits 2 before any browser starts or any evidence is written.
export async function runProbe(name, description, probe) {
  let selected;
  try { selected = selectRoutes(process.argv.slice(2)); } catch (e) {
    console.error(`${name}: ${e.message}`);
    process.exitCode = 2;
    return null;
  }
  const summary = { probe: name, description, playwright: playwrightVersion, node: process.version,
    platform: `${os.platform()} ${os.release()}`, routes: [] };
  const env = readEnvironment();
  let allPass = true;
  for (const route of selected) {
    const rec = recorder();
    const out = { probe: name, route: route.id, engine: route.engine };
    let browser, notRun;
    // A gate that throws on a malformed record blocks the route; it never lets the probe run or crashes the summary.
    try { notRun = readinessBlock(env, route.id); } catch (e) { notRun = `readiness check failed: ${String(e.message).split("\n")[0]}`; }
    if (notRun === null) {
      try {
        browser = await route.type.launch({ headless: true, timeout: 30000, ...route.opts });
        out.browserVersion = browser.version();
        notRun = versionBlock(route.id, out.browserVersion);
        if (notRun === null) out.cases = await probe(browser, rec, route);
      } catch (e) {
        rec.invalid("run", "probe ran to completion", String(e.message).split("\n")[0].replace(/[A-Z]:\\[^ ]*/g, "<path>"));
      } finally {
        await browser?.close().catch(() => {});
      }
    }
    if (notRun !== null) out.notRun = notRun;
    out.results = rec.items;
    const row = { route: route.id, browserVersion: out.browserVersion ?? null, ...routeVerdict(rec.items, out.cases, notRun) };
    out.status = row.status;
    summary.routes.push(row);
    allPass &&= row.status === "PASS" || row.status === "UNSUPPORTED";
    mkdirSync(join(evidenceDir, route.id), { recursive: true });
    writeFileSync(join(evidenceDir, route.id, `${name}.json`), JSON.stringify(out, null, 2) + "\n");
    console.log(`${row.status.padEnd(11)} ${name} ${route.id.padEnd(24)} ${row.passed}/${row.assertions} asserted, ${row.observations} observed, ${row.cases} cases${row.unsupported.length ? `  unsupported: ${row.unsupported.join(", ")}` : ""}${row.failed.length ? `  failed: ${row.failed.join(", ")}` : ""}${row.notRun ? `  not run: ${row.notRun}` : ""}`);
  }
  summary.allPass = allPass;
  writeFileSync(join(evidenceDir, `${name}.summary.json`), JSON.stringify(summary, null, 2) + "\n");
  process.exitCode = allPass ? 0 : 1;
  return summary;
}
