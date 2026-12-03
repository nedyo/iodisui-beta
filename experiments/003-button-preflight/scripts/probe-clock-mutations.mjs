// Task 009B.2 probe (groundwork for Audit 024 §9 item 3, in plain JavaScript): Playwright's emulated clock advanced
// under control, MutationObserver delivery, mutation ordering and reproducible observation checkpoints. No React, no
// candidate engine, no requestAnimationFrame and no real render clock (item 4 is 009B.3).
//
// The page clock is installed before the fixture loads and paused, so no emulated time passes unless runFor() is
// called. A status-like region is mounted at emulated 0 with a 100 ms timer that writes "Saving", as the L2b shape.
// Checkpoints read the region, the delivered MutationObserver records and the emulated time; observer.takeRecords()
// at each checkpoint must find nothing undelivered.
//   node experiments/003-button-preflight/scripts/probe-clock-mutations.mjs [route-or-engine ...]
import { fixtureUrl, runProbe } from "./lib/engines.mjs";
import { EXPECTED_BATCHES, EXPECTED_CLOCK, EXPECTED_CLOCK_CANCELLED, callbackBatches, clockMatches, recordsMatchActions } from "./lib/classify.mjs";

const T0 = Date.UTC(2026, 0, 1, 0, 0, 0);
const PAUSE = T0 + 10_000;   // the clock is paused here before any timer is created; emulated 0 is measured from it
const REAL_WAIT_MS = 300;    // real time waited with the clock paused (negative control)

// In-page instrumentation, installed after the pause. window.__clk keeps the action log (each mutation the page
// makes, with the emulated time at which it made it) and the record log (each delivered MutationObserver record,
// with its callback batch and the emulated time of delivery).
function instrument() {
  const base = Date.now(), perfBase = performance.now();
  const actions = [], records = [];
  let batch = 0;
  const now = () => Date.now() - base;
  const idOf = (n) => (n && (n.id || (n.parentNode && n.parentNode.id && `${n.parentNode.id}/${n.nodeName}`) || n.nodeName)) || null;
  const describe = (r, extra) => ({ ...extra, type: r.type, target: idOf(r.target), attributeName: r.attributeName ?? null,
    oldValue: r.oldValue ?? null, added: [...r.addedNodes].map(idOf), removed: [...r.removedNodes].map(idOf) });
  const mo = new MutationObserver((list) => { batch++; const at = now(); for (const r of list) records.push(describe(r, { batch, at })); });
  mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true, attributeOldValue: true, characterDataOldValue: true });
  const act = (label, type, target, attributeName, fn) => { fn(); actions.push({ label, at: now(), type, target, attributeName: attributeName ?? null }); };
  let region = null, timer = null;
  window.__clk = {
    base, now,
    // Mount: insert the region empty after #sp1 and start the 100 ms timer. Reports what was delivered synchronously
    // and after one microtask, which is MutationObserver delivery timing.
    async mount() {
      act("mount", "childList", "F", null, () => {
        region = document.createElement("div"); region.id = "region"; region.setAttribute("role", "status");
        document.getElementById("sp1").after(region);
      });
      timer = setTimeout(() => act("saving", "childList", "region", null, () => { region.textContent = "Saving"; }), 100);
      const sync = records.length;
      await new Promise((r) => queueMicrotask(r));
      return { deliveredSync: sync, deliveredAfterMicrotask: records.length };
    },
    cancel() { clearTimeout(timer); actions.push({ label: "cancel", at: now(), type: null, target: null, attributeName: null }); },
    // Ordering scenario: three timers registered in the order A (30 ms), B (30 ms), C (10 ms); each makes several
    // mutations of different kinds in a fixed order inside its task.
    schedule() {
      setTimeout(() => {
        act("a.attr", "attributes", "region", "data-k", () => region.setAttribute("data-k", "a"));
        act("a.append", "childList", "region", null, () => { const s = document.createElement("span"); s.id = "a"; s.textContent = "A"; region.append(s); });
      }, 30);
      setTimeout(() => {
        act("b.remove", "childList", "region", null, () => document.getElementById("a").remove());
        act("b.attr", "attributes", "region", "data-k", () => region.setAttribute("data-k", "b"));
      }, 30);
      setTimeout(() => {
        act("c.text", "characterData", "region/#text", null, () => { region.firstChild.data = "Saving c"; });
        act("c.attr", "attributes", "region", "data-k", () => region.setAttribute("data-k", "c"));
      }, 10);
    },
    // Negative control: a mutation of a detached element is not observed.
    async detached() {
      const before = records.length;
      const d = document.createElement("div"); d.setAttribute("data-detached", "1"); d.append("x");
      await new Promise((r) => queueMicrotask(r));
      return records.length - before;
    },
    checkpoint(label) {
      const pending = mo.takeRecords();
      for (const r of pending) records.push(describe(r, { batch: "pending", at: now() }));
      return { label, at: now(), perfAt: performance.now() - perfBase, region: region ? region.textContent : null,
        regionConnected: !!region?.isConnected, undelivered: pending.length, records: records.slice(), actions: actions.slice() };
    },
  };
  return { base, perfBase };
}

// One complete scenario in a fresh context. Returns its checkpoints.
async function scenario(browser, cancelAt = null) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  try {
    await page.clock.install({ time: T0 });
    await page.goto(fixtureUrl);
    await page.clock.pauseAt(PAUSE);
    const setup = await page.evaluate(instrument);
    const cps = [];
    const cp = async (label) => { const c = await page.evaluate((l) => window.__clk.checkpoint(l), label); cps.push(c); return c; };
    const mount = await page.evaluate(() => window.__clk.mount());
    await cp("mount");
    await new Promise((r) => setTimeout(r, REAL_WAIT_MS));
    await cp("paused-real-wait");
    if (cancelAt !== null) {
      await page.clock.runFor(cancelAt);
      await page.evaluate(() => window.__clk.cancel());
      await cp(`cancel-${cancelAt}`);
      await page.clock.runFor(200 - cancelAt);
      await cp("200");
      return { setup: { baseIsPause: setup.base === PAUSE }, mount, checkpoints: cps };
    }
    await page.clock.runFor(99);
    await cp("99");
    await page.clock.runFor(1);
    await cp("100");
    await page.evaluate(() => window.__clk.schedule());
    await page.clock.runFor(50);
    await cp("150");
    const detached = await page.evaluate(() => window.__clk.detached());
    return { setup: { baseIsPause: setup.base === PAUSE }, mount, detached, checkpoints: cps };
  } finally { await context.close(); }
}

const textRecords = (c) => c.records.filter((r) => r.target === "region" && r.type === "childList" && r.added.includes("region/#text"));

await runProbe("clock-mutations",
  "Playwright clock installed and paused: controlled advancement, MutationObserver delivery and ordering, reproducible checkpoints, in plain JavaScript (no React, no requestAnimationFrame).",
  async (browser, rec) => {
    let first;
    try { first = await scenario(browser); } catch (e) {
      if (/clock/i.test(e.message)) { rec.unsupported("clock.install", "page.clock install, pause and runFor", String(e.message).split("\n")[0]); return [{ id: "clock", error: String(e.message).split("\n")[0] }]; }
      throw e;
    }
    const second = await scenario(browser);
    const cancelled = await scenario(browser, 50);
    const at = Object.fromEntries(first.checkpoints.map((c) => [c.label, c]));

    rec.assert("setup.paused-base", "after pauseAt, the page's Date.now() is exactly the pause time", true, first.setup.baseIsPause);
    rec.assert("delivery.microtask", "MutationObserver delivery is asynchronous: nothing at the mutation, the record after one microtask",
      { deliveredSync: 0, deliveredAfterMicrotask: 1 }, first.mount);
    rec.assert("checkpoints.no-undelivered", "takeRecords() finds no undelivered record at any checkpoint",
      [], first.checkpoints.filter((c) => c.undelivered !== 0).map((c) => c.label));

    // Controlled advancement and the 100 ms boundary.
    rec.assert("clock.times", "emulated time at each checkpoint equals the sum of runFor() advances, and real waiting adds nothing",
      { mount: 0, "paused-real-wait": 0, 99: 99, 100: 100, 150: 150 }, Object.fromEntries(first.checkpoints.map((c) => [c.label, c.at])));
    // 009B.2 correction: performance.now() advancement is asserted, not observed.
    rec.assert("clock.performance-now", "performance.now() advances with the emulated clock: at each checkpoint it equals Date.now(), the sum of runFor() advances",
      { scenario: true, cancelled: true },
      { scenario: clockMatches(first.checkpoints, EXPECTED_CLOCK), cancelled: clockMatches(cancelled.checkpoints, EXPECTED_CLOCK_CANCELLED) });
    rec.observe("clock.performance-now.values", "[checkpoint, Date.now(), performance.now()] in emulated ms, per scenario",
      { scenario: first.checkpoints.map((c) => [c.label, c.at, c.perfAt]), cancelled: cancelled.checkpoints.map((c) => [c.label, c.at, c.perfAt]) });
    rec.assert("paused.no-fire", "negative control: 300 ms of real time with the clock paused fires nothing; the region stays empty",
      { region: "", text: 0 }, { region: at["paused-real-wait"].region, text: textRecords(at["paused-real-wait"]).length });
    rec.assert("boundary.99", "negative control: at 99 ms the region is still empty and has no text record", { region: "", text: 0 },
      { region: at["99"].region, text: textRecords(at["99"]).length });
    rec.assert("boundary.100", "at exactly 100 ms, at the first observation and with no further advance, the region holds Saving and its record was delivered at 100",
      { region: "Saving", text: 1, deliveredAt: 100, actionAt: 100 },
      { region: at["100"].region, text: textRecords(at["100"]).length, deliveredAt: textRecords(at["100"])[0]?.at ?? null,
        actionAt: at["100"].actions.find((a) => a.label === "saving")?.at ?? null });

    // Ordering: timers by due time, then registration order; records in the order the mutations were made.
    const c150 = at["150"];
    rec.assert("order.actions", "timers fire by due time, equal due times in registration order: C at 110, then A and B at 130",
      [["mount", 0], ["saving", 100], ["c.text", 110], ["c.attr", 110], ["a.attr", 130], ["a.append", 130], ["b.remove", 130], ["b.attr", 130]],
      c150.actions.map((a) => [a.label, a.at]));
    rec.assert("order.records", "the delivered records match the mutations one to one, in the same order", true,
      recordsMatchActions(c150.records, c150.actions));
    rec.assert("order.delivered-with-task", "every record is delivered at the emulated time of the task that made it", [],
      c150.records.map((r, i) => [r.at, c150.actions[i]?.at]).filter(([d, a]) => d !== a));
    // 009B.2 correction: the callback batch boundaries are asserted: one callback per task, A and B separately at 130.
    rec.assert("order.batches", "MutationObserver callback batches, [emulated time, mutations]: one callback per timer task, A and B in separate callbacks at 130 ms",
      EXPECTED_BATCHES, callbackBatches(c150.records, c150.actions));
    rec.assert("detached.not-observed", "negative control: a mutation of a detached element produces no record", 0, first.detached);

    // Early end (L2d shape): the timer is cleared at 50 ms; nothing is written through 200 ms.
    const ca = Object.fromEntries(cancelled.checkpoints.map((c) => [c.label, c]));
    rec.assert("cancelled.no-text", "negative control: the timer cleared at 50 ms never writes; the region is empty at 50 and at 200 ms",
      { at50: 50, region50: "", at200: 200, region200: "", text: 0 },
      { at50: ca["cancel-50"].at, region50: ca["cancel-50"].region, at200: ca["200"].at, region200: ca["200"].region, text: textRecords(ca["200"]).length });

    // Reproducibility: a second scenario in a fresh context gives identical checkpoints.
    rec.assert("reproducible", "a second run in a fresh context gives identical checkpoints, records and actions",
      first.checkpoints, second.checkpoints);
    return [{ id: "scenario", ...first }, { id: "scenario-repeat", ...second }, { id: "cancelled-at-50", ...cancelled }];
  });
