// Task 009B.4 Chunk 2 probe (Audit 024 §9 item 3): React commits and mutation logging under Playwright's emulated
// clock, on the production React 19.3.1 build and the minimal native React fixture (runtime/). Builds the bundle with
// the pinned esbuild first and asserts its inputs. No candidate engine (Chunk 3).
//
// The clock is installed before the fixture loads and paused, as in 009B.2. React's production scheduler runs its work
// in MessageChannel tasks, which the installed clock does not replace, so runFor() fires timers but does not by itself
// commit the updates they schedule. Every checkpoint therefore follows a verified flush: MessageChannel round trips on
// real time, with the clock still paused, until no scheduled update is uncommitted, no passive effect is outstanding,
// no commit is open and the commit count is unchanged over two further round trips; the emulated time must not move.
// A flush that cannot be verified makes the run invalid.
//
// Scenarios: L2b shape (mounted loading), L2c shape (late first mount of the region at 40 ms, button node identity),
// each twice in fresh contexts; negative controls: timers of 99 and 101 ms and a write outside React; the paused clock
// over 300 ms of real time; a context without the clock (real render clock isolation with React loaded).
//   node experiments/003-button-preflight/scripts/probe-react-commits.mjs [route-or-engine ...]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { evidenceDir, runProbe } from "./lib/engines.mjs";
import { classifyReactL2, insertedNodes } from "./lib/classify.mjs";
import { build, fixturePageUrl, rebuildHash } from "../runtime/build.mjs";

const T0 = Date.UTC(2026, 0, 1, 0, 0, 0);
const PAUSE = T0 + 10_000;
const REAL_WAIT_MS = 300;
const MAX_ROUND_TRIPS = 50;
const PINS = { react: "19.3.1", "react-dom": "19.3.1", "react-aria-components": "1.23.0", "@base-ui/react": "1.9.0", esbuild: "0.28.2" };
const LOADING = { loading: true, loadingLabel: "Saving" };

const buildInfo = await build();
const rebuilt = await rebuildHash();

// One MessageChannel round trip in the page, then the pending-work state.
const roundTrip = (page) => page.evaluate(async () => {
  await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  return window.__react.pending();
});
const times = (page) => page.evaluate(() => [Date.now(), performance.now()]);
async function flush(page) {
  const t0 = await times(page);
  const first = await page.evaluate(() => window.__react.pending());
  let stable = 0, last = null, n = 0, s = first;
  while (n < MAX_ROUND_TRIPS && stable < 2) {
    s = await roundTrip(page); n++;
    const idle = s.updates.length === 0 && s.passive === 0 && !s.open;
    stable = idle && last !== null && last === s.commits ? stable + 1 : 0;
    last = idle ? s.commits : null;
  }
  const t1 = await times(page);
  return { verified: stable >= 2, timeUnchanged: t0[0] === t1[0] && t0[1] === t1[1], roundTrips: n, commitsDuring: s.commits - first.commits, pendingBefore: first };
}

async function openClocked(browser, query) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.clock.install({ time: T0 });
  await page.goto(fixturePageUrl + query);
  await page.waitForFunction(() => typeof window.__react === "object");
  await page.clock.pauseAt(PAUSE);
  return { context, page };
}

// One scenario in a fresh context. kind: "l2b" or "l2c"; query: the fixture variant.
async function scenario(browser, kind, query = "") {
  const { context, page } = await openClocked(browser, query);
  try {
    const natives = await page.evaluate(() => window.__react.natives());
    const versions = await page.evaluate(() => window.__react.versions);
    await page.evaluate(() => window.__react.start());
    const checkpoints = [];
    const cp = async (label, f) => { const c = await page.evaluate((l) => window.__react.checkpoint(l), label); checkpoints.push({ ...c, flush: f }); return c; };
    const schedule = (props) => page.evaluate((p) => { const before = window.__react.pending(); window.__react.update(p); return { before, after: window.__react.pending() }; }, props);
    const out = { kind, query, natives, versions };
    if (kind === "l2b") {
      out.scheduledMount = await schedule(LOADING);
      await cp("origin", await flush(page));
      await new Promise((r) => setTimeout(r, REAL_WAIT_MS));
      await cp("paused-real-wait", await flush(page));
    } else {
      out.scheduledMount = await schedule({ loading: false });
      await cp("mount", await flush(page));
      await page.clock.runFor(40);
      await cp("40", await flush(page));
      await page.evaluate(() => window.__react.hold());
      out.scheduledRegion = await schedule(LOADING);
      await cp("origin", await flush(page));
    }
    await page.clock.runFor(99);
    await cp("+99", await flush(page));
    await page.clock.runFor(1);
    out.pendingAfterRunFor = await page.evaluate(() => window.__react.pending());
    await cp("+100", await flush(page));
    if (kind === "l2c") out.buttonSame = await page.evaluate(() => window.__react.sameButton());
    await page.clock.runFor(50);
    await cp("+150", await flush(page));
    out.checkpoints = checkpoints;
    out.log = await page.evaluate(() => window.__react.log());
    return out;
  } finally { await context.close(); }
}

// Real render clock isolation: no clock installed. The timing functions stay native, requestAnimationFrame runs on real
// time, and the React fixture mounts and shows its label on real time, at least 100 ms after the region's commit.
async function realClock(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  try {
    await page.goto(fixturePageUrl);
    await page.waitForFunction(() => typeof window.__react === "object");
    const natives = await page.evaluate(() => window.__react.natives());
    await page.evaluate((p) => { window.__react.start(); window.__react.update(p); }, LOADING);
    const t = Date.now();
    await page.waitForFunction(() => document.getElementById("region")?.textContent === "Saving", null, { timeout: 5000 });
    const nodeWallMs = Date.now() - t;
    const raf = await page.evaluate((span) => new Promise((done) => {
      const ts = [], start = performance.now();
      const f = (x) => { ts.push(x); if (performance.now() - start >= span) done(ts); else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }), REAL_WAIT_MS);
    const log = await page.evaluate(() => window.__react.log());
    return { natives, nodeWallMs, raf, log };
  } finally { await context.close(); }
}

// Canonical form for reproducibility: everything but the flush's real-time round-trip counts.
const canonical = (r) => JSON.stringify({ checkpoints: r.checkpoints.map(({ flush: f, ...c }) => ({ ...c, flush: { verified: f.verified, timeUnchanged: f.timeUnchanged } })),
  log: r.log, buttonSame: r.buttonSame ?? null });
const textCommit = (log) => log.commits.find((c) => c.records.some((r) => r.target === "region" && r.type === "childList" && r.added.some((a) => a.text === "Saving" || a.id === "region/#text")));
const mountCommit = (log) => log.commits.find((c) => insertedNodes(c.records).some((a) => a.id === "region"));

const NATIVES_CLOCKED = { setTimeout: false, requestAnimationFrame: false, performanceNow: false, dateNow: false, MessageChannel: true, queueMicrotask: true };
const NATIVES_REAL = { setTimeout: true, requestAnimationFrame: true, performanceNow: true, dateNow: true, MessageChannel: true, queueMicrotask: true };
const NEGATIVE = [
  { id: "timer-99", query: "?delay=99", failures: ["empty-99", "saving-100"] },
  { id: "timer-101", query: "?delay=101", failures: ["saving-100"] },
  { id: "outside-react", query: "?outside=1", failures: ["saving-100", "no-outside"] },
];

const summary = await runProbe("react-commits",
  "React 19.3.1 production build, minimal native React fixture: commit and mutation logging under the installed, paused Playwright clock, verified flushing of pending React work, the L2b and L2c 99/100 ms checkpoints, negative controls, reproducibility, and real render clock isolation with React loaded.",
  async (browser, rec) => {
    // Runtime and build (the same on every route; asserted per route so each route's evidence is self-contained).
    rec.assert("runtime.pins", "the installed runtime packages are exactly the approved pins", PINS,
      Object.fromEntries(Object.keys(PINS).map((k) => [k, buildInfo.installed[k]])));
    rec.assert("build.production", "every React, ReactDOM and scheduler module in the bundle is a production build; none is a development build", true,
      buildInfo.inputs.filter((i) => /node_modules\/(react|react-dom|scheduler)\/cjs\//.test(i)).every((i) => i.includes(".production.")) && !buildInfo.inputs.some((i) => i.includes(".development.")));
    rec.assert("build.no-candidate", "the bundle contains no candidate engine module (React Aria, Base UI: Chunk 3)", [],
      buildInfo.inputs.filter((i) => /react-aria|react-stately|@base-ui|@react-aria|@internationalized/.test(i)));
    rec.assert("build.reproducible", "a second build gives a byte-identical bundle", buildInfo.sha256, rebuilt);

    const b1 = await scenario(browser, "l2b"), b2 = await scenario(browser, "l2b");
    const c1 = await scenario(browser, "l2c"), c2 = await scenario(browser, "l2c");
    const neg = [];
    for (const n of NEGATIVE) neg.push({ ...n, run: await scenario(browser, "l2b", n.query) });
    const real = await realClock(browser);

    rec.assert("page.versions", "the page runs React and ReactDOM 19.3.1", { react: "19.3.1", reactDom: "19.3.1" }, b1.versions);
    rec.assert("clock.natives", "with the clock installed, setTimeout, requestAnimationFrame, performance.now and Date.now are replaced; MessageChannel (React's scheduler channel) and queueMicrotask stay native",
      NATIVES_CLOCKED, b1.natives);

    // Pending work is detected deterministically: in the same task as the update, it is scheduled and uncommitted.
    for (const [id, s] of [["l2b.mount", b1.scheduledMount], ["l2c.mount", c1.scheduledMount], ["l2c.region", c1.scheduledRegion]]) {
      rec.assert(`pending.${id}`, "in the task that schedules an update, the update is pending and no commit has happened for it",
        { updates: 1, commits: s.before.commits }, { updates: s.after.updates.length, commits: s.after.commits });
    }
    // The timer's state update (at 100 ms) is pending when its task and microtasks end, and is committed by the next
    // commit at the same emulated time: the flush, not runFor(), completes it.
    for (const [id, r] of [["l2b", b1], ["l2c", c1]]) {
      const u = r.log.scheduled.find((x) => x.component === "StatusRegion");
      const c = r.log.commits.find((x) => x.marks.some((m) => m.component === "StatusRegion" && m.seq === u?.seq));
      rec.assert(`pending.${id}.timer-update`, "the timer's state update is not committed within its task or its microtasks; the next commit, at the same emulated time, commits it",
        { at: r.kind === "l2b" ? 100 : 140, committedInTask: false, committedByMicrotasks: false, commitN: u ? u.commitsBefore + 1 : null, commitAt: r.kind === "l2b" ? 100 : 140 },
        { at: u?.at ?? null, committedInTask: u?.committedInTask ?? null, committedByMicrotasks: u?.committedByMicrotasks ?? null, commitN: c?.n ?? null, commitAt: c?.at ?? null });
    }
    const flushes = [b1, b2, c1, c2, ...neg.map((n) => n.run)].flatMap((r) => r.checkpoints.map((c) => [`${r.kind}${r.query}:${c.label}`, c.flush]));
    rec.assert("flush.verified", "every flush is verified (no uncommitted update, no outstanding passive effect, no open commit, commit count stable over two round trips) with the emulated time unchanged",
      [], flushes.filter(([, f]) => !(f.verified && f.timeUnchanged)).map(([k]) => k));
    rec.observe("flush.commits-during", "commits made during each flush (a commit may also land before the flush starts: real-time race between React's MessageChannel task and the next evaluation; not asserted)",
      Object.fromEntries(flushes.map(([k, f]) => [k, f.commitsDuring])));
    rec.observe("flush.after-runfor", "pending state read right after runFor(1) reaches 100 ms, before the flush (real-time race; not asserted)",
      { l2b: [b1.pendingAfterRunFor, b2.pendingAfterRunFor], l2c: [c1.pendingAfterRunFor, c2.pendingAfterRunFor] });
    rec.observe("flush.round-trips", "MessageChannel round trips per flush (real-time cost, excluded from the canonical log)",
      Object.fromEntries(flushes.map(([k, f]) => [k, f.roundTrips])));

    // Positive controls: the L2b and L2c shapes.
    for (const [id, r] of [["l2b.r1", b1], ["l2b.r2", b2], ["l2c.r1", c1], ["l2c.r2", c2]]) {
      const v = classifyReactL2(r);
      r.verdict = v;
      rec.assert(`${id}.l2`, "valid run; region inserted with role=status and empty; empty at 99 ms after its mount commit; Saving at the first observation at exactly 100 ms after the flush; no mutation outside a commit" + (r.kind === "l2c" ? "; the button keeps its node" : ""),
        { valid: true, pass: true, reasons: [], failures: [] }, { valid: v.valid, pass: v.pass, reasons: v.reasons, failures: v.failures });
      rec.assert(`${id}.clock`, "checkpoint times: Date.now() and performance.now() read the sum of runFor() advances",
        r.kind === "l2b" ? [["origin", 0, 0], ["paused-real-wait", 0, 0], ["+99", 99, 99], ["+100", 100, 100], ["+150", 150, 150]]
          : [["mount", 0, 0], ["40", 40, 40], ["origin", 40, 40], ["+99", 139, 139], ["+100", 140, 140], ["+150", 190, 190]],
        r.checkpoints.map((c) => [c.label, c.at, c.perfAt]));
      rec.assert(`${id}.settled`, "no further commit or text change from 100 to 150 ms after the region's mount", true,
        r.checkpoints.at(-1).commits === r.checkpoints.find((c) => c.label === "+100").commits && r.checkpoints.at(-1).region === "Saving");
    }
    rec.assert("l2b.paused", "negative control: 300 ms of real time with the clock paused, then a verified flush, commits nothing and the region stays empty",
      { at: 0, region: "", commits: b1.checkpoints[0].commits }, (({ at, region, commits }) => ({ at, region, commits }))(b1.checkpoints[1]));
    rec.assert("l2b.commit-log", "L2b commit log: mount commit at 0 (App, StatusRegion), text commit at 100 (StatusRegion only)",
      [[0, ["StatusRegion", "App"]], [100, ["StatusRegion"]]], b1.log.commits.map((c) => [c.at, c.marks.map((m) => m.component)]));
    rec.assert("l2c.commit-log", "L2c commit log: mount at 0 (App), region mount at 40 (StatusRegion, App), text at 140 (StatusRegion)",
      [[0, ["App"]], [40, ["StatusRegion", "App"]], [140, ["StatusRegion"]]], c1.log.commits.map((c) => [c.at, c.marks.map((m) => m.component)]));
    rec.assert("l2c.button-attribute-only", "L2c: the region's mount commit changes the button by attribute only (data-loading) and inserts the region",
      [["attributes", "sp1", "data-loading"], ["childList", "F", ["region"]]],
      mountCommit(c1.log).records.map((r) => r.type === "attributes" ? [r.type, r.target, r.attributeName] : [r.type, r.target, r.added.map((a) => a.id)]));

    // Negative controls: each is classified failing, through exactly the expected checks.
    for (const n of neg) {
      const v = classifyReactL2(n.run);
      n.run.verdict = v;
      rec.assert(`negative.${n.id}`, `negative control (${n.query}): a valid run classified failing through ${n.failures.join(", ")}`,
        { valid: true, pass: false, failures: n.failures }, { valid: v.valid, pass: v.pass, failures: v.failures });
    }

    // Reproducibility: fresh contexts give identical canonical logs.
    rec.assert("reproducible.l2b", "a second L2b run in a fresh context gives an identical canonical log", canonical(b1), canonical(b2));
    rec.assert("reproducible.l2c", "a second L2c run in a fresh context gives an identical canonical log", canonical(c1), canonical(c2));

    // Real render clock isolation with React loaded.
    rec.assert("real.natives", "without the clock, every timing function is the browser's own with React loaded", NATIVES_REAL, real.natives);
    const rm = mountCommit(real.log), rt = textCommit(real.log);
    rec.assert("real.react-on-real-time", "without the clock, React mounts the region and shows Saving at least 100 ms of real time after the region's commit, within the time Node measured",
      true, !!rm && !!rt && rt.at - rm.at >= 100 && rt.at - rm.at <= real.nodeWallMs + 1);
    rec.assert("real.raf", "without the clock, requestAnimationFrame runs on real time: at least two callbacks with strictly increasing timestamps over 300 ms", true,
      real.raf.length >= 2 && real.raf.every((t, i) => i === 0 || t > real.raf[i - 1]));
    rec.observe("real.timing", "real-clock run: text commit minus region commit (ms), Node wall time to Saving (ms), rAF callbacks in 300 ms",
      { textAfterMount: rt && rm ? rt.at - rm.at : null, nodeWallMs: real.nodeWallMs, rafCallbacks: real.raf.length });

    return [{ id: "build", ...buildInfo, rebuilt },
      ...[["l2b.r1", b1], ["l2b.r2", b2], ["l2c.r1", c1], ["l2c.r2", c2]].map(([id, r]) => ({ id, ...r })),
      ...neg.map((n) => ({ id: `negative.${n.id}`, expectedFailures: n.failures, ...n.run })),
      { id: "real-clock", ...real }];
  });

// Cross-route agreement: the canonical L2b and L2c logs are identical on every route that ran.
if (summary) {
  const ran = summary.routes.filter((r) => r.status === "PASS");
  const logs = ran.map((r) => {
    const cases = JSON.parse(readFileSync(join(evidenceDir, r.route, "react-commits.json"), "utf8")).cases;
    return [r.route, cases.filter((c) => /^l2[bc]\.r1$/.test(c.id)).map(canonical).join("\n")];
  });
  // null when fewer than two routes passed: no agreement is claimed.
  const agree = logs.length >= 2 ? logs.every(([, l]) => l === logs[0][1]) : null;
  summary.crossRoute = { routes: logs.map(([r]) => r), identicalCanonicalLogs: agree };
  if (agree === false) { summary.allPass = false; process.exitCode = 1; }
  writeFileSync(join(evidenceDir, "react-commits.summary.json"), JSON.stringify(summary, null, 2) + "\n");
  console.log(`cross-route canonical logs identical on ${logs.length} routes: ${agree}`);
}
