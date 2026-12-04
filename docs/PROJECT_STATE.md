# iodisUI Project State

**Last updated** December 4, 2026 · **Baseline** `master`

Operational checkpoint for agents. The full narrative of Phases 0A to 2 is in the [project history](PROJECT_HISTORY.md), evidence is in the [audits](audits/), and decisions are in the [decision register](DECISIONS.md) and the [ADRs](adr/).

## Status

- **Phase 2 — Token and Foundations Infrastructure: completed and accepted** on December 3, 2026 at `75fcc8a`, within the scope verified by [Audit 016](audits/016-phase-2-independent-review.md) and [Audit 018](audits/018-phase-2-publication-corrective-verification.md). [Acceptance](DECISIONS.md#phase-2-acceptance) · [Phase 2 brief](tasks/004-phase-2-token-foundations.md#acceptance)
- **Task 005 — Lean agent context and workflow: completed and accepted** on December 3, 2026 at `63061e7`. Mandatory startup context is now `AGENTS.md` and this file, reduced about 70% (40,958 to 12,133 characters with `CLAUDE.md`). The Phase 0A–2 narrative moved to the [project history](PROJECT_HISTORY.md). `AGENTS.md` defines briefs, owner-maintained checkpoints, read-only reviewers and advisors, and handoff and completion rules. Documentation only; no decision changed.
- **Task 006 — Minimal token validation CI: completed and accepted** on December 3, 2026 at `f72684c`, after an independent Codex PASS. The [token validation workflow](../.github/workflows/token-validation.yml) runs `check`, `verify` and `test` on Windows. [Acceptance](DECISIONS.md#task-006-acceptance) · [Audit 019](audits/019-task-006-token-validation-ci.md) · [Task record](PROJECT_HISTORY.md#task-006-minimal-token-validation-ci)
- **Task 007 — Figma architecture and token mapping pilot (Link): completed and accepted** on December 3, 2026 at `34c98ec`, on the corrected Audit 020 and the independent Audit 021. Read-only. Within the Link scope, Beta matches Legacy in the compared IDs and records, every tested key differs, and Link's bindings match the canonical DTCG and `--io-*` properties for PAGE Light and Dark. D1, D2 and D4 are approved representation differences. [Acceptance](DECISIONS.md#task-007-acceptance) · [Brief](tasks/007-figma-link-mapping-pilot.md) · [Audit 020](audits/020-task-007-figma-link-mapping-pilot.md) · [Audit 021](audits/021-task-007-independent-review.md) · [Task record](PROJECT_HISTORY.md#task-007-figma-link-mapping-pilot)
- **Task 008 — Full variable parity baseline: completed and accepted** on December 3, 2026 at `6ac0d31`, on the corrected Audit 022 and the independent Audit 023. Read-only. All 553 Beta variables, 6 collections and 17 modes map to the canonical DTCG files and generated CSS in both directions over 120 contexts. Every difference is classified, with 0 genuine discrepancies, missing mappings or unresolved items. The existing variable architecture is preserved; no migration is necessary. The effect-style description suffix is an observed convention, not an approved contract. [Acceptance](DECISIONS.md#task-008-acceptance) · [Brief](tasks/008-full-variable-parity-baseline.md) · [Audit 022](audits/022-task-008-full-variable-parity-baseline.md) · [Audit 023](audits/023-task-008-independent-review.md) · [Task record](PROJECT_HISTORY.md#task-008-full-variable-parity-baseline)
- **Task 009A — Behavior engine pilot contract assessment (Button): completed and accepted** on December 3, 2026 at `f370111`, on the corrected Audit 024 and the final independent Codex PASS with no remaining material blockers. Read-only and documentation only. An engine-independent Button acceptance fixture of three parameterized specimens for native HTML within React, React Aria Components and Base UI: 41 criteria, rows C0–C7, five colour-transition negative controls and adapter responsibilities AD1–AD7. The Q1–Q8 pilot resolutions, acceptance criteria, deferred obligations and architectural constraints are preserved. No criterion has been run; runtime feasibility, production accessibility validation and behavior engine selection remain unresolved. [Acceptance](DECISIONS.md#task-009a-acceptance) · [Brief](tasks/009a-button-behavior-pilot-contract.md) · [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md) · [Resolutions](DECISIONS.md#task-009a-pilot-resolutions) · [Task record](PROJECT_HISTORY.md#task-009a-button-behavior-pilot-contract)
- **Task 009B.1 — Browser and tooling preflight: completed and accepted** on December 3, 2026 at `a07e94a`, with its native browser probes extension; an independent Codex review (PASS WITH FINDINGS) was addressed by a bounded corrective pass, [Audit 026](audits/026-task-009b1-corrective-maintenance.md), which an independent Codex review then passed at `4c94f5a`. Playwright `1.65.1` unchanged; managed builds Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0, WebKit 27.2. Native probes: 140/140 assertions on each route, covering Audit 024 §9 items 2a, 2d, 2e and touch delivery, natively. No Audit 024 criterion has been run. [Acceptance](DECISIONS.md#task-009b1-acceptance) · [Brief](tasks/009b-technical-preflight.md) · [Audit 025](audits/025-task-009b1-native-browser-probes.md) · [Task record](PROJECT_HISTORY.md#task-009b1-browser-and-tooling-preflight)
- **Task 009B.2 — Browser emulation and plain JavaScript clock preflight: completed and accepted** on December 4, 2026 at `c0579f2`, on the final independent Codex PASS of [Audit 027 §9](audits/027-task-009b2-emulation-and-clock-preflight.md#9-second-corrective-pass-readiness-derived-from-its-checks). `(hover: none)`: PASS on all four routes (emulated by `hasTouch`; only the `@media (hover: hover)` gate keeps the hover look off). Forced colours: PASS on both Chromium routes and Firefox; WebKit UNSUPPORTED for computed colour forcing. Clock and MutationObserver in plain JavaScript: PASS everywhere. Fail-closed readiness gate, readiness derived from its checks. [Acceptance](DECISIONS.md#task-009b2-acceptance) · [Audit 027](audits/027-task-009b2-emulation-and-clock-preflight.md) · [Task record](PROJECT_HISTORY.md#task-009b2-browser-emulation-and-plain-javascript-clock-preflight)
- **Task 009B.3 — Render clock and accessibility evidence: completed and accepted** on December 4, 2026 at `6367b11`, after the final independent review of its corrective pass, subject to one documentation correction of the NC4 run references in [Audit 028 §8](audits/028-task-009b3-render-clock-and-accessible-name.md#8-independent-review-and-corrections), now applied. T4 `render-clock`: PASS 48/48 on all four routes. Compliant control and NC1–NC5 classified by component in real `requestAnimationFrame`, in a context without the installed clock. A run with a late first sample or a blank colour reading is invalid. Timestamps show callback cadence, not rendered frames. N1 `accessible-name`: PASS 11/11 on both Chromium routes; Firefox and WebKit UNSUPPORTED 7/7 for the browser accessibility tree. Names come from Playwright's DOM computation, and through CDP from Chromium's internal tree. No platform accessibility API exposure or assistive-technology delivery is observed. Self-test 286/286. [Acceptance](DECISIONS.md#task-009b3-acceptance) · [Audit 028](audits/028-task-009b3-render-clock-and-accessible-name.md) · [Consolidated 009B.1–009B.3 outcome](tasks/009b-technical-preflight.md#consolidated-outcome-of-009b1009b3) · [Task record](PROJECT_HISTORY.md#task-009b3-render-clock-and-accessibility-evidence)
- Phases 0C, 1B and 2 and Tasks 005, 006, 007, 008, 009A, 009B.1, 009B.2 and 009B.3 are closed.

## Active task

| Field | Value |
|---|---|
| Task | None. Task 009B.3 — Render clock and accessibility evidence was closed on December 4, 2026 ([task record](PROJECT_HISTORY.md#task-009b3-render-clock-and-accessibility-evidence)) |
| Owner | — (last owner Claude Code) |
| Status | Closed. 009B.3 accepted at `6367b11` by the Creative Director, subject to the Audit 028 §8 NC4 correction, applied with the closing documentation commit. The established capabilities and remaining limitations of 009B.1–009B.3 are [consolidated in the brief](tasks/009b-technical-preflight.md#consolidated-outcome-of-009b1009b3) |
| Base commit | `6367b11f3869172db19b780d44806e87fb1af7d7` |
| Done | 009B.1–009B.3 completed and accepted. Closing documentation: Audit 028 §8 corrected and §9 added; acceptance recorded in the decision register, history and brief |
| Next step | Creative Director decision on further work. 009B.4 remains [proposed](tasks/009b-technical-preflight.md#later-checkpoints-proposed-not-authorized), not authorized: it needs dependency authorization and a brief before any start |
| Blockers | None for closure. React and the candidate engines need dependency authorization. Open for later work: [remaining limitations](tasks/009b-technical-preflight.md#remaining-limitations) |

- **Unresolved design-review question.** The opaque inner focus band on coloured surfaces ([decision register](DECISIONS.md#unresolved-design-review-questions)). The approved focus recipe is unchanged.
- **Advisory workstream: Figma Library Architecture.** Advisory only. Figma writes, Figma-to-code mapping and any implementation need a separate authorized task with its own brief.

## Authorization boundaries

- Work only inside an authorized task. The Creative Director approves significant design and architecture changes.
- **Not authorized:** any implementation task, including Figma Library Architecture beyond advisory work, CI beyond Task 006 (browser and custom-media suites, branch protection), the workflow for changing canonical inputs, Figma integration or writes, application or component work, and any change to `tokens/`, `src/tokens/` or the dependency pins.
- Figma writes need an approved task that explicitly targets iodisUI Beta and verifies the IDs, aliases, dependencies and mappings in the [reference index](REFERENCES.md#figma-references-and-migration-target).
- `.references/` and the legacy checkout `E:\Dev Vibe\iodisUI` (pinned `8ec83455c018ecb914affea4132c95381e7f85e0`) are read-only.

## Current baseline

- **Inputs.** `tokens/` holds the 17 canonical DTCG files migrated byte for byte from legacy `8ec83455`, with `provenance.json`. Changing them needs an authorized input workflow.
- **Artifacts.** `src/tokens/` holds `tokens.css` (`29db26a7…`), `media.css` (`c43fbfb9…`) and `properties.json` (`1f2928fa…`): 205 properties. The tests assert these hashes; update them only with a reviewed artifact diff for an authorized output change.
- **Compiler.** Style Dictionary `5.8.0`, exact pin and lockfile in `tooling/tokens/` ([ADR-0002](adr/ADR-0002-style-dictionary-canonical-token-compiler.md)). Node 22 and Python 3 are prerequisites.
- **Publication.** Single writer per destination; interruptions are recovered by hand. Leftover `.partial-` and `.previous-` directories are reported and never removed automatically. [Build and check](architecture/token-repository-structure.md#build-and-check)
- **Commands** (`--prefix tooling/tokens`) and results at acceptance:

| Command | Purpose | Result |
|---|---|---|
| `npm run check` | Freshness, no writes | pass |
| `npm test` | Unit, contract, publication tests | 111/111 |
| `npm run verify` | Independent resolver | 313,733/313,733 |
| `npm run browsers` | Chromium, Firefox, WebKit regression | 5,840,726/5,840,726 |
| `npm run media` | ADR-0013 custom-media chain | 2,480/2,480 |
| `python -I tooling/tokens/verify-provenance.py` | Provenance | 20/20 offline, 22/22 with `--legacy` |

Documentation-only changes do not require rerunning these suites. The [token validation workflow](../.github/workflows/token-validation.yml) runs `check`, `verify` and `test` on Windows for pushes to `master` and pull requests that touch `tokens/`, `src/tokens/`, `tooling/tokens/`, `.gitattributes` or the workflow, and on manual dispatch ([Audit 019](audits/019-task-006-token-validation-ci.md)). A green run is evidence only under the [CI evidence reuse rules](audits/019-task-006-token-validation-ci.md#reuse-of-this-ci-evidence): any change to those paths needs its own run.

## Outstanding obligations

Carried forward and not waived. Detail: [Phase 2 outstanding items](tasks/004-phase-2-token-foundations.md#outstanding-after-acceptance).

- **Ongoing.** Keep the exact dependency pins and reassess the advisories periodically. Every application build that consumes `media.css` must include the ADR-0013 browser-facing output check.
- **Source gaps.** The four ADR-0031 Spinner paths, `breakpoint.min` and `grid.offset` are absent. The ADR-0038 foreground-pair check needs the colour plan. Authoring cross-checks and visual asset fidelity need source evidence.
- **Non-blocking findings.** Alias conformance is tied to the reviewed pin; the first input-change workflow needs an ADR-level comparison or Creative Director review of changed targets. Validation depends on its environment (indexed Git checkout, browser executables, local debugging endpoints, Firefox locale and profile). Publication limits: swap gap, no lock, time-of-check window, no power-loss durability, post-swap leftover-scan errors, link and junction controls run only on Windows.
- **CI limits (Task 006).** The browser and custom-media suites and the `--legacy` provenance comparison are not in CI, no branch protection requires the check, CI does not gate on `npm audit`, and runner image updates can change the Git version. [Audit 019](audits/019-task-006-token-validation-ci.md#limits)
- **Dependency risks.** Four moderate npm findings in the Style Dictionary `glob` and `minimatch` chain, low exposure. A product adopting the PostCSS chain must review its own lock, final CSS and browser targets.
- **Deferred production validation.** Additional brands, real Safari, WebKit at a 32px default font, the browser support floor, a real application build (Vite or another chain, CSS Modules class hashing, minification, ADR-0014 compatibility lints), and the Phase 0C obligations below.

### Phase 0C closure

The Creative Director closed Phase 0C (native Link pilot, [Audit 005](audits/005-native-link-provenance-verification.md)) and deferred these checks as open obligations, not waived requirements: the full PAGE visual comparison, including the Figma Dark hover and focus bindings; Sofia Sans rendering; Tab and Shift+Tab in real Safari with link tabbing enabled; screen-reader and other assistive technology checks; real platform forced-colors modes such as Windows Contrast Themes; and the recorded validator gaps, such as unasserted meeting edges between wrapped fragments. [Decision](DECISIONS.md#approved-in-phase-0c) · [Full record](PROJECT_HISTORY.md#phase-0c-closure)

## Decisions in force

Approved: native CSS and CSS Custom Properties as the framework-independent core ([ADR-0001](adr/ADR-0001-native-css-and-framework-independent-core.md)); the token repository structure, tracked artifacts and `px` shadow geometry; Style Dictionary `5.8.0` and the Audit 016 conventions; validation-only Playwright `1.65.1`, PostCSS `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0`. Unresolved: behavior engine, runtime feasibility of the Task 009A fixture with a candidate engine, production accessibility validation, reference implementation, package boundaries and migration sequence, the production build for `media.css`, the input-change workflow, the future token-authoring contract, Figma-to-code mapping and a registry. See the [decision register](DECISIONS.md).

## Pending work needing authorization

Task 009B — Technical Preflight checkpoint 009B.4, proposed ([brief](tasks/009b-technical-preflight.md#later-checkpoints-proposed-not-authorized)): §9 items 1 and 3 of [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions), which need dependency authorization ([proposal](DECISIONS.md#proposed-task-009b-technical-preflight)). CI provisioning for the browser and custom-media suites and branch protection, the workflow for changing canonical inputs, Figma integration (including any implementation arising from the Figma Library Architecture advisory workstream), and application and component readiness.

## Environment and references

- Remote `origin` is [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta), branch `master`. Local `refs/codex/` are not pushed. Follow the [repository synchronization rules](../AGENTS.md#repository-synchronization).
- Claude Code CLI is not on `PATH`. A desktop session confirmed that `CLAUDE.md` imports `AGENTS.md`.
- iodisUI Beta read access and the Link mapping were verified read-only in [Audit 020](audits/020-task-007-figma-link-mapping-pilot.md) and independently reviewed in [Audit 021](audits/021-task-007-independent-review.md). Beta's full variable graph, collections and `Elevation/*` effect styles were baselined in [Audit 022](audits/022-task-008-full-variable-parity-baseline.md) and independently reviewed in [Audit 023](audits/023-task-008-independent-review.md), within the comparator limits recorded there. Beta components and node bindings beyond Link, other styles, file-wide publication, downstream Legacy-key use, file revisions, visual equivalence and accessibility are unverified. Practical UI is the primary external design reference. Versions and access: [reference index](REFERENCES.md).
