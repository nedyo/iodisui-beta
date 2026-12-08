# Experiment 003 — Button technical preflight (disposable)

Task 009B ([brief](../../docs/archive/tasks/009b-technical-preflight.md)). Native controls and a native reference only, for the
[Audit 024 §9](../../docs/archive/audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions)
tooling prerequisites. Tasks 009B.1–009B.3: native controls and a native reference only, with no dependency of their
own. Task 009B.4 Chunk 2 adds `runtime/`, an isolated private package with the approved exact pins (React 19.3.1,
ReactDOM 19.3.1, React Aria Components 1.23.0, Base UI 1.9.0, esbuild 0.28.2), and a minimal native React fixture.
Chunk 3 adds one bundle per candidate (the native control, React Aria Components, Base UI) with a shared measuring harness, each candidate rendered with its built-in props only, and a capability probe. No component CSS. This folder is disposable and is not a production
structure.

## Layout

| Path | Role |
| --- | --- |
| `fixture/index.html` | Form `F` with `#field`, SP1-shaped `#sp1` (submit, `intent=save`) and SP2-shaped `#sp2` (`type` omitted); form `G` with C3-shaped `#c3` (native `disabled`, `G`'s default button) and C5-shaped `#c5` (`aria-disabled`); form `H` with `#field-h` and C5-shaped default submitter `#c5h`; native reference `#ref`; `#media-probe` |
| `fixture/preflight.css` | Fixture page only. The R2 focus ring on native `:focus-visible`, and CSS-side media probes. Reads the canonical `--io-*` properties; defines no token values |
| `fixture/harness.js` | `window.__preflight`: window capture log of pointer, mouse, touch, key, focus and submit events, and element listeners for enter and leave, with the final `defaultPrevented`; submit log with `event.submitter`, `new FormData(form, submitter)` and `new FormData(form)`; `media()`, `state()` (with the R2 outline and inner band apart), `centre(id)` with hit test, `formDataSubmitterSupport()`, `log()`, `reset()`. Cancels every submit; changes nothing else |
| `scripts/environment-check.mjs` | Task 009B.1 readiness only. Launches every engine route through the locked Playwright, loads the fixture, confirms the harness and tokens, and enforces the approved Playwright and browser versions. Writes `evidence/environment.json` |
| `scripts/lib/approved.mjs` | The approved Playwright, build and route versions, and `checkApproved()` (Audit 026); the shared readiness predicate `routeReady()` used by the environment check and the readiness gate (Audit 027 §9) |
| `scripts/lib/engines.mjs` | Shared: the managed routes and route filter (unknown names rejected), a fresh context per case, attempt proofs, a one-shot canceller, `ordered()` (every event required), the assert/observe/unsupported recorder, the route verdict and status (PASS, FAIL, UNSUPPORTED, NOT RUN; no case or no assertion fails), the readiness gate (Task 009B.2: a route runs only after a successful readiness record and at its approved launched version) and evidence writing |
| `scripts/lib/classify.mjs` | Task 009B.4: `classifyReactL2()` (validity and checks of a React L2-shaped run) and `insertedNodes()`; Chunk 3: `classifyCandidateRow()` (a candidate configuration against its Audit 024 row: meets, departs or n/a per criterion with reasons, from the delivered event traces including `isTrusted`, the AD3 table per input and the native reference in natively disabled rows; invalid without attempt proofs, traces or the native reference), `candidateMeasurement()` (its input from a probe record) and `compareToReference()` (AD5 states against the native reference). Task 009B.2: pure PASS/UNSUPPORTED/FAIL classifiers for hover and forced colours, and the mutation-order comparator, so the self-test can feed them failing records. Task 009B.3: `classifyRenderRun()` (a T4 sample run's validity, including non-blank colour readings, and compliance) and `nameVerdict()` (match, mismatch or invalid) |
| `scripts/probe-coordinate-input.mjs` | 2a and touch delivery (2b): `page.mouse` and `page.touchscreen.tap` at hit-tested coordinates on `#ref`, `#sp1`, `#c3`, `#c5`; pointer-enter on each; the enter-listener diagnostic |
| `scripts/probe-focus-sequence.mjs` | 2d: Tab and Shift+Tab order, `:focus-visible` and the outline at every stop, R1's sequence on `#sp1` and `#c5`; the native-appearance inner-band diagnostic |
| `scripts/probe-keyboard-activation.mjs` | K2/AD4 natively: Enter on key down, Space on key up, single activation and submitter on `#sp1`, `#sp2`, `#c5`, `#ref`; cancellation controls |
| `scripts/probe-formdata-submitter.mjs` | 2e: `FormData(form, submitter)` cases, explicit submission by click and `requestSubmit`, implicit submission through enabled, native disabled and `aria-disabled` default buttons |
| `scripts/probe-touch-hover.mjs` | 009B.2, 2b: `(hover: none)` from `matchMedia` and CSS in a default and a `hasTouch` context, and the `@media (hover: hover)`-gated hover look under mouse input only, with no touch event; a tap control |
| `scripts/probe-forced-colors.mjs` | 009B.2, 2c: forced colours by `emulateMedia` and by context option, `matchMedia`, the CSS probe, computed colours of an author element and a `forced-color-adjust: none` control, the R2 ring and `#c3`; reset control |
| `scripts/probe-clock-mutations.mjs` | 009B.2, plain JavaScript groundwork for item 3: `page.clock` installed and paused, `runFor()`, MutationObserver delivery and order, the 99 ms and 100 ms checkpoints, an early end, reproducibility. No `requestAnimationFrame` |
| `scripts/probe-render-clock.mjs` | 009B.3, item 4: computed colour and background sampled in every real `requestAnimationFrame` in a context without the Playwright clock, from the first frame after a synchronous attribute write for 300 ms; a compliant control and NC1–NC5, three runs each; a control context with the clock installed |
| `scripts/probe-accessible-name.mjs` | 009B.3, item 5: the accessible name of `#sp1` before and after a label change and an aria-hidden spinner, with incorrect-name controls; Playwright's computed name on every route, Chromium's internal accessibility tree through CDP (not platform API exposure); each sample labels its evidence layer; no assistive-technology delivery |
| `runtime/package.json`, `runtime/package-lock.json` | 009B.4: the five approved exact pins and the lockfile. Install with `npm ci --ignore-scripts` (no lifecycle script is needed) |
| `runtime/build.mjs` | 009B.4: esbuild build of `src/native-fixture.jsx` on the production React build into `dist/native-fixture.js` (generated, ignored); returns the bundle's inputs, installed versions and hash. Chunk 3: `buildCandidates()` builds `src/candidate-<id>.jsx` into `dist/candidate-<id>.js` for `native`, `rac` and `base`, each separately, with its inputs and a rebuild hash (`node runtime/build.mjs --candidates`) |
| `runtime/src/capability-harness.jsx`, `runtime/src/candidate-{native,rac,base}.jsx`, `runtime/candidates.html` | 009B.4 Chunk 3: the shared measuring harness (forms `F` and `G`, `#cand`, `#plain`, `#after`, the native reference `#ref`; handler, event, submit and announcement-source logs; `window.__cap`) and one entry per candidate mapping a configuration to that candidate's built-in props only. No adapter glue: lines exempt from the static check are marked `cap:allow` with their reason. `candidates.html?c=<id>` loads one bundle |
| `runtime/src/native-fixture.jsx`, `runtime/fixture.html` | 009B.4: native `<button>` and a status sibling that shows its label 100 ms after the commit that mounts it; `window.__react` commit log (layout-effect marks taking each commit's mutations), outside log, pending-work state and checkpoints. Variants `?delay=N`, `?outside=1` for negative controls |
| `scripts/probe-react-commits.mjs` | 009B.4, item 3: builds the bundle, then React commit and mutation logging under the installed, paused clock with verified flushing of pending React work; L2b and L2c shapes at exactly 99 and 100 ms; negative controls; reproducibility per route and across routes; real-clock isolation with React loaded. Not in `run-probes.mjs` |
| `scripts/probe-candidate-capabilities.mjs` | 009B.4 Chunk 3: builds the candidate bundles and runs the static no-glue check, then per candidate and configuration: AD1 attributes and `ref`; default `type`; Tab; click, tap, Enter, Space and implicit submission with attempt proofs, and click and tap on the native reference in C3 and C4; the AD5 sequence against the native reference; state changes with node identity, focus, announcement sources and computed names. Two complete runs per route; the capability matrix compared across routes. Not in `run-probes.mjs`. Results: [Audit 030](../../docs/archive/audits/030-task-009b4-candidate-capabilities.md) |
| `runtime/src/candidate-native-guard.jsx`, `runtime/src/candidate-base-loading.jsx` | Button Minimal Behavior Engine Experiment (December 7, 2026). Native HTML with the smallest unavailable-state guard, and Base UI with loading mapped through `disabled` and `focusableWhenDisabled`. Both run in the unchanged shared harness, with every added behavior line marked `glue:`. `build.mjs --engine` builds them (`ENGINE_CANDIDATES`), with minified and gzip sizes |
| `scripts/probe-button-engine.mjs` | The same experiment, rows C0, C1, C4, C5 and C7 and their state changes and recovery. It asserts exactly-once activation, blocking (implicit submission included), focusability, focus retention, the stable name, no announcement source and recovery. Traces are diagnostics only. Two runs per route. Not in `run-probes.mjs`. Results: [Audit 031](../../docs/archive/audits/031-button-minimal-behavior-engine-experiment.md) |
| `scripts/run-probes.mjs` | Removes the previous readiness record, runs the environment check, the nine probes and the self-test; exit 0 only if all pass (a probe passes when every route is PASS or UNSUPPORTED) |
| `scripts/selftest.mjs` | Regression checks for the false-pass conditions of the independent review (Audit 026), and the 009B.2 checks of the readiness gate (end to end in a temporary directory), statuses and classifiers (Audit 027), then the 009B.3 and 009B.4 classifiers, gates and evidence. Writes `evidence/selftest.json`; `evidence/selftest-pre-correction.json` is its result on the evidence accepted before the correction |
| `evidence/environment.json` | Readiness evidence (no local paths) |
| `evidence/<route>/<probe>.json`, `evidence/<probe>.summary.json` | Per route: status, cases with attempt proofs, full event traces, `state()` snapshots and checkpoints, every assertion, observation and unsupported capability, and the reason for a NOT RUN. Summary: status and counts per route. Results: [Audit 025](../../docs/archive/audits/025-task-009b1-native-browser-probes.md), [Audit 027](../../docs/archive/audits/027-task-009b2-emulation-and-clock-preflight.md), [Audit 028](../../docs/archive/audits/028-task-009b3-render-clock-and-accessible-name.md) |

The fixture links `../../../packages/tokens/generated/tokens.css` read-only. Playwright is loaded from the existing locked package in
`packages/tokens/browser/` (`1.65.1`, exact pin and lockfile); this folder has no `package.json`.

## Engine routes (Task 009B.1)

Task 009B uses the Playwright-managed builds of the `1.65.1` pin only (Creative Director, December 3, 2026). System
Chrome and Firefox are not used.

| Engine | Build | Launch | Version |
| --- | --- | --- | --- |
| Chromium | `chromium_headless_shell-1255`, Chrome Headless Shell | `chromium.launch()` (default headless) | 159.0.8154.6 |
| Chromium | `chromium-1255`, Chrome for Testing | `chromium.launch({ channel: "chromium" })` | 159.0.8154.6 |
| Firefox | `firefox-1572`, Playwright Firefox | `firefox.launch()` | 159.0 |
| WebKit | `webkit-2388`, Playwright WebKit | `webkit.launch()` | 27.2 |

The script exits 0 only when all four builds are in the Playwright cache and every route loads the fixture.

## Planned experiment files (not created; each needs authorization of its checkpoint)

None. The Button Comparative Pilot is superseded (December 7, 2026) and will not be run.

## Reproduce

Requirements: Node 22+ (24.13 used) and `npm run browsers:install --prefix packages/tokens` already run. From the
workspace root, install the browser builds with the pinned CLI (no package, lockfile or version change), then check:

```powershell
node packages/tokens/browser/node_modules/playwright/cli.js install chromium firefox webkit
```

```powershell
node experiments/003-button-preflight/scripts/environment-check.mjs
```

Then run every probe on every route (rewrites `evidence/`). Each route is reported PASS, FAIL,
UNSUPPORTED or NOT RUN per probe; a route without a successful readiness record at the approved versions is NOT RUN. A single probe runs on its own, and
route or engine names limit it, for example `probe-focus-sequence.mjs webkit`; a limited run rewrites the probe's
summary with only those routes. An unknown name exits 2 and writes nothing.

```powershell
node experiments/003-button-preflight/scripts/run-probes.mjs
```

Run the install in an ordinary user shell. An install from a sandboxed agent shell can land in a private copy of
`AppData` that only the sandbox sees; Windows then fails to start Chrome for Testing and Firefox with "side-by-side
configuration is incorrect" (Task 009B.1).

### React runtime (Task 009B.4 Chunk 2)

After the readiness check, install the runtime without lifecycle scripts and run the React probe and the self-test. The
probe builds the bundle first. It is not part of `run-probes.mjs`, which stays the native suite.

```powershell
npm ci --ignore-scripts --prefix experiments/003-button-preflight/runtime
```

```powershell
node experiments/003-button-preflight/scripts/probe-react-commits.mjs
```

```powershell
node experiments/003-button-preflight/scripts/selftest.mjs
```

### Button Minimal Behavior Engine Experiment

After the runtime install and the readiness check:

```powershell
node experiments/003-button-preflight/scripts/probe-button-engine.mjs
```
