# Audit 026 — Task 009B.1 corrective maintenance

**Status** Independent Codex review of this corrective pass: **PASS** at `4c94f5a` (§6) · **Date** December 3, 2026 · **Owner** Claude Code · **Task** 009B.1, accepted ([decision](../DECISIONS.md#task-009b1-acceptance)); bounded corrective pass authorized by the Creative Director · **Base** `9ac858cada50f8a06da6a1516fd77e2b98522841` · **Corrects** [Audit 025](025-task-009b1-native-browser-probes.md) · **Experiment** [`experiments/003-button-preflight/`](../../../experiments/003-button-preflight/README.md)

## 1. Independent review

Codex independently reviewed Task 009B.1 and Audit 025 and returned **PASS WITH FINDINGS**. The review was reported to the Creative Director; it is not in the repository. Its five findings, as given in the corrective authorization:

| # | Finding | Risk |
|---|---|---|
| 1 | Keyboard events must exist before their order is asserted | An order check passed with a missing `keydown` or `keyup` (`findIndex` returns −1, which compares as earlier) |
| 2 | Both focus-sequence click hit-test proofs must be persisted | R1's click steps used a proof but did not store it, so the evidence could not show it held |
| 3 | Unmatched route filters and zero-case execution must exit non-zero | A mistyped route selected nothing, ran nothing and exited 0 |
| 4 | The readiness check must enforce the approved Playwright and browser versions | It recorded versions but passed whatever was installed |
| 5 | Audit 025's description of the any-hover measurement | It said `(any-hover: none)` came from `matchMedia` and CSS; the CSS probe has no any-hover property |

The acceptance of Task 009B.1 stands. The corrective scope is these five findings only: no new dependency, no architecture change, no new checkpoint, and 009B.2 is not started.

## 2. Corrections

| # | Change | Files |
|---|---|---|
| 1 | `ordered(events, ...steps)` in the shared library is true only when every step's event is present and in order. It replaces the order checks of the keyboard probe (Enter: `keydown` < `click` < `keyup`; Space: `keydown` < `keyup` < `click`, which now also requires the `keydown`) and of implicit submission (`keydown` < `click` < `submit`) | `scripts/lib/engines.mjs`, `probe-keyboard-activation.mjs`, `probe-formdata-submitter.mjs` |
| 2 | The `click-sp2` and `click-target` steps of R1 store their full attempt (target, coordinates, hit, proof) in `cases[].steps`, pass or fail; the `r1.*.sequence` observation carries the target, hit and proof without the coordinates. A failed proof still makes the case invalid | `probe-focus-sequence.mjs` |
| 3 | `selectRoutes()` rejects any argument that names no route or engine, and an empty selection; the probe then exits 2 before a browser starts or evidence is written. `routeVerdict()` fails a route that returned no case list, no case or no assertion | `scripts/lib/engines.mjs` |
| 4 | `lib/approved.mjs` holds the approved values (Playwright `1.65.1`; builds `chromium` and `chromium-headless-shell` `1255` / 159.0.8154.6, `firefox` `1572` / 159.0, `webkit` `2388` / 27.2; the version each route reports) and `checkApproved()`. The readiness check records `approved` and `departures` in `environment.json` and exits 1 on any departure, including a missing value | `scripts/lib/approved.mjs`, `environment-check.mjs` |
| 5 | Audit 025 §4.2 corrected, and §7 added | Audit 025 |

## 3. Regression checks

[`selftest.mjs`](../../../experiments/003-button-preflight/scripts/selftest.mjs) runs last in `run-probes.mjs` and writes `evidence/selftest.json`. A check that throws counts as failed.

| Finding | Checks |
|---|---|
| 1 | Missing `keydown` (Enter, Space, implicit submission), missing `keyup` (Enter, Space) and missing `submit` each fail `ordered()`; a reversed order fails; a complete ordered trace passes. Two of them also run the pre-correction expression, which passed the same trace |
| 2 | For every route and for `#sp1` and `#c5`, both click steps of R1 in `focus-sequence.json` store a proof with the expected target and hit, finite coordinates and `proof: true` |
| 3 | An unknown route, and one unknown among known ones, are rejected; no filter selects 4 routes, `chromium` 2, `firefox` 1; no case list, no case and no assertion each fail the verdict, and a positive control passes. End to end: `probe-focus-sequence.mjs chromuim` exits 2, leaves the summary untouched and creates no directory |
| 4 | The recorded `environment.json` has no departure and records none. From a synthetic compliant record (no departure), each single mutation is reported once: installed Playwright `1.66.0`, locked `playwright-core` `1.64.0`, a Firefox route at 160.0, a missing WebKit route, a Chromium revision `1256`, an absent WebKit build |

**Detection shown.** Run against the accepted evidence at `9ac858c`, before regeneration, the self-test failed 17 of 41 checks: all 16 stored-proof checks (finding 2) and the readiness compliance check (finding 4). The finding 1 and 3 checks exercise the corrected code, and their pre-correction comparisons confirm that the old expressions passed the defective traces. Evidence: [`selftest-pre-correction.json`](../../../experiments/003-button-preflight/evidence/selftest-pre-correction.json).

## 4. Corrective run

Environment as in Audit 025 §2: Windows 11 `10.0.26200`, Node `v24.13.0`, Playwright `1.65.1`, the four managed routes. Evidence cleared, then:

```powershell
node experiments/003-button-preflight/scripts/run-probes.mjs
```

| Step | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Readiness, approved versions | 159.0.8154.6, ready | 159.0.8154.6, ready | 159.0, ready | 27.2, ready |
| Coordinate input (15 cases) | 33/33 | 33/33 | 33/33 | 33/33 |
| Focus sequence (4 cases) | 43/43 | 43/43 | 43/43 | 43/43 |
| Keyboard activation (13 cases) | 32/32 | 32/32 | 32/32 | 32/32 |
| FormData and submitter (9 cases) | 32/32 | 32/32 | 32/32 | 32/32 |

Readiness: every build present, every route ready, zero departures from the approved versions. Self-test: 41/41. `run-probes.mjs` exited 0.

**Reproduction of Audit 025.** All 764 recorded results (140 assertions and 51 observations on each of 4 routes) match the accepted evidence by identifier, kind, outcome, expected and actual value; only the claim wording of the corrected order checks and the new stored proofs differ. The Audit 025 results and findings are unchanged.

## 5. Limitations

- The review itself is not in the repository; the findings are recorded as the corrective authorization gave them.
- The approved versions are enforced by the readiness check only. The probes record the browser version they ran but do not refuse another one; `run-probes.mjs` runs the readiness check first, and each probe can still be run on its own.
- The self-test checks the harness logic and the stored evidence; it does not inject failures into a live browser run.
- The limitations of Audit 025 §6 apply unchanged.

## 6. Independent review of the corrective pass

Codex independently reviewed this corrective maintenance at `4c94f5a5ee9abdb1964df441a45298bf39234cc7` and returned **PASS**, reported to the Creative Director; the review is not in the repository. Its one minor discrepancy is corrected in §2, row 2: the full attempt, coordinates included, is stored in `cases[].steps`, which the finding 2 self-test checks; the `r1.*.sequence` observation never carried the coordinates. The code, the evidence and the results are unchanged by this correction. Recorded with Task 009B.2 ([brief](../tasks/009b-technical-preflight.md#checkpoint-009b2--browser-emulation-and-plain-javascript-clock-preflight)).
