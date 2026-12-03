# iodisUI Project State

**Last updated** December 3, 2026 · **Baseline** `master`

Operational checkpoint for agents. The full narrative of Phases 0A to 2 is in the [project history](PROJECT_HISTORY.md), evidence is in the [audits](audits/), and decisions are in the [decision register](DECISIONS.md) and the [ADRs](adr/).

## Status

- **Phase 2 — Token and Foundations Infrastructure: completed and accepted** on December 3, 2026 at `75fcc8a`, within the scope verified by [Audit 016](audits/016-phase-2-independent-review.md) and [Audit 018](audits/018-phase-2-publication-corrective-verification.md). [Acceptance](DECISIONS.md#phase-2-acceptance) · [Phase 2 brief](tasks/004-phase-2-token-foundations.md#acceptance)
- **Task 005 — Lean agent context and workflow: completed and accepted** on December 3, 2026 at `63061e7`. Mandatory startup context is now `AGENTS.md` and this file, reduced about 70% (40,958 to 12,133 characters with `CLAUDE.md`). The Phase 0A–2 narrative moved to the [project history](PROJECT_HISTORY.md). `AGENTS.md` defines briefs, owner-maintained checkpoints, read-only reviewers and advisors, and handoff and completion rules. Documentation only; no decision changed.
- **Task 006 — Minimal token validation CI: completed and accepted** on December 3, 2026 at `f72684c`, after an independent Codex PASS. The [token validation workflow](../.github/workflows/token-validation.yml) runs `check`, `verify` and `test` on Windows. [Acceptance](DECISIONS.md#task-006-acceptance) · [Audit 019](audits/019-task-006-token-validation-ci.md) · [Task record](PROJECT_HISTORY.md#task-006-minimal-token-validation-ci)
- **Task 007 — Figma architecture and token mapping pilot (Link): completed and accepted** on December 3, 2026 at `34c98ec`, on the corrected Audit 020 and the independent Audit 021. Read-only. Within the Link scope, Beta matches Legacy in the compared IDs and records, every tested key differs, and Link's bindings match the canonical DTCG and `--io-*` properties for PAGE Light and Dark. D1, D2 and D4 are approved representation differences. [Acceptance](DECISIONS.md#task-007-acceptance) · [Brief](tasks/007-figma-link-mapping-pilot.md) · [Audit 020](audits/020-task-007-figma-link-mapping-pilot.md) · [Audit 021](audits/021-task-007-independent-review.md) · [Task record](PROJECT_HISTORY.md#task-007-figma-link-mapping-pilot)
- **Task 008 — Full variable parity baseline: completed and accepted** on December 3, 2026 at `6ac0d31`, on the corrected Audit 022 and the independent Audit 023. Read-only. All 553 Beta variables, 6 collections and 17 modes map to the canonical DTCG files and generated CSS in both directions over 120 contexts. Every difference is classified, with 0 genuine discrepancies, missing mappings or unresolved items. The existing variable architecture is preserved; no migration is necessary. The effect-style description suffix is an observed convention, not an approved contract. [Acceptance](DECISIONS.md#task-008-acceptance) · [Brief](tasks/008-full-variable-parity-baseline.md) · [Audit 022](audits/022-task-008-full-variable-parity-baseline.md) · [Audit 023](audits/023-task-008-independent-review.md) · [Task record](PROJECT_HISTORY.md#task-008-full-variable-parity-baseline)
- **Task 009A — Behavior engine pilot contract assessment (Button): completed and accepted** on December 3, 2026 at `f370111`, on the corrected Audit 024 and the final independent Codex PASS with no remaining material blockers. Read-only and documentation only. An engine-independent Button acceptance fixture of three parameterized specimens for native HTML within React, React Aria Components and Base UI: 41 criteria, rows C0–C7, five colour-transition negative controls and adapter responsibilities AD1–AD7. The Q1–Q8 pilot resolutions, acceptance criteria, deferred obligations and architectural constraints are preserved. No criterion has been run; runtime feasibility, production accessibility validation and behavior engine selection remain unresolved. [Acceptance](DECISIONS.md#task-009a-acceptance) · [Brief](tasks/009a-button-behavior-pilot-contract.md) · [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md) · [Resolutions](DECISIONS.md#task-009a-pilot-resolutions) · [Task record](PROJECT_HISTORY.md#task-009a-button-behavior-pilot-contract)
- Phases 0C, 1B and 2 and Tasks 005, 006, 007, 008 and 009A are closed.

## Active task

| Field | Value |
|---|---|
| Task | Task 009B.1 — Browser and tooling preflight, with the native browser probes extension. [Brief](tasks/009b-technical-preflight.md) · [Experiment](../experiments/003-button-preflight/README.md) · [Audit 025](audits/025-task-009b1-native-browser-probes.md) |
| Owner | Claude Code |
| Status | Completed, awaiting Creative Director acceptance. Checkpoints 009B.2 (remainder: `(hover: none)`, forced colours), 009B.3 and 009B.4 are proposed, not authorized |
| Base commit | `8348b406c75e23d957c9d58c57353ac40de5a383` (managed browser builds recorded) |
| Done | Readiness: Playwright `1.65.1` unchanged; managed builds Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0, WebKit 27.2; every route loads the fixture. [Versions and commands](tasks/009b-technical-preflight.md#result). Probes (authorized extension): coordinate mouse and touch, pointer-enter, Tab/Shift+Tab and `:focus-visible`, Enter/Space activation, explicit and implicit submission, `FormData(form, submitter)`. 140/140 assertions on each of the four routes, no invalid case. Native baselines only; no Audit 024 criterion assessed |
| Next step | Creative Director acceptance of 009B.1 and Audit 025, then a decision on the remaining checkpoints |
| Blockers | None for 009B.1. Browser installs must run from an ordinary user shell. React and the candidate engines need dependency authorization. Probe findings for later checkpoints: element-level enter listeners in Chromium and WebKit, no pointer focus on buttons in WebKit, WebKit drops `box-shadow` on native-appearance buttons. [Open points](tasks/009b-technical-preflight.md#blockers-and-open-points) |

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

Approved: native CSS and CSS Custom Properties as the framework-independent core ([ADR-0001](adr/ADR-0001-native-css-and-framework-independent-core.md)); the token repository structure, tracked artifacts and `px` shadow geometry; Style Dictionary `5.8.0` and the Audit 016 conventions; validation-only Playwright `1.65.1`, PostCSS `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0`. Unresolved: behavior engine, runtime feasibility of the Task 009A fixture, production accessibility validation, reference implementation, package boundaries and migration sequence, the production build for `media.css`, the input-change workflow, the future token-authoring contract, Figma-to-code mapping and a registry. See the [decision register](DECISIONS.md).

## Pending work needing authorization

Task 009B — Technical Preflight checkpoints 009B.2 (remainder) to 009B.4, proposed ([brief](tasks/009b-technical-preflight.md#later-checkpoints-proposed-not-authorized)): the rest of the [Audit 024 §9](audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) preflight prerequisites ([proposal](DECISIONS.md#proposed-task-009b-technical-preflight)). CI provisioning for the browser and custom-media suites and branch protection, the workflow for changing canonical inputs, Figma integration (including any implementation arising from the Figma Library Architecture advisory workstream), and application and component readiness.

## Environment and references

- Remote `origin` is [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta), branch `master`. Local `refs/codex/` are not pushed. Follow the [repository synchronization rules](../AGENTS.md#repository-synchronization).
- Claude Code CLI is not on `PATH`. A desktop session confirmed that `CLAUDE.md` imports `AGENTS.md`.
- iodisUI Beta read access and the Link mapping were verified read-only in [Audit 020](audits/020-task-007-figma-link-mapping-pilot.md) and independently reviewed in [Audit 021](audits/021-task-007-independent-review.md). Beta's full variable graph, collections and `Elevation/*` effect styles were baselined in [Audit 022](audits/022-task-008-full-variable-parity-baseline.md) and independently reviewed in [Audit 023](audits/023-task-008-independent-review.md), within the comparator limits recorded there. Beta components and node bindings beyond Link, other styles, file-wide publication, downstream Legacy-key use, file revisions, visual equivalence and accessibility are unverified. Practical UI is the primary external design reference. Versions and access: [reference index](REFERENCES.md).
