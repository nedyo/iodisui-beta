// Task 009B.3 probe (Audit 024 §9 item 5, feasibility of N1): accessible-name sampling of the native SP1-shaped #sp1
// on every route, before and after a controlled name change, with an incorrect-name negative control.
//
// Evidence layers, kept apart in every sample:
//   computed   Playwright's own accessible-name computation over the DOM (locator.ariaSnapshotJSON(), and the role
//              and name matcher getByRole). It runs in Playwright's injected script on every engine; it is not the
//              browser's accessibility tree.
//   browser-tree  Chromium's internal accessibility tree, through CDP Accessibility.getPartialAXTree: Chromium only. It
//              is not platform accessibility API exposure (UIA, IAccessible2, AX), which is not observed. Playwright
//              1.65.1 offers no equivalent for Firefox or WebKit (page.accessibility is gone), so that capability is
//              UNSUPPORTED there.
//   Neither layer is assistive-technology delivery: no screen reader or platform accessibility API is queried, and
//   what a screen reader announces is not observed.
// Each sample is a round trip, not a per-frame reading. It starts with a requestAnimationFrame callback count, times
// only the ariaSnapshotJSON() read and, on Chromium, the CDP read (sampleMs), and ends with a second callback count.
// The role and name matcher and Element.computedName are read afterwards, outside the timed and counted window.
// Callback counts are not rendered-frame counts.
//   node experiments/003-button-preflight/scripts/probe-accessible-name.mjs [route-or-engine ...]
import { openFixture, playwrightVersion, runProbe } from "./lib/engines.mjs";
import { nameVerdict } from "./lib/classify.mjs";

const ORIGINAL = "Save changes";
const CHANGED = "Save draft";
const WRONG = ["Save change", "Cancel", "Save changes now"];   // incorrect names for #sp1: a prefix, #sp2's name, a superset
const LAYER = {
  computed: "Playwright accessible-name computation over the DOM (injected script); not the browser accessibility tree; not assistive-technology delivery",
  "browser-tree": "browser accessibility tree (Chromium, CDP Accessibility.getPartialAXTree); not assistive-technology delivery",
};

// A real-frame counter, so each sample records how many frames passed between the change and the sample.
const startFrames = (page) => page.evaluate(() => {
  window.__frames = 0;
  const f = () => { window.__frames++; requestAnimationFrame(f); };
  requestAnimationFrame(f);
});
const frames = (page) => page.evaluate(() => window.__frames);

async function computedName(page) {
  try {
    const nodes = await page.locator("#sp1").ariaSnapshotJSON();
    const n = Array.isArray(nodes) ? nodes[0] : nodes;
    return { source: "ariaSnapshotJSON", layer: "computed", role: n?.role ?? null, name: typeof n?.name === "string" ? n.name : null };
  } catch (e) { return { source: "ariaSnapshotJSON", layer: "computed", name: null, error: String(e.message).split("\n")[0] }; }
}
async function browserTreeName(cdp) {
  try {
    const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#sp1" });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    const n = nodes[0];
    return { source: "Accessibility.getPartialAXTree", layer: "browser-tree", role: n?.role?.value ?? null, ignored: n?.ignored ?? null,
      name: typeof n?.name?.value === "string" ? n.name.value : null };
  } catch (e) { return { source: "Accessibility.getPartialAXTree", layer: "browser-tree", name: null, error: String(e.message).split("\n")[0] }; }
}
// The role and name matcher: the ids of the buttons whose computed name is exactly the given name.
const byName = (page, name) => page.getByRole("button", { name, exact: true }).evaluateAll((els) => els.map((e) => e.id));

async function takeSample(page, cdp, label, commit) {
  const f0 = await frames(page);
  const t0 = Date.now();
  const computed = await computedName(page);
  const tree = cdp ? await browserTreeName(cdp) : null;
  const ms = Date.now() - t0;
  const f1 = await frames(page);
  const matches = {};
  for (const n of [ORIGINAL, CHANGED, ...WRONG]) matches[n] = await byName(page, n);
  const aom = await page.evaluate(() => document.getElementById("sp1").computedName ?? null);
  return { label, computed, tree, matches, aomComputedName: aom, sampleMs: ms,
    framesSinceCommit: commit === null ? null : f0 - commit.frames, framesDuringSample: f1 - f0 };
}

// One case in a fresh context: sample, make the change synchronously in the page, sample again.
async function runCase(browser, route, id, change) {
  const { context, page } = await openFixture(browser);
  try {
    const cdp = route.engine === "chromium" ? await context.newCDPSession(page) : null;
    await startFrames(page);
    const before = await takeSample(page, cdp, "before", null);
    const commit = await page.evaluate(change);
    const after = await takeSample(page, cdp, "after", commit);
    const dom = await page.evaluate(() => ({ text: document.getElementById("sp1").textContent, html: document.getElementById("sp1").innerHTML }));
    return { id, change: change.toString(), browserTree: !!cdp, commit, samples: [before, after], dom };
  } finally { await context.close(); }
}

// The controlled name change: the label text of #sp1 is replaced, synchronously, at a recorded frame.
function renameLabel() {
  const b = document.getElementById("sp1");
  b.textContent = "Save draft";
  return { frames: window.__frames, at: performance.now() };
}
// Control: a spinner-like aria-hidden child (Audit 024 A3) is added; the name must not change.
function addHiddenSpinner() {
  const s = document.createElement("span");
  s.setAttribute("aria-hidden", "true");
  s.textContent = "Loading";
  document.getElementById("sp1").prepend(s);
  return { frames: window.__frames, at: performance.now() };
}

await runProbe("accessible-name",
  "N1 feasibility: the accessible name of #sp1 sampled before and after a controlled label change, with an aria-hidden control and incorrect-name negative controls; Playwright's computed name on every route, Chromium's accessibility tree through CDP; no assistive-technology delivery observed.",
  async (browser, rec, route) => {
    const change = await runCase(browser, route, "name-change", renameLabel);
    const repeat = await runCase(browser, route, "name-change-repeat", renameLabel);
    const hidden = await runCase(browser, route, "hidden-spinner", addHiddenSpinner);
    const cases = [change, repeat, hidden];
    const [b, a] = change.samples;

    // Before and after the controlled change, in the computed layer (every route).
    rec.assert("computed.before", "before the change, the computed name of #sp1 is the original label text, as a button",
      { verdict: "match", role: "button" }, { verdict: nameVerdict(b.computed, ORIGINAL), role: b.computed.role });
    rec.assert("computed.after", "after the label change, the computed name is the new label text", "match", nameVerdict(a.computed, CHANGED));
    rec.assert("computed.after-not-stale", "negative control: after the change, the sample no longer equals the original name", "mismatch", nameVerdict(a.computed, ORIGINAL));
    // Incorrect-name negative controls: a wrong expected name never matches, before or after.
    rec.assert("computed.wrong-names", "negative control: each incorrect name is a mismatch, before and after the change",
      WRONG.flatMap(() => ["mismatch", "mismatch"]), WRONG.flatMap((w) => [nameVerdict(b.computed, w), nameVerdict(a.computed, w)]));
    // The role and name matcher, as a second reading of the computed layer. An incorrect name never resolves to #sp1;
    // "Cancel" is #sp2's own name, so the matcher finding #sp2 by it, and only #sp2, is its positive control.
    const pick = (m) => ({ [ORIGINAL]: m[ORIGINAL], [CHANGED]: m[CHANGED], wrongToSp1: WRONG.filter((w) => m[w].includes("sp1")), Cancel: m.Cancel });
    rec.assert("matcher.names", "the role and name matcher finds #sp1 by its current name only (the original before, the new name after), never by an incorrect name, and finds #sp2 by its own name",
      { before: { [ORIGINAL]: ["sp1"], [CHANGED]: [], wrongToSp1: [], Cancel: ["sp2"] }, after: { [ORIGINAL]: [], [CHANGED]: ["sp1"], wrongToSp1: [], Cancel: ["sp2"] } },
      { before: pick(b.matches), after: pick(a.matches) });
    rec.assert("computed.hidden-spinner", "control: an aria-hidden spinner child leaves the computed name unchanged, although the button's text content changed",
      { before: "match", after: "match", textChanged: true },
      { before: nameVerdict(hidden.samples[0].computed, ORIGINAL), after: nameVerdict(hidden.samples[1].computed, ORIGINAL), textChanged: hidden.dom.text !== ORIGINAL });
    rec.assert("computed.reproducible", "a repeat in a fresh context gives the same names and matches",
      change.samples.map((s) => [s.computed.name, s.tree?.name ?? null, s.matches]), repeat.samples.map((s) => [s.computed.name, s.tree?.name ?? null, s.matches]));

    // The browser accessibility tree: Chromium only.
    if (route.engine === "chromium") {
      rec.assert("tree.before-after", "Chromium's accessibility tree names #sp1 with the original label before and the new label after the change",
        { before: "match", after: "match", afterStale: "mismatch", role: "button", ignored: false },
        { before: nameVerdict(b.tree, ORIGINAL), after: nameVerdict(a.tree, CHANGED), afterStale: nameVerdict(a.tree, ORIGINAL), role: b.tree?.role, ignored: b.tree?.ignored });
      rec.assert("tree.wrong-names", "negative control: each incorrect name is a mismatch in the accessibility tree",
        WRONG.flatMap(() => ["mismatch", "mismatch"]), WRONG.flatMap((w) => [nameVerdict(b.tree, w), nameVerdict(a.tree, w)]));
      rec.assert("tree.hidden-spinner", "control: the aria-hidden spinner child leaves the accessibility-tree name unchanged",
        ["match", "match"], hidden.samples.map((s) => nameVerdict(s.tree, ORIGINAL)));
      rec.assert("layers.agree", "the computed name and Chromium's accessibility-tree name agree at every sample",
        [], cases.flatMap((c) => c.samples.filter((s) => s.computed.name !== s.tree?.name).map((s) => `${c.id}.${s.label}`)));
    } else {
      rec.unsupported("tree.unavailable", "the browser accessibility tree", `Playwright ${playwrightVersion} exposes no accessibility tree for ${route.engine} (CDP is Chromium only; page.accessibility is not in this version); only Playwright's computed name is available`);
    }

    rec.observe("layers", "the evidence layer of each source; assistive-technology delivery is not observed by any of them",
      { computed: LAYER.computed, browserTree: route.engine === "chromium" ? LAYER["browser-tree"] : "unavailable", assistiveTechnology: "not observed" });
    rec.observe("aom.computedName", "Element.computedName (AOM), per sample: not exposed without flags", cases.flatMap((c) => c.samples.map((s) => s.aomComputedName)));
    rec.observe("timing", "per sample: [case.sample, ms to read the name(s), real frames between the change and the sample, real frames during the sample]",
      cases.flatMap((c) => c.samples.map((s) => [`${c.id}.${s.label}`, s.sampleMs, s.framesSinceCommit, s.framesDuringSample])));
    return cases;
  });
