# Audit 027 — Task 009B.2 browser emulation and plain JavaScript clock preflight

**Status** Completed; corrective passes after the independent Codex FAILs ([§8](#8-corrective-pass-after-the-independent-codex-fail), [§9](#9-second-corrective-pass-readiness-derived-from-its-checks)), verified by the final independent Codex PASS and **accepted** by the Creative Director at `c0579f2` ([§10](#10-final-independent-verification-and-acceptance)) · **Date** December 3, 2026; §9 December 4, 2026 · **Owner** Claude Code · **Task** [009B.2](../tasks/009b-technical-preflight.md#checkpoint-009b2--browser-emulation-and-plain-javascript-clock-preflight) · **Base** `4c94f5a5ee9abdb1964df441a45298bf39234cc7` · **Experiment** [`experiments/003-button-preflight/`](../../../experiments/003-button-preflight/README.md)

## 1. Scope

Authorized by the Creative Director on December 3, 2026, limited to:

- actual `(hover: none)` behavior, verified independently of touch delivery;
- forced-colours emulation, verified through media-query matching and computed styles;
- controlled clock advancement, MutationObserver delivery, mutation ordering and reproducible observation checkpoints, in plain JavaScript.

This completes the native half of [Audit 024 §9](024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) item 2 (the `(hover: none)` half of 2b, and 2c) and lays plain JavaScript groundwork for item 3. Not run: React, candidate engines, `requestAnimationFrame` or any real render-clock sampling (item 4), accessible-name and accessibility evidence (item 5), 009B.3 and 009B.4. No Audit 024 criterion is assessed: these are native baselines and tool capabilities.

## 2. Environment

As in [Audit 025 §2](025-task-009b1-native-browser-probes.md#2-environment): Windows 11 `10.0.26200` x64, Node `v24.13.0`, Playwright `1.65.1` from the locked `tooling/tokens/browser/` package, headless, viewport 1280×720, the four approved routes (Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0, WebKit 27.2). No package, lockfile, pin, install or fixture file changed. Readiness passed with every build present, every route ready and no departure from the approved versions.

## 3. Method

- **Readiness gate.** `run-probes.mjs` deletes the previous readiness record and runs `environment-check.mjs` first. Each probe admits a route only if that record passes the fail-closed gate of [§8](#8-corrective-pass-after-the-independent-codex-fail): the complete record is revalidated against the canonical approved values, without trusting its own departures list, and every approved route passes the shared readiness predicate, its stored result agreeing with it ([§9](#9-second-corrective-pass-readiness-derived-from-its-checks)). The browser it launches must also report the approved version. Otherwise the route is **NOT RUN**, with the reason in its evidence, and the probe exits 1. This also applies to the 009B.1 probes; it closes the Audit 026 §5 limitation that probes did not refuse another browser version.
- **Statuses.** Per route and probe: **PASS** (every assertion passes, at least one case and one assertion); **UNSUPPORTED** (a capability is absent, established with every control passing); **FAIL** (any failed assertion or invalid case; an unsupported capability with no assertion also fails); **NOT RUN** (the gate refused the route). A probe exits 0 when every route is PASS or UNSUPPORTED.
- **Classifiers.** The decisions between PASS, UNSUPPORTED and FAIL are pure functions in [`lib/classify.mjs`](../../../experiments/003-button-preflight/scripts/lib/classify.mjs), so the self-test feeds them the failing conditions (§6).
- **Fixture.** The 009B.1 fixture is unchanged. Each probe injects its own stylesheet and probe elements per case. Every case uses a fresh context.
- **Runs** (original pass; the corrective runs are in §8). Three runs: the full run below, a run of the three 009B.2 probes alone, and a final full run, which is the committed evidence. The 246 recorded results of the 009B.2 probes (assertions, observations and unsupported records, by identifier, kind, outcome, expected and actual value) were identical in all three.

```powershell
node experiments/003-button-preflight/scripts/run-probes.mjs
```

## 4. Results

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Readiness, approved versions | ready | ready | ready | ready |
| 009B.1 probes (unchanged) | PASS 140/140 | PASS 140/140 | PASS 140/140 | PASS 140/140 |
| `touch-hover` (3 cases) | **PASS** 20/20 | **PASS** 20/20 | **PASS** 20/20 | **PASS** 20/20 |
| `forced-colors` (4 cases) | **PASS** 22/22 | **PASS** 22/22 | **PASS** 22/22 | **UNSUPPORTED** 18/18: computed forcing |
| `clock-mutations` (3 cases) | **PASS** 15/15 | **PASS** 15/15 | **PASS** 15/15 | **PASS** 15/15 |
| Self-test | 149/149 (41 from 009B.1, 41 for 009B.2, 67 corrective) | | | |

Counts after the §8 corrective pass. The original pass gave `touch-hover` 18/18 and `clock-mutations` 13/13 on every route and a self-test of 82/82; the added assertions are observations of that pass promoted to assertions.

No route is FAIL or NOT RUN. The 009B.1 probes reproduced all 764 results of [Audit 025](025-task-009b1-native-browser-probes.md) and [Audit 026](026-task-009b1-corrective-maintenance.md); their evidence files gain only a `status` field.

### 4.1 `(hover: none)` independently of touch delivery

[`probe-touch-hover.mjs`](../../../experiments/003-button-preflight/scripts/probe-touch-hover.mjs). A probe stylesheet gives `#ref` and `#sp2` a hover look (`--hv-gated: 1` and `text-decoration-line: underline`) inside `@media (hover: hover)`, a marker that follows `:hover` alone (`--hv-any`), and a rule that applies only under `@media (hover: none)` (`--hv-none-rule`). The pointer is `page.mouse` at hit-tested coordinates; the attempt proof is stored.

| Measurement | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Default context: `(hover: hover)`, `(pointer: fine)`; CSS probe | yes, yes; 0 | yes, yes; 0 | yes, yes; 0 | yes, yes; 0 |
| Default, mouse over `#ref`: `:hover`, gated look, underline | yes, on, on | yes, on, on | yes, on, on | yes, on, on |
| `hasTouch`: `(hover: none)`, `(any-hover: none)`, `(pointer: coarse)`; CSS probe | yes, yes, yes; 1 | yes, yes, yes; 1 | yes, yes, yes; 1 | yes, yes, yes; 1 |
| `hasTouch`, mouse over `#ref`: `:hover`, gated look, underline, `(hover: none)` rule | yes, off, off, on | yes, off, off, on | yes, off, off, on | yes, off, off, on |
| Touch events in the mouse cases | 0 | 0 | 0 | 0 |
| Tap control (`hasTouch`): `:hover` after the tap, gated look | yes, off | yes, off | yes, off | yes, off |
| `navigator.maxTouchPoints` (`hasTouch`) | 1 | 1 | 0 | 0 |

**Controls.** Positive: the default context matches `(hover: hover)` and shows the gated look under the mouse. Negative: `#sp2`, not under the mouse, never shows the look; the look is off before the mouse arrives and after it leaves; `(hover: maybe)` never matches. Independence from touch delivery: the mouse cases send no touch input, the trace must contain no touch event and must contain the mouse `pointerover` on `#ref`.

### 4.2 Forced-colours emulation

[`probe-forced-colors.mjs`](../../../experiments/003-button-preflight/scripts/probe-forced-colors.mjs). Cases: no emulation; `page.emulateMedia({ forcedColors: "active" })`; a context created with `forcedColors: "active"`; emulation set to `active` and back to `none`. A `.fc` element has author colour `rgb(1, 2, 3)`, background `rgb(4, 5, 6)`, a transparent 2px border and an author `box-shadow`; `.fc-none` is the same with `forced-color-adjust: none`. System-colour swatches resolve `Canvas`, `CanvasText`, `GrayText`, `Highlight` and others in each mode, so forced values can be named.

| Measurement, emulation active | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `(forced-colors: active)` in `matchMedia` and CSS | yes | yes | yes | yes |
| `.fc` colour, background, border, `box-shadow` | forced: black, white, black, `none` | same | same | **author values kept** |
| `.fc-none` (control) | author values | author values | author values | author values |
| R2 ring on `#sp1` by Tab: outline present, width | yes, 2px | yes, 2px | yes, 2px | yes, 2px |
| Ring outline colour | `Highlight` | `Highlight` | `CanvasText` (equal here to `ButtonText` and `FieldText`) | author colour |
| Ring inner band (`box-shadow`) | `none` | `none` | `none` | `none` (dropped on native appearance, as in 009B.1) |
| Native disabled `#c3` text | `GrayText` | `GrayText` | `GrayText` (also without emulation) | `GrayText`, unchanged from no emulation |
| Computed `forced-color-adjust` | `auto` | `auto` | `auto` | not supported (`undefined`) |
| `emulateMedia` and the context option agree | yes | yes | yes | yes |

WebKit is UNSUPPORTED for computed colour forcing only: its media emulation passes, and every control passes. **Controls.** Negative: without emulation, and after emulation is set back to `none`, nothing matches and the author values are kept, equal to the baseline in every measured value; `(forced-colors: maybe)` never matches. Positive: `forced-color-adjust: none` keeps the author values in every case; forcing must be complete (colour, background, `box-shadow: none` and a visible border), never partial, and never without the media match.

### 4.3 Clock, MutationObserver delivery and ordering

[`probe-clock-mutations.mjs`](../../../experiments/003-button-preflight/scripts/probe-clock-mutations.mjs). `page.clock.install()` before the fixture loads, then `pauseAt()` 10 s later, before any timer exists; emulated 0 is the pause time. A `role="status"` region is inserted empty after `#sp1` with a 100 ms timer that writes "Saving" (the L2b shape). A document-wide MutationObserver (subtree, child list, attributes, character data) logs each delivered record with its callback batch and the emulated time of delivery; the page logs each mutation it makes with its emulated time. At every checkpoint, `takeRecords()` must find nothing undelivered.

Identical on all four routes:

| Checkpoint | Emulated time | Region | Records |
|---|---|---|---|
| Mount | 0 | empty | the insertion: none synchronously, 1 after one microtask |
| 300 ms of real time, clock paused | 0 | empty | no new record |
| `runFor(99)` | 99 | empty | no text record |
| `runFor(1)` | exactly 100 | "Saving" at the first observation, no further advance | the text record, delivered at 100 |
| Three timers, `runFor(50)` | 150 | — | C at 110, then A and B at 130, in registration order; 6 records matching the 6 mutations one to one, each delivered at its task's time |
| Early end: timer cleared at 50, `runFor(150)` | 50, 200 | empty, empty | no text record |

`performance.now()` advances exactly with the emulated clock. Each timer task's records arrive in their own observer callback, also for the two timers due at the same 130 ms. **Controls.** Negative: real waiting with the clock paused fires nothing; nothing at 99 ms; a cleared timer never writes; a mutation of a detached element produces no record. Reproducibility: a second scenario in a fresh context gives identical checkpoints, records, batches and times.

## 5. Findings

1. **`(hover: none)` is emulated by `hasTouch` on every route, and only the media query keeps the hover look off.** `:hover` still matches under a mouse and after a tap in a `hasTouch` context on every route. A hover look outside `@media (hover: hover)` would show; Audit 024 Q5 and P1 need the media gate, and the pilot must assert the look, not `:hover`.
2. **`hasTouch` changes the media features without touch input.** `(hover: none)`, `(any-hover: none)` and `(pointer: coarse)` match before any input, so `(hover: none)` can be verified apart from touch delivery. `maxTouchPoints` is 1 in Chromium, 0 in Firefox and WebKit; the pilot should not rely on it.
3. **Forced-colours emulation applies real colour forcing in Chromium and Firefox, not in WebKit.** Playwright WebKit 27.2 matches the media query but keeps author colours and has no `forced-color-adjust`. R4 (outline stays, transparent border becomes visible, disabled text `GrayText`) can be evidenced by emulation in Chromium and Firefox only; in WebKit it is UNSUPPORTED and stays a real-platform obligation.
4. **The forced ring colour differs by engine.** `Highlight` in Chromium; in Firefox a text colour, `CanvasText`, which equals `ButtonText` and `FieldText` in its emulated palette. The outline and its width are kept and the inner `box-shadow` band is removed in both. An R4 assertion should require a system colour and a visible outline, not one named system colour.
5. **The emulated palette is not a platform palette.** Chromium's emulated system colours differ from Firefox's (for example its `GrayText` is `rgb(96, 0, 0)`). Values are named against swatches resolved in the same mode; real Windows Contrast Themes remain deferred (Phase 0C).
6. **The emulated clock gives reproducible checkpoints in plain JavaScript.** With the clock installed before load and paused, emulated time moves only by `runFor()`; the 100 ms boundary is exact; MutationObserver records are delivered within the task that made the mutation, one callback per timer task, in mutation order. This is the plain JavaScript basis for L2; React's commit and "pending work flushed" step (item 3) is not tested.

## 6. Regression and control checks

[`selftest.mjs`](../../../experiments/003-button-preflight/scripts/selftest.mjs) keeps the 41 checks of Audit 026 and adds 41 for 009B.2, written to `evidence/selftest.json`. The 67 corrective checks are listed in [§8](#8-corrective-pass-after-the-independent-codex-fail), and the 82 of the second corrective pass in [§9](#9-second-corrective-pass-readiness-derived-from-its-checks).

| Area | Checks |
|---|---|
| Readiness gate | A compliant and the recorded readiness record admit every route. Blocked: no record, a record without the approved-version check, a recorded departure, another Playwright, an absent build, a route not ready, missing or at another version, a launched browser at another version |
| End to end | `probe-touch-hover.mjs` against a recorded departure, and against no record, in a temporary evidence directory: exit 1, all four routes NOT RUN with the reason, no browser started, committed evidence untouched |
| Statuses | PASS; UNSUPPORTED with passing assertions; FAIL wins over UNSUPPORTED; an unsupported capability with no assertion fails; NOT RUN carries its reason |
| Hover classifier | PASS; UNSUPPORTED without `(hover: none)`; FAIL for the gated look, the underline, a missing `(hover: none)` rule, `matchMedia` and CSS disagreeing, both values matching |
| Forced classifier | PASS for both; media PASS with computed UNSUPPORTED; UNSUPPORTED for both; FAIL for forcing without the media match, partial forcing, a border left transparent, a forced `forced-color-adjust: none` element, `matchMedia` and CSS disagreeing |
| Order comparator | One-to-one match passes; swapped, missing, extra or wrong-attribute records fail |
| Evidence | Each 009B.2 summary has a PASS or UNSUPPORTED status for all four routes |

## 7. Limitations

- Playwright-managed builds on Windows, headless, one viewport. Playwright WebKit is not Safari. Touch and hover capability are emulated by `hasTouch`; `isMobile` is not used (Firefox does not support it). No touch hardware, no real forced-colours mode.
- Forced colours are measured on computed styles, not on rendered pixels. Chromium's and Firefox's emulated palettes are not a user's Contrast Theme.
- The clock probe covers `setTimeout`, `clearTimeout`, `Date.now()` and `performance.now()` under `runFor()` only. Not tested: `requestAnimationFrame` (item 4, 009B.3), `fastForward()`, `setInterval`, promise-heavy or React scheduling, and MutationObserver delivery across iframes or shadow roots.
- The readiness gate revalidates the record's structure, versions and readiness checks (§8, §9) but cannot prove that `environment-check.mjs` wrote it: a hand-made record that is complete and approved in every field is admitted, and the live check then covers the launched browser version only. `run-probes.mjs` removes the old record first; a probe run on its own uses whatever record is present.
- The 009B.2 probes inject their probe styles and elements per case; they do not test component CSS. The 009B.1 limitations of Audit 025 §6 apply unchanged.

## 8. Corrective pass after the independent Codex FAIL

**Base** `b35ac095ead1866057c95cd7ac60e06fb179cdb0`. The independent Codex review reproduced every result above, matched all 246 recorded 009B.2 results and the 82/82 self-test, and failed the checkpoint on one material blocker and three minor findings. The Creative Director authorized fixing those four items only. No dependency, fixture or 009B.1 probe changed; 009B.3 and 009B.4 were not started.

### Findings and corrections

| # | Codex finding | Correction |
|---|---|---|
| C1, material | **Readiness bypass.** A record with `departures: []`, `expectedBuilds: []`, one ready route and no Playwright details gave Chrome Headless Shell **PASS 18/18, exit 0**: the empty build list passed `.every()` and the gate trusted the recorded departures. A record with `routes: {}` made the gate throw before the probe could report NOT RUN. | [`readinessBlock`](../../../experiments/003-button-preflight/scripts/lib/engines.mjs) fails closed. It refuses a record that is not an object, a route outside the approved set, another installed Playwright, a departures value that is not an empty list, an `approved` block that differs from the canonical `APPROVED`, missing Playwright versions, an empty or non-list build or route list, and a route row without a boolean readiness result. It then reruns [`checkApproved`](../../../experiments/003-button-preflight/scripts/lib/approved.mjs) on the record instead of trusting its departures list: every Playwright version, and exactly the approved build set and route set, each entry once, at its approved revision or version, with every build present. `checkApproved` now reports non-list, malformed, unapproved and duplicate entries instead of throwing. `runProbe` turns any gate exception into NOT RUN with the reason. A refused route launches no browser and the probe exits 1. |
| C2, minor | The ungated hover marker was only observed, so a lost `:hover` in the `hasTouch` mouse case could pass without isolating the media gate. | `touch-context.ungated-hover` asserts `:hover` and `--hv-any: 1`, and `touch-context.gate-isolated` asserts them together with the gated look and underline off. `classifyTouchHover` returns PASS only with `:hover` and the ungated marker active. |
| C3, minor | A zero-alpha border such as `rgba(1, 2, 3, 0)` passed the forced-colours visibility check. | [`alphaOf`](../../../experiments/003-button-preflight/scripts/lib/classify.mjs) reads the alpha from the keyword `transparent`, from the value after `/` (`rgb(1 2 3 / 0)`, `color(srgb 0 0 0 / 0%)`) or from the fourth comma-separated value. A border counts as visible only with a readable alpha above 0 and as transparent only with alpha 0; an unreadable value is neither, so it fails both checks. |
| C4, minor | `performance.now()` advancement and the callback batch boundaries were recorded observations. | `clock.performance-now` asserts that `Date.now()` and `performance.now()` both read the expected emulated time at every checkpoint of the main and the cancelled scenario (`clockMatches`). `order.batches` asserts the callback batches with `callbackBatches`: one callback per task, `[0: mount]`, `[100: saving]`, `[110: c.text, c.attr]`, `[130: a.attr, a.append]`, `[130: b.remove, b.attr]`, numbered 1 to 5 with no gap and one emulated time per batch. |

### Reproduction of the bypass, before and after

`probe-touch-hover.mjs` was run with each Codex record in a temporary evidence directory, from an export of the base commit and from the corrected tree:

| Record | Base `b35ac09` | Corrected |
|---|---|---|
| C1 record, route filter `chromium-headless-shell` | **PASS 18/18**, exit 0 | NOT RUN, exit 1: not checked against the canonical approved versions |
| C1 record, all routes | Chrome Headless Shell **PASS 18/18**; others NOT RUN; exit 1 | all four NOT RUN, exit 1 |
| Recorded readiness evidence with `routes: {}` | `TypeError: env.routes?.find is not a function`; no summary | all four NOT RUN, exit 1: the record lists no route |

### Corrective regression checks (67)

| Area | Checks |
|---|---|
| Readiness gate, unit (25) | Each refused for every route, with a reason and without throwing: both Codex records; an empty object, an array, a string; departures not a list; no Playwright versions; another locked Playwright with no departure recorded; no or an altered `approved` block; an empty build list, a build list that is an object, a missing, duplicated, unapproved or null build, another build revision with no departure recorded; an empty route list, a duplicated, unapproved or null route, another route version with no departure recorded, a route without a readiness result. Also: an unapproved route id is refused; a route not ready blocks only itself |
| Readiness gate, end to end (3) | Both Codex records and an unparseable record, through `probe-touch-hover.mjs` in a temporary directory: exit 1, all four routes NOT RUN with a reason, no browser started, no PASS printed, committed evidence untouched. The two earlier end-to-end checks (recorded departure, no record) now also require the reason and no PASS |
| Hover classifier (3) | FAIL when the ungated marker is off, when `:hover` is absent, and when both are lost with every gated value off |
| Forced classifier (16) | Seven zero-alpha serializations (`rgba(1, 2, 3, 0)`, `rgb(1 2 3 / 0)`, `rgb(1 2 3 / 0%)`, `color(srgb 0 0 0 / 0)`, `hsl(0 0% 0% / 0.0)`, `TRANSPARENT`, `rgba(0,0,0,0)`): each is FAIL as a forced border and counts as transparent as an author border. An unreadable value is neither visible nor transparent; a non-zero alpha stays visible |
| Clock (12) | `clockMatches` passes the expected checkpoints and fails a frozen `performance.now()`, one off by 1 ms, one advanced by real time while paused, a missing and a reordered checkpoint. `callbackBatches` gives the expected batches and fails A and B merged, a task split across callbacks, a skipped batch number, one batch at two times, and records not matching the actions |
| Evidence (8) | On every route, the committed `touch-hover` evidence asserts `touch-context.ungated-hover` and `touch-context.gate-isolated`, and the `clock-mutations` evidence asserts `clock.performance-now` and `order.batches`, all passing |

### Runs and results

Three full runs of `run-probes.mjs`, each exit 0: readiness passed; the counts are those of §4, with no route FAIL or NOT RUN; self-test **149/149**. All 1,018 recorded results (764 from 009B.1 and 254 from 009B.2) were identical in the three runs. Against the committed base evidence, all 764 009B.1 results are unchanged. Of the 246 base 009B.2 results, 234 are unchanged; the other 12 are the observations promoted to assertions (C2 and C4), with the same measured values. The new results are 4 `touch-context.ungated-hover`, 4 `touch-context.gate-isolated` and 4 `clock.performance-now.values` observations. WebKit stays **UNSUPPORTED** for computed colour forcing, with media emulation PASS. Findings 1 to 6 of §5 are unchanged.

The committed evidence is the third run for the 009B.2 probes, the readiness record and the self-test. The 009B.1 evidence files are left as committed, because their results were identical and only real-time trace timestamps differed; the self-test was rerun against that committed set (149/149).

## 9. Second corrective pass: readiness derived from its checks

**Base** `c61c8ea6ddfb3709b1d4184a7984d379de7b61f8`. The independent Codex review of §8 left one blocker: the gate still trusted each route's stored `ready` boolean, so a complete, approved record could admit a route whose readiness checks were absent or failed. The Creative Director authorized resolving that blocker only. No dependency, fixture, probe or validation framework was added or changed; 009B.3 and 009B.4 were not started.

### Correction

| Item | Correction |
|---|---|
| Shared predicate | [`approved.mjs`](../../../experiments/003-button-preflight/scripts/lib/approved.mjs) defines the one readiness predicate: `READINESS_CHECKS` (`harness === true`, `buttons === 6`, `tokensLoaded === true`, strict equality), `readinessFailures(row)` and `routeReady(row)`. A missing, mistyped or other value fails. |
| `environment-check.mjs` | Stores `row.ready = routeReady(row)` for every route, whether the launch succeeded or not, and gates its exit on `results.every(routeReady)`. It has no readiness expression of its own. |
| `readinessBlock()` | After the §8 checks, for every approved route: `ready` must be a boolean, must equal the predicate's result on that row's `harness`, `buttons` and `tokensLoaded` (otherwise the record contradicts itself), and the predicate must pass. Any failure refuses every route, with a reason naming the route and the failing fields. |
| Behaviour change | A route that was not ready now blocks every route, not only itself: a record from an environment check that did not succeed on every route admits nothing. `gate.other-not-ready` was reversed accordingly. |

### Reproduction, before and after

The two new Codex bypass records were not supplied in the repository; R1 and R2 are reconstructed from the reported defect and confirmed as bypasses at the base. Each starts from the committed `environment.json` (complete and approved) and was run through `probe-touch-hover.mjs` in a temporary evidence directory.

| Record | Base `c61c8ea` | Corrected |
|---|---|---|
| R1: every route `ready: true`, `harness`, `buttons` and `tokensLoaded` removed; filter `chromium-headless-shell` | **PASS 20/20, exit 0** | NOT RUN, exit 1: records `ready: true`, contradicting its readiness checks (harness, buttons, tokensLoaded missing) |
| R2: every route `ready: true` with `harness: false`, `buttons: 0`, `tokensLoaded: false`; filter `chromium-headless-shell` | **PASS 20/20, exit 0** | NOT RUN, exit 1: contradicting its readiness checks (each field named with its value) |
| R1 and R2, all routes | — | all four NOT RUN, exit 1 |
| R3: only WebKit not ready, consistently recorded; filter `firefox webkit` (base), `firefox` (corrected) | Firefox **PASS 20/20**, WebKit NOT RUN, exit 1 | Firefox NOT RUN, exit 1: route webkit was not ready |

### Regression checks (82 new, 1 changed)

| Area | Checks |
|---|---|
| Predicate (3) | The predicate is exactly the three checks and rejects `null`, an array, an empty object and a partial row; `environment-check.mjs` imports it, assigns `ready` only from it and gates its exit on it; every route of the recorded readiness evidence has `ready` equal to the predicate, and true |
| Each field, unit (37) | `harness` removed, `false`, `"true"`, `1`, `null`; `buttons` removed, `0`, `5`, `7`, `"6"`, `null`; `tokensLoaded` removed, `false`, `"true"`, `1`, `null`; each once contradicted (`ready: true` kept) and once invalid (`ready: false`). Also `ready` as `"true"`, `1`, `null`, `"false"`, and `ready: false` with every check passing. Each case is applied to each approved route in turn and must be refused for every route, without throwing, with a reason naming the mutated route and the field |
| Codex records, unit (2) | R1 and R2 refused for every route |
| End to end (40) | R1, R2, R3 and all 37 field cases (each on one route, in rotation) as complete approved records through `probe-touch-hover.mjs`: exit 1, all four routes NOT RUN with a reason, no browser started, no PASS printed, committed evidence untouched |
| Changed (1) | `gate.other-not-ready`: a route that was not ready blocks every route |

Against the base `engines.mjs` with the new self-test: **155/231**. The 76 failures are 75 new checks and the reversed `gate.other-not-ready`. The seven new checks that also pass on the base gate are the three predicate checks, which do not exercise the gate, and the four end-to-end non-boolean `ready` cases, which §8 already refused.

### Runs and results

One full run of `run-probes.mjs`, exit 0: readiness passed with no departure; the counts are those of §4 and §8, with no route FAIL or NOT RUN; WebKit stays **UNSUPPORTED** for computed colour forcing; self-test **231/231**. All 1,018 recorded results (764 from 009B.1, 254 from 009B.2) are identical to the committed base evidence, as are every summary's route rows and the readiness record. The probe evidence and the readiness record are left as committed, because only real-time trace timestamps differed in the 009B.1 files; the self-test was rerun against that set (231/231) and its result is the committed `selftest.json`. Findings 1 to 6 of §5 are unchanged.

## 10. Final independent verification and acceptance

Codex's final targeted independent verification of §9 returned **PASS**. On December 4, 2026 the Creative Director accepted Checkpoint 009B.2 at `c0579f2a71e17d175f596b49c3ad4bcee609163e` on the basis of that PASS ([decision](../DECISIONS.md#task-009b2-acceptance)). Code, evidence and results are unchanged by this record.
