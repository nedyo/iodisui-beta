# 009B — Technical preflight (Button pilot)

**Status** Checkpoint **009B.1 — Browser and tooling preflight: authorized** by the Creative Director on December 3, 2026, extended the same day to the download of the Playwright-managed browser builds and then to [native browser probes](#native-browser-probes-extension). **Completed and accepted** by the Creative Director on December 3, 2026 at `a07e94a` ([decision](../DECISIONS.md#task-009b1-acceptance)). Its corrective maintenance passed an independent Codex review at `4c94f5a`. Checkpoint **009B.2 — Browser emulation and plain JavaScript clock preflight: authorized** by the Creative Director on December 3, 2026; **completed and accepted** on December 4, 2026 at `c0579f2`, on the final independent Codex PASS ([decision](../DECISIONS.md#task-009b2-acceptance)). Checkpoint **009B.3 — Render clock and accessibility evidence: authorized** by the Creative Director on December 4, 2026; **completed and accepted** the same day at `6367b11` ([decision](../DECISIONS.md#task-009b3-acceptance)). No checkpoint is active. The [established capabilities and remaining limitations](#consolidated-outcome-of-009b1009b3) of 009B.1–009B.3 are consolidated below. Checkpoint **009B.4 — Candidate versions and React runtime preflight:** Chunk 1 (dependency authorization proposal) **accepted** by the Creative Director on December 4, 2026, with five exact experimental pins approved; **Chunk 2 — React runtime preflight: authorized** the same day; **completed and accepted** the same day at `53f7d72`, after an independent Codex review (PASS WITH FINDINGS), subject to a documentation correction of the mutation attribution claims, now applied ([decision](../DECISIONS.md#task-009b4-chunk-2-acceptance) · [Audit 029](../audits/029-task-009b4-react-runtime-preflight.md)). **Chunk 3 — Candidate Capabilities: authorized** on December 4, 2026; **completed and accepted** on December 6, 2026 at `88bd775`, on the final independent Codex PASS ([decision](../DECISIONS.md#task-009b4-chunk-3-acceptance) · [Audit 030](../audits/030-task-009b4-candidate-capabilities.md)). **Task 009B Technical Preflight: completed and accepted** by the Creative Director on December 6, 2026 ([closure](#task-009b-closure)). No checkpoint is active. The Button Comparative Pilot is pending the Audit 030 §7 contract decisions and explicit authorization. Task 009A is accepted and is not reopened.

**Owner** Claude Code · **Base** `c2a8b5abb055277be354e02b6079a3f24beda8ca` on `master` · **Proposal** [decision register](../DECISIONS.md#proposed-task-009b-technical-preflight) · **Prerequisites** [Audit 024 §9](../audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) · **Experiment** [`experiments/003-button-preflight/`](../../../experiments/003-button-preflight/README.md)

## Objective

Establish, before the Button pilot runs, whether the Audit 024 fixture is feasible with the approved validation tooling: the preflight prerequisites of Audit 024 §9. Task 009B does not select a behavior engine and does not implement a component.

## Checkpoint 009B.1 — Browser and tooling preflight (accepted)

### Scope

- Record this brief and the active checkpoint.
- Verify the existing locked Playwright `1.65.1` tooling and the availability of Chromium, Firefox and WebKit to it.
- **Browser builds (authorized by the Creative Director on December 3, 2026, after the first report).** Download the official Playwright-managed browser builds that match the existing `1.65.1` pin, and use the Playwright-managed Chromium, Firefox and WebKit for Task 009B. Record the exact versions and installation commands.
- Prepare an isolated experiment directory with minimal HTML, CSS and JavaScript fixtures for the native control and the native reference.

### Out of scope

Upgrading Playwright, new npm dependencies, changes to package manifests, lockfiles or pins, system-browser routes for Task 009B, production components, React, behavior engines, running the §9 experiments, changes to `tokens/`, `src/tokens/`, `tooling/`, the existing validation suites or CI, and repeating the Task 009A research.

### Acceptance criteria

1. The working tree is clean and `master` equals `origin/master` at the base commit before work starts.
2. The pinned, locked and installed Playwright versions in `tooling/tokens/browser/` are all `1.65.1`, and no package manifest or lockfile is changed.
3. The Playwright-managed builds expected by `1.65.1` are installed with the pinned CLI, and the exact versions and commands are recorded.
4. Each managed route launches through Playwright `1.65.1` and loads the fixture with its harness and the canonical tokens.
5. `experiments/003-button-preflight/` holds the fixtures, a readiness script and its evidence, has no `package.json`, and sits outside the token validation workflow's path filters.
6. The planned experiment files and the blockers are reported.

### Validation

`node experiments/003-button-preflight/scripts/environment-check.mjs`, which exits 0 only when every managed build is present and every route loads the fixture, run both from an ordinary user shell and from the agent shell. `git status` shows only the files of this checkpoint, and nothing under `tooling/`, `tokens/`, `src/` or `.github/` changes. Documentation and an experiment folder outside the CI paths need no rerun of the token suites.

### Result

- **Tooling.** Playwright pinned, locked and installed `1.65.1` (`playwright-core` `1.65.1`). Node `v24.13.0`, Windows 11 `10.0.26200`, x64.
- **First check, before the download.** Only `webkit-2388` was in the Playwright cache. System Chrome 158.0.8127.36 (`channel: "chrome"`) and system Firefox 161.0 (`channel: "moz-firefox"`) were reachable; they are not used for Task 009B.
- **Installation command,** from the workspace root, with the pinned CLI (no npm install, no version change). Planned first with `--dry-run`:

  ```powershell
  node tooling/tokens/browser/node_modules/playwright/cli.js install chromium firefox webkit
  ```

  Sources: `https://cdn.playwright.dev/builds/cft/159.0.8154.6/win64/chrome-win64.zip` (207.3 MiB), `https://cdn.playwright.dev/builds/cft/159.0.8154.6/win64/chrome-headless-shell-win64.zip` (123.8 MiB), `https://cdn.playwright.dev/dbazure/download/playwright/builds/firefox/1572/firefox-win64.zip` (126.1 MiB). WebKit `2388`, FFmpeg `1013` and winldd `1007` were already present.
- **Installed builds** (`%LOCALAPPDATA%\ms-playwright`):

  | Playwright build | Browser | Version | Launch |
  |---|---|---|---|
  | `chromium_headless_shell-1255` | Chrome Headless Shell | 159.0.8154.6 | `chromium.launch()` (default headless) |
  | `chromium-1255` | Chrome for Testing | 159.0.8154.6 | `chromium.launch({ channel: "chromium" })` |
  | `firefox-1572` | Playwright Firefox | 159.0 | `firefox.launch()` |
  | `webkit-2388` | Playwright WebKit | 27.2 | `webkit.launch()` |

- **Readiness.** All four routes launch and load the fixture, the harness and `tokens.css`, from the user shell and from the agent shell. Evidence: [`environment.json`](../../../experiments/003-button-preflight/evidence/environment.json).
- **Sandbox finding.** The first install, run from the sandboxed agent shell, landed in a private copy of `AppData` that only the sandbox sees. The headless shell and WebKit launched there, but Chrome for Testing and Firefox failed with Windows "side-by-side configuration is incorrect" (SideBySide event 33: dependent assemblies `159.0.8154.6` and `mozglue` not found), and an ordinary user shell saw no new builds. Rerunning the same command in the user's Terminal panel installed them in the real cache. The application log shows the same SideBySide failure for `chromium-1243` in October 2026. Browser installs must run from an ordinary user shell. The sandbox copy is left as it is.

### Native browser probes (extension)

**Authorized** by the Creative Director on December 3, 2026, after the 009B.1 report, as a continuation of 009B.1.

- **Scope.** Implement and run minimal probes of the native control and native reference on the three engines: coordinate mouse and touch on enabled, native disabled and `aria-disabled` controls bypassing locator actionability; hit tests, focus preconditions, attempted input versus delivered events, and activation; pointer-enter on a native disabled control without assuming uniform delivery; Tab, Shift+Tab and native `:focus-visible`; Enter key-down and Space key-up timing, single activation and native suppression; explicit and implicit submission, including a disabled default submitter; `SubmitEvent.submitter` and `new FormData(form, submitter)`. Positive reference cases. Executable scripts, assertions and event traces are kept.
- **Out of scope.** As for 009B.1; also forced colours, `(hover: none)` behavior, the render clock, accessibility evidence and any candidate engine.
- **Acceptance.** Each probe runs on every managed route through the pinned Playwright, records the attempt proof apart from the delivered events, and writes its assertions, observations and traces to `evidence/`; per-browser results and limitations are reported.
- **Validation.** `node experiments/003-button-preflight/scripts/run-probes.mjs` exits 0. Nothing under `tooling/`, `tokens/`, `src/` or `.github/` changes.
- **Result.** 140/140 assertions on each of Chrome Headless Shell, Chrome for Testing, Firefox and WebKit; no invalid case; 51 observations per route. [Audit 025](../audits/025-task-009b1-native-browser-probes.md) has the per-browser results, findings and limitations. This covers Audit 024 §9 items 2a, 2d, 2e and the touch-delivery half of 2b, natively.

### Corrective maintenance after the independent review

**Authorized** by the Creative Director on December 3, 2026, as a bounded corrective pass on the accepted checkpoint. The acceptance stands.

- **Scope.** Correct only the five findings of the independent Codex review (PASS WITH FINDINGS): order assertions that passed with missing events, unstored click hit-test proofs, unmatched route filters and zero-case runs that exited 0, readiness without version enforcement, and the Audit 025 any-hover description. Add regression checks for the false-pass conditions; rerun the readiness check and all four routes.
- **Out of scope.** New dependencies, architecture changes, additional checkpoints and 009B.2.
- **Validation.** `node experiments/003-button-preflight/scripts/run-probes.mjs` exits 0, including the self-test.
- **Result.** Readiness passes with zero departures from the approved versions; 140/140 assertions on each route; self-test 41/41 (17 of 41 failed on the accepted evidence before the correction); all 764 recorded results reproduce Audit 025. [Audit 026](../audits/026-task-009b1-corrective-maintenance.md)
- **Independent review.** Codex reviewed the corrective pass at `4c94f5a` and returned **PASS**. Its minor wording discrepancy, Audit 026's statement that the R1 click coordinates are also in the `r1.*.sequence` observation, was corrected with 009B.2: they are stored in `cases[].steps` only ([Audit 026 §6](../audits/026-task-009b1-corrective-maintenance.md#6-independent-review-of-the-corrective-pass)).

### Blockers and open points

Per-checkpoint record. The [consolidated outcome](#consolidated-outcome-of-009b1009b3) gives the current list across 009B.1–009B.3.

1. **Dependencies.** §9 items 1 and 3 need React, React Aria Components and Base UI, which need separate dependency authorization.
2. **Default Chromium.** Playwright's default headless Chromium is Chrome Headless Shell; Chrome for Testing needs `channel: "chromium"`. 009B.2 runs both, as 009B.1 did; they gave the same results.
3. **Environment.** The browser cache is per user and machine and is not part of the repository; another machine needs the installation command above. The existing token regression suite still drives system Chrome and Firefox; it is unchanged.
4. **Probe findings for later checkpoints** ([Audit 025 §5](../audits/025-task-009b1-native-browser-probes.md#5-findings)). `onPointerEnter` evidence needs a listener on the element in Chromium and WebKit; Playwright WebKit does not focus buttons on click or tap; WebKit drops an author `box-shadow` on a native-appearance button, so R2's inner band must be checked on the component surface; touch details differ by browser.
5. **Render-clock and name findings for later work** ([Audit 028 §5](../audits/028-task-009b3-render-clock-and-accessible-name.md#5-findings)). T4 needs a context of its own, because the installed clock replaces `requestAnimationFrame`. `requestAnimationFrame` callback cadence can stall, so a run is valid only when its first sample comes under 100 ms after the commit and every colour reading is non-blank. Callback timestamps do not show rendered frames. Firefox reports `performance.now()` in whole milliseconds. A Firefox transition can already be well advanced at the first sample, so the negative controls must keep failing T3 as well as T4. N1 names come from Playwright's DOM computation on every engine, and from Chromium's internal accessibility tree (CDP) on Chromium only; platform accessibility API exposure is not observed. They are sampled per round trip, not per frame; per-frame N1 sampling is open. No result shows assistive-technology delivery.

## Checkpoint 009B.2 — Browser emulation and plain JavaScript clock preflight

**Authorized** by the Creative Director on December 3, 2026, after the independent Codex PASS of the 009B.1 corrective maintenance. **Accepted** by the Creative Director on December 4, 2026 at `c0579f2a71e17d175f596b49c3ad4bcee609163e`, on the final independent Codex PASS of Audit 027 §9 ([decision](../DECISIONS.md#task-009b2-acceptance)). **Owner** Claude Code · **Base** `4c94f5a5ee9abdb1964df441a45298bf39234cc7` · **Evidence** [Audit 027](../audits/027-task-009b2-emulation-and-clock-preflight.md)

### Objective

Complete the native half of Audit 024 §9 item 2 (`(hover: none)` in 2b, forced colours in 2c) and lay the plain JavaScript groundwork for item 3: whether Playwright's emulated clock, MutationObserver delivery and mutation ordering give reproducible observation checkpoints, before any React or candidate engine is involved.

### Scope

- **`(hover: none)` independently of touch delivery.** In a default and a `hasTouch` context, read `(hover: none)` from `matchMedia` and the fixture's CSS probe, and check the computed hover look gated by `@media (hover: hover)` (Audit 024 Q5, P1) under mouse input only, with no touch event in the trace. A tap is a separate control.
- **Forced-colours emulation.** `page.emulateMedia({ forcedColors: "active" })` and a context created with `forcedColors: "active"`: `matchMedia`, the CSS probe, and the computed colour, background, border and `box-shadow` of an author-styled element and of a `forced-color-adjust: none` control, the R2 ring on `#sp1` reached by Tab, and native disabled `#c3`. Media emulation and computed colour forcing are reported apart.
- **Clock and mutations in plain JavaScript.** `page.clock` installed before load and paused; controlled advancement with `runFor`; MutationObserver delivery timing; record order against the order of the mutations; the 99 ms and exactly-100 ms checkpoints of the L2b shape; an L2d-shaped early end; reproducibility across fresh contexts.
- Reuse the 009B.1 fixture, runner and four approved routes. Readiness of the approved versions is required before any evidence is collected; a route that fails it is NOT RUN. Each route is reported PASS, FAIL, UNSUPPORTED or NOT RUN per probe, with positive and negative controls, executable scripts, machine-readable results and traces.

### Out of scope

New dependencies, React, candidate engines, `requestAnimationFrame` and any real render-clock sampling (item 4), accessible-name and accessibility probes (item 5), checkpoints 009B.3 and 009B.4, real forced-colours modes (Windows Contrast Themes) and real touch hardware, changes to the 009B.1 fixture files, `tokens/`, `src/tokens/`, `tooling/`, the token suites and CI.

### Acceptance criteria

1. The working tree is clean and `master` equals `origin/master` at the base commit before work starts.
2. The probes load Playwright from the locked `1.65.1` package; no manifest, lockfile, pin or fixture file changes.
3. A route runs only after a successful readiness check of the approved Playwright and browser versions and a live check of the launched browser's version; otherwise it is NOT RUN with its reason, and the probe exits non-zero. A self-test demonstrates this end to end against a failed and a missing readiness record, without touching the committed evidence.
4. Each probe has positive and negative controls, and a capability a route lacks is UNSUPPORTED only when the controls pass; any inconsistency is FAIL. The classifiers and the readiness gate are fed their failing conditions in the self-test.
5. Every route reports a status for each probe, and the evidence holds per-route cases, traces, assertions and observations.
6. The 009B.1 probes still give 140/140 assertions per route and reproduce their recorded results.

### Validation

`node experiments/003-button-preflight/scripts/run-probes.mjs` exits 0: readiness, the four 009B.1 probes, the three 009B.2 probes and the self-test. Nothing under `tooling/`, `tokens/`, `src/` or `.github/` changes.

### Result

Readiness passed with no departure. Statuses, from [Audit 027](../audits/027-task-009b2-emulation-and-clock-preflight.md):

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `touch-hover` | PASS 20/20 | PASS 20/20 | PASS 20/20 | PASS 20/20 |
| `forced-colors` | PASS 22/22 | PASS 22/22 | PASS 22/22 | UNSUPPORTED 18/18 (computed forcing) |
| `clock-mutations` | PASS 15/15 | PASS 15/15 | PASS 15/15 | PASS 15/15 |

009B.1 probes: 140/140 on each route, all 764 recorded results reproduced. Self-test 231/231 after the second corrective pass ([Audit 027 §9](../audits/027-task-009b2-emulation-and-clock-preflight.md#9-second-corrective-pass-readiness-derived-from-its-checks): readiness derived from its checks), 149/149 before it. Counts after the corrective pass for the independent Codex FAIL ([Audit 027 §8](../audits/027-task-009b2-emulation-and-clock-preflight.md#8-corrective-pass-after-the-independent-codex-fail)): a fail-closed readiness gate, and the ungated hover marker, `performance.now()` advancement and the observer batch boundaries asserted; the original pass gave 18/18, 13/13 and 82/82. Three corrective runs gave identical results for all 1,018 recorded results. `(hover: none)` matches in a `hasTouch` context on every route and suppresses the gated hover look, while `:hover` itself still matches under the mouse and after a tap. Forced-colours media emulation works on every route; computed colour forcing works on both Chromium routes and Firefox, not on WebKit. The emulated clock, MutationObserver delivery and ordering are deterministic on every route.

## Checkpoint 009B.3 — Render clock and accessibility evidence

**Authorized** by the Creative Director on December 4, 2026, with the acceptance of 009B.2. **Accepted** by the Creative Director on December 4, 2026 at `6367b11f3869172db19b780d44806e87fb1af7d7`, subject to one documentation correction in Audit 028 §8 ([decision](../DECISIONS.md#task-009b3-acceptance)). **Owner** Claude Code · **Base** `c0579f2a71e17d175f596b49c3ad4bcee609163e` · **Evidence** [Audit 028](../audits/028-task-009b3-render-clock-and-accessible-name.md)

### Objective

Two minimal feasibility probes for Audit 024 §9 items 4 and 5: whether T4 can sample on a real render clock, and whether N1 can sample accessible names on every approved route. They establish the tooling, not the T4 or N1 criteria.

### Scope

- **T4, real render clock.** A separate context without the fake clock. Computed styles sampled in real `requestAnimationFrame` callbacks, from the first frame after a synchronous attribute write, for at least 300 ms. A compliant colour switch and non-compliant transitions (the Audit 024 NC1–NC5 rules) as positive and negative controls. Frame timestamps and measured values kept.
- **N1, accessible-name inspection.** Accessible names of native `#sp1` on all four routes, before and after a controlled name change, with an incorrect-name negative control. Accessible-name evidence is kept apart from actual assistive-technology delivery.
- Reuse the existing readiness gate, fixture, runner and pinned Playwright. Extend the readiness infrastructure only if a concrete defect blocks execution. Executable evidence, per-route results and measurement limitations are kept.

### Out of scope

React, new dependencies, candidate engines, the full T4 and N1 acceptance suites (the Button, surfaces, modes, states, compositing, contrast, per-frame names through loading), production components, changes to the 009B.1 fixture files, `tokens/`, `src/tokens/`, `tooling/`, the token suites and CI, and 009B.4.

### Acceptance criteria

1. The working tree is clean and `master` equals `origin/master` at the base commit before work starts.
2. The probes load Playwright from the locked `1.65.1` package; no manifest, lockfile, pin or fixture file changes; the readiness gate is unchanged.
3. T4: the sampling context has no installed clock, shown against a control context in which the clock is installed; the compliant control is classified compliant and each negative control non-compliant through its components; a run that is not valid evidence is never compliant; every sample's frame timestamp and measured values are kept.
4. N1: every route reports names before and after the change; incorrect names never match; each sample names its evidence layer; no result is presented as assistive-technology delivery.
5. Every route reports PASS, FAIL, UNSUPPORTED or NOT RUN per probe; the self-test feeds the new classifiers their failing conditions and shows the gate end to end on both probes.

### Validation

`node experiments/003-button-preflight/scripts/run-probes.mjs` exits 0: readiness, the nine probes and the self-test. Nothing under `tooling/`, `tokens/`, `src/` or `.github/` changes.

### Result

Readiness passed with no departure. Statuses, from [Audit 028](../audits/028-task-009b3-render-clock-and-accessible-name.md):

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `render-clock` | PASS 48/48 | PASS 48/48 | PASS 48/48 | PASS 48/48 |
| `accessible-name` | PASS 11/11 | PASS 11/11 | UNSUPPORTED 7/7 (browser tree) | UNSUPPORTED 7/7 (browser tree) |

The 009B.1 and 009B.2 probes reproduce their committed results; self-test 269/269 (38 new), 286/286 after the corrective pass. Six full runs gave identical assertions. T4 sampling on the real render clock works on every route: the compliant control and NC1–NC5 are classified correctly by component in 84 of 84 runs, and the installed clock replaces `requestAnimationFrame`, so T4 needs its own context. Callback cadence can stall (a 250 ms gap between `requestAnimationFrame` callbacks on Chrome for Testing), so a run counts only when its first sample comes under 100 ms after the commit. Firefox reports `performance.now()` in whole milliseconds. Reliable names on all four routes come from Playwright's own computation over the DOM. Chromium's internal accessibility tree is reachable only on Chromium (CDP), where it agrees with Playwright's computed name; it is not platform accessibility API exposure. Names are sampled per round trip, not per frame. No result shows assistive-technology delivery.

**Independent review.** Codex: PASS WITH FINDINGS at `76ae9f5`. The corrective pass makes the T4 classifier reject missing, empty or whitespace-only colour readings before classifying a run (17 self-test checks), and corrects Audit 028's wording on callback gaps, the accessible-name sampling window and the CDP layer. The render-clock probe was rerun: PASS 48/48 on all four routes ([Audit 028 §8](../audits/028-task-009b3-render-clock-and-accessible-name.md#8-independent-review-and-corrections)). The final independent review of the corrective pass at `6367b11` was reported to the Creative Director, who accepted the checkpoint subject to one correction: in §8, longhand NC4 `r1` and `r3` and shorthand `r1` started at the origin fill, and shorthand `r3` at `rgb(48, 100, 140)`. The 0.00–0.17 range stands ([Audit 028 §9](../audits/028-task-009b3-render-clock-and-accessible-name.md#9-final-independent-review-and-acceptance)).

## Consolidated outcome of 009B.1–009B.3

Checkpoints 009B.1–009B.3 are completed and accepted. Together they establish the validation tooling for the Audit 024 fixture on native HTML. They do not run an Audit 024 criterion, select a behavior engine or implement a component. Evidence: [Audit 025](../audits/025-task-009b1-native-browser-probes.md), [Audit 026](../audits/026-task-009b1-corrective-maintenance.md), [Audit 027](../audits/027-task-009b2-emulation-and-clock-preflight.md) and [Audit 028](../audits/028-task-009b3-render-clock-and-accessible-name.md).

### Established capabilities

| Capability | Audit 024 §9 | Result on the four routes | Source |
|---|---|---|---|
| Routes: Playwright `1.65.1` unchanged; managed Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0 and WebKit 27.2 | Prerequisite | All four launch and load the fixture, harness and `tokens.css` | 009B.1 |
| Fail-closed readiness gate: readiness derived from its checks by one shared predicate and the approved launched version; otherwise NOT RUN | Prerequisite | Passes with no departure; gate shown end to end in the self-test | 009B.2, Audit 027 §9 |
| Native coordinate mouse and touch input, pointer-enter, Tab, Shift+Tab, `:focus-visible`, Enter and Space activation, explicit and implicit submission, `SubmitEvent.submitter`, `FormData(form, submitter)` | 2a, 2d, 2e, touch half of 2b | 140/140 per route | 009B.1, Audits 025–026 |
| `(hover: none)` emulated by `hasTouch`, with the `@media (hover: hover)` gate keeping the hover look off | 2b | PASS 20/20 per route | 009B.2 |
| Forced-colours media emulation; computed colour forcing | 2c | Media emulation on every route; computed forcing PASS 22/22 on both Chromium routes and Firefox | 009B.2 |
| Emulated clock, MutationObserver delivery and mutation ordering, in plain JavaScript | Groundwork for 3 | PASS 15/15 per route, deterministic and reproducible | 009B.2 |
| Real render-clock sampling of computed styles in `requestAnimationFrame`, in a context without the installed clock; compliant control and NC1–NC5 classified by component; validity rules for a run | Tooling for 4 | PASS 48/48 per route | 009B.3 |
| Accessible names before and after a controlled change, with incorrect-name controls: Playwright's DOM computation on every route; Chromium's internal accessibility tree through CDP, agreeing with it | Tooling for 5 | PASS 11/11 on both Chromium routes; computed names 7/7 on Firefox and WebKit | 009B.3 |
| Self-test of the classifiers and the gate, fed their failing conditions | — | 286/286 | 009B.1–009B.3 |

### Remaining limitations

- **Not established.** §9 item 1 (candidate versions of React, React Aria Components and Base UI) and item 3 (React commit and mutation logging) need dependency authorization: the proposed 009B.4. N1 evidence per engine is open. No Audit 024 criterion has been run. **Unresolved:** runtime feasibility with a candidate engine, production accessibility validation and behavior engine selection.
- **Environment.** Headless Windows only; Playwright WebKit is not Safari; input is synthesized and touch emulated, with no real touch hardware. The browser cache is per user and machine and must be installed from an ordinary user shell. The token regression suite still drives system Chrome and Firefox.
- **Forced colours.** WebKit is UNSUPPORTED for computed colour forcing under emulation. Real forced-colours modes such as Windows Contrast Themes remain a Phase 0C obligation.
- **Render clock (T4).** T4 needs a context of its own, because the installed clock replaces `requestAnimationFrame`. Callback cadence can stall; a run is valid only when its first sample comes under 100 ms after the commit, its samples span 300 ms and every colour reading is non-blank. Callback timestamps show callback cadence, not rendered frames, and a value shown only inside a callback gap would go unobserved. Firefox reports `performance.now()` in whole milliseconds, and its transitions can already be advanced at the first sample, so the negative controls must keep failing T3 as well as T4.
- **Accessible names (N1).** Firefox and WebKit expose no browser accessibility tree through Playwright (UNSUPPORTED). CDP reads Chromium's internal tree, not platform accessibility API exposure. Names are sampled per round trip, not per frame. No result shows assistive-technology delivery.
- **Native behavior for the component surface.** Enter events need element-level listeners in Chromium and WebKit. Playwright WebKit does not focus buttons on click or tap. WebKit drops an author `box-shadow` on a native-appearance button, so R2's inner band is checked on the component surface. Touch details differ by browser. An omitted `type` submits natively.

## Checkpoint 009B.4 — Candidate versions and React runtime preflight

**Chunk 1 accepted and Chunk 2 authorized** by the Creative Director on December 4, 2026 ([decision](../DECISIONS.md#task-009b4-dependency-authorization)). **Chunk 2 accepted** the same day at `53f7d72381186735d07a00062e772ff5f4b42a61` ([decision](../DECISIONS.md#task-009b4-chunk-2-acceptance)). **Chunk 3 authorized** on December 4, 2026 at `edb6d26ac3824de5c52d9ae6890ed6241fbf6ca8` ([decision](../DECISIONS.md#task-009b4-chunk-3-authorization)). **Chunk 3 accepted** on December 6, 2026 at `88bd7755224113a3854def102cc1cc5b9d11d742` ([decision](../DECISIONS.md#task-009b4-chunk-3-acceptance)); with it, Checkpoint 009B.4 is completed and accepted. **Owner** Claude Code · **Base** `794ae7848d6af7814d09a2092b8f15b6b864d20e` (Chunk 3: `edb6d26ac3824de5c52d9ae6890ed6241fbf6ca8`)

### Chunk 1 — Dependency authorization (accepted)

A read-only proposal from official npm metadata, the GitHub Advisory Database and the candidates' Button sources at their release tags. Approved exact experimental pins: `react@19.3.1`, `react-dom@19.3.1`, `react-aria-components@1.23.0`, `@base-ui/react@1.9.0` and `esbuild@0.28.2` (build only), in an isolated private package at `experiments/003-button-preflight/runtime/` with a committed lockfile. Candidate API differences found in source, untested: React Aria's `isPending` announces assertively through its own live announcer (AD6) and does not set `data-disabled` (AD2); both candidates default an omitted `type` to `button`; Base UI supplies `focusableWhenDisabled` and blocks activation by `preventDefault`. These are inputs for Chunk 3, not findings.

### Chunk 2 — React runtime preflight (accepted)

**Objective.** §9 item 3 of Audit 024: deterministic React commit and mutation logging under the emulated clock, with verified flushing of pending React work and the exact 99 ms and 100 ms checkpoints of L2b and L2c, on the production React build and a minimal native React fixture.

**Scope.**

- Install the five approved pins in `runtime/` without lifecycle scripts where feasible; report any required exception before enabling it. Record the resolved tree, licences and advisories.
- A minimal build with esbuild of one bundle: the native React fixture on the production React build, verified from the bundle's inputs.
- The fixture: a native `<button>` and a status sibling that mounts empty and shows its text 100 ms after the commit that mounts it. A measuring fixture, not a component or a candidate adapter.
- Commit and mutation logging under the installed, paused clock: every fixture mutation attributed to a logged commit with its emulated time; pending React work detected and flushed with verification, without advancing the clock; L2b and L2c shapes at exactly 99 ms and 100 ms; L2c button node identity.
- Positive and negative controls; reproducibility per route and across the four approved routes; real render-clock isolation with React loaded; the remaining N1 measurement limitations.
- Reuse the readiness gate, routes, recorder and evidence writer, the pinned Playwright `1.65.1` and the accepted native evidence.

**Out of scope.** Candidate bundles, React Aria and Base UI imports, candidate adapters and behavior probes (Chunk 3); the full L2a–L2g criteria, including L2g's inventory; T4 and N1 suites; repeating the native probes; a general testing framework; changes to `tooling/`, `tokens/`, `src/`, `.github/`, the 009B.1 fixture files and the Playwright pin; CI; production architecture; behavior engine selection.

**Acceptance criteria.**

1. `master` equals `origin/master` at the base commit and the tree is clean before work starts.
2. `runtime/package.json` holds exactly the five pins, with no ranges; the lockfile is committed and `npm ci --ignore-scripts` reproduces the tree. The resolved packages, their licences, install scripts and advisories are recorded. No other manifest or lockfile changes.
3. The page runs React and ReactDOM 19.3.1 from a bundle whose React inputs are production modules only.
4. Every fixture mutation is attributed to a logged commit with its emulated time; a mutation made outside React is detected. Pending work is detected deterministically and flushed with the emulated time unchanged; a flush that cannot be verified makes the run invalid.
5. L2b and L2c: the region mounts empty; it is empty at 99 ms after the commit that mounts it and holds "Saving" at the first observation at exactly 100 ms after the flush; in L2c the button keeps its node. Negative controls (paused clock, early and late timers, a write outside React) are classified as failing.
6. With React loaded and no clock installed, `requestAnimationFrame` stays native and runs on real time.
7. Two runs per route give identical logs, and the canonical logs agree across the four routes. Each route reports PASS, FAIL, UNSUPPORTED or NOT RUN; the self-test feeds the new classifier its failing conditions.

**Validation.** `npm ci --ignore-scripts` in `runtime/`; `node experiments/003-button-preflight/scripts/environment-check.mjs`; `node experiments/003-button-preflight/scripts/probe-react-commits.mjs`; `node experiments/003-button-preflight/scripts/selftest.mjs`. Nothing under `tooling/`, `tokens/`, `src/` or `.github/` changes.

**Stopping condition.** Report results and limitations, then stop for independent review. Chunk 3 is not started.

**Result.** Completed and accepted. Evidence: [Audit 029](../audits/029-task-009b4-react-runtime-preflight.md). The five pins installed with `--ignore-scripts` (26 packages, MIT, Apache-2.0 and 0BSD, 0 advisories); esbuild needs no lifecycle script, so no exception was requested. The bundle holds production React modules only.

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `react-commits` | PASS 36/36 | PASS 36/36 | PASS 36/36 | PASS 36/36 |

Canonical logs are identical on all four routes and over three complete runs; self-test 313/313 (27 new). In the exercised fixture every mutation is attributed to a commit at its emulated time, and an outside write in a task of its own is detected. Attribution is by delivery to the observer, not by origin: an outside mutation earlier in the same task as a commit would be attributed to that commit. React 19's scheduler runs in `MessageChannel` tasks, which the installed clock leaves native, so a timer's update is still uncommitted when its task and microtasks end: each checkpoint follows a verified flush on real time with the emulated time unchanged. L2b and L2c: empty at 99 ms after the region's mount commit and "Saving" at the first observation at exactly 100 ms; the L2c button keeps its node; 99 and 101 ms timers and an outside write fail through exactly their checks. Real-clock isolation holds with React loaded. Limitations ([Audit 029 §6](../audits/029-task-009b4-react-runtime-preflight.md#6-limitations)): no candidate exercised and no Audit 024 criterion run; commits are seen through fixture components' marks; mutation attribution is not proof of origin; N1 names remain per round trip, not per frame.

**Independent review.** Codex: PASS WITH FINDINGS at `53f7d72`, with no material false-pass risk found in the exercised fixture. Finding for correction: an outside mutation earlier in the same task could be attributed to the subsequent React commit, because a commit's first mark takes every queued record; the isolated outside-write negative control remains valid. The Creative Director accepted Chunk 2 at `53f7d72` subject to qualifying the attribution claims, applied in Audit 029 §3, §5 and §6 ([§8](../audits/029-task-009b4-react-runtime-preflight.md#8-independent-review-and-acceptance)). Nothing was rerun. Chunk 3 is pending authorization.

### Chunk 3 — Candidate capabilities (accepted)

**Objective.** Verify the actual Button behavior capabilities of React Aria Components 1.23.0 and Base UI 1.9.0, with native HTML within React 19.3.1 as the control, and distinguish what each candidate supplies from what an iodisUI adapter would have to supply (Audit 024 §5, AD1–AD7). Evidence for the future comparative pilot; no engine is selected.

**Scope.**

- Minimal, isolated candidate fixtures in `runtime/`: one bundle per candidate on the production React build, each rendering the candidate's own Button with its documented built-in props only, mapped from configurations named after the Audit 024 rows they approximate. No adapter glue: the shared fixture code adds no blocking, `preventDefault`, `stopPropagation` or state attributes.
- On the four approved routes, per candidate and configuration: native `<button>` root, `ref` and forwarding of `type`, `name`, `value`, `id`, `className`, `aria-label` and `data-*` (AD1); the default `type` and explicit and implicit form submission with `event.submitter` and `FormData` (N2, F1–F4); disabled and focusable-disabled attributes, tab reachability and activation by mouse, touch, Enter, Space and implicit submission, with attempt proofs and handler counts (AD2, AD3, K1, D1, D2); Enter on key down and Space on key up, exactly once (AD4, K2); `document.activeElement`, `:focus-visible`, `:hover` and `:active` against a native reference (AD5); loading or pending props, the attributes and handlers they change, and every announcement source observed in the document (AD6); node identity across state changes (AD7).
- Reuse the readiness gate, routes, recorder, evidence writer, input helpers, the runtime pins and the pinned Playwright `1.65.1`.

**Out of scope.** New dependencies or version changes; production Button, wrapper or permanent adapters; the shared stylesheet, tokens, surfaces and the T, L2, R2–R4 and W criteria; the full 41-criterion comparative pilot; repeating the accepted native (009B.1–009B.3) or React runtime (Chunk 2) probes; changes to approved contracts, tokens, CSS architecture, `tooling/`, `src/`, `.github/` or CI; behavior engine selection.

**Acceptance criteria.**

1. `master` equals `origin/master` at `edb6d26ac3824de5c52d9ae6890ed6241fbf6ca8` and the tree is clean before work starts.
2. No manifest or lockfile changes; `npm ci --ignore-scripts` reproduces the tree. Each bundle holds production React modules only and exactly its own candidate (none for the native control); rebuilds are byte-identical.
3. A static check shows that the shared fixture code adds no blocking, `preventDefault`, `stopPropagation`, `aria-disabled`, `data-disabled` or live region, so every observed behavior comes from the candidate or the browser.
4. Every input result counts only with its attempt proof; a missing proof makes the case invalid. The native control behaves natively, and each candidate's measured capability matches the behavior its source at the release tag predicts; a departure is investigated and reported, not absorbed.
5. Each capability is classified per candidate against Audit 024 as *supplied*, *adapter glue* or *not achievable*, with browser differences reported against the native reference.
6. Two runs per route agree, the capability matrix agrees across the four routes or its differences are reported, and each route reports PASS, FAIL, UNSUPPORTED or NOT RUN. The self-test feeds the new classifier its failing conditions.
7. Audit 029's limits are respected: no fixture commit marks are used to observe candidate commits, and an observed mutation or announcement source is reported as present in the document, not attributed to its origin.

**Validation.** `npm ci --ignore-scripts --prefix experiments/003-button-preflight/runtime`; `node experiments/003-button-preflight/scripts/environment-check.mjs`; `node experiments/003-button-preflight/scripts/probe-candidate-capabilities.mjs`; `node experiments/003-button-preflight/scripts/selftest.mjs`. Nothing under `tooling/`, `tokens/`, `src/` or `.github/` changes.

**Stopping condition.** Report the evidence, capability comparison, adapter responsibilities and material blockers for the comparative pilot, then stop for independent review. The Button Comparative Pilot is not started.

**Result.** Completed and accepted at `88bd775`. Evidence: [Audit 030](../audits/030-task-009b4-candidate-capabilities.md). No manifest, lockfile, `tooling/`, `tokens/`, `src/` or `.github/` change; bundles production-only, each with exactly its own candidate, rebuilt byte-identically after `npm ci --ignore-scripts`; static no-glue check clean (11 marked read-only, reference or AD1 lines).

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `candidate-capabilities` | PASS 41/41 | PASS 41/41 | PASS 41/41 | PASS 41/41 |

Two complete runs per route identical; the capability matrix identical on all four routes except AD5, where the differences are browser behavior; self-test 381/381 (68 Chunk 3 checks: 28 at `38ba81f`, 28 added by the first corrective pass, 10 by the second and 2 by the third). Supplied by every candidate: one native `<button>` root, `ref` and forwarding (AD1), native activation in C0 (AD4), node identity (AD7). React Aria runs `onClick` on Enter's key up in C0, departing K2 (found by the second corrective pass). Both candidates default `type` to `button` and add `tabindex="0"`, which changes WebKit pointer focus against the native reference. React invokes `onPointerDown` on natively disabled buttons, so D2 needs glue for the native control and React Aria; Base UI guards it. Base UI's `focusableWhenDisabled` supplies C5's attributes and blocks all five tested activation paths, but its `pointerdown` cancellation suppresses the `mousedown` AD3 requires on a mouse click, a press from the text field leaves focus there, and Space shows no `:active` on Chromium and WebKit; in C3 it cancels `pointerdown` where the native reference does not (AD3 trace departs); C7 renders `aria-disabled="false"`. Loading rows through the same props are inferred, not measured. React Aria's `isPending` conflicts with the contract: an assertive announcement source while focused (AD6), and a `type` switch that lets Enter in the text field submit the form with no submitter (D1, F4), also with `isDisabled`. Material blockers for the comparative pilot: [Audit 030 §7](../audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot).

**Independent review.** Codex: PASS WITH FINDINGS at `38ba81f`, two medium findings corrected at `0180923`. Targeted verification at `0180923` held acceptance on keyboard classifier gaps, corrected at `7a63aee`. Targeted verification at `7a63aee`: "Hold Chunk 3 acceptance at `7a63aee`.", on an Enter and Space cancellation-provenance false pass, corrected at `88bd775`. Final targeted verification at `88bd775`: PASS, Chunk 3 ready for acceptance, all three targeted checks passed. The Creative Director accepted Chunk 3 at `88bd775` on December 6, 2026; the closing commit is documentation only and nothing was rerun ([Audit 030 §10–§11](../audits/030-task-009b4-candidate-capabilities.md#11-final-independent-verification-and-acceptance)). The contract decisions of [Audit 030 §7](../audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot) and the limitations of §8 remain unresolved. Audit 024 is unchanged.

## Task 009B closure

**Completed and accepted** by the Creative Director on December 6, 2026, with the acceptance of Chunk 3 ([decision](../DECISIONS.md#task-009b-technical-preflight-closure)). Checkpoints 009B.1, 009B.2, 009B.3 and 009B.4 (Chunks 1–3) are completed and accepted, with their evidence in Audits 025–030. Task 009B selected no behavior engine and implemented no component, and no Audit 024 criterion has been run as a pilot criterion.

- **Established.** The Audit 024 §9 preflight prerequisites, within the limits recorded per checkpoint: the [consolidated capabilities of 009B.1–009B.3](#consolidated-outcome-of-009b1009b3), the React runtime tooling of Chunk 2 ([Audit 029](../audits/029-task-009b4-react-runtime-preflight.md)) and the candidates' built-in Button capabilities of Chunk 3 ([Audit 030](../audits/030-task-009b4-candidate-capabilities.md)).
- **Contract decisions at closure.** [Audit 030 §7](../audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot), items 1–7, each needing a Creative Director ruling before any comparative pilot. Ruled on December 6, 2026 by PD-1–PD-7, recorded as [Audit 024 Amendment 1](../audits/024-task-009a-button-behavior-pilot-contract.md#11-amendment-1--comparative-pilot-contract-rulings-pd-1pd-7) ([decision](../DECISIONS.md#button-comparative-pilot-contract-rulings-pd-1pd-7)). Task 009B is not reopened.
- **Measurement limitations carried forward.** The [remaining limitations of 009B.1–009B.3](#remaining-limitations), [Audit 029 §6](../audits/029-task-009b4-react-runtime-preflight.md#6-limitations) and [Audit 030 §8](../audits/030-task-009b4-candidate-capabilities.md#8-limitations).
- **Unresolved.** Behavior engine selection, runtime feasibility of the full Audit 024 fixture with candidate adapters, and production accessibility validation.
- **Next.** The Button Comparative Pilot (the full Audit 024 criteria, as amended, with candidate adapters) is pending explicit Creative Director authorization; the Audit 030 §7 contract decisions it awaited at closure have since been ruled. It is not started. Superseded on December 7, 2026 by the [Button Minimal Behavior Engine strategy](../DECISIONS.md#button-minimal-behavior-engine-strategy); see [Audit 031](../audits/031-button-minimal-behavior-engine-experiment.md).
