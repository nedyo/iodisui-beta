// Button Minimal Behavior Engine Experiment (Creative Director, December 7, 2026). Closes two evidence gaps left by Task
// 009B.4 Chunk 3 (Audit 030 §11.9 of Audit 024): native HTML within React 19.3.1 with the smallest unavailable-state
// guard ("native-guard", runtime/src/candidate-native-guard.jsx), and Base UI 1.9.0 with loading mapped through its
// public disabled and focusableWhenDisabled props ("base-loading", runtime/src/candidate-base-loading.jsx). Same
// runtime, pins, routes, readiness gate and shared measuring harness (capability-harness.jsx, unchanged) as Chunk 3; the
// page helpers below are Chunk 3's (probe-candidate-capabilities.mjs), copied unchanged except where noted.
//
// One submit button (#cand: type=submit name=intent value=save) and one text field (#field) in form F.
// Rows (Audit 024 §4.3; harness key pending = L): C0 {}, C1 { L }, C4 { D + L }, C5 { D + FWD }, C7 { FWD }.
// Per row, each input in a fresh context: Tab and Shift+Tab; mouse click and touch tap at hit-tested coordinates; Enter
// and Space on the button when Tab reaches it; Enter in #field (implicit submission); in C4 a click and a tap on the
// native reference, which the shared classifier requires. Classified with classifyCandidateRow (Chunk 3, unchanged).
// State changes in one page each, focused by Tab first: loading on and off; focusable-disabled and its recovery
// (C5 -> C7); loading then disabled over loading and recovery in one update (C1 -> C4 -> C0); the D5 partial update
// (C4 -> C1 -> C0). At every step: node identity, focus, :focus-visible, attributes, Playwright's computed name and the
// announcement-source scan; keys pressed while unavailable; after recovery, Enter, Space, click and implicit submission.
//
// Gates (asserted): exactly-once activation with SP1 as submitter and intent=save, note=x when enabled; zero activation,
// submission and guarded handlers when unavailable, implicit submission included; Tab reaches the button exactly in the
// focusable rows and :focus-visible matches there; focus kept on the same node across loading on and off and the
// focusable-disabled recovery; the computed name "Save changes" at every step; no announcement source in the document;
// recovery to enabled behavior. Recorded, not asserted (Audit 024 Amendment 1 §11.3, §11.4 and this task's brief): the
// delivered event traces and the written AD3 trace, data-disabled, the C7 aria-disabled="false", the focus result of
// disabling a focused loading button. Two complete runs per route; a missing attempt proof makes the run invalid.
//   node experiments/003-button-preflight/scripts/probe-button-engine.mjs [route-or-engine ...]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { evidenceDir, fd, runProbe } from "./lib/engines.mjs";
import { candidateMeasurement, classifyCandidateRow } from "./lib/classify.mjs";
import { ENGINE_CANDIDATES, buildCandidates, candidatePageUrl, runtimeDir } from "../runtime/build.mjs";

const PINS = { react: "19.3.1", "react-dom": "19.3.1", "@base-ui/react": "1.9.0", esbuild: "0.28.2" };
// capability-harness.jsx as accepted with Chunk 3 (38ba81f): the shared harness is reused unchanged.
const HARNESS_SHA256 = "cea2cb6ce6f42367c0595d528e239b6d34867649a17ff81ccdab645850780e5f";
const ROWS = [["C0", {}], ["C1", { pending: true }], ["C4", { disabled: true, pending: true }], ["C5", { disabled: true, focusableWhenDisabled: true }], ["C7", { focusableWhenDisabled: true }]];
const UNAVAILABLE = ["C1", "C4", "C5"];
const FOCUSABLE = ["C0", "C1", "C5", "C7"];
const INPUTS = ["click", "tap", "enter", "space", "implicit"];
const KEY = { enter: "Enter", space: " " };
const NEUTRAL = { x: 6, y: 6 };
const NAME = "Save changes";
// State changes. steps: [label, partial update, expected availability]. focus: Tab to the button first.
const TRANSITIONS = [
  { id: "loading", focus: true, from: {}, steps: [["loading-on", { pending: true }, false], ["loading-off", { pending: false }, true]] },
  { id: "focusable-disabled", focus: true, from: {}, steps: [["disabled-fwd-on", { disabled: true, focusableWhenDisabled: true }, false], ["recover-to-C7", { disabled: false }, true]] },
  { id: "disabled-over-loading", focus: true, from: {}, steps: [["loading-on", { pending: true }, false], ["disabled-over-loading", { disabled: true }, false], ["recover-to-C0", { disabled: false, pending: false }, true]] },
  { id: "partial-recovery", focus: false, from: { disabled: true, pending: true }, steps: [["disabled-off-only", { disabled: false }, false], ["loading-off", { pending: false }, true]] },
];

// ---- Build, harness identity and the glue inventory (once, before any browser) ----
const buildInfo = await buildCandidates(ENGINE_CANDIDATES);
const harnessSha = createHash("sha256").update(readFileSync(join(runtimeDir, "src/capability-harness.jsx"))).digest("hex");
// The Chunk 3 no-glue pattern, applied to the shared harness: its only matches are its 11 marked read-only lines.
const FORBIDDEN = /preventDefault|stopPropagation|stopImmediatePropagation|(?<![\w-])aria-|aria[A-Z]|(?<![\w-])data-|\brole\b|tabindex|tabIndex|announce/;
const harnessUnmarked = readFileSync(join(runtimeDir, "src/capability-harness.jsx"), "utf8").split("\n")
  .filter((l) => !/^\s*\/\//.test(l) && !/\/\/ cap:allow /.test(l) && FORBIDDEN.test(l));
// Lines marked "glue:" in each candidate entry: the behavior iodisUI would own beyond the library's built-in props.
const glue = Object.fromEntries(ENGINE_CANDIDATES.map((id) => {
  const lines = readFileSync(join(runtimeDir, `src/candidate-${id}.jsx`), "utf8").split("\n");
  const code = lines.filter((l) => l.trim() && !/^\s*\/\//.test(l));
  return [id, { glueLines: code.filter((l) => /glue:/.test(l)).map((l) => l.trim()), codeLines: code.length }];
}));
const packagesIn = (inputs) => [...new Set(inputs.map((i) => i.match(/node_modules\/((?:@[^/]+\/)?[^/]+)\//)?.[1]).filter(Boolean))].sort();

// ---- Page helpers (Chunk 3) ----
async function open(browser, candidate, config, { touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...(touch ? { hasTouch: true } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message).split("\n")[0]));
  await page.goto(`${candidatePageUrl}?c=${candidate}`);
  await page.waitForFunction(() => typeof window.__cap === "object");
  const mounted = await page.evaluate((c) => window.__cap.mount(c, {}), config);
  return { context, page, mounted, errors };
}
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20)))));
const cap = (page, fn, arg) => page.evaluate(([f, a]) => window.__cap[f](a), [fn, arg]);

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
    trace: l.events.filter((e) => e.type !== "focus" && e.type !== "blur").map((e) => [e.type, e.target, e.defaultPrevented, e.pointerType || e.key || null, e.trusted]),
    handlerOrder: l.handlers.filter((x) => x.target === target).map((x) => x.handler),
  };
}

// One input on a page as it stands. Keys go to the focused button (proof: it is document.activeElement); the caller
// focuses it. New here: factored out of Chunk 3's inputCase so that the state-change cases can reuse it in one page.
async function act(page, input, target = "cand", touch = false) {
  if (input === "click" || input === "tap") {
    if (!touch) await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    const c = await cap(page, "centre", target);
    const attempt = { kind: "hit-test", x: c.x, y: c.y, hit: c.hit, proof: c.within };
    if (!attempt.proof) return { input, target, attempted: true, proof: false, attempt };
    await cap(page, "reset");
    if (touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
    await settle(page);
    return { input, target, attempted: true, proof: true, attempt, ...summarize(await cap(page, "log"), target) };
  }
  if (input === "implicit") await page.focus("#field");
  const want = input === "implicit" ? "field" : target;
  const a = await cap(page, "active");
  const attempt = { kind: "focus", active: a, proof: a === want };
  if (!attempt.proof) return { input, target, attempted: true, proof: false, attempt };
  await cap(page, "reset");
  const key = input === "implicit" ? "Enter" : KEY[input];
  await page.keyboard.down(key);
  await settle(page);
  const down = await cap(page, "log");
  await page.keyboard.up(key);
  await settle(page);
  return { input, target, attempted: true, proof: true, attempt, ...summarize(await cap(page, "log"), target, down) };
}

async function inputCase(browser, candidate, config, input, target = "cand") {
  const touch = input === "tap";
  const { context, page, errors } = await open(browser, candidate, config, { touch });
  try {
    if (target === "ref") await cap(page, "mirrorRef");
    if (input === "enter" || input === "space") {
      const f = await focusByTab(page, target);
      if (!f.proof) return { input, target, attempted: false, attempt: f, reason: "Tab does not reach the button", errors };
    }
    return { ...(await act(page, input, target, touch)), errors };
  } finally { await context.close(); }
}

async function tabCase(browser, candidate, config) {
  const { context, page, errors } = await open(browser, candidate, config);
  try {
    const forward = await focusByTab(page, "cand", 6);
    const atStop = forward.proof ? await cap(page, "matches", "cand") : null; // new: :focus-visible where Tab reaches it
    const onFocus = (await cap(page, "log")).handlers.filter((h) => h.target === "cand" && h.handler === "onFocus").length; // new: D2 unguarded
    await page.focus("#after");
    const reverse = [];
    for (let i = 0; i < 3; i++) { await page.keyboard.press("Shift+Tab"); reverse.push(await cap(page, "active")); }
    return { forward: forward.stops, reverse, reached: { forward: forward.proof, reverse: reverse.includes("cand") }, focusVisible: atStop?.focusVisible ?? null, onFocus, errors };
  } finally { await context.close(); }
}

// A state change sequence in one page. While unavailable and focused: Enter and Space on the button. After the last
// (enabled) step: Enter and Space on the button (when it still has focus, else after Tab), then a click and Enter in
// #field. Every step records node identity, focus, :focus-visible, attributes, computed name and announcement sources.
async function transitionCase(browser, candidate, t) {
  const { context, page, errors } = await open(browser, candidate, t.from);
  try {
    const focus = t.focus ? await focusByTab(page, "cand") : null;
    await cap(page, "hold");
    const steps = [];
    const snap = async (label, available, update = null) => {
      const s = await cap(page, "snapshot"), m = await cap(page, "matches", "cand");
      steps.push({ label, update, available, same: await cap(page, "same"), active: m.active, focusVisible: m.focusVisible, attrs: s.cand.attrs,
        name: await computedName(page, "cand"), sources: await cap(page, "sources") });
    };
    await snap("before", !(t.from.disabled || t.from.pending));
    const probes = [];
    for (const [label, update, available] of t.steps) {
      await cap(page, "set", update); await settle(page);
      await snap(label, available, update);
      const last = label === t.steps.at(-1)[0];
      const keysHere = available ? last : (await cap(page, "active")) === "cand";
      if (keysHere) {
        for (const k of ["enter", "space"]) {
          if ((await cap(page, "active")) !== "cand") { const f = await focusByTab(page, "cand"); if (!f.proof) { probes.push({ step: label, input: k, attempted: false, attempt: f }); continue; } }
          probes.push({ step: label, available, ...(await act(page, k)) });
        }
      }
      if (!available) {
        // Pointer and implicit submission while unavailable, without leaving the row's focus state for the next step:
        // the click may move focus, so Tab back to the button afterwards when the step before had it.
        const hadFocus = (await cap(page, "active")) === "cand";
        for (const k of ["click", "implicit"]) probes.push({ step: label, available, ...(await act(page, k)) });
        if (hadFocus) { const f = await focusByTab(page, "cand"); if (!f.proof) probes.push({ step: label, input: "refocus", attempted: false, attempt: f }); }
      }
      if (last) for (const k of ["click", "implicit"]) probes.push({ step: label, available, ...(await act(page, k)) });
    }
    return { id: t.id, focusProof: focus ? focus.proof : null, steps, probes, inventory: await cap(page, "inventory"), errors };
  } finally { await context.close(); }
}

// ---- One complete run on a route ----
async function runAll(browser) {
  const out = { candidates: {} };
  for (const candidate of ENGINE_CANDIDATES) {
    const c = { versions: null, rows: {}, transitions: [] };
    {
      const { context, page } = await open(browser, candidate, {});
      c.versions = await page.evaluate(() => ({ ...window.__cap.versions, candidate: window.__cap.candidate }));
      await context.close();
    }
    for (const [row, config] of ROWS) {
      const { context, mounted } = await open(browser, candidate, config);
      await context.close();
      const r = { config, attrs: mounted.cand.attrs, type: mounted.cand.type, tab: await tabCase(browser, candidate, config), inputs: {} };
      for (const input of INPUTS) r.inputs[input] = await inputCase(browser, candidate, config, input);
      if (Object.hasOwn(r.attrs, "disabled")) r.reference = { click: await inputCase(browser, candidate, config, "click", "ref"), tap: await inputCase(browser, candidate, config, "tap", "ref") };
      c.rows[row] = r;
    }
    for (const t of TRANSITIONS) c.transitions.push(await transitionCase(browser, candidate, t));
    out.candidates[candidate] = c;
  }
  return out;
}

// ---- Outcome checks ----
const blocked = (p) => p.attempted && p.proof && p.onClick === 0 && p.onPress === 0 && p.submits.length === 0 && Object.values(p.guarded).every((n) => n === 0);
const once = (p) => p.attempted && p.proof && p.onClick === 1 && p.submits.length === 1 && p.submits[0].form === "F" && p.submits[0].submitter === "cand"
  && p.submits[0].intent && p.submits[0].note && !p.submits[0].intentWithoutSubmitter && Object.values(p.guarded).every((n) => n <= 1)
  && (p.input === "enter" ? p.onClickAfterDown === 1 : p.input === "space" ? p.onClickAfterDown === 0 : true);
const statusOf = (v) => (v.valid ? Object.fromEntries(Object.entries(v.criteria).map(([k, x]) => [k, x.status === "departs" ? `departs: ${x.failures.join(", ")}` : x.status])) : { invalid: v.reasons });

function matrix(run) {
  const m = {};
  for (const [id, c] of Object.entries(run.candidates)) {
    m[id] = {
      rows: Object.fromEntries(Object.entries(c.rows).map(([row, r]) => [row, { attrs: Object.keys(r.attrs).filter((k) => !["id", "type", "name", "value"].includes(k)).sort().map((k) => `${k}=${r.attrs[k]}`),
        tab: r.tab.reached, focusVisible: r.tab.focusVisible, ...statusOf(classifyCandidateRow(candidateMeasurement(row, r))) }])),
      transitions: Object.fromEntries(c.transitions.map((t) => [t.id, {
        steps: t.steps.map((s) => `${s.label}: ${s.same ? "same node" : "NEW NODE"}, active ${s.active}, focus-visible ${s.focusVisible}, name "${s.name.name}", sources ${s.sources.length}`),
        probes: t.probes.map((p) => `${p.step}/${p.input}: ${!p.attempted || !p.proof ? "no proof" : p.available ? (once(p) ? "one activation" : "NOT ONE") : (blocked(p) ? "blocked" : "NOT BLOCKED")}`) }])),
    };
  }
  return m;
}
const canonical = (run) => JSON.stringify(run, (k, v) => (k === "x" || k === "y" || k === "at" ? undefined : v));

// ---- Probe ----
const summary = await runProbe("button-engine",
  "Button Minimal Behavior Engine Experiment: native HTML within React 19.3.1 with the smallest unavailable-state guard, and Base UI 1.9.0 with loading mapped through disabled and focusableWhenDisabled. One submit button and one text field; enabled, loading, focusable-disabled, disabled-over-loading and recovery. Two complete runs per route.",
  async (browser, rec) => {
    rec.assert("runtime.pins", "the installed runtime packages are exactly the approved pins", PINS, Object.fromEntries(Object.keys(PINS).map((k) => [k, buildInfo.installed[k]])));
    rec.assert("harness.unchanged", "the shared measuring harness is the one accepted with Chunk 3, byte for byte", HARNESS_SHA256, harnessSha);
    rec.assert("harness.no-glue", "the shared harness has no unmarked blocking, cancellation, ARIA, data, tab-order or announcement line", [], harnessUnmarked);
    for (const id of ENGINE_CANDIDATES) {
      const b = buildInfo.bundles[id];
      const react = b.inputs.filter((i) => /node_modules\/(react|react-dom|scheduler)\/cjs\//.test(i));
      rec.assert(`build.${id}.production`, `${id} bundle: every React, ReactDOM and scheduler module is a production build`, true, react.length > 0 && react.every((i) => i.includes(".production.")));
      const pk = packagesIn(b.inputs);
      rec.assert(`build.${id}.packages`, `${id} bundle: React, ReactDOM and scheduler${id === "base-loading" ? ", Base UI and no React Aria package" : " and no other package"}`,
        { react: true, base: id === "base-loading", other: [] }, { react: ["react", "react-dom", "scheduler"].every((p) => pk.includes(p)), base: pk.includes("@base-ui/react"),
          other: id === "base-loading" ? pk.filter((p) => /aria|stately|internationalized/.test(p)) : pk.filter((p) => !["react", "react-dom", "scheduler"].includes(p)) });
      rec.assert(`build.${id}.reproducible`, `${id} bundle: a second build is byte-identical`, b.sha256, b.rebuilt);
    }
    rec.observe("glue", "lines marked glue: in each candidate entry, and its non-comment code lines", glue);
    rec.observe("cost", "bundle size per candidate (bytes; unminified as tested, and minified in memory) and bundled packages",
      Object.fromEntries(ENGINE_CANDIDATES.map((id) => { const b = buildInfo.bundles[id]; return [id, { inputs: b.inputs.length, bytes: b.bytes, gzip: b.gzip, minified: b.minified, minifiedGzip: b.minifiedGzip, packages: packagesIn(b.inputs) }]; })));

    const runA = await runAll(browser);
    const runB = await runAll(browser);
    const A = runA.candidates;
    for (const id of ENGINE_CANDIDATES) rec.assert(`page.${id}.versions`, `${id}: React and ReactDOM 19.3.1 and the ${id} bundle`, { react: "19.3.1", reactDom: "19.3.1", candidate: id }, A[id].versions);
    const errs = [runA, runB].flatMap((run) => Object.entries(run.candidates).flatMap(([id, c]) => [...Object.values(c.rows).flatMap((r) => [r.tab.errors, ...Object.values(r.inputs).map((i) => i.errors), ...Object.values(r.reference ?? {}).map((i) => i.errors)]),
      ...c.transitions.map((t) => t.errors)].flat().map((e) => `${id}: ${e}`)));
    rec.assert("page.errors", "no page error in any case of either run", [], errs);

    for (const [id, c] of Object.entries(A)) {
      // Validity: every attempted input has its proof; the shared classifier's validity rules (Chunk 3) hold per row.
      for (const [row, r] of Object.entries(c.rows)) {
        const v = classifyCandidateRow(candidateMeasurement(row, r));
        if (!v.valid) { rec.invalid(`classify.${id}.${row}`, "the row's measurement is valid for classification", v.reasons); continue; }
        rec.assert(`${id}.${row}.K1`, `${id} ${row}: Tab and Shift+Tab reach the button exactly in the focusable rows${FOCUSABLE.includes(row) ? ", with :focus-visible matching" : ""}`,
          { K1: "meets", focusVisible: FOCUSABLE.includes(row) ? true : null }, { K1: v.criteria.K1.status, focusVisible: r.tab.focusVisible });
        if (UNAVAILABLE.includes(row)) {
          rec.assert(`${id}.${row}.blocked`, `${id} ${row}: click, tap, Enter and Space on the button (where focusable) and Enter in #field give zero activation, zero submission and zero guarded-handler calls (D1, D2, F4)`,
            { activation: "meets", D2: "meets" }, { activation: v.criteria.activation.status, D2: v.criteria.D2.status });
          rec.assert(`${id}.${row}.attribute`, `${id} ${row}: the row's state attribute (${row === "C4" ? "native disabled" : 'aria-disabled="true", no native disabled'})`, [], v.criteria.AD2.failures.filter((f) => f === "state-attribute"));
          rec.assert(`${id}.${row}.unguarded`, `${id} ${row}: onFocus ${row === "C4" ? "does not run (Tab skips the button)" : "runs when Tab reaches the button (unguarded under D2)"}`,
            row === "C4" ? 0 : 1, r.tab.onFocus);
        } else {
          rec.assert(`${id}.${row}.activation`, `${id} ${row}: click, tap, Enter (on key down), Space (on key up) and Enter in #field each activate exactly once, one submit of F with SP1 as submitter, intent=save and note=x, and no intent in FormData(form)`,
            "meets", v.criteria.activation.status === "meets" ? "meets" : v.criteria.activation);
        }
      }
      // State changes.
      for (const t of c.transitions) {
        if (t.focusProof === false) { rec.invalid(`attempt.${id}.${t.id}`, "Tab reaches the button before the state change", t.focusProof); continue; }
        for (const p of t.probes) if (!p.attempted || !p.proof) rec.invalid(`attempt.${id}.${t.id}.${p.step}.${p.input}`, "the input's attempt proof holds", p.attempt);
        rec.assert(`${id}.${t.id}.node`, `${id} ${t.id}: the button keeps its DOM node at every step`, true, t.steps.every((s) => s.same));
        rec.assert(`${id}.${t.id}.name`, `${id} ${t.id}: the computed accessible name is "${NAME}" with role button at every step`, true,
          t.steps.every((s) => s.name.name === NAME && s.name.role === "button"));
        rec.assert(`${id}.${t.id}.no-source`, `${id} ${t.id}: no announcement source in the document at any step, and none inserted`, 0,
          t.steps.reduce((n, s) => n + s.sources.length, 0) + t.inventory.length);
        rec.assert(`${id}.${t.id}.unavailable-blocked`, `${id} ${t.id}: every input while unavailable gives zero activation, submission and guarded-handler calls`, [],
          t.probes.filter((p) => !p.available && p.attempted && p.proof && !blocked(p)).map((p) => `${p.step}/${p.input}`));
        rec.assert(`${id}.${t.id}.recovery`, `${id} ${t.id}: after the recovery update, Enter, Space, a click and Enter in #field each activate exactly once with SP1 as submitter and the payload`,
          ["enter", "space", "click", "implicit"], t.probes.filter((p) => p.available && once(p)).map((p) => p.input));
        if (t.focus) {
          // Focus kept across loading on and off and the focusable-disabled change and its recovery (L1, R1, PD-2).
          // Disabling a focused button (C1 -> C4) removes it from the focus order natively; recorded, not asserted.
          const kept = t.steps.filter((s) => s.label !== "disabled-over-loading" && !(t.id === "disabled-over-loading" && s.label === "recover-to-C0"));
          rec.assert(`${id}.${t.id}.focus`, `${id} ${t.id}: the focused button keeps focus with :focus-visible matching through ${kept.map((s) => s.label).join(", ")}`, true,
            kept.every((s) => s.active === "cand" && s.focusVisible === true));
        }
      }
      rec.observe(`${id}.disabled-over-loading.focus`, `${id}: focus after disabling the focused loading button (C1 -> C4) and after recovery`,
        c.transitions.find((t) => t.id === "disabled-over-loading").steps.map((s) => [s.label, s.active, s.focusVisible]));
      rec.observe(`${id}.diagnostics`, `${id}: per row, the shared classifier's written AD3 trace and data-disabled results and the delivered traces (diagnostic under Amendment 1 §11.3)`,
        Object.fromEntries(Object.entries(c.rows).map(([row, r]) => [row, { classification: statusOf(classifyCandidateRow(candidateMeasurement(row, r))),
          traces: Object.fromEntries(Object.entries(r.inputs).map(([k, i]) => [k, i.trace ?? null])) }])));
    }
    rec.assert("reproducible", "a second complete run gives an identical canonical result", canonical(runA), canonical(runB));
    const m = matrix(runA);
    rec.observe("matrix", "outcome matrix of run A", m);
    return [{ id: "build", ...buildInfo }, { id: "glue", glue }, { id: "run-a", ...runA }, { id: "matrix", matrix: m }];
  });

if (summary) {
  const ran = summary.routes.filter((r) => r.status === "PASS" || r.status === "UNSUPPORTED");
  const mats = ran.map((r) => [r.route, JSON.parse(readFileSync(join(evidenceDir, r.route, "button-engine.json"), "utf8")).cases.find((c) => c.id === "matrix").matrix]);
  const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [[`${p}${k}`, JSON.stringify(v)]]));
  const keys = [...new Set(mats.flatMap(([, mm]) => flat(mm).map(([k]) => k)))].sort();
  const differences = mats.length >= 2 ? keys.map((k) => [k, Object.fromEntries(mats.map(([r, mm]) => [r, Object.fromEntries(flat(mm))[k] ?? null]))])
    .filter(([, v]) => new Set(Object.values(v)).size > 1).map(([key, byRoute]) => ({ key, byRoute })) : null;
  summary.crossRoute = { routes: mats.map(([r]) => r), identicalMatrix: differences === null ? null : differences.length === 0, differences };
  writeFileSync(join(evidenceDir, "button-engine.summary.json"), JSON.stringify(summary, null, 2) + "\n");
  console.log(`cross-route outcome matrix identical on ${mats.length} routes: ${summary.crossRoute.identicalMatrix}${differences?.length ? ` (${differences.length} differing keys)` : ""}`);
}
