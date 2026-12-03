# 009B — Technical preflight (Button pilot)

**Status** Checkpoint **009B.1 — Browser and tooling preflight: authorized** by the Creative Director on December 3, 2026, extended the same day to the download of the Playwright-managed browser builds and then to [native browser probes](#native-browser-probes-extension). **Completed and accepted** by the Creative Director on December 3, 2026 at `a07e94a` ([decision](../DECISIONS.md#task-009b1-acceptance)). Later checkpoints are **proposed, not authorized**. Task 009A is accepted and is not reopened.

**Owner** Claude Code · **Base** `c2a8b5abb055277be354e02b6079a3f24beda8ca` on `master` · **Proposal** [decision register](../DECISIONS.md#proposed-task-009b-technical-preflight) · **Prerequisites** [Audit 024 §9](../audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) · **Experiment** [`experiments/003-button-preflight/`](../../experiments/003-button-preflight/README.md)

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

- **Readiness.** All four routes launch and load the fixture, the harness and `tokens.css`, from the user shell and from the agent shell. Evidence: [`environment.json`](../../experiments/003-button-preflight/evidence/environment.json).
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

### Blockers and open points

1. **Dependencies.** §9 items 1 and 3 need React, React Aria Components and Base UI, which need separate dependency authorization.
2. **Default Chromium.** Playwright's default headless Chromium is Chrome Headless Shell; Chrome for Testing needs `channel: "chromium"`. Which of the two 009B.2 uses should be fixed in its brief.
3. **Environment.** The browser cache is per user and machine and is not part of the repository; another machine needs the installation command above. The existing token regression suite still drives system Chrome and Firefox; it is unchanged.
4. **Probe findings for later checkpoints** ([Audit 025 §5](../audits/025-task-009b1-native-browser-probes.md#5-findings)). `onPointerEnter` evidence needs a listener on the element in Chromium and WebKit; Playwright WebKit does not focus buttons on click or tap; WebKit drops an author `box-shadow` on a native-appearance button, so R2's inner band must be checked on the component surface; touch details differ by browser.

## Later checkpoints (proposed, not authorized)

- **009B.2 — Native control and native reference probes** (§9 item 2, a–e), on the Playwright-managed builds. Items 2a, 2d, 2e and touch delivery (2b) were run in the 009B.1 extension; `(hover: none)` (2b) and forced colours (2c) remain.
- **009B.3 — Render clock and accessibility evidence** (§9 items 4 and 5) on native buttons.
- **009B.4 — Candidate versions and React logging** (§9 items 1 and 3). Needs dependency authorization.

The planned files are listed in the [experiment README](../../experiments/003-button-preflight/README.md#planned-experiment-files-not-created-each-needs-authorization-of-its-checkpoint).
