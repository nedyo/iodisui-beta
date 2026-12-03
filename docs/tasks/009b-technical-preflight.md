# 009B — Technical preflight (Button pilot)

**Status** Checkpoint **009B.1 — Browser and tooling preflight: authorized** by the Creative Director on December 3, 2026, and completed pending acceptance. Later checkpoints are **proposed, not authorized**. Task 009A is accepted and is not reopened.

**Owner** Claude Code · **Base** `c2a8b5abb055277be354e02b6079a3f24beda8ca` on `master` · **Proposal** [decision register](../DECISIONS.md#proposed-task-009b-technical-preflight) · **Prerequisites** [Audit 024 §9](../audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) · **Experiment** [`experiments/003-button-preflight/`](../../experiments/003-button-preflight/README.md)

## Objective

Establish, before the Button pilot runs, whether the Audit 024 fixture is feasible with the approved validation tooling: the preflight prerequisites of Audit 024 §9. Task 009B does not select a behavior engine and does not implement a component.

## Checkpoint 009B.1 — Browser and tooling preflight (authorized)

### Scope

- Record this brief and the active checkpoint.
- Verify the existing locked Playwright `1.65.1` tooling and the availability of Chromium, Firefox and WebKit to it.
- Prepare an isolated experiment directory with minimal HTML, CSS and JavaScript fixtures for the native control and the native reference.

### Out of scope

New dependencies, installations (npm packages or Playwright browser downloads), pin or lockfile changes, production components, React, behavior engines, running the §9 experiments, changes to `tokens/`, `src/tokens/`, `tooling/`, the validation suites or CI, and repeating the Task 009A research.

### Acceptance criteria

1. The working tree is clean and `master` equals `origin/master` at the base commit before work starts.
2. The pinned, locked and installed Playwright versions in `tooling/tokens/browser/` are all `1.65.1`, and no package, lockfile or browser cache is changed.
3. For each of Chromium, Firefox and WebKit, the available launch routes through Playwright `1.65.1` are recorded, with versions, and each ready route loads the fixture with its harness and the canonical tokens.
4. `experiments/003-button-preflight/` holds the fixtures, a readiness script and its evidence, has no `package.json`, and sits outside the token validation workflow's path filters.
5. The planned experiment files and the blockers are reported.

### Validation

`node experiments/003-button-preflight/scripts/environment-check.mjs` (exit 0 when each engine has a ready route) and `git status` showing only the files of this checkpoint. Documentation and an experiment folder outside the CI paths need no rerun of the token suites.

### Result

- Playwright pinned, locked and installed `1.65.1` (`playwright-core` `1.65.1`). Node `v24.13.0`, Windows 11 `10.0.26200`.
- Playwright `1.65.1` expects the builds `chromium-1255` (Chrome for Testing 159.0.8154.6), `firefox-1572` (159.0) and `webkit-2388` (27.2). Only `webkit-2388` is in the Playwright cache.
- Ready routes: WebKit 27.2 (Playwright build); Chromium through system Chrome 158.0.8127.36 (`channel: "chrome"`); Firefox through system Firefox 161.0 (`channel: "moz-firefox"`, Playwright's WebDriver BiDi route). Each loads the fixture, the harness and `tokens.css`. Evidence: [`environment.json`](../../experiments/003-button-preflight/evidence/environment.json).
- The existing token regression suite drives system Chrome over raw CDP and system Firefox over raw BiDi, without Playwright; the routes above go through Playwright `1.65.1` instead.

### Blockers and decisions for the Creative Director

1. **Engine route.** Audit 024 §9 calls for "the pinned Playwright `1.65.1` build" in each engine. Playwright's own Chromium and Firefox builds are absent. Either accept the system-browser routes above, with versions recorded per run, or authorize the download of `chromium-1255`, `chromium_headless_shell-1255` and `firefox-1572` for the existing `1.65.1` install (no pin or lockfile change). Not decided here.
2. **Firefox BiDi route.** Playwright's `moz-firefox` route is a different driver from the Juggler-patched Playwright Firefox. Whether it supports touch, forced-colours emulation, clock emulation and accessibility snapshots is exactly what the §9 probes must establish; it may need a fallback.
3. **Version drift.** System Chrome has a staged update (158.0.8127.107) that applies on its next restart, and system browsers update independently of the pin. Results on system routes are tied to the recorded versions.
4. **Dependencies.** §9 items 1 and 3 need React, React Aria Components and Base UI, which need separate dependency authorization.

## Later checkpoints (proposed, not authorized)

- **009B.2 — Native control and native reference probes** (§9 item 2, a–e), on the routes the Creative Director approves.
- **009B.3 — Render clock and accessibility evidence** (§9 items 4 and 5) on native buttons.
- **009B.4 — Candidate versions and React logging** (§9 items 1 and 3). Needs dependency authorization.

The planned files are listed in the [experiment README](../../experiments/003-button-preflight/README.md#planned-experiment-files-not-created-each-needs-authorization-of-its-checkpoint).
