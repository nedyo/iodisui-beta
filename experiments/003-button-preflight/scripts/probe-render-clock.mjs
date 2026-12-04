// Task 009B.3 probe (Audit 024 §9 item 4, feasibility of T4): a real render clock. Computed styles are sampled in
// every requestAnimationFrame callback, in a separate context in which Playwright's clock is never installed, from the
// first frame after a synchronous attribute write (the T4 commit point) for at least 300 ms. A compliant colour switch
// (no transition) must be classified compliant, and each Audit 024 negative control NC1-NC5 must be classified
// non-compliant through the right component. A control context with the clock installed and paused shows why T4 needs
// the separate context: there, requestAnimationFrame is replaced and does not run on real time.
//
// Plain elements with literal colours, not the Button, its tokens, surfaces, compositing or contrast: this establishes
// the sampler and its detection, not the T4 criterion.
//   node experiments/003-button-preflight/scripts/probe-render-clock.mjs [route-or-engine ...]
import { fixtureUrl, openFixture, runProbe } from "./lib/engines.mjs";
import { classifyRenderRun } from "./lib/classify.mjs";

const SPAN_MS = 300;   // Audit 024 T4: samples for at least 300 ms after the commit point
const REPEATS = 3;     // each control runs three times, each in a fresh context
const ORIGIN = { color: "rgb(250, 250, 250)", background: "rgb(10, 80, 160)" };     // data-surface="info"
const DESTINATION = { color: "rgb(20, 20, 20)", background: "rgb(240, 200, 40)" };  // data-surface="warning"

// Injected per run (the 009B.1 fixture is unchanged). The fill carries the background; the label inherits its colour,
// so the foreground is sampled on the label element, as T4 samples it.
const BASE_CSS = `
#t4-host { padding: 8px; }
#t4-fill { padding: 8px 16px; }
#t4-host[data-surface="info"] #t4-fill { color: ${ORIGIN.color}; background-color: ${ORIGIN.background}; }
#t4-host[data-surface="warning"] #t4-fill { color: ${DESTINATION.color}; background-color: ${DESTINATION.background}; }
`;
// The positive control and the Audit 024 §6 negative controls, each added on its own to the element carrying the
// properties. off: the components a non-compliant run must show off the destination.
const BOTH = { color: true, background: true };
const CONTROLS = [
  { id: "compliant", rule: null, compliant: true },
  { id: "nc1-combined", rule: "transition: color 120ms, background-color 120ms, border-color 120ms", compliant: false, off: BOTH },
  { id: "nc2-all", rule: "transition: all 120ms", compliant: false, off: BOTH },
  { id: "nc3-color", rule: "transition: color 120ms", compliant: false, off: { color: true, background: false } },
  { id: "nc4-background-longhand", rule: "transition: background-color 120ms", compliant: false, off: { color: false, background: true } },
  { id: "nc4-background-shorthand", rule: "transition: background 120ms", compliant: false, off: { color: false, background: true } },
  { id: "nc5-delay", rule: "transition: color 0s 120ms, background-color 0s 120ms", compliant: false, off: BOTH, oldPairIntactFirst: true },
];

async function prepare(page, rule) {
  await page.addStyleTag({ content: BASE_CSS + (rule ? `#t4-host #t4-fill { ${rule}; }\n` : "") });
  await page.evaluate(() => {
    const host = document.createElement("div"); host.id = "t4-host"; host.dataset.surface = "info";
    const fill = document.createElement("div"); fill.id = "t4-fill";
    const label = document.createElement("span"); label.id = "t4-label"; label.textContent = "Save changes";
    fill.append(label); host.append(fill); document.querySelector("main").append(host);
  });
}

// In-page sampler. Two frames let the origin pair render; the origin is read, the commit point is the synchronous
// attribute write, and each requestAnimationFrame callback from the next frame on records its frame timestamp, the
// performance.now() of the sample and the computed pair, until the samples span spanMs.
function sample(spanMs) {
  const host = document.getElementById("t4-host");
  const fill = document.getElementById("t4-fill");
  const label = document.getElementById("t4-label");
  const read = () => ({ color: getComputedStyle(label).color, background: getComputedStyle(fill).backgroundColor });
  const rafNative = Function.prototype.toString.call(window.requestAnimationFrame).includes("[native code]");
  return new Promise((settled) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const before = read();
    const commitAt = performance.now();
    host.setAttribute("data-surface", "warning");
    const samples = [];
    const tick = (ts) => {
      const now = performance.now();
      samples.push({ frame: samples.length + 1, ts, now, ...read() });
      if (now - commitAt >= spanMs) settled({ rafNative, before, commitAt, samples });
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })));
}

async function run(browser, control, repeat) {
  const { context, page } = await openFixture(browser);   // a separate context; page.clock is never installed here
  try {
    await prepare(page, control.rule);
    const t = Date.now();
    const r = await page.evaluate(sample, SPAN_MS);
    const nodeWallMs = Date.now() - t;
    return { id: `${control.id}.r${repeat}`, control: control.id, rule: control.rule, repeat, nodeWallMs, ...r };
  } finally { await context.close(); }
}

// Control context: the clock installed and paused before any frame is requested.
const T0 = Date.UTC(2026, 0, 1, 0, 0, 0);
async function installedClock(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  try {
    await page.clock.install({ time: T0 });
    await page.goto(fixtureUrl);
    await page.clock.pauseAt(T0 + 10_000);
    const rafNative = await page.evaluate(() => {
      window.__raf = [];
      const f = (ts) => { window.__raf.push([ts, performance.now()]); requestAnimationFrame(f); };
      requestAnimationFrame(f);
      return Function.prototype.toString.call(window.requestAnimationFrame).includes("[native code]");
    });
    await new Promise((r) => setTimeout(r, SPAN_MS));
    const pausedCallbacks = await page.evaluate(() => window.__raf.length);
    await page.clock.runFor(100);
    const afterRunFor = await page.evaluate(() => window.__raf.slice());
    return { id: "clock-installed", rafNative, realWaitMs: SPAN_MS, pausedCallbacks, afterRunFor100: afterRunFor };
  } finally { await context.close(); }
}

const round = (n) => Math.round(n * 100) / 100;

await runProbe("render-clock",
  "T4 feasibility: computed colour and background sampled in every requestAnimationFrame on the real clock in a context without the Playwright clock, from the first frame after a synchronous attribute write for at least 300 ms; a compliant switch and NC1-NC5; a control context with the clock installed.",
  async (browser, rec) => {
    const runs = [];
    for (const control of CONTROLS) for (let k = 1; k <= REPEATS; k++) runs.push({ control, r: await run(browser, control, k) });
    const clock = await installedClock(browser);

    rec.assert("real.raf-native", "in every sampling context requestAnimationFrame is the browser's own (no clock installed)",
      [], runs.filter(({ r }) => r.rafNative !== true).map(({ r }) => r.id));
    rec.assert("real.wall-time", "every run's sample span lies within the real time Node measured around it (no clock ran ahead of real time)",
      [], runs.filter(({ r }) => !(r.samples.at(-1).now - r.commitAt <= r.nodeWallMs + 1)).map(({ r }) => r.id));
    rec.assert("clock-control.replaced", "control: with the clock installed and paused, requestAnimationFrame is replaced and no callback runs in 300 ms of real time; runFor(100) runs them",
      { rafNative: false, pausedCallbacks: 0, runsAfterRunFor: true },
      { rafNative: clock.rafNative, pausedCallbacks: clock.pausedCallbacks, runsAfterRunFor: clock.afterRunFor100.length > 0 });
    rec.observe("clock-control.timestamps", "[rAF timestamp, performance.now()] of the callbacks run by runFor(100), in emulated ms", clock.afterRunFor100.map(([a, b]) => [round(a), round(b)]));

    for (const { control, r } of runs) {
      const v = classifyRenderRun(r, ORIGIN, DESTINATION, SPAN_MS);
      r.verdict = v;
      rec.assert(`${r.id}.valid`, "the run is valid evidence: every colour reading non-blank, origin rendered before the commit, at least two samples, all after the commit, strictly increasing frame timestamps, non-decreasing sample times, a span of at least 300 ms, a first sample within 100 ms",
        [], v.reasons);
      if (control.compliant) {
        rec.assert(`${r.id}.detected`, "positive control: with no transition, the first sample and every later one equal the destination pair",
          { compliant: true, firstIsDestination: true }, { compliant: v.compliant, firstIsDestination: v.firstIsDestination });
      } else {
        rec.assert(`${r.id}.detected`, `negative control (${control.rule}): on a valid run, classified non-compliant through the expected components, and settled on the destination within the span`,
          { valid: true, compliant: false, offComponents: control.off, settled: true }, { valid: v.valid, compliant: v.compliant, offComponents: v.offComponents, settled: v.settled });
        if (control.oldPairIntactFirst) rec.assert(`${r.id}.old-pair-first`, "NC5: the old pair is still intact in the first sample", true, v.oldPairIntactFirst);
      }
      const intervals = r.samples.slice(1).map((s, i) => round(s.ts - r.samples[i].ts));
      rec.observe(`${r.id}.cadence`, "frames, first-sample latency after the commit (performance.now()), first frame timestamp minus the commit time, frame intervals (ms), off-destination samples",
        { frames: r.samples.length, firstLatency: round(r.samples[0].now - r.commitAt), firstTsMinusCommit: round(r.samples[0].ts - r.commitAt),
          spanMs: round(r.samples.at(-1).now - r.commitAt), intervals, oldPairIntactFirst: v.oldPairIntactFirst, firstOffIndex: v.firstOffIndex, lastOffIndex: v.lastOffIndex });
    }
    return [...runs.map(({ r }) => r), clock];
  });
