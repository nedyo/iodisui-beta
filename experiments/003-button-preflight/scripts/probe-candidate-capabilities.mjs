// Task 009B.4 Chunk 3 probe: the actual Button behavior capabilities of React Aria Components 1.23.0 ("rac") and Base
// UI 1.9.0 ("base"), with native HTML within React 19.3.1 ("native") as the control, each rendered with its own
// documented built-in props only (runtime/src/candidate-*.jsx) in the shared measuring harness. Builds one bundle per
// candidate first and asserts its inputs. No adapter glue, no wrapper, no component CSS, no Audit 024 criterion run.
//
// Configurations, named after the Audit 024 §4.3 row each approximates with built-in props only:
//   native  C0 {}, C3 { disabled }                       (no built-in focusable-disabled or loading)
//   rac     C0 {}, C3 { isDisabled }, C1 { isPending }, C4 { isDisabled, isPending }   (no built-in focusable-disabled)
//   base    C0 {}, C3 { disabled }, C5 { disabled, focusableWhenDisabled }, C7 { focusableWhenDisabled }   (no loading)
// Per configuration, each in a fresh context: Tab and Shift+Tab; mouse click and touch tap at hit-tested coordinates;
// Enter and Space on the button (key down and key up as separate steps) when Tab reaches it; Enter in #field (implicit
// submission). In the natively disabled rows (C3, C4), a mouse click and a touch tap on the native reference #ref with
// the row's mirrored attributes, the oracle for AD3's pointerdown and mousedown (Audit 024 AD3 table; Codex review of
// Chunk 3). The type-omitted #plain: click, Enter, Space. AD1: the probe attributes and the ref. AD5: focus and
// pseudo-class states at each step of one sequence, candidate against the native reference with the row's mirrored
// disabled and aria-disabled attributes only.
// AD6 and AD7: state changes, focused and not, with the announcement-source inventory, the node handle and Playwright's
// computed accessible name.
//
// Assertions cover the validity of the evidence (build, static no-glue check, attempt proofs, page errors), the native
// control's native behavior, the candidates' source-predicted attributes and blocking, and reproducibility over two
// complete runs. A candidate's departure from Audit 024 is not a probe failure: it is classified (classifyCandidateRow,
// compareToReference) and reported in the capability matrix, which is compared across routes.
//
// Audit 029 §6: no React commit mark is used; an announcement source is reported as present in the document, not
// attributed to the code that made it. Accessible names are Playwright's DOM computation only, read per round trip.
//   node experiments/003-button-preflight/scripts/probe-candidate-capabilities.mjs [route-or-engine ...]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { evidenceDir, fd, runProbe } from "./lib/engines.mjs";
import { candidateMeasurement, classifyCandidateRow, compareToReference } from "./lib/classify.mjs";
import { CANDIDATES, buildCandidates, candidatePageUrl, runtimeDir } from "../runtime/build.mjs";

const PINS = { react: "19.3.1", "react-dom": "19.3.1", "react-aria-components": "1.23.0", "@base-ui/react": "1.9.0", esbuild: "0.28.2" };
const CONFIGS = {
  native: [["C0", {}], ["C3", { disabled: true }]],
  rac: [["C0", {}], ["C3", { disabled: true }], ["C1", { pending: true }], ["C4", { disabled: true, pending: true }]],
  base: [["C0", {}], ["C3", { disabled: true }], ["C5", { disabled: true, focusableWhenDisabled: true }], ["C7", { focusableWhenDisabled: true }]],
};
const PACKAGE = { rac: /node_modules\/(react-aria-components|react-aria|react-stately|@react-aria|@react-stately|@react-types|@internationalized)\//, base: /node_modules\/@base-ui\// };
const INPUTS = ["click", "tap", "enter", "space", "implicit"];
const KEY = { enter: "Enter", space: " " };
const NEUTRAL = { x: 6, y: 6 };
const WAIT_MS = 400; // real time after a state change: React Aria's announcer adds its message 100 ms after it is created

// State changes per candidate (AD6, AD7). focus: the button is focused by Tab first. ad1: the AD1 attributes (aria-label).
const TOGGLES = {
  native: [{ id: "C0-C3.focused", from: {}, to: { disabled: true }, focus: true }],
  rac: [
    { id: "C0-C1.focused", from: {}, to: { pending: true }, focus: true },
    { id: "C0-C1.unfocused", from: {}, to: { pending: true }, focus: false },
    { id: "C0-C1.focused.aria-label", from: {}, to: { pending: true }, focus: true, ad1: true },
    { id: "C0-C3.focused", from: {}, to: { disabled: true }, focus: true },
    { id: "C3-C4", from: { disabled: true }, to: { disabled: true, pending: true }, focus: false },
  ],
  base: [
    { id: "C0-C5.focused", from: {}, to: { disabled: true, focusableWhenDisabled: true }, focus: true },
    { id: "C0-C3.focused", from: {}, to: { disabled: true }, focus: true },
  ],
};
// AD5 sequences run in the configurations Tab can reach.
const SEQUENCES = { native: ["C0"], rac: ["C0", "C1"], base: ["C0", "C5", "C7"] };

// ---- Build and static check (once, before any browser) ----
const buildInfo = await buildCandidates();
const SOURCES = ["capability-harness.jsx", "candidate-native.jsx", "candidate-rac.jsx", "candidate-base.jsx"];
// "aria-" and "data-" not preceded by a word character or a hyphen, so a package name such as react-aria-components
// is not a match.
const FORBIDDEN = /preventDefault|stopPropagation|stopImmediatePropagation|(?<![\w-])aria-|aria[A-Z]|(?<![\w-])data-|\brole\b|tabindex|tabIndex|announce/;
function staticCheck() {
  const forbidden = [], allowed = [];
  for (const f of SOURCES) {
    readFileSync(join(runtimeDir, "src", f), "utf8").split("\n").forEach((line, i) => {
      if (/^\s*\/\//.test(line)) return; // comment line
      const allow = line.match(/\/\/ cap:allow (.*)$/);
      const code = line.replace(/\/\/ cap:allow .*$/, "");
      if (!FORBIDDEN.test(code)) return;
      (allow ? allowed : forbidden).push({ file: f, line: i + 1, ...(allow ? { reason: allow[1] } : {}), code: code.trim().slice(0, 160) });
    });
  }
  return { forbidden, allowed };
}
const statics = staticCheck();

// ---- Page helpers ----
async function open(browser, candidate, config, { touch = false, ad1 = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...(touch ? { hasTouch: true } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message).split("\n")[0]));
  await page.goto(`${candidatePageUrl}?c=${candidate}`);
  await page.waitForFunction(() => typeof window.__cap === "object");
  const mounted = await page.evaluate(([c, o]) => window.__cap.mount(c, o), [config, { ad1 }]);
  return { context, page, mounted, errors };
}
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20)))));
const cap = (page, fn, arg) => page.evaluate(([f, a]) => window.__cap[f](a), [fn, arg]);
const realWait = (ms) => new Promise((r) => setTimeout(r, ms));

async function focusByTab(page, target, max = 8) {
  const stops = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const a = await cap(page, "active");
    stops.push(a);
    if (a === target) break;
  }
  return { method: "Tab", stops, active: stops.at(-1) ?? null, proof: stops.at(-1) === target };
}

async function computedName(page, id) {
  try {
    const nodes = await page.locator(`#${id}`).ariaSnapshotJSON();
    const n = Array.isArray(nodes) ? nodes[0] : nodes;
    return { layer: "computed", role: n?.role ?? null, name: typeof n?.name === "string" ? n.name : null };
  } catch (e) { return { layer: "computed", name: null, error: String(e.message).split("\n")[0] }; }
}

// One input's result, from the harness log after the step (and after key down, for the key inputs).
function summarize(l, target, down = null) {
  const on = (h) => l.handlers.filter((x) => x.target === target && x.handler === h).length;
  return {
    onClick: on("onClick"), onPress: on("onPress"),
    guarded: { onMouseDown: on("onMouseDown"), onPointerDown: on("onPointerDown"), onKeyDown: on("onKeyDown"), onKeyUp: on("onKeyUp") },
    passThrough: { onFocus: on("onFocus"), onBlur: on("onBlur"), onPointerEnter: on("onPointerEnter") },
    nativeClicks: target === "cand" ? l.nativeClicks : null,
    clicks: l.events.filter((e) => e.type === "click" && e.target === target).map((e) => ({ defaultPrevented: e.defaultPrevented, trusted: e.trusted })),
    submits: l.submits.map((s) => ({ form: s.form, submitter: s.submitter, intent: fd.has(s.withSubmitter, "intent", "save"),
      note: fd.has(s.withSubmitter, "note", "x"), intentWithoutSubmitter: fd.hasKey(s.withoutSubmitter, "intent"), submitterError: s.submitterError })),
    clicksAfterDown: down ? down.events.filter((e) => e.type === "click" && e.target === target).length : null,
    submitsAfterDown: down ? down.submits.length : null,
    onClickAfterDown: down ? down.handlers.filter((x) => x.target === target && x.handler === "onClick").length : null,
    // Delivered events in order: [type, target, final defaultPrevented, pointerType or key, isTrusted].
    trace: l.events.filter((e) => e.type !== "focus" && e.type !== "blur").map((e) => [e.type, e.target, e.defaultPrevented, e.pointerType || e.key || null, e.trusted]),
    handlerOrder: l.handlers.filter((x) => x.target === target).map((x) => x.handler),
  };
}

async function inputCase(browser, candidate, config, input, target = "cand") {
  const touch = input === "tap";
  const { context, page, errors } = await open(browser, candidate, config, { touch });
  try {
    // The native reference takes the row's rendered disabled and aria-disabled before the input (AD3, natively disabled rows).
    if (target === "ref") await cap(page, "mirrorRef");
    if (input === "click" || input === "tap") {
      if (!touch) await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
      const c = await cap(page, "centre", target);
      const attempt = { kind: "hit-test", x: c.x, y: c.y, hit: c.hit, proof: c.within };
      if (!attempt.proof) return { input, target, attempted: true, proof: false, attempt, errors };
      await cap(page, "reset");
      if (touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
      await settle(page);
      return { input, target, attempted: true, proof: true, attempt, ...summarize(await cap(page, "log"), target), errors };
    }
    if (input === "implicit") {
      await page.focus("#field");
      const a = await cap(page, "active");
      const attempt = { kind: "focus", active: a, proof: a === "field" };
      if (!attempt.proof) return { input, target, attempted: true, proof: false, attempt, errors };
      await cap(page, "reset");
      await page.keyboard.down("Enter");
      await settle(page);
      const down = await cap(page, "log");
      await page.keyboard.up("Enter");
      await settle(page);
      return { input, target, attempted: true, proof: true, attempt, ...summarize(await cap(page, "log"), target, down), errors };
    }
    // Enter or Space on the button: attempted only when Tab reaches it (Audit 024 AD3: otherwise not applicable).
    const f = await focusByTab(page, target);
    if (!f.proof) return { input, target, attempted: false, attempt: f, reason: "Tab does not reach the button", errors };
    await cap(page, "reset");
    await page.keyboard.down(KEY[input]);
    await settle(page);
    const down = await cap(page, "log");
    await page.keyboard.up(KEY[input]);
    await settle(page);
    return { input, target, attempted: true, proof: true, attempt: f, ...summarize(await cap(page, "log"), target, down), errors };
  } finally { await context.close(); }
}

async function tabCase(browser, candidate, config) {
  const { context, page, errors } = await open(browser, candidate, config);
  try {
    const forward = await focusByTab(page, "cand", 6);
    await page.focus("#after");
    const reverse = [];
    for (let i = 0; i < 3; i++) { await page.keyboard.press("Shift+Tab"); reverse.push(await cap(page, "active")); }
    return { forward: forward.stops, reverse, reached: { forward: forward.proof, reverse: reverse.includes("cand") }, errors };
  } finally { await context.close(); }
}

async function ad1Case(browser, candidate) {
  const { context, page, mounted, errors } = await open(browser, candidate, {}, { ad1: true });
  try { return { snapshot: mounted, forwarded: await cap(page, "forwarded"), sources: await cap(page, "sources"), errors }; } finally { await context.close(); }
}

// AD5: the same sequence on #cand and, in a fresh context, on #ref (native, no handlers, attributes mirrored from #cand).
async function sequence(browser, candidate, config, target) {
  const { context, page, errors } = await open(browser, candidate, config);
  try {
    const refAttrs = await cap(page, "mirrorRef");
    const steps = [];
    const snap = async (label) => {
      const m = await cap(page, "matches", target);
      steps.push([label, { ...m, active: m.active === target ? "target" : m.active }]);
    };
    const t1 = await focusByTab(page, target);
    await snap("tab");
    const c = await cap(page, "centre", target);
    await page.mouse.move(c.x, c.y); await settle(page); await snap("hover");
    await page.mouse.down(); await settle(page); await snap("mouse-down");
    await page.mouse.up(); await settle(page); await snap("mouse-up");
    await page.mouse.move(NEUTRAL.x, NEUTRAL.y); await settle(page); await snap("mouse-away");
    // Pointer press from another focused element: whether the press moves focus (no fixed outcome; compared only).
    await page.focus("#field");
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await settle(page); await snap("press-from-field");
    await page.mouse.up(); await page.mouse.move(NEUTRAL.x, NEUTRAL.y); await settle(page); await snap("release-from-field");
    await page.focus("#field");
    const t2 = await focusByTab(page, target);
    await snap("tab-again");
    await page.keyboard.down(" "); await settle(page); await snap("space-down");
    await page.keyboard.up(" "); await settle(page); await snap("space-up");
    await page.evaluate((id) => { document.activeElement?.blur(); document.getElementById(id).focus(); }, target);
    await settle(page); await snap("script-focus-after-key");
    return { target, refAttrs, proofs: { tab: t1.proof, tabAgain: t2.proof, hit: c.within }, steps, errors };
  } finally { await context.close(); }
}

async function toggleCase(browser, candidate, t) {
  const { context, page, errors } = await open(browser, candidate, t.from, { ad1: !!t.ad1 });
  try {
    const back = Object.fromEntries(Object.keys({ ...t.from, ...t.to }).map((k) => [k, !!t.from[k]]));
    const focus = t.focus ? await focusByTab(page, "cand") : null;
    await cap(page, "hold");
    const steps = [];
    const snap = async (label) => {
      const s = await cap(page, "snapshot");
      steps.push({ label, same: await cap(page, "same"), active: await cap(page, "active"), attrs: s.cand.attrs, sources: await cap(page, "sources"), name: await computedName(page, "cand") });
    };
    await snap("before");
    await cap(page, "set", t.to); await realWait(WAIT_MS); await snap("changed");
    await cap(page, "set", back); await realWait(WAIT_MS); await snap("restored");
    return { id: t.id, focusProof: focus ? focus.proof : null, steps, inventory: await cap(page, "inventory"), errors };
  } finally { await context.close(); }
}

// ---- One complete run on a route ----
async function runAll(browser) {
  const out = { candidates: {} };
  for (const candidate of CANDIDATES) {
    const c = { versions: null, ad1: await ad1Case(browser, candidate), configs: {}, plain: {}, sequences: {}, toggles: [] };
    {
      const { context, page } = await open(browser, candidate, {});
      c.versions = await page.evaluate(() => ({ ...window.__cap.versions, candidate: window.__cap.candidate, supports: window.__cap.supports }));
      await context.close();
    }
    for (const [row, config] of CONFIGS[candidate]) {
      const { context, page, mounted } = await open(browser, candidate, config);
      await context.close();
      void page;
      const r = { config, attrs: mounted.cand.attrs, type: mounted.cand.type, tab: await tabCase(browser, candidate, config), inputs: {} };
      for (const input of INPUTS) r.inputs[input] = await inputCase(browser, candidate, config, input);
      if (config.disabled) r.reference = { click: await inputCase(browser, candidate, config, "click", "ref"), tap: await inputCase(browser, candidate, config, "tap", "ref") };
      c.configs[row] = r;
    }
    for (const input of ["click", "enter", "space"]) c.plain[input] = await inputCase(browser, candidate, {}, input, "plain");
    for (const row of SEQUENCES[candidate]) {
      const config = CONFIGS[candidate].find(([r]) => r === row)[1];
      c.sequences[row] = { cand: await sequence(browser, candidate, config, "cand"), ref: await sequence(browser, candidate, config, "ref") };
    }
    for (const t of TOGGLES[candidate]) c.toggles.push(await toggleCase(browser, candidate, t));
    out.candidates[candidate] = c;
  }
  return out;
}

// ---- Classification: the capability matrix of one run ----
const measured = candidateMeasurement;
const AD1_EXPECTED = { id: ["cand"], class: ["cand"], ariaLabel: ["cand"], testid: ["cand"], probe: ["cand"], name: ["cand"], value: ["cand"] };
function matrix(run) {
  const m = {};
  for (const [candidate, c] of Object.entries(run.candidates)) {
    const s = c.ad1.snapshot;
    const rows = Object.fromEntries(Object.entries(c.configs).map(([row, r]) => [row, classifyCandidateRow(measured(row, r))]));
    const ad5 = Object.fromEntries(Object.entries(c.sequences).map(([row, q]) => {
      const proofs = [q.cand.proofs, q.ref.proofs].every((p) => p.tab && p.tabAgain && p.hit);
      return [row, { valid: proofs, diffs: compareToReference(q.cand.steps, q.ref.steps) }];
    }));
    const sourcesSeen = c.toggles.flatMap((t) => t.steps.flatMap((x) => x.sources)).concat(c.ad1.sources);
    m[candidate] = {
      AD1: { root: s.cand.tag, buttonsInForm: s.buttonsInF, refIsButton: s.refIsButton, refIsRoot: s.refIsCand,
        forwardedOnRootOnly: JSON.stringify(c.ad1.forwarded) === JSON.stringify(AD1_EXPECTED), childElements: s.cand.childElements.length,
        extraRootAttributes: Object.keys(s.cand.attrs).filter((k) => !["id", "type", "name", "value", "class", "aria-label", "data-testid", "data-probe"].includes(k)).sort() },
      N2: { plainType: c.ad1.snapshot.plain.type },
      F1: Object.fromEntries(Object.entries(c.plain).map(([k, i]) => [k, i.attempted ? { proof: i.proof, submits: i.submits?.length ?? null, onClick: i.onClick ?? null } : { attempted: false }])),
      rows: Object.fromEntries(Object.entries(rows).map(([row, v]) => [row, v.valid ? Object.fromEntries(Object.entries(v.criteria).map(([k, x]) => [k, x.status === "departs"
        ? `departs: ${x.failures.map((f) => (x.details?.[f] ? `${f} (${x.details[f].join("; ")})` : f)).join(", ")}` : x.status])) : { invalid: v.reasons }])),
      AD5: Object.fromEntries(Object.entries(ad5).map(([row, v]) => [row, v.valid ? (v.diffs.length ? v.diffs.map((d) => `${d.step}.${d.field}: ${d.candidate} (reference ${d.reference})`) : "identical") : "invalid"])),
      AD6: { sourcesObserved: sourcesSeen.length, inventoryEntries: c.toggles.reduce((n, t) => n + t.inventory.length, 0),
        byToggle: Object.fromEntries(c.toggles.map((t) => [t.id, t.inventory.filter((e) => e.kind === "inserted").map((e) => `${e.source.role ?? e.source.tag}${e.source.ariaLive ? `/${e.source.ariaLive}` : ""}`)])) },
      AD7: Object.fromEntries(c.toggles.map((t) => [t.id, t.steps.every((x) => x.same)])),
      focusAcrossToggle: Object.fromEntries(c.toggles.filter((t) => t.focusProof !== null).map((t) => [t.id, t.steps.map((x) => x.active)])),
    };
  }
  return m;
}

// Canonical form for reproducibility: the run without hit-test coordinates and inventory timestamps, and with React
// Aria's per-page random id prefix (react-aria<random>-) normalized.
const canonical = (run) => JSON.stringify(run, (k, v) => (k === "x" || k === "y" || k === "at" ? undefined : typeof v === "string" ? v.replace(/react-aria\d+-/g, "react-aria<n>-") : v));

// ---- Probe ----
const summary = await runProbe("candidate-capabilities",
  "Button capabilities of React Aria Components 1.23.0 and Base UI 1.9.0, with native HTML within React 19.3.1 as the control, from built-in props only: root, ref and attribute forwarding; default type and form submission; disabled and focusable-disabled behavior; keyboard, pointer and touch activation; focus and pseudo-class states against the native reference; pending behavior and announcement sources; node identity. Two complete runs per route.",
  async (browser, rec) => {
    // Build and static check (the same on every route; asserted per route so each route's evidence is self-contained).
    rec.assert("runtime.pins", "the installed runtime packages are exactly the approved pins", PINS,
      Object.fromEntries(Object.keys(PINS).map((k) => [k, buildInfo.installed[k]])));
    for (const id of CANDIDATES) {
      const b = buildInfo.bundles[id];
      rec.assert(`build.${id}.production`, `${id} bundle: every React, ReactDOM and scheduler module is a production build`, true,
        b.inputs.filter((i) => /node_modules\/(react|react-dom|scheduler)\/cjs\//.test(i)).length > 0
          && b.inputs.filter((i) => /node_modules\/(react|react-dom|scheduler)\/cjs\//.test(i)).every((i) => i.includes(".production.")) && !b.inputs.some((i) => i.includes(".development.")));
      rec.assert(`build.${id}.candidate-only`, `${id} bundle: contains exactly its own candidate (none for the native control)`,
        { rac: id === "rac", base: id === "base" }, { rac: b.inputs.some((i) => PACKAGE.rac.test(i)), base: b.inputs.some((i) => PACKAGE.base.test(i)) });
      rec.assert(`build.${id}.reproducible`, `${id} bundle: a second build is byte-identical`, b.sha256, b.rebuilt);
    }
    rec.assert("static.no-glue", "the shared fixture code adds no blocking, event cancellation, propagation stop, ARIA or data state, tab order or announcement outside the marked read-only and reference lines", [], statics.forbidden);
    rec.assert("static.allowed", "the marked lines are exactly the submit canceller, the read-only inventory, snapshot and AD1 lookups, the AD1 attributes and the reference mirror", 11, statics.allowed.length);
    rec.observe("static.allowed-lines", "lines exempted from the no-glue check, with their reason", statics.allowed);

    const runA = await runAll(browser);
    const runB = await runAll(browser);
    const A = runA.candidates;

    // Page validity.
    for (const id of CANDIDATES) {
      rec.assert(`page.${id}.versions`, `${id}: the page runs React and ReactDOM 19.3.1 and the ${id} bundle`, { react: "19.3.1", reactDom: "19.3.1", candidate: id },
        (({ react, reactDom, candidate }) => ({ react, reactDom, candidate }))(A[id].versions));
    }
    const errs = [runA, runB].flatMap((run) => Object.entries(run.candidates).flatMap(([id, c]) => [c.ad1.errors, ...Object.values(c.configs).flatMap((r) => [r.tab.errors, ...Object.values(r.inputs).map((i) => i.errors)]),
      ...Object.values(c.plain).map((i) => i.errors), ...Object.values(c.sequences).flatMap((q) => [q.cand.errors, q.ref.errors]), ...c.toggles.map((t) => t.errors)].flat().map((e) => `${id}: ${e}`)));
    rec.assert("page.errors", "no page error in any case of either run", [], errs);

    // Attempt proofs: every attempted input has its proof; a missing one makes the case invalid, not a pass.
    for (const [id, c] of Object.entries(A)) {
      for (const [row, r] of Object.entries(c.configs)) {
        for (const [input, i] of Object.entries(r.inputs)) if (i.attempted && !i.proof) rec.invalid(`attempt.${id}.${row}.${input}`, "the input's attempt proof holds", i.attempt);
        for (const [input, i] of Object.entries(r.reference ?? {})) if (!i.attempted || !i.proof) rec.invalid(`attempt.${id}.${row}.reference.${input}`, "the input on the native reference is attempted with its proof", i.attempt);
      }
      for (const [input, i] of Object.entries(c.plain)) if (!i.attempted || !i.proof) rec.invalid(`attempt.${id}.plain.${input}`, "the input on #plain is attempted with its proof", i.attempt);
      for (const [row, q] of Object.entries(c.sequences)) for (const s of [q.cand, q.ref]) {
        if (!(s.proofs.tab && s.proofs.tabAgain && s.proofs.hit)) rec.invalid(`attempt.${id}.${row}.sequence.${s.target}`, "Tab reaches the element twice and its centre hit-tests to it", s.proofs);
      }
      for (const t of c.toggles) if (t.focusProof === false) rec.invalid(`attempt.${id}.toggle.${t.id}`, "Tab reaches the button before the focused state change", t.focusProof);
      for (const [row, r] of Object.entries(c.configs)) {
        const v = classifyCandidateRow(measured(row, r));
        if (!v.valid) rec.invalid(`classify.${id}.${row}`, "the configuration's measurement is valid for classification", v.reasons);
      }
    }

    // Native control: native HTML within React behaves natively (the oracle for the candidates).
    const n = A.native, n0 = classifyCandidateRow(measured("C0", n.configs.C0)), n3 = classifyCandidateRow(measured("C3", n.configs.C3));
    rec.assert("native.C0", "native control C0: attributes, Tab, and every input activates once with SP1 as submitter (Enter on key down, Space on key up)",
      { AD2: "meets", K1: "meets", activation: "meets" }, { AD2: n0.criteria.AD2?.status, K1: n0.criteria.K1?.status, activation: n0.criteria.activation?.status });
    rec.assert("native.C3", "native control C3 (disabled): native disabled, skipped by Tab, no activation, no submit, no click on the button",
      { K1: "meets", activation: "meets", AD3trace: "meets", stateAttribute: true }, { K1: n3.criteria.K1?.status, activation: n3.criteria.activation?.status,
        AD3trace: n3.criteria.AD3trace?.status, stateAttribute: !(n3.criteria.AD2?.failures ?? ["x"]).includes("state-attribute") });
    rec.observe("native.C3.guarded", "native control C3: guarded handlers React invoked for each pointer input on the natively disabled button (D2 is the adapter's job; browsers differ in the pointer events they deliver)",
      Object.fromEntries(["click", "tap"].map((k) => [k, { guarded: n.configs.C3.inputs[k].guarded, trace: n.configs.C3.inputs[k].trace }])));
    rec.assert("native.F3-control", "native control C0: implicit submission's FormData(form) lacks intent, FormData(form, submitter) has intent and note",
      [{ submitter: "cand", intent: true, note: true, intentWithoutSubmitter: false }],
      n.configs.C0.inputs.implicit.submits?.map(({ submitter, intent, note, intentWithoutSubmitter }) => ({ submitter, intent, note, intentWithoutSubmitter })));
    rec.assert("native.plain", "native control: an omitted type is submit, and a click, Enter and Space on #plain each submit form G once (the native default an adapter must change, F1)",
      { type: "submit", click: 1, enter: 1, space: 1 }, { type: n.ad1.snapshot.plain.type, click: n.plain.click.submits?.length, enter: n.plain.enter.submits?.length, space: n.plain.space.submits?.length });
    rec.assert("native.AD5", "native control C0: the button's states equal the native reference's at every step", [], compareToReference(n.sequences.C0.cand.steps, n.sequences.C0.ref.steps));
    rec.assert("native.no-source", "native control: no announcement source in the document at any step", 0,
      n.toggles.flatMap((t) => t.steps.flatMap((x) => x.sources)).length + n.ad1.sources.length);

    // Source-predicted candidate capabilities (Chunk 1 source reading at the release tags; Audit 030 §2).
    for (const id of ["rac", "base"]) {
      const c = A[id];
      rec.assert(`${id}.AD1`, `${id}: the root is one native <button>; ref is that button; id, class, aria-label, data-*, type, name and value are on it and on no other element`,
        { root: "BUTTON", buttons: 1, refIsRoot: true, refIsButton: true, forwarded: AD1_EXPECTED },
        { root: c.ad1.snapshot.cand.tag, buttons: c.ad1.snapshot.buttonsInF, refIsRoot: c.ad1.snapshot.refIsCand, refIsButton: c.ad1.snapshot.refIsButton, forwarded: c.ad1.forwarded });
      rec.assert(`${id}.N2`, `${id}: an omitted type renders type="button", and #plain never submits by click, Enter or Space`,
        { type: "button", click: 0, enter: 0, space: 0 }, { type: c.ad1.snapshot.plain.type, click: c.plain.click.submits?.length, enter: c.plain.enter.submits?.length, space: c.plain.space.submits?.length });
      // React Aria's usePress invokes onClick from its capturing keyup listener (triggerSyntheticClick), so Enter's DOM
      // click and submit come on key down and its onClick on key up: a K2 departure on Enter only (Audit 030 §10).
      const c0 = classifyCandidateRow(measured("C0", c.configs.C0)).criteria.activation;
      rec.assert(`${id}.C0`, id === "rac"
        ? "rac C0: every input activates once with SP1 as submitter, Enter's click and submit on key down and Space's on key up; Enter's onClick runs on key up (K2 departs on Enter only)"
        : `${id} C0: every input activates once with SP1 as submitter (Enter on key down, Space on key up, onClick included)`,
        id === "rac" ? { status: "departs", details: { enter: ["onClick ran 0 times after Enter key down, not 1"] } } : { status: "meets", details: {} },
        { status: c0?.status, details: c0?.details ?? {} });
      rec.assert(`${id}.C3.disabled`, `${id} C3: native disabled and data-disabled on the button, skipped by Tab, no activation or submit`,
        { disabled: true, dataDisabled: true, ariaDisabled: false, tab: false, activation: "meets" },
        { disabled: Object.hasOwn(c.configs.C3.attrs, "disabled"), dataDisabled: Object.hasOwn(c.configs.C3.attrs, "data-disabled"), ariaDisabled: Object.hasOwn(c.configs.C3.attrs, "aria-disabled"),
          tab: c.configs.C3.tab.reached.forward, activation: classifyCandidateRow(measured("C3", c.configs.C3)).criteria.activation?.status });
    }
    const r1 = A.rac.configs.C1;
    rec.assert("rac.C1.attributes", "rac isPending: type becomes button, aria-disabled=true, data-pending, no data-disabled, no native disabled; still reached by Tab",
      { type: "button", ariaDisabled: "true", dataPending: true, dataDisabled: false, disabled: false, tab: true },
      { type: r1.type, ariaDisabled: r1.attrs["aria-disabled"] ?? null, dataPending: Object.hasOwn(r1.attrs, "data-pending"), dataDisabled: Object.hasOwn(r1.attrs, "data-disabled"),
        disabled: Object.hasOwn(r1.attrs, "disabled"), tab: r1.tab.reached.forward });
    rec.assert("rac.C1.no-activation", "rac isPending: a mouse click, tap, Enter and Space on the button invoke neither onClick nor onPress and submit nothing through the button",
      [], ["click", "tap", "enter", "space"].filter((k) => { const i = r1.inputs[k]; return !(i.attempted && i.onClick === 0 && i.onPress === 0 && !i.submits.some((s) => s.submitter === "cand")); }));
    const b5 = A.base.configs.C5, b7 = A.base.configs.C7;
    rec.assert("base.C5.attributes", "base disabled + focusableWhenDisabled: aria-disabled=true and data-disabled, no native disabled, tabindex 0; reached by Tab",
      { ariaDisabled: "true", dataDisabled: true, disabled: false, tabindex: "0", tab: true },
      { ariaDisabled: b5.attrs["aria-disabled"] ?? null, dataDisabled: Object.hasOwn(b5.attrs, "data-disabled"), disabled: Object.hasOwn(b5.attrs, "disabled"), tabindex: b5.attrs.tabindex ?? null, tab: b5.tab.reached.forward });
    rec.assert("base.C5.click-blocked", "base disabled + focusableWhenDisabled: a mouse click is delivered, cancelled, invokes no onClick and submits nothing",
      { clicks: [{ defaultPrevented: true, trusted: true }], onClick: 0, submits: 0 }, { clicks: b5.inputs.click.clicks, onClick: b5.inputs.click.onClick, submits: b5.inputs.click.submits?.length });
    rec.assert("base.C7.attributes", "base focusableWhenDisabled alone: aria-disabled=\"false\" is rendered, no data-disabled, no native disabled",
      { ariaDisabled: "false", dataDisabled: false, disabled: false }, { ariaDisabled: b7.attrs["aria-disabled"] ?? null, dataDisabled: Object.hasOwn(b7.attrs, "data-disabled"), disabled: Object.hasOwn(b7.attrs, "disabled") });
    rec.assert("base.no-source", "base: no announcement source in the document at any step", 0, A.base.toggles.flatMap((t) => t.steps.flatMap((x) => x.sources)).length + A.base.ad1.sources.length);
    const racFocused = A.rac.toggles.find((t) => t.id === "C0-C1.focused"), racUnfocused = A.rac.toggles.find((t) => t.id === "C0-C1.unfocused");
    const liveLogs = (t) => t.inventory.filter((e) => e.kind === "inserted" && e.source.role === "log").map((e) => e.source.ariaLive).sort();
    rec.assert("rac.pending-announcer", "rac isPending toggled while focused: role=log regions with aria-live assertive and polite appear in the document; toggled while not focused: none",
      { focused: ["assertive", "polite"], unfocused: [] }, { focused: liveLogs(racFocused), unfocused: liveLogs(racUnfocused) });
    for (const [id, c] of Object.entries(A)) {
      rec.assert(`${id}.AD7`, `${id}: the button keeps its DOM node across every state change`, true, c.toggles.every((t) => t.steps.every((x) => x.same)));
    }

    // Reproducibility over two complete runs in fresh contexts.
    rec.assert("reproducible", "a second complete run gives an identical canonical result", canonical(runA), canonical(runB));

    const cap = matrix(runA);
    rec.observe("matrix", "capability matrix of run A, classified against Audit 024 (not asserted: a departure is a finding, not a probe failure)", cap);
    for (const [id, c] of Object.entries(A)) {
      rec.observe(`${id}.announcements`, "announcement sources present in the document at each step of each state change (presence, not origin)",
        c.toggles.map((t) => ({ id: t.id, steps: t.steps.map((x) => ({ label: x.label, active: x.active, sources: x.sources, name: x.name.name })), inventory: t.inventory })));
    }
    return [{ id: "build", ...buildInfo }, { id: "static", ...statics }, { id: "run-a", ...runA }, { id: "matrix", matrix: cap }];
  });

// Cross-route comparison of the capability matrix: identical, or the differences are listed.
if (summary) {
  const ran = summary.routes.filter((r) => r.status === "PASS" || r.status === "UNSUPPORTED");
  const mats = ran.map((r) => [r.route, JSON.parse(readFileSync(join(evidenceDir, r.route, "candidate-capabilities.json"), "utf8")).cases.find((c) => c.id === "matrix").matrix]);
  const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [[`${p}${k}`, JSON.stringify(v)]]));
  const keys = [...new Set(mats.flatMap(([, m]) => flat(m).map(([k]) => k)))].sort();
  const differences = mats.length >= 2 ? keys.map((k) => [k, Object.fromEntries(mats.map(([r, m]) => [r, Object.fromEntries(flat(m))[k] ?? null]))])
    .filter(([, v]) => new Set(Object.values(v)).size > 1).map(([key, byRoute]) => ({ key, byRoute })) : null;
  summary.crossRoute = { routes: mats.map(([r]) => r), identicalMatrix: differences === null ? null : differences.length === 0, differences };
  writeFileSync(join(evidenceDir, "candidate-capabilities.summary.json"), JSON.stringify(summary, null, 2) + "\n");
  console.log(`cross-route capability matrix identical on ${mats.length} routes: ${summary.crossRoute.identicalMatrix}${differences?.length ? ` (${differences.length} differing keys)` : ""}`);
}
