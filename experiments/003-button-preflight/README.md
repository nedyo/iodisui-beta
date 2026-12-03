# Experiment 003 — Button technical preflight (disposable)

Task 009B ([brief](../../docs/tasks/009b-technical-preflight.md)). Native controls and a native reference only, for the
[Audit 024 §9](../../docs/audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions)
tooling prerequisites. No behavior engine, no React, no component CSS, no new dependency and no install step. This
folder is disposable and is not a production structure.

## Layout

| Path | Role |
| --- | --- |
| `fixture/index.html` | Form `F` with `#field`, SP1-shaped `#sp1` (submit, `intent=save`) and SP2-shaped `#sp2` (`type` omitted); form `G` with C3-shaped `#c3` (native `disabled`, `G`'s default button) and C5-shaped `#c5` (`aria-disabled`); form `H` with `#field-h` and C5-shaped default submitter `#c5h`; native reference `#ref`; `#media-probe` |
| `fixture/preflight.css` | Fixture page only. The R2 focus ring on native `:focus-visible`, and CSS-side media probes. Reads the canonical `--io-*` properties; defines no token values |
| `fixture/harness.js` | `window.__preflight`: window capture log of pointer, mouse, touch, key, focus and submit events, and element listeners for enter and leave, with the final `defaultPrevented`; submit log with `event.submitter`, `new FormData(form, submitter)` and `new FormData(form)`; `media()`, `state()` (with the R2 outline and inner band apart), `centre(id)` with hit test, `formDataSubmitterSupport()`, `log()`, `reset()`. Cancels every submit; changes nothing else |
| `scripts/environment-check.mjs` | Task 009B.1 readiness only. Launches every engine route through the locked Playwright, loads the fixture, confirms the harness and tokens, and enforces the approved Playwright and browser versions. Writes `evidence/environment.json` |
| `scripts/lib/approved.mjs` | The approved Playwright, build and route versions, and `checkApproved()` (Audit 026) |
| `scripts/lib/engines.mjs` | Shared: the managed routes and route filter (unknown names rejected), a fresh context per case, attempt proofs, a one-shot canceller, `ordered()` (every event required), the assert/observe recorder, the route verdict (no case or no assertion fails) and evidence writing |
| `scripts/probe-coordinate-input.mjs` | 2a and touch delivery (2b): `page.mouse` and `page.touchscreen.tap` at hit-tested coordinates on `#ref`, `#sp1`, `#c3`, `#c5`; pointer-enter on each; the enter-listener diagnostic |
| `scripts/probe-focus-sequence.mjs` | 2d: Tab and Shift+Tab order, `:focus-visible` and the outline at every stop, R1's sequence on `#sp1` and `#c5`; the native-appearance inner-band diagnostic |
| `scripts/probe-keyboard-activation.mjs` | K2/AD4 natively: Enter on key down, Space on key up, single activation and submitter on `#sp1`, `#sp2`, `#c5`, `#ref`; cancellation controls |
| `scripts/probe-formdata-submitter.mjs` | 2e: `FormData(form, submitter)` cases, explicit submission by click and `requestSubmit`, implicit submission through enabled, native disabled and `aria-disabled` default buttons |
| `scripts/run-probes.mjs` | Runs the environment check, the four probes and the self-test; exit 0 only if all pass |
| `scripts/selftest.mjs` | Regression checks for the false-pass conditions of the independent review (Audit 026). Writes `evidence/selftest.json`; `evidence/selftest-pre-correction.json` is its result on the evidence accepted before the correction |
| `evidence/environment.json` | Readiness evidence (no local paths) |
| `evidence/<route>/<probe>.json`, `evidence/<probe>.summary.json` | Per route: cases with attempt proofs, full event traces and `state()` snapshots, every assertion and observation. Summary: counts per route. Results: [Audit 025](../../docs/audits/025-task-009b1-native-browser-probes.md) |

The fixture links `../../../src/tokens/tokens.css` read-only. Playwright is loaded from the existing locked package in
`tooling/tokens/browser/` (`1.65.1`, exact pin and lockfile); this folder has no `package.json`.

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

The 009B.1 probe extension created `lib/engines.mjs` and the coordinate-input, focus-sequence, keyboard-activation and
FormData probes (above). Touch delivery is in `probe-coordinate-input.mjs`.

| File | Audit 024 §9 item |
| --- | --- |
| `scripts/probe-touch-hover.mjs` | 2b. `(hover: none)` behavior, from both `matchMedia` and CSS, checked separately from touch delivery |
| `scripts/probe-forced-colors.mjs` | 2c. `emulateMedia({ forcedColors: "active" })` per engine: `matchMedia`, CSS probe and computed ring |
| `scripts/probe-render-clock.mjs` | 4. Whether `requestAnimationFrame` runs on the real clock when the clock is not installed, and is replaced when it is |
| `scripts/probe-accessibility.mjs` | 5. Accessible name and accessibility evidence available per engine (`ariaSnapshot` and others), on native buttons |

Item 1 (candidate versions) and item 3 (React commits under the emulated clock) need React and the candidate engines,
which need separate dependency authorization.

## Reproduce

Requirements: Node 22+ (24.13 used) and `npm run browsers:install --prefix tooling/tokens` already run. From the
workspace root, install the browser builds with the pinned CLI (no package, lockfile or version change), then check:

```powershell
node tooling/tokens/browser/node_modules/playwright/cli.js install chromium firefox webkit
```

```powershell
node experiments/003-button-preflight/scripts/environment-check.mjs
```

Then run every probe on every route (rewrites `evidence/`; about two minutes). A single probe runs on its own, and
route or engine names limit it, for example `probe-focus-sequence.mjs webkit`; a limited run rewrites the probe's
summary with only those routes. An unknown name exits 2 and writes nothing.

```powershell
node experiments/003-button-preflight/scripts/run-probes.mjs
```

Run the install in an ordinary user shell. An install from a sandboxed agent shell can land in a private copy of
`AppData` that only the sandbox sees; Windows then fails to start Chrome for Testing and Firefox with "side-by-side
configuration is incorrect" (Task 009B.1).
