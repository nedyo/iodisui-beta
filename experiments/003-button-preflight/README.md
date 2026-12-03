# Experiment 003 — Button technical preflight (disposable)

Task 009B ([brief](../../docs/tasks/009b-technical-preflight.md)). Native controls and a native reference only, for the
[Audit 024 §9](../../docs/audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions)
tooling prerequisites. No behavior engine, no React, no component CSS, no new dependency and no install step. This
folder is disposable and is not a production structure.

## Layout

| Path | Role |
| --- | --- |
| `fixture/index.html` | Form `F` with `#field`, SP1-shaped `#sp1` (submit, `intent=save`) and SP2-shaped `#sp2` (`type` omitted); form `G` with C3-shaped `#c3` (native `disabled`) and C5-shaped `#c5` (`aria-disabled`); native reference `#ref`; `#media-probe` |
| `fixture/preflight.css` | Fixture page only. The R2 focus ring on native `:focus-visible`, and CSS-side media probes. Reads the canonical `--io-*` properties; defines no token values |
| `fixture/harness.js` | `window.__preflight`: window capture log of pointer, mouse, touch, key and focus events; submit log with `event.submitter`, `new FormData(form, submitter)` and `new FormData(form)`; `media()`, `state()`, `centre(id)` with hit test, `formDataSubmitterSupport()`, `log()`, `reset()`. Cancels every submit; changes nothing else |
| `scripts/environment-check.mjs` | Task 009B.1 readiness only. Launches every engine route through the locked Playwright, loads the fixture, confirms the harness and tokens. Writes `evidence/environment.json` |
| `evidence/environment.json` | Readiness evidence (no local paths) |

The fixture links `../../../src/tokens/tokens.css` read-only. Playwright is loaded from the existing locked package in
`tooling/tokens/browser/` (`1.65.1`, exact pin and lockfile); this folder has no `package.json`.

## Engine routes (Task 009B.1)

| Engine | Route | Status at 009B.1 |
| --- | --- | --- |
| Chromium | Playwright build `chromium-1255` (Chrome for Testing 159.0.8154.6) | Absent from the Playwright cache |
| Chromium | System Chrome, `chromium.launch({ channel: "chrome" })` | Ready, 158.0.8127.36 |
| Firefox | Playwright build `firefox-1572` (159.0) | Absent from the Playwright cache |
| Firefox | System Firefox, `firefox.launch({ channel: "moz-firefox" })`, WebDriver BiDi | Ready, 161.0 |
| WebKit | Playwright build `webkit-2388` (27.2) | Ready |

The script exits 0 when each engine has at least one ready route. Which route counts as "the pinned Playwright
`1.65.1` build" is a Creative Director decision recorded in the brief.

## Planned experiment files (not created; each needs authorization of its checkpoint)

| File | Audit 024 §9 item |
| --- | --- |
| `scripts/lib/engines.mjs` | Shared: the approved engine routes, fixture loading and evidence writing |
| `scripts/probe-coordinate-input.mjs` | 2a. `page.mouse` at `centre()` coordinates on `#c3` and `#c5`, hit test first; events and submits delivered, against `#ref` |
| `scripts/probe-touch-hover.mjs` | 2b. Touch delivery (`hasTouch`, `page.touchscreen.tap`) and `(hover: none)` checked separately, from both `matchMedia` and CSS |
| `scripts/probe-forced-colors.mjs` | 2c. `emulateMedia({ forcedColors: "active" })` per engine: `matchMedia`, CSS probe and computed ring |
| `scripts/probe-focus-sequence.mjs` | 2d. R1's keyboard and pointer sequence on the native buttons: `state()` at every step |
| `scripts/probe-formdata-submitter.mjs` | 2e. `formDataSubmitterSupport()`, then click, Enter, Space and implicit Enter from `#field` |
| `scripts/probe-render-clock.mjs` | 4. Whether `requestAnimationFrame` runs on the real clock when the clock is not installed, and is replaced when it is |
| `scripts/probe-accessibility.mjs` | 5. Accessible name and accessibility evidence available per engine (`ariaSnapshot` and others), on native buttons |
| `evidence/<engine>/*.json` | Per-probe results |

Item 1 (candidate versions) and item 3 (React commits under the emulated clock) need React and the candidate engines,
which need separate dependency authorization.

## Reproduce

Requirements: Node 22+ (24.13 used), `npm run browsers:install --prefix tooling/tokens` already run, Google Chrome
and Mozilla Firefox at their default Windows paths. From the workspace root:

```powershell
node experiments/003-button-preflight/scripts/environment-check.mjs
```
