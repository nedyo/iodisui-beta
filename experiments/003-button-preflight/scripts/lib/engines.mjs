// Task 009B.1 probes: shared engine routes, fixture loading, input helpers, assertion recording and evidence writing.
// Loads the existing locked Playwright 1.65.1 from tooling/tokens/browser. Installs nothing; no package.json here.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
export const experiment = resolve(here, "../..");
const workspace = resolve(experiment, "../..");
const packageDir = join(workspace, "tooling/tokens/browser");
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

// Assertion recorder. assert: a pass/fail criterion. observe: recorded, not asserted.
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
  };
}

// Verdict for one route. It fails on any failed assertion or invalid case, and also when the probe produced no case
// or no assertion, so a run that executed nothing cannot pass.
export function routeVerdict(items, cases) {
  const asserts = items.filter((i) => i.kind === "assert");
  const failed = items.filter((i) => i.kind !== "observe" && !i.pass).map((i) => i.id);
  if (!Array.isArray(cases) || cases.length === 0) failed.push("no-cases");
  if (asserts.length === 0) failed.push("no-assertions");
  return { assertions: asserts.length, passed: asserts.filter((i) => i.pass).length, failed,
    observations: items.filter((i) => i.kind === "observe").length, cases: Array.isArray(cases) ? cases.length : 0 };
}

// Runs a probe on every selected route. The probe function receives (browser, rec, route) and returns case traces.
// Writes evidence/<route>/<probe>.json and evidence/<probe>.summary.json; exit 0 only if every assertion passes, no
// case is invalid, and every route ran at least one case and one assertion. An invalid route filter exits 2 before
// any browser starts or any evidence is written.
export async function runProbe(name, description, probe) {
  let selected;
  try { selected = selectRoutes(process.argv.slice(2)); } catch (e) {
    console.error(`${name}: ${e.message}`);
    process.exitCode = 2;
    return null;
  }
  const summary = { probe: name, description, playwright: playwrightVersion, node: process.version,
    platform: `${os.platform()} ${os.release()}`, routes: [] };
  let allPass = true;
  for (const route of selected) {
    const rec = recorder();
    const out = { probe: name, route: route.id, engine: route.engine };
    let browser;
    try {
      browser = await route.type.launch({ headless: true, timeout: 30000, ...route.opts });
      out.browserVersion = browser.version();
      out.cases = await probe(browser, rec, route);
    } catch (e) {
      rec.invalid("run", "probe ran to completion", String(e.message).split("\n")[0].replace(/[A-Z]:\\[^ ]*/g, "<path>"));
    } finally {
      await browser?.close().catch(() => {});
    }
    out.results = rec.items;
    const row = { route: route.id, browserVersion: out.browserVersion ?? null, ...routeVerdict(rec.items, out.cases) };
    summary.routes.push(row);
    allPass &&= row.failed.length === 0;
    mkdirSync(join(experiment, "evidence", route.id), { recursive: true });
    writeFileSync(join(experiment, "evidence", route.id, `${name}.json`), JSON.stringify(out, null, 2) + "\n");
    console.log(`${row.failed.length ? "FAIL" : "PASS"} ${name} ${route.id.padEnd(24)} ${row.passed}/${row.assertions} asserted, ${row.observations} observed, ${row.cases} cases${row.failed.length ? `  failed: ${row.failed.join(", ")}` : ""}`);
  }
  summary.allPass = allPass;
  writeFileSync(join(experiment, "evidence", `${name}.summary.json`), JSON.stringify(summary, null, 2) + "\n");
  process.exitCode = allPass ? 0 : 1;
  return summary;
}
