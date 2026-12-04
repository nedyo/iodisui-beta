# Audit 030 — Task 009B.4 Chunk 3 candidate capabilities

**Status** Completed, awaiting independent review · **Date** December 4, 2026 · **Owner** Claude Code · **Task** [009B.4 Chunk 3](../tasks/009b-technical-preflight.md#chunk-3--candidate-capabilities-authorized) · **Base** `edb6d26ac3824de5c52d9ae6890ed6241fbf6ca8` (authorization recorded at `4aaf9e5`) · **Experiment** [`experiments/003-button-preflight/`](../../experiments/003-button-preflight/README.md)

## 1. Scope

The actual Button behavior of React Aria Components 1.23.0 and Base UI 1.9.0, with native HTML within React 19.3.1 as the control, from each candidate's documented built-in props only, measured against the expectations of [Audit 024 §4.3 and §5](024-task-009a-button-behavior-pilot-contract.md#5-shared-layer-and-adapter-responsibilities) (AD1–AD7 and the criteria they serve). It separates what a candidate supplies from what an iodisUI adapter would have to supply. No adapter, wrapper, shared stylesheet, token or surface; no L2 lifecycle, T, R2–R4 or W criterion; no Audit 024 criterion is run as a pilot criterion; no engine is selected.

## 2. Method

- **Bundles.** `runtime/build.mjs` gains `buildCandidates()`: one esbuild 0.28.2 bundle per candidate from `runtime/src/candidate-{native,rac,base}.jsx`, with the Chunk 2 options (production React, IIFE, no minification), each built separately so that its inputs show its own candidate only. The Chunk 2 build is unchanged (its bundle hash is identical). `runtime/candidates.html?c=<id>` loads exactly one bundle.
- **Fixtures.** `runtime/src/capability-harness.jsx` renders form `F` (`#field`, `note=x`; SP1-shaped `#cand`: `type=submit`, `name=intent`, `value=save`), form `G` (`#plain`, `type` omitted), `#after`, and `#ref`, the native reference of Audit 024 §4.5 (no handlers; on request it takes the candidate's rendered `disabled` and `aria-disabled` only). Each candidate entry maps a configuration to built-in props only: native `disabled`; React Aria `isDisabled`, `isPending`; Base UI `disabled`, `focusableWhenDisabled`. Every handler the fixture passes records its invocation; capture listeners on `window` keep each event and read its final `defaultPrevented`; the submit log records `submitter` and both `FormData` captures. A document-wide `MutationObserver` and a full scan inventory every announcement source. Renders use `flushSync`.
- **No glue, checked statically.** Every line of the four fixture sources is scanned for event cancellation, propagation stops, ARIA or `data-` state, `role`, `tabindex` and announcements. Eleven lines are exempt, each marked with its reason in the source and listed in the evidence: the one submit canceller, read-only inventory, snapshot and AD1 lookups, the AD1 probe attributes, and the reference mirror. No other line matches.
- **Configurations** (named after the Audit 024 row each approximates): native C0, C3 (`disabled`); React Aria C0, C3 (`isDisabled`), C1 (`isPending`), C4 (`isDisabled` + `isPending`); Base UI C0, C3 (`disabled`), C5 (`disabled` + `focusableWhenDisabled`), C7 (`focusableWhenDisabled`). Rows not listed have no built-in expression.
- **Inputs** per configuration, each in a fresh context: Tab and Shift+Tab; mouse click and touch tap (`hasTouch`) at hit-tested coordinates; Enter and Space on the button with key down and key up as separate steps, attempted when Tab reaches it (otherwise not applicable, as in AD3); Enter in `#field`. On `#plain`: click, Enter, Space. Attempt proofs as in 009B.1; a missing proof makes the case invalid.
- **AD5 sequence** on `#cand` and, in a fresh context, on `#ref`: Tab; hover; mouse down; mouse up; move away; a mouse press and release on the button while `#field` has focus; Tab again; Space down; Space up; script `focus()` after a key event. `document.activeElement`, `:focus`, `:focus-visible`, `:hover` and `:active` at each step.
- **State changes** (AD6, AD7): native C0 → C3, React Aria C0 → C1 (focused, unfocused, focused with `aria-label`), C0 → C3 and C3 → C4, Base UI C0 → C5 and C0 → C3, each there and back with 400 ms of real time after each change. At each step: node identity, focus, attributes, announcement sources and Playwright's computed accessible name.
- **Assertions and classifications.** The probe asserts the validity of the evidence (pins, production-only bundles with exactly their own candidate, reproducible builds, the static check, page versions, no page error, attempt proofs), the native control's native behavior, the candidates' attributes and blocking as their sources at the release tags predict, node identity, and identical canonical results over two complete runs per route. A candidate's departure from Audit 024 is a finding, not a probe failure: `classifyCandidateRow()` and `compareToReference()` in `scripts/lib/classify.mjs` classify it, and the capability matrix is compared across routes.
- **Audit 029 limits.** No React commit mark is used, so no claim is made about candidate commits. An announcement source is reported as present in the document at a step, not attributed to the code that made it; the source citations in §4 are from the candidates' published code, read separately.

## 3. Results

Readiness passed with no departure (Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0, WebKit 27.2, Playwright 1.65.1).

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `candidate-capabilities` | PASS 41/41 | PASS 41/41 | PASS 41/41 | PASS 41/41 |

Two complete runs per route gave identical canonical results. The capability matrix is identical on all four routes except AD5, where the differences are browser behavior (§4, AD5 row). Self-test: 341/341 (28 new). Bundles: native 714,165 bytes (12 inputs), React Aria 833,351 (1,331 inputs), Base UI 739,845 (40 inputs); each rebuilt byte-identically, also after a fresh `npm ci --ignore-scripts`.

## 4. Capability comparison

Row and criterion names are Audit 024's. "Meets" and "departs" compare the candidate's built-in behavior with the Audit 024 expectation; they are not pilot results. Identical on all four routes unless stated.

| Capability | Native within React (control) | React Aria Components 1.23.0 | Base UI 1.9.0 |
|---|---|---|---|
| Root, `ref`, forwarding (AD1, A1) | One `<button>`; `ref` is it; `id`, `class`, `aria-label`, `data-*`, `type`, `name`, `value` on it only | Same. Adds `data-rac`, `data-react-aria-pressable` and `tabindex="0"`; a string `className` replaces the default `react-aria-Button` | Same. Adds `tabindex="0"` |
| Default `type` (N2, F1) | `submit`: `#plain` submits form `G` on click, Enter and Space | `button`; `#plain` never submits | `button`; `#plain` never submits |
| C0: activation and submission (AD4, K2, F2, F3) | Meets: one `onClick` and one submit with SP1 as submitter per input; Enter on key down, Space on key up; implicit submission through SP1 | Meets; `onPress` and `onClick` once each, `onPress` first | Meets (C0 and C7) |
| C3, native `disabled` (AD2, K1, D1–D2) | `disabled`, no `data-disabled`; skipped by Tab; no click, activation or submit. `pointerdown` reaches the button and React invokes `onPointerDown` on click and tap (D2 departs) | `disabled` and `data-disabled="true"`; otherwise as native, including `onPointerDown` (D2 departs) | `disabled` and `data-disabled`; `pointerdown` cancelled, no guarded handler (D2 meets) |
| Focusable while unavailable (C5, Q2) | No built-in | No documented prop | `focusableWhenDisabled`: `aria-disabled="true"`, `data-disabled`, no `disabled`; Tab reaches it and focus survives the change. Click and tap delivered and cancelled; Enter and Space `keydown` cancelled, no click; implicit submission's click cancelled, no submit; no guarded handler. D1, D2, AD2, AD3 click cancellation meet |
| C7 (`focusableWhenDisabled` alone) | — | — | Behaves as C0, but renders `aria-disabled="false"` (AD2 departs: Audit 024 expects no attribute) |
| Loading or pending (C1) | No built-in | `isPending`: `aria-disabled="true"`, `data-pending`, no `data-disabled` (AD2 departs); `type` switched from `submit` to `button`; Tab reaches it and focus is kept. `onClick` and `onPress` withheld; `onPointerDown` and `onMouseDown` still invoked (D2 departs); clicks delivered and not cancelled (AD3 trace departs), no submit through the button. **Enter in `#field` submits form `F` from the form itself, with no submitter and no `intent`** (D1/F4 depart) | No built-in |
| Disabled and pending (C4) | — | `disabled`, `aria-disabled="true"`, `data-disabled`, `data-pending`, `type="button"` (AD2 departs); **Enter in `#field` submits form `F` with no submitter** (D1/F4 depart); `onPointerDown` invoked (D2 departs) | — |
| Announcement sources (AD6) | None at any step | `isPending` changed while the button has focus, on and off: two `role="log"` regions (`aria-live` assertive and polite, `data-live-announcer`) appear at `<body>` level, and a `role="img"` message labelled by the button is added to the assertive region at each change. None when the button does not have focus. React Aria's source shows `announce(…, 'assertive')` in the Button's effect | None at any step |
| Name during pending | — | "Save changes" throughout (Playwright DOM computation). With `aria-label`, `aria-labelledby` becomes the button's id plus a progress-bar id that matches no element | — |
| Node identity (AD7) | Kept across every change | Kept | Kept |
| States against the reference (AD5) | Identical | Identical on both Chromium routes and Firefox. WebKit: with `tabindex="0"` a mouse press focuses the button and `:focus-visible` matches; the native reference stays unfocused | C0 and C7: as React Aria. C5 on every route: a press does not move focus from `#field` (the reference focuses); Space shows no `:active` on Chromium and WebKit (Firefox shows none natively). WebKit C5 also differs as in C0 |

Focus across a focused change to `disabled` (C0 → C3) moves to `<body>` with every candidate, as natively.

## 5. Adapter responsibilities

Classification per Audit 024 §5: *supplied* by the candidate's built-in props, *adapter glue* needed, or *conflict* (the built-in behavior works against the contract, so glue must avoid or undo it). Glue is inferred from the measurements and the sources; no adapter was written or exercised.

| ID | Native within React | React Aria Components | Base UI |
|---|---|---|---|
| AD1 Root, `ref`, forwarding | Supplied | Supplied; extra `data-rac`, `data-react-aria-pressable`, `tabindex` | Supplied; extra `tabindex` |
| AD2 Row attributes, `data-disabled` | Glue: `data-disabled` in every unavailable row; `aria-disabled` for C1, C2, C5, C6 | Glue: `data-disabled` for pending; `aria-disabled` rows C2, C5, C6 have no built-in; C4 needs `isPending` withheld when D is set | Supplied for C3 and C5; glue for C7's `aria-disabled="false"` (untested) and for L (no prop; mapping L to `disabled` + `focusableWhenDisabled` would give C1's attributes, untested) |
| AD3 Blocking, guarded handlers | Glue: all of C1, C2, C5, C6; withholding `onPointerDown` in C3, C4 | Glue: `onPointerDown` in C3, C4; `onPointerDown` and `onMouseDown` when pending; implicit submission when pending (**conflict**: the `type` switch submits the form without a submitter); C2, C5, C6 entirely | Supplied for C3 and C5 (C1, C2, C6 through the L mapping, untested). Blocking cancels `pointerdown` and `keydown`, so `mousedown` is not delivered, unlike AD3's expected trace |
| AD4 Native activation | Supplied | Supplied | Supplied |
| AD5 Native states intact | Supplied | Supplied, except WebKit pointer focus through the added `tabindex` | C0, C7: as React Aria. C5: **conflict**: blocking removes pointer focus and Space `:active` |
| AD6 No added announcement source | Supplied | **Conflict**: `isPending` adds an assertive source when the button has focus. Glue must not use `isPending`, which leaves L's blocking and attributes to the adapter | Supplied |
| AD7 Node identity | Supplied | Supplied | Supplied |

## 6. Findings

1. **All three render one native `<button>` with `ref` and forward the AD1 attributes**, and all three keep the node across state changes. Both candidates add `tabindex="0"`, and React Aria adds two `data-` attributes.
2. **Both candidates default an omitted `type` to `button`**, so F1 holds without glue; native within React keeps `submit`.
3. **React invokes `onPointerDown` on a natively disabled button** on every route, for native and React Aria alike. React suppresses mouse events, not pointer events, for disabled controls. D2 therefore needs adapter glue for any candidate that does not guard the handler itself; Base UI does.
4. **Base UI's `focusableWhenDisabled` supplies the focusable unavailable rows** with the specified attributes and blocking for every input, including implicit submission. Its blocking cancels `pointerdown` and `keydown`, so the button does not take focus from a pointer press, shows no `:active` on Space, and `mousedown` is not delivered. Each of these departs from Audit 024's AD5 equality and AD3 trace as written.
5. **React Aria's `isPending` conflicts with the approved contract** in two ways. It adds an assertive announcement source while the button has focus (Q3, AD6). Its `type` switch from `submit` to `button` leaves form `F` with no submit button, so Enter in the text field submits the form from the form itself, with no submitter and without `intent` (D1, F4). The same submission occurs with `isDisabled` and `isPending` together.
6. **React Aria has no focusable unavailable state** without `isPending`. So C2, C5 and C6 (and C1 without the announcement) depend wholly on adapter blocking.
7. **WebKit pointer focus differs through the candidates' `tabindex="0"`.** Playwright WebKit focuses a button with an explicit `tabindex` on a mouse press, with `:focus-visible` matching, and does not focus a plain native button. Playwright WebKit is not Safari.
8. **Base UI renders `aria-disabled="false"`** for `focusableWhenDisabled` without `disabled`, where Audit 024 C7 expects no attribute. It is semantically neutral but departs N4 as written.

## 7. Material blockers for the comparative pilot

1. **React Aria pending.** The pilot cannot use `isPending` under Q3 and D1/F4. It must decide whether React Aria's L, C2, C5 and C6 rows are built from adapter-owned blocking around `usePress`, and how large that glue may be before the candidate counts as failing AD2 and AD3.
2. **AD5 in unavailable rows.** R1 runs its sequence in C5 and C6, and AD5 requires equality with the native reference, while Q5 asserts no fixed outcome for pointer focus. Base UI's blocking changes pointer focus and `:active` in C5. A ruling is needed on whether AD5 equality applies to pointer focus and `:active` in unavailable rows.
3. **AD3 expected trace.** The table expects `pointerdown`, `mousedown` and a cancelled `click` in `aria-disabled` rows. Base UI cancels `pointerdown`, which suppresses `mousedown`; React Aria (pending) delivers an uncancelled `click` on a `type="button"`. Without a ruling, both fail AD3 for mechanism, not outcome.
4. **The added `tabindex="0"`.** Both candidates add it, which changes WebKit pointer focus and `:focus-visible` against the reference. Decide whether this is a browser finding or an adapter responsibility to remove; any removal is untested.
5. **D2 glue for every candidate but Base UI.** Withholding `onPointerDown` (and, for React Aria pending, `onMouseDown`) is required in the native control and React Aria.
6. **Measurement prerequisites carried forward.** The L2 lifecycle under a candidate needs the adapter boundary marked or unmarked mutations treated explicitly (Audit 029 §6). AD6's inventory must run across the whole L1–L2f lifecycle. The `react-aria<random>-` id prefix must be normalized for reproducibility.

## 8. Limitations

- **Built-in props only.** No adapter was built, so every "glue" entry and the Base UI loading mapping are inferences from measurements and sources, not tested behavior. Rows a candidate cannot express (§2) were not measured for it.
- **Not run.** No Audit 024 criterion was run as a pilot criterion. The root hooks, shared stylesheet, spinner, status sibling and its L2 lifecycle, T1–T6, R2–R4, W1, N1 per frame, D5 recovery updates and the SP3 surfaces are outside this chunk.
- **Announcements.** Sources are inventoried in the DOM. Nothing shows platform accessibility API exposure or assistive-technology delivery. React Aria's announcer timing (a 100 ms delay on creation, removal after its timeout) was observed only at 400 ms of real time after each change.
- **Accessible names** come from Playwright's DOM computation only, read per round trip (Audit 028, Audit 029 §6).
- **No commit observation.** Renders are synchronous through `flushSync`; candidate-internal commits and effects were not logged, and none of the findings depends on their timing except the announcer, observed after a real-time wait.
- **Environment.** Headless Windows; Playwright WebKit is not Safari; touch is emulated. The probe is not in `run-probes.mjs`, because it needs the runtime install and would repeat the native probes; it runs on its own.

## 9. Validation

```powershell
npm ci --ignore-scripts --prefix experiments/003-button-preflight/runtime
```

```powershell
node experiments/003-button-preflight/scripts/environment-check.mjs
```

```powershell
node experiments/003-button-preflight/scripts/probe-candidate-capabilities.mjs
```

```powershell
node experiments/003-button-preflight/scripts/selftest.mjs
```

All exit 0. The readiness record, the native probe evidence and the Chunk 2 evidence are unchanged. No manifest or lockfile changed; nothing under `tooling/`, `tokens/`, `src/` or `.github/` changed.
