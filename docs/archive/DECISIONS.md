# iodisUI Decision Register

## Approved project constraints

- Preserve approved iodisUI design decisions and existing assets. Migrate incrementally and validate architectural choices in small working implementations before scaling.
- Keep the design system core independent of JavaScript and CSS frameworks. iodisUI owns its visual language and component anatomy. External libraries may supply behavior and accessibility.
- Prefer open standards and target WCAG 2.2 AA. Validate actual component behavior and preserve consistency across Figma, tokens, code, and AI documentation.
- Use the Practical UI Figma Library and public documentation as the primary external design references. Maintain an independent iodisUI `DESIGN.md` from approved design decisions, canonical tokens, and validated component contracts.
- The Creative Director retains final authority and must approve significant design and architecture changes.
- Keep Phase 0A to workspace setup, reference acquisition, documentation, and validation. Keep references isolated from production dependencies and prefer deterministic scripts and CI for repeatable operations.

## Approved in Phase 0B

- Preserve all approved visual, token, component, and accessibility contracts. Native CSS and CSS Custom Properties are canonical, and the core remains framework-independent. Preserve the existing theme and surface concepts. See the [beta architecture ADR and partial supersession of legacy ADR-0005](../adr/ADR-0001-native-css-and-framework-independent-core.md).
- Keep React and TypeScript as reference implementation candidates, CSS Modules as an optional implementation detail, and Style Dictionary, Base UI, and React Aria as tooling candidates.
- Authorize Claude Code to build the [disposable same-tab inline Link pilot](tasks/002-native-link-pilot.md) described in the [Phase 0B audit](audits/001-legacy-architecture-audit.md).
- Designate iodisUI Beta as the future Figma migration target. Every Figma modification requires an approved implementation task that explicitly targets Beta and follows the [Figma access policies](../REFERENCES.md#figma-references-and-migration-target).

## Approved in Phase 0C

- Use Playwright `1.65.1`, pinned exactly with its lockfile in `experiments/001-native-link/tooling/`, only to validate the Link pilot in WebKit. It is not a production dependency. Approved by the Creative Director on December 2, 2026. See the [pilot report](audits/002-native-link-pilot.md).
- Close Phase 0C as completed and accepted, a successful architecture experiment. Approved by the Creative Director on December 2, 2026, following the independent verification in [audit 005](audits/005-native-link-provenance-verification.md) (commit `836a61ad`).
  - The native Link pilot validates native HTML, native CSS, and DTCG-derived CSS Custom Properties for the tested PAGE slice.
  - The forced-colors defect and the token provenance blocker are resolved.
  - The pilot remains a disposable experiment. It is not a production-ready component, and its builder is not a production token compiler.
  - The Creative Director explicitly defers the remaining visual, typography, Safari keyboard, assistive technology, forced-colors platform, and validator evidence gaps to appropriate subsequent validation phases. Deferred checks remain open obligations, not waived production requirements.
  - No subsequent implementation task is authorized.

## Approved in Phase 1A

- On December 2, 2026, the Creative Director approved the scope and pass criteria of the [compiler-neutral acceptance fixture](audits/007-token-pipeline-independent-review.md#approved-acceptance-fixture) following the [independent review of Audit 006](audits/007-token-pipeline-independent-review.md#independent-review). Implementation requires separate authorization. Compiler selection remains unresolved.
- Evaluate the amount, complexity and maintenance burden of iodisUI-specific integration code alongside functional results. Distinguish mandatory design and behavioral contracts from replaceable implementation conventions. Accept semantically equivalent CSS serialization when it preserves computed values and behavior.
- Preserve the [Style Dictionary 5.8.0 smoke test](audits/007-token-pipeline-independent-review.md#prior-evidence) as prior evidence. Defer the full-snapshot compilation experiment until a candidate passes the reduced fixture. The full-snapshot experiment remains a proposal requiring separate authorization.

## Approved in Phase 1B

- On December 2, 2026 the Creative Director authorized [task 003](tasks/003-token-compiler-acceptance-pilot.md) and accepted Phase 1B as a completed, successful architecture experiment at `28157151b0eb246c0f1e5b9944fa8a70ab2f06a8`. [Audit 009](audits/009-token-compiler-acceptance-pilot.md) records the pilot and [Audit 010](audits/010-token-compiler-independent-review.md) records the independent review.
- Prefer Style Dictionary `5.8.0` for the next full-snapshot evaluation. Its exact pin remains an experimental dependency in `experiments/002-token-compiler/`. Production dependency adoption and compiler selection remain unresolved. Defer Terrazzo evaluation unless a concrete limitation justifies reconsideration.
- Accept `context/link/default` and `context/link/inline-weight` as the two Link roles in the reduced fixture and accept `px` shadow geometry for this experiment.
- Accept warning suppression for the five surface runs in the completed pilot. Full-snapshot integration must replace it with a narrow formatter that emits validated `var()` references and literal `initial` for PAGE inline weight, with strict warnings retained.
- Carry forward the outstanding full-snapshot validation, npm advisory findings, harness limitations and deferred production validation obligations. No subsequent implementation task is authorized. [Audit 010 findings and validation](audits/010-token-compiler-independent-review.md)

## Approved in Phase 2

On December 2, 2026 the Creative Director approved Phase 2, Token and Foundations Infrastructure. The [Phase 2 brief](tasks/004-phase-2-token-foundations.md) lists its sequential checkpoints.

- Proceed directly to Phase 2. Phase 2 replaces the proposed disposable full-snapshot experiment (Phase 1C), which is not to be created.
- Adopt the [token repository structure](../architecture/token-repository-structure.md): `tokens/` for canonical DTCG inputs and provenance, `tooling/tokens/` for the compiler, validation and tests, and `src/tokens/` for generated CSS and the property inventory.
- Track generated artifacts in Git once they are implemented.
- Authorize Style Dictionary `5.8.0` for the upcoming integration, pending independent review and final production adoption approval.
- Use `px` shadow geometry consistent with legacy ADR-0011.
- On December 2, 2026 the Creative Director accepted checkpoint 2A and authorized checkpoint 2B. [Audit 011](audits/011-phase-2b-compiler-integration.md) records the implementation, pending independent review.
- On December 3, 2026 the Creative Director accepted checkpoint 2B as a completed implementation checkpoint and authorized checkpoint 2C (canonical generated artifacts in `src/tokens/`). Independent technical review of 2B and production adoption remain pending. [Audit 012](audits/012-phase-2c-generated-artifacts.md) records the 2C implementation, pending independent review.
- On December 3, 2026 the Creative Director accepted checkpoint 2C as a completed implementation checkpoint and authorized checkpoint 2D (independent resolution and browser validation). Subtask 2D.1 is complete, pending review ([Audit 013](audits/013-phase-2d1-independent-resolution.md)). Subtask 2D.2 (browser regression validation) is complete, pending review ([Audit 014](audits/014-phase-2d2-browser-regression.md)). Subtask 2D.3 (custom-media validation and finalization) is complete, pending review ([Audit 015](audits/015-phase-2d3-custom-media-and-2d-final.md)). Checkpoint 2D is implementation-complete and awaits independent Codex review. Production readiness is not declared.
- On December 3, 2026 the Creative Director approved three validation-only dependencies for the Phase 2D.3 custom-media check, pinned exactly with their lockfile in `tooling/tokens/media/`: `postcss` `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0` (10 packages in all). They are not production dependencies. The Creative Director also approved the minimal build model: PostCSS only, with per-file development processing and source maps, and per-file production processing bundled in import order. Minification and CSS Modules class hashing are not modelled. [Audit 015](audits/015-phase-2d3-custom-media-and-2d-final.md#dependency-approval)
- Checkpoint 2A migrated the 17 canonical DTCG inputs from legacy `8ec83455c018ecb914affea4132c95381e7f85e0` byte for byte, read from hash-checked Git objects using the Audit 005 pattern, with recorded provenance and a verification script. Each later checkpoint requires its own start.
- On December 3, 2026 the Creative Director authorized the corrections for the Audit 016 publication blocker ([Audit 017](audits/017-phase-2-publication-safeguard-corrections.md)), which [Audit 018](audits/018-phase-2-publication-corrective-verification.md) verified.

## Phase 2 acceptance

**Approved.** On December 3, 2026 the Creative Director formally accepted Phase 2, Token and Foundations Infrastructure, as completed, at `75fcc8abb99716dabde56fbae8b9bd8089f85965`. Acceptance covers the scope independently verified by [Audit 016](audits/016-phase-2-independent-review.md) and [Audit 018](audits/018-phase-2-publication-corrective-verification.md): the reviewed canonical snapshot, the generated contract and the single-writer publication workflow. [Phase 2 brief](tasks/004-phase-2-token-foundations.md#acceptance)

- Adopt Style Dictionary `5.8.0` as the canonical build-time token compiler. [ADR-0002](../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)
- Accept the Phase 2 infrastructure in `tokens/` and `tooling/tokens/`, and the generated artifacts in `src/tokens/` with their reviewed SHA-256 hashes (`tokens.css` `29db26a7…`, `media.css` `c43fbfb9…`, `properties.json` `1f2928fa…`).
- Accept the current alias validation rules as a frozen-snapshot compiler profile, not as the complete future contract for authoring tokens.
- Accept the documented single-writer publication model.
- Retain the exact dependency pins and reassess the dependency advisories periodically.
- Require the ADR-0013 browser-facing output check in every future application build that consumes `media.css`.
- Adopt the conventions recommended in [Audit 016](audits/016-phase-2-independent-review.md#recommendations-on-proposed-conventions), subject to the corrections in Audit 017 and the limitations verified in Audit 018. They were proposed in Audits 011 to 015.
  - **Checkpoints.** The 2A to 2E sequence, with artifacts tracked before independent validation.
  - **Compiler output (2B).** Emit no `$description` CSS comments. Descriptions stay in the DTCG sources.
  - **Alias rules (2B).** Keep "only Primitives hold literals" and the Brand, Semantic and Density alias rules, taken from the legacy exporter's output, as the frozen-snapshot profile. Carry the finer ADR-0006 constraints and their amendments into the review of any changed input. Keep the ADR-0013 Viewport-to-Primitives rule as an ADR requirement.
  - **Surface aliases (2B).** Apply the ADR-0038 allowed-alias rule as sets of allowed targets for eligibility checks. Role-to-target correctness needs separate evidence.
  - **Provenance (2B).** Run the offline provenance verification inside every compile, with Python 3 as a documented prerequisite. Keep the comparison with the pinned legacy objects for provenance reviews.
  - **Commands (2C).** Keep the build and freshness commands in the private package in `tooling/tokens/`. Add no root package while package boundaries are unresolved.
  - **Publication (2C, as corrected in Audit 017).** Skip publication when the output is identical. Otherwise stage and back up in directories allocated exclusively with `mkdtemp`, create staged files exclusively, move the previous output aside and remove it only after the new one is in place. Remove only what the current publication created, file by file. Never remove pre-existing or retained directories. Guard outputs by resolved location, through links and junctions, before the build and again before publication. One writer publishes a given physical destination at a time, and interruptions are recovered by hand.
  - **Line endings and hashes (2C).** Disable end-of-line conversion for `src/tokens/**` and `tooling/tokens/media/fixture/**`. Assert the reviewed artifact hashes in the regression tests and update them only with a reviewed artifact diff when an output change is authorized.
  - **Independent resolution (2D.1).** A Python resolver with only the standard library, sharing no code with the compiler, recomputes expectations on every run. Serialization equivalence ignores only hex case, quote style and whitespace, and units and numbers must match exactly. Reassess it if a future serializer emits another equivalent form. The static contexts are the ADR-0006 matrix with an explicit `default` density (96 states), the ADR-0013 test widths and the ADR-0038 surface trees.
  - **Browser regression (2D.2).** Keep `playwright` `1.65.1` as validation-only tooling in `tooling/tokens/browser/`. Take every expectation from the resolver export. Compare raw custom properties exactly, including source alpha, and typed computed values within one 8-bit alpha step. Treat the emulated environment, including media-query `em`, as a precondition, and report uncovered contexts as not covered. Keep the browser suite out of `npm test`.
  - **Custom media (2D.3).** Keep the small fixture reader and the three PostCSS pins in the validation-only package in `tooling/tokens/media/`. Keep the custom-media check out of `npm test`, with static-only runs available through `--browsers none`.
- Carry forward, unwaived, the source gaps, non-blocking findings, dependency risks and deferred production validation obligations listed in the [Phase 2 brief](tasks/004-phase-2-token-foundations.md#outstanding-after-acceptance).
- The following remain separate pending work, each needing Creative Director authorization: the CI implementation (Audit 016 recommends starting with a Git checkout, locked installs, freshness, static verification and the fast tests, with the browser and custom-media suites provisioned separately), the workflow for changing canonical inputs, Figma integration, and application and component readiness. No subsequent implementation task is authorized.

## Task 006 acceptance

**Approved.** On December 3, 2026 the Creative Director formally accepted Task 006, Minimal token validation CI, as completed, at `f72684cd3968d009a70ccec9ac05f4af48618b12`. Codex had independently reviewed `45a99b4` and returned PASS with one non-blocking evidence correction, applied at `f72684c`. No test was rerun and no CI run was triggered for the acceptance. [Audit 019](audits/019-task-006-token-validation-ci.md) · [Task record](PROJECT_HISTORY.md#task-006-minimal-token-validation-ci)

- Adopt [`.github/workflows/token-validation.yml`](../../.github/workflows/token-validation.yml) as the minimal token validation CI: `npm ci`, `npm run check`, `npm run verify` and `npm test` in `tooling/tokens/` on a GitHub-hosted Windows runner, with Node `24.13.0` (and its bundled npm) and Python `3.13.8`, official actions pinned to commit SHAs, read-only permissions, path-filtered push and pull-request triggers and manual dispatch.
- Apply the [CI evidence reuse rules](audits/019-task-006-token-validation-ci.md#reuse-of-this-ci-evidence): a green run is evidence only for its tested tree and environment, and any change to `tokens/`, `src/tokens/`, `tooling/tokens/`, `.gitattributes` or the workflow needs its own green run.
- Carry forward the [Audit 019 limits](audits/019-task-006-token-validation-ci.md#limits): the browser and custom-media suites and the `--legacy` provenance comparison are not in CI, no branch protection requires the check, CI does not gate on `npm audit`, and runner image updates can change the Git version.
- Browser and custom-media CI provisioning and branch protection remain separate pending work, each needing Creative Director authorization.
- **Next advisory workstream:** Figma Library Architecture. It is advisory only, not an authorized implementation task. Figma writes, Figma-to-code mapping and any implementation need a separate authorized task.

## Task 007 acceptance

**Approved.** On December 3, 2026 the Creative Director formally accepted Task 007, Figma architecture and token mapping pilot (Link), as completed, at `34c98ec68be359958caadb62224b232633edff65`, on the basis of the corrected [Audit 020](audits/020-task-007-figma-link-mapping-pilot.md) and the independent [Audit 021](audits/021-task-007-independent-review.md) (PASS WITH NON-BLOCKING FINDINGS). No further Task 007 investigation or validation was made for the acceptance. [Brief](tasks/007-figma-link-mapping-pilot.md) · [Task record](PROJECT_HISTORY.md#task-007-figma-link-mapping-pilot)

- Accept the Link-scope findings at the strength Audit 020 states them: Beta's compared IDs, names and selected records match Legacy, every tested key differs, and Link's alias chains, WEB syntax and terminal values match the canonical DTCG paths and `--io-*` properties for PAGE Light and Dark on the combined evidence.
- D1 (ADR-0041 PAGE inline weight), D2 (Figma focus recipe under legacy ADR-0029, CSS under legacy ADR-0010) and D4 (style-based underline) are approved representation differences. D3 (unmodelled motion), D5 (key-based references) and D6 (community library subscriptions) are carried forward. Legacy ADR-0010 and ADR-0029 are unchanged.
- Carry forward, unwaived, the Audit 020 and 021 verification limits: the Beta graph and assets beyond Link, file-wide publication, downstream use of Legacy keys, Code Connect availability (plan, seat, inactive mappings), file revisions, visual equivalence and accessibility are unverified. Hardening the static CSS parser and repairing appendix §5 remain deferred. The Phase 0C obligations remain open.
- The opaque inner focus band on coloured surfaces is recorded as an [unresolved design-review question](#unresolved-design-review-questions).
- The Creative Director authorized Task 008, a read-only full variable parity baseline of Beta, as a separate task.

## Task 008 acceptance

**Approved.** On December 3, 2026 the Creative Director formally accepted Task 008, Full variable parity baseline, as completed, at `6ac0d31f6eeea666dfd144ddff109a81b4c0007a`, on the basis of the corrected [Audit 022](audits/022-task-008-full-variable-parity-baseline.md) and the independent [Audit 023](audits/023-task-008-independent-review.md). Codex confirmed the no-migration recommendation and found no actual binding discrepancy and no high-severity issue. No further Task 008 investigation or validation was made for the acceptance. [Brief](tasks/008-full-variable-parity-baseline.md) · [Task record](PROJECT_HISTORY.md#task-008-full-variable-parity-baseline)

- Accept the baseline at the strength the corrected Audit 022 states it. All 553 Beta variables, 6 collections and 17 modes map to the 17 canonical DTCG files in both directions, and every terminal value matches in all 120 contexts. There are 0 genuine discrepancies, 0 missing mappings and 0 unresolved items, and all 18 negative controls are detected.
- Preserve the existing Beta variable architecture. No variable migration, rebinding or renaming is necessary on this evidence.
- The effect-style description suffix ` Code: var(--io-shadow-<level>).` is an observed convention, not an approved contract. ADR-0011 is the basis for the shadow mappings. Adopting the suffix as a contract would need a separate decision.
- Carry forward, unwaived, the Audit 022 and 023 limits:
  - The hashes establish payload consistency, not independent Figma provenance. Independent corroboration of the Figma source is limited to Codex's targeted live reads.
  - The comparator's blind spots are documented, not repaired: equal unbound effect values can hide a required binding, and collection default modes, registry owners and shadow CSS overrides above the `base` width escape detection. Font fallback lists come from canonical DTCG. Repairing the comparator needs separate authorization.
  - The baseline is a snapshot of the extraction window and covers variables, collections and effect styles only. Components, node bindings, other styles, published library state, visual equivalence, accessibility and runtime behaviour are unverified. The browser and custom-media suites were not rerun.
  - The four ADR-0031 Spinner paths remain a known source gap. The Phase 0C obligations remain open.
- No Figma write, migration or subsequent task is authorized.

## Task 009A pilot resolutions

**Approved, pilot-scoped.** On December 3, 2026 the Creative Director authorized Task 009A, a read-only behavior-engine pilot contract assessment for Button, and then its corrective assessment. The Creative Director accepted the Codex reassessment's findings, the Q1–Q8 resolutions below, and the reduction of the fixture to three parameterized specimens. The task was later accepted: see [Task 009A acceptance](#task-009a-acceptance). [Brief](tasks/009a-button-behavior-pilot-contract.md) · [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md#3-pilot-resolutions-approved-by-the-creative-director)

These resolutions govern only how the pilot reads the approved legacy Button contract. They change no legacy specification or ADR, select no behavior engine and make no permanent public API commitment.

- **Q1 (amend).** Audit 024's split between mandatory contracts and conventions applies. A4's root hooks, K2's key timing, R1's native `:focus-visible` mechanism and L2's status-sibling lifecycle are mandatory. Internal event names, CSS Modules and Base UI trigger vocabulary are conventions. The Base UI-specific clauses of the legacy specification are read as conventions, consistent with [ADR-0001](../adr/ADR-0001-native-css-and-framework-independent-core.md).
- **Q2 (accept).** The fixture API keeps `focusableWhenDisabled` and its Combined-states semantics for all three candidates.
- **Q3 (amend).** The specification's sibling `role="status"` is the sole authored announcement source; an adapter adds no second source.
- **Q4 (accept).** Enter activates on key down and Space on key up, each exactly once.
- **Q5 (amend).** The ring is present exactly when the browser's native `:focus-visible` matches; no fixed outcome is asserted for pointer focus. Hover looks stay inside `@media (hover: hover)`.
- **Q6 (accept).** `data-variant`, `data-size` and `data-loading` on the native button are mandatory.
- **Q7 (accept).** A static decorative spinner placeholder, and Label/M composed from the canonical tokens per legacy ADR-0008 and ADR-0020.
- **Q8 (accept).** Chromium, Firefox and WebKit through the existing validation-only Playwright `1.65.1` pin. No new pin.

Behavior engine selection and integration boundaries remain [unresolved](#unresolved-technical-decisions). Implementation, dependency installation and runtime experiments are not authorized.

## Task 009A acceptance

**Approved.** On December 3, 2026 the Creative Director formally accepted Task 009A, Behavior engine pilot contract assessment (Button), as completed, at `f370111ee40e76f1a5f3b36a27d1b38c6195853d`, on the basis of the corrected [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md) and the final independent Codex PASS with no remaining material blockers. The Codex verifications were reported to the Creative Director; there is no separate review audit in the repository. No criterion was run for the acceptance. [Brief](tasks/009a-button-behavior-pilot-contract.md) · [Task record](PROJECT_HISTORY.md#task-009a-button-behavior-pilot-contract)

- Accept the engine-independent Button acceptance fixture as the pilot contract: three parameterized specimens, the same for native HTML within React, React Aria Components and Base UI; 41 criteria; the combined-state rows C0–C7; five negative controls for colour transitions; and the adapter responsibilities AD1–AD7, each with its own mandatory assertion.
- Preserve, unchanged, the [Q1–Q8 pilot resolutions](#task-009a-pilot-resolutions), the Audit 024 acceptance criteria, its deferred obligations (§8 exclusions, §9 prerequisites and open questions, §10 limitations) and the architectural constraints: [ADR-0001](../adr/ADR-0001-native-css-and-framework-independent-core.md), the approved legacy Button contract at `8ec83455`, the approved focus recipe and the validation-only Playwright `1.65.1` pin.
- **Unresolved:** runtime feasibility of the fixture and its tooling, production accessibility validation, and behavior engine selection.
- The four ADR-0031 Spinner paths remain a known source gap. The opaque inner focus band remains an unresolved design-review question. The Phase 0C obligations remain open.
- No implementation, dependency installation, runtime experiment or engine selection is authorized.
- Audit 024 was later amended for the comparative pilot by [Amendment 1](audits/024-task-009a-button-behavior-pilot-contract.md#11-amendment-1--comparative-pilot-contract-rulings-pd-1pd-7) on December 6, 2026 ([rulings](#button-comparative-pilot-contract-rulings-pd-1pd-7)); this acceptance and its record are unchanged.

## Task 009B.1 acceptance

**Approved.** On December 3, 2026 the Creative Director accepted Checkpoint 009B.1, Browser and tooling preflight, with its native browser probes extension, as completed, at `a07e94a6b9cccfd17bba5e3344db5e974d1be33b`, on the basis of the 009B.1 result and [Audit 025](audits/025-task-009b1-native-browser-probes.md). There was no separate independent review. [Brief](tasks/009b-technical-preflight.md) · [Task record](PROJECT_HISTORY.md#task-009b1-browser-and-tooling-preflight)

- Accept the Playwright-managed builds of the `1.65.1` pin as the Task 009B routes: Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0 and WebKit 27.2, installed from an ordinary user shell. Playwright, the package manifests, lockfiles and existing validation suites are unchanged.
- Accept the native baselines of Audit 025: 140/140 assertions on each route for coordinate mouse and touch input, pointer-enter, Tab, Shift+Tab and `:focus-visible`, Enter and Space activation, explicit and implicit submission, `SubmitEvent.submitter` and `FormData(form, submitter)`. This covers Audit 024 §9 items 2a, 2d, 2e and the touch-delivery half of 2b, natively.
- Carry forward the Audit 025 findings to later checkpoints: enter events need element-level listeners in Chromium and WebKit; Playwright WebKit does not focus buttons on click or tap; WebKit drops an author `box-shadow` on a native-appearance button, so R2's inner band is checked on the component surface; touch details differ by browser; an omitted `type` submits natively.
- No Audit 024 criterion has been run. **Unresolved:** runtime feasibility of the fixture with a candidate engine, production accessibility validation and behavior engine selection.
- Checkpoints 009B.2 (remainder: `(hover: none)` and forced colours), 009B.3 and 009B.4 remain proposed, not authorized.
- **Independent review and corrective maintenance.** An independent Codex review returned PASS WITH FINDINGS. The Creative Director authorized a bounded corrective pass on December 3, 2026, limited to its five findings; the acceptance stands. The order checks now require every event, R1's click proofs are stored, unmatched route filters and zero-case runs fail, the readiness check enforces the approved versions, and Audit 025's any-hover description is corrected. Regression checks cover each false-pass condition. The corrective run reproduced every Audit 025 result. [Audit 026](audits/026-task-009b1-corrective-maintenance.md)
- **Independent review of the corrective pass: PASS.** Codex independently reviewed the corrective maintenance at `4c94f5a5ee9abdb1964df441a45298bf39234cc7` and returned PASS, recorded at the Creative Director's instruction on December 3, 2026. Its minor wording discrepancy in Audit 026 about where the R1 click coordinates are stored was corrected; code, evidence and results are unchanged. [Audit 026 §6](audits/026-task-009b1-corrective-maintenance.md#6-independent-review-of-the-corrective-pass)

## Task 009B.2 acceptance

**Approved.** On December 4, 2026 the Creative Director accepted Checkpoint 009B.2, Browser emulation and plain JavaScript clock preflight, as completed, at `c0579f2a71e17d175f596b49c3ad4bcee609163e`, on the basis of the final independent Codex PASS of [Audit 027 §9](audits/027-task-009b2-emulation-and-clock-preflight.md#9-second-corrective-pass-readiness-derived-from-its-checks). [Brief](tasks/009b-technical-preflight.md#checkpoint-009b2--browser-emulation-and-plain-javascript-clock-preflight) · [Audit 027](audits/027-task-009b2-emulation-and-clock-preflight.md) · [Task record](PROJECT_HISTORY.md#task-009b2-browser-emulation-and-plain-javascript-clock-preflight)

- Accept the native baselines of Audit 027 on the four approved routes. `(hover: none)`: PASS everywhere; it is emulated by `hasTouch` without touch input, and only the `@media (hover: hover)` gate keeps the hover look off, because `:hover` still matches. Forced colours: PASS on both Chromium routes and Firefox; WebKit is UNSUPPORTED for computed colour forcing, while its media emulation works. Clock and MutationObserver in plain JavaScript: deterministic and reproducible everywhere.
- Accept the fail-closed readiness gate: a route runs only on a record revalidated against the approved versions, with readiness derived from its checks by the one shared predicate, and at its approved launched version; otherwise it is NOT RUN.
- Carry forward: WebKit forced-colour forcing cannot be evidenced by emulation, and real Contrast Themes remain a Phase 0C obligation; the Audit 025 and 027 findings. No Audit 024 criterion has been run. **Unresolved:** runtime feasibility with a candidate engine, production accessibility validation and behavior engine selection.
- Checkpoint 009B.3 was authorized the same day ([proposal](#proposed-task-009b-technical-preflight)); 009B.4 remains proposed, not authorized.

## Task 009B.3 acceptance

**Approved.** On December 4, 2026 the Creative Director accepted Checkpoint 009B.3, Render clock and accessibility evidence, as completed, at `6367b11f3869172db19b780d44806e87fb1af7d7`, after the final independent review of its corrective pass, subject to one documentation correction. In [Audit 028 §8](audits/028-task-009b3-render-clock-and-accessible-name.md#8-independent-review-and-corrections), at `76ae9f5`, longhand NC4 `r1` and `r3` and shorthand `r1` started at the origin fill, and shorthand `r3` at `rgb(48, 100, 140)`. The corrected 0.00–0.17 range remains valid. The correction was applied in the closing documentation commit. [Brief](tasks/009b-technical-preflight.md#checkpoint-009b3--render-clock-and-accessibility-evidence) · [Audit 028 §9](audits/028-task-009b3-render-clock-and-accessible-name.md#9-final-independent-review-and-acceptance) · [Task record](PROJECT_HISTORY.md#task-009b3-render-clock-and-accessibility-evidence)

- Accept the T4 render-clock tooling: computed styles sampled in real `requestAnimationFrame` callbacks, in a context without the installed clock. The compliant control and NC1–NC5 are classified by component, PASS 48/48 on all four routes. A run without valid evidence is never compliant: its first sample must come under 100 ms after the commit, and every colour reading must be non-blank.
- Accept the N1 accessible-name tooling: Playwright's DOM computation on every route, and Chromium's internal accessibility tree through CDP on Chromium. PASS 11/11 on both Chromium routes; Firefox and WebKit are UNSUPPORTED for the browser accessibility tree. This is not platform accessibility API exposure or assistive-technology delivery.
- Accept the consolidated capabilities and limitations of 009B.1–009B.3 ([brief](tasks/009b-technical-preflight.md#consolidated-outcome-of-009b1009b3)). Carry forward: callback cadence, not rendered frames; per-round-trip, not per-frame, names; the Audit 025, 027 and 028 findings. No Audit 024 criterion has been run. **Unresolved:** runtime feasibility with a candidate engine, production accessibility validation and behavior engine selection.
- Checkpoint 009B.4 remains proposed, not authorized; it needs dependency authorization and a brief.

## Task 009B.4 dependency authorization

**Approved.** On December 4, 2026 the Creative Director accepted Chunk 1 of Checkpoint 009B.4, the dependency authorization proposal, and authorized these exact experimental dependencies: `react@19.3.1`, `react-dom@19.3.1`, `react-aria-components@1.23.0`, `@base-ui/react@1.9.0` and `esbuild@0.28.2` (build only). Location: `experiments/003-button-preflight/runtime/`, an isolated private package with a committed lockfile. They are experiment dependencies only, not production dependencies, and select no behavior engine. Chunk 2, React runtime preflight, is authorized: the production React build, a minimal native React fixture, and deterministic commit and mutation logging under the emulated clock with verified flushing and the L2b and L2c checkpoints. Chunk 3 (candidate bundles and behavior probes) is not authorized. Chunk 2 accepted: see [Task 009B.4 Chunk 2 acceptance](#task-009b4-chunk-2-acceptance). [Brief](tasks/009b-technical-preflight.md#checkpoint-009b4--candidate-versions-and-react-runtime-preflight)

## Task 009B.4 Chunk 2 acceptance

**Approved.** On December 4, 2026 the Creative Director accepted Chunk 2 of Checkpoint 009B.4, React runtime preflight, as completed, at `53f7d72381186735d07a00062e772ff5f4b42a61`, after an independent Codex review that returned PASS WITH FINDINGS with no material false-pass risk found in the exercised fixture, subject to one documentation correction: Audit 029's mutation attribution claims are qualified, because an outside mutation earlier in the same task could be attributed to the subsequent React commit. The isolated outside-write negative control remains valid. The correction was applied in the closing documentation commit. [Brief](tasks/009b-technical-preflight.md#chunk-2--react-runtime-preflight-accepted) · [Audit 029 §8](audits/029-task-009b4-react-runtime-preflight.md#8-independent-review-and-acceptance) · [Task record](PROJECT_HISTORY.md#task-009b4-chunk-2-react-runtime-preflight)

- Accept the React runtime tooling on the production React 19.3.1 build: commit and mutation logging under the installed, paused clock, verified `MessageChannel` flushing with the emulated time unchanged, and the L2b and L2c 99 ms and 100 ms checkpoints. `react-commits` PASS 36/36 on all four routes; canonical logs identical across routes and runs; self-test 313/313.
- Carry forward: mutation attribution is by delivery to the observer, not proof of origin; commits are seen through fixture components' marks, so Chunk 3 must mark the adapter boundary or treat unmarked mutations explicitly; Suspense, transitions and `useDeferredValue` were not exercised; N1 names remain per round trip. No candidate engine was exercised and no Audit 024 criterion has been run. **Unresolved:** runtime feasibility with a candidate engine, production accessibility validation and behavior engine selection.
- Chunk 3 (candidate bundles and behavior probes) is pending authorization.

## Task 009B.4 Chunk 3 authorization

**Approved.** On December 4, 2026 the Creative Director authorized Chunk 3 of Checkpoint 009B.4, Candidate Capabilities, at `edb6d26ac3824de5c52d9ae6890ed6241fbf6ca8`: minimal, isolated fixtures that verify the actual Button behavior capabilities of React Aria Components 1.23.0 and Base UI 1.9.0, with native HTML within React 19.3.1 as the control, on the four approved routes, using the existing experimental runtime, build and Playwright infrastructure. It covers native button rendering, `ref` and attribute forwarding; the default `type` and form submission; disabled and focusable-disabled behavior; keyboard and pointer activation; native focus and active-state compatibility; and loading or pending behavior with any additional announcement sources, distinguishing built-in candidate capabilities from iodisUI adapter responsibilities. It respects Audit 029's limits: mutation attribution is not proof of origin, and fixture commit marks do not observe candidate commits. No new dependency or version change, production Button or permanent adapter, full 41-criterion comparative pilot, change to approved contracts, tokens, CSS architecture or CI, repetition of accepted probes, or behavior engine selection. The Button Comparative Pilot is not authorized. Accepted: see [Task 009B.4 Chunk 3 acceptance](#task-009b4-chunk-3-acceptance). [Brief](tasks/009b-technical-preflight.md#chunk-3--candidate-capabilities-accepted)

## Task 009B.4 Chunk 3 acceptance

**Approved.** On December 6, 2026 the Creative Director formally accepted Chunk 3 of Checkpoint 009B.4, Candidate Capabilities, as completed, at `88bd7755224113a3854def102cc1cc5b9d11d742`, on the final independent Codex verdict at `88bd775`: PASS, Chunk 3 is ready for acceptance, with all three targeted checks passed. The previous targeted Codex verdict at `7a63aee` was "Hold Chunk 3 acceptance at `7a63aee`.", on an Enter and Space cancellation-provenance false pass corrected at `88bd775`. Earlier reviews: PASS WITH FINDINGS at `38ba81f`, and a hold at `0180923` on keyboard classifier gaps, each corrected. [Brief](tasks/009b-technical-preflight.md#chunk-3--candidate-capabilities-accepted) · [Audit 030 §10–§11](audits/030-task-009b4-candidate-capabilities.md#11-final-independent-verification-and-acceptance) · [Task record](PROJECT_HISTORY.md#task-009b4-chunk-3-candidate-capabilities)

- Accept the candidate capability evidence of Audit 030: `candidate-capabilities` PASS 41/41 on all four routes, two runs per route identical, self-test 381/381. React Aria Components 1.23.0 and Base UI 1.9.0 from built-in props only, with native HTML within React 19.3.1 as the control; the capability comparison (§4), the adapter responsibilities AD1–AD7 (§5) and the findings (§6).
- **Unresolved, preserved:** the contract decisions of [Audit 030 §7](audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot): React Aria `isPending` against Q3 and D1/F4; AD5 equality for pointer focus and `:active` in unavailable rows; AD3's expected trace where every input is blocked; the candidates' added `tabindex="0"`; D2 glue for every candidate but Base UI; React Aria's Enter `onClick` on key up against K2; and the measurement prerequisites carried forward from Audit 029 §6. Acceptance rules on none of them. (Ruled later on December 6, 2026: [PD-1–PD-7](#button-comparative-pilot-contract-rulings-pd-1pd-7).)
- Carry forward the measurement limitations of Audit 030 §8: glue and the Base UI loading mapping are inferred, not tested; announcement sources are inventoried in the DOM only; names from Playwright's DOM computation per round trip; no candidate commit observation; headless Windows, Playwright WebKit not Safari, emulated touch.
- Audit 024 is unchanged. No behavior engine is selected and no Audit 024 criterion has been run as a pilot criterion.

## Task 009B Technical Preflight closure

**Approved.** On December 6, 2026, with the acceptance of Chunk 3, the Creative Director closed the entire Task 009B Technical Preflight as completed and accepted: Checkpoints 009B.1, 009B.2 and 009B.3 and Checkpoint 009B.4 (Chunks 1–3). [Brief](tasks/009b-technical-preflight.md#task-009b-closure) · [Task record](PROJECT_HISTORY.md#task-009b-technical-preflight-closure)

- The preflight prerequisites of [Audit 024 §9](audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) are addressed within the limits recorded in Audits 025–030.
- **Button Comparative Pilot: pending** the Audit 030 §7 contract decisions and explicit Creative Director authorization. Not authorized and not started.
- **Unresolved:** behavior engine selection, runtime feasibility of the full Audit 024 fixture with candidate adapters, and production accessibility validation.
- The Audit 030 §7 contract decisions were ruled later the same day: see [Button Comparative Pilot contract rulings](#button-comparative-pilot-contract-rulings-pd-1pd-7).

## Button Comparative Pilot contract rulings (PD-1–PD-7)

> **Superseded strategy, December 7, 2026.** The comparative pilot these rulings served is superseded by the [Button Minimal Behavior Engine strategy](#button-minimal-behavior-engine-strategy). The documentation task that recorded them was closed as superseded, not accepted. The rulings, Audit 024 Amendment 1 and all their evidence are preserved as historical records and govern no active pilot.

**Approved.** On December 6, 2026 the Creative Director approved seven rulings on the material blockers of [Audit 030 §7](audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot). They are recorded as [Audit 024 Amendment 1 (§11)](audits/024-task-009a-button-behavior-pilot-contract.md#11-amendment-1--comparative-pilot-contract-rulings-pd-1pd-7), which governs the Button Comparative Pilot where it differs from Audit 024 §1–§10. Documentation only. Task 009A is not reopened, no criterion is added, removed or weakened, no behavior engine is selected, and the pilot is not authorized.

- **PD-1 (adapter ownership; §7 item 1).**
  - Candidate-specific adapter logic is permitted without weakening functional requirements.
  - React Aria's adapter does not use `isPending`; it owns the unavailable behavior of C1, C2, C5 and C6: attributes, activation blocking and guarded-handler suppression.
  - Every candidate is evaluated against AD1–AD7 with the classes *supplied*, *glue* and *conflict*. Conflict means overriding or bypassing library behavior and carries greater negative weight than additive glue. No numerical weights or line-count limits.
  - React Aria's engineering value is evaluated jointly with PD-6.
  - Failing to block activation and the guarded handlers while preserving the required focusability is a FAIL.
  - [Audit 024 §11.2, §11.7](audits/024-task-009a-button-behavior-pilot-contract.md#112-evaluation-framework-pd-1-pd-5)
- **PD-2 (focus and native pseudo-states; item 2).**
  - AD5's strict native-reference equality stays in the enabled rows.
  - In the unavailable rows, `:hover` and `:active` may differ only where the approved appearance, accessibility and functional behavior stay intact.
  - Pointer interaction may keep the previously focused element instead of reproducing the native reference's pointer focus.
  - Keyboard focusability, the required focus retention across state changes, native `:focus-visible` and the complete ring are preserved.
  - Every deviation is recorded.
  - [Audit 024 §11.4](audits/024-task-009a-button-behavior-pilot-contract.md#114-focus-and-native-pseudo-states-pd-2-pd-4)
- **PD-3 (event trace and functional outcome; item 3).**
  - In C1–C6, outcome-based acceptance replaces AD3's mandatory event-sequence equality: a valid attempt proof, zero activations, zero submissions, zero guarded-handler calls, and the unguarded handlers as D2 requires.
  - A missing attempt proof invalidates the run.
  - Complete traces are kept as diagnostic evidence.
  - Enabled-row requirements are unchanged.
  - [Audit 024 §11.3](audits/024-task-009a-button-behavior-pilot-contract.md#113-unavailable-rows-outcomes-not-traces-pd-3-pd-5)
- **PD-4 (added `tabindex`; item 4).**
  - The consequences of `tabindex="0"` are evaluated, not its presence.
  - Enabled-row departures it causes must be corrected; unresolved ones fail AD5. PD-2 applies to the unavailable rows.
  - Browser-specific hacks are prohibited.
  - Bypassing library behavior is conflict.
  - Feasibility of removal is unverified.
- **PD-5 (guarded event handlers; item 5).**
  - D2 is unchanged.
  - Candidate-specific handler suppression is permitted.
  - Blocking logic stays outside the shared wrapper.
  - Contributions are classified under PD-1.
- **PD-6 (Enter activation; item 6).**
  - K2 is preserved: Enter on key down, Space on key up, exactly once.
  - An isolated native-click alternative to React Aria's `usePress` activation is permitted. Bypassing `usePress` is conflict.
  - It requires evidence of no duplicate activation, correct form submission and complete unavailable-state blocking.
  - Feasibility is unverified.
  - [Audit 024 §11.5](audits/024-task-009a-button-behavior-pilot-contract.md#115-enter-activation-pd-6)
- **PD-7 (measurement prerequisites; item 7).**
  - [Audit 029 §6](audits/029-task-009b4-react-runtime-preflight.md#6-limitations) is carried forward: explicit adapter commit boundaries, and explicit treatment of candidate-internal or unmarked mutations. Delivery attribution is not proof of mutation origin.
  - AD6's document-wide inventory runs throughout L1–L2f.
  - React Aria's generated-id normalization is reused.
  - These are addressed within the comparative pilot, not by another preflight.
  - Insufficient evidence must not produce a PASS.
  - [Audit 024 §11.6](audits/024-task-009a-button-behavior-pilot-contract.md#116-measurement-prerequisites-pd-7)
- **Acceptance framework.** One candidate-neutral framework for the pilot: [Audit 024 §11.8](audits/024-task-009a-button-behavior-pilot-contract.md#118-comparative-pilot-acceptance-framework).
- **Unchanged.**
  - The Q1–Q8 resolutions, D2 and K2.
  - The enabled-row requirements.
  - Audit 024 §1–§10 as accepted at `f370111`.
  - Audit 030's evidence and findings.
- **Unresolved.** Behavior engine selection, runtime feasibility of the full fixture with candidate adapters (including PD-4 removal and PD-6), and production accessibility validation.
- **Button Comparative Pilot: pending** separate, explicit Creative Director authorization. Not started.

## Button Minimal Behavior Engine strategy

**Approved.** On December 7, 2026 the Creative Director approved this decision after a joint strategic assessment by Codex, Claude Code and ChatGPT. It supersedes the Button Comparative Pilot strategy.

- **Pilot task closed.** The pending documentation task for [PD-1–PD-7](#button-comparative-pilot-contract-rulings-pd-1pd-7) (Audit 024 Amendment 1) is closed as superseded, not accepted. The Button Comparative Pilot will not be run.
- **Preserved.**
  - [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md), PD-1–PD-7 and all historical evidence, Audits 025–030 included, are preserved.
  - Audit 024 is now a **regression inventory**, not an engine-selection gate. Each of its regression requirements remains subject to a later relevance review.
- **Button.**
  - Native HTML is the **provisional** implementation choice.
  - Base UI remains the comparative candidate.
  - React Aria Components is excluded from further Button experiments and remains a candidate for complex components.
- **System-wide.** Behavior engine selection remains **unresolved**, pending a future Dialog pilot, which is not authorized.
- **Principle.** iodisUI owns design and functional requirements. Standard interaction mechanisms are delegated to the browser or to mature libraries wherever they are sufficient ([manifesto principle 13](../MANIFESTO.md#non-negotiable-principles)).
- **Accessibility target.** WCAG 2.2 AA is unchanged.
- **Authorized with it.** The [Button Minimal Behavior Engine Experiment](#button-minimal-behavior-engine-experiment): native HTML with the smallest unavailable-state guard in C1 and C5, and Base UI with loading mapped through `disabled` and `focusableWhenDisabled`. It reuses the existing candidate-capabilities runtime, pins and browser infrastructure, with no new harness, dependency or preflight, no production component, no full 41-criterion suite, no Dialog pilot and no engine selection.

## Button Minimal Behavior Engine Experiment

**Completed and accepted** on December 7, 2026 at `ffd089b`: see [Button Minimal Behavior Engine Experiment acceptance](#button-minimal-behavior-engine-experiment-acceptance). The record below is kept as it stood at completion. Owner Claude Code; base commit `fe974f6`. Evidence: [Audit 031](audits/031-button-minimal-behavior-engine-experiment.md).

- **Result.** `button-engine` PASS 85/85 on all four routes. Two runs per route identical; outcome matrix identical across routes; self-test 381/381 unchanged.
- **Both configurations meet every gate.**
  - Exactly-once activation with the correct submitter and payload when enabled.
  - Zero activation, submission and guarded-handler calls when unavailable, implicit submission included.
  - Keyboard focusability, with `:focus-visible`.
  - Focus retained across loading on and off and across focusable-disabled and its recovery.
  - The stable name "Save changes".
  - No added announcement source.
  - Exact recovery, including Audit 024 D5's partial update.
- **Comparison.**
  - The native guard is 7 marked glue lines with no dependency.
  - Base UI needs 2 marked glue lines. It adds 2,802 bytes minified and gzipped and one runtime dependency with 8 transitive packages.
  - It also keeps its `tabindex="0"` and cancelled-`pointerdown` differences. Correcting the `tabindex` consequence in the enabled rows would be conflict.
  - No conflict code was needed in this scope.
- **Recommendation (proposed, for Creative Director decision).** Confirm native HTML as Button's implementation choice and keep Base UI as the comparative candidate for components where native HTML is not sufficient. [Audit 031 §7](audits/031-button-minimal-behavior-engine-experiment.md#7-recommendation-for-button)
- **Unchanged.** No production component, no engine selected, no WCAG conformance claimed.

## Button Minimal Behavior Engine Experiment acceptance

**Approved.** On December 7, 2026 the Creative Director formally accepted [Audit 031](audits/031-button-minimal-behavior-engine-experiment.md) and the experiment as completed, at `ffd089b2cada962eae00af2cde3d809f673856ab`, on the targeted independent Codex verdict: PASS WITH FINDINGS, with no material blockers, and no correction or rerun needed. [Audit 031 §10](audits/031-button-minimal-behavior-engine-experiment.md#10-independent-review-and-acceptance) · [Task record](PROJECT_HISTORY.md#button-minimal-behavior-engine-strategy-and-experiment)

- **Button foundation.** Native HTML with a minimal unavailable-state guard is the implementation foundation for Button. This settles the provisional choice of the [strategy](#button-minimal-behavior-engine-strategy).
- **Candidates.** Base UI and React Aria remain candidates for complex components.
- **System-wide.** Behavior engine selection remains **unresolved**, pending the Dialog pilot, which is not authorized.
- **Accessibility target.** WCAG 2.2 AA remains the target. No conformance is claimed.
- **Not authorized.** Production Button implementation and production accessibility validation remain separate work, each needing its own authorization.
- **Non-blocking finding (Codex), recorded and not corrected.** The transition probe checks the inputs it generates and records state attributes without asserting them. During the partial recovery it exercises the click and implicit submission while the button is unfocused. The saved evidence confirms that both configurations enter the expected focusable loading state and stay blocked, and the separate loading cases verify keyboard focus and blocking. Reference: `experiments/003-button-preflight/scripts/probe-button-engine.mjs`, line 191.
- **Preserved, not resolved.** The Audit 031 §8 limitations; the pre-production re-verification of Audit 031 §7 against the relevant Audit 024 regression inventory items, after their relevance review; production accessibility validation; the Phase 0C obligations.
- **Next.** Dialog Pilot scope definition, pending Creative Director authorization. Not started.

## Living product roadmap adoption

**Approved.** On December 7, 2026 the Creative Director adopted [the roadmap](ROADMAP.md) as the living product roadmap.

- **Roles of the documents.** The roadmap is the product-level progress reference; [the project state](PROJECT_STATE.md) remains the operational checkpoint and the authority on task authorization. The roadmap cannot authorize a task or override an approved decision.
- **Maintenance.** Mandatory for every agent under [AGENTS.md](../../AGENTS.md#tasks-and-handoff) and the roadmap's [maintenance protocol](ROADMAP.md#4-permanent-maintenance-protocol). Strategic changes need Creative Director approval.
- **Priority.** The Reusable Link delivery ([roadmap §3](ROADMAP.md#3-immediate-priority--one-deliverable)) is authorized as the immediate priority, owned by Claude Code, and includes this adoption as its first checkpoint; no separate administrative phase. Dialog Pilot scope definition remains pending, not cancelled. No accepted work is reopened.

## Approved repository workflow

- Synchronize the workspace with the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. All agents follow the [repository synchronization rules](../../AGENTS.md#repository-synchronization): no force-pushes, no history rewrites, no automatic conflict resolution, and commits limited to authorized, validated, task-related changes.

## Proposed directions

### Proposed: Task 009B Technical Preflight

**Completed and accepted** on December 6, 2026: see [Task 009B Technical Preflight closure](#task-009b-technical-preflight-closure). The record below is kept as it stood when each checkpoint was approved.

**Proposed, pending separate Creative Director authorization.** Recorded at Task 009A acceptance on December 3, 2026. Not started and not authorized. Its intended content is the preflight prerequisites in [Audit 024 §9](audits/024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions): exact candidate versions of React, React Aria Components and Base UI; a native-control and native-reference preflight on the pinned Playwright `1.65.1` build in Chromium, Firefox and WebKit; React commit and mutation logging under the emulated clock; a real render clock for T4; and N1's accessible-name and accessibility evidence per engine. Its scope, any dependency installation or pin, and its brief need that authorization. It would not select a behavior engine.

**Checkpoint 009B.1 — Browser and tooling preflight: approved** by the Creative Director on December 3, 2026: brief, tooling and browser availability check, and isolated fixtures, with no new dependency, installation or pin change. Later checkpoints remain proposed. [Brief](tasks/009b-technical-preflight.md)

**Task 009B browser builds: approved** by the Creative Director on December 3, 2026. Download the official Playwright-managed browser builds that match the existing Playwright `1.65.1` pin, and use the Playwright-managed Chromium, Firefox and WebKit for Task 009B. Playwright is not upgraded, and no package manifest, lockfile or existing validation suite changes. Installed: Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0 and WebKit 27.2. [Versions and commands](tasks/009b-technical-preflight.md#result)

**Checkpoint 009B.1 native browser probes: approved** by the Creative Director on December 3, 2026, as a continuation of 009B.1: minimal native-control and native-reference probes of coordinate mouse and touch input, focus and `:focus-visible`, keyboard activation, and form submission with `SubmitEvent.submitter` and `FormData(form, submitter)`, on the managed builds, with no new dependency. Accepted: see [Task 009B.1 acceptance](#task-009b1-acceptance). [Audit 025](audits/025-task-009b1-native-browser-probes.md). [Brief](tasks/009b-technical-preflight.md#native-browser-probes-extension)

**Checkpoint 009B.2 — Browser emulation and plain JavaScript clock preflight: approved** by the Creative Director on December 3, 2026, after the independent PASS of the 009B.1 corrective maintenance, limited to: actual `(hover: none)` behavior independently of touch delivery; forced-colours emulation through media-query matching and computed styles; controlled clock advancement, MutationObserver delivery, mutation ordering and reproducible observation checkpoints in plain JavaScript. It reuses the 009B.1 fixtures, runner and approved Playwright `1.65.1` routes, requires successful readiness before collecting evidence, and reports PASS, FAIL, UNSUPPORTED or NOT RUN per route. No new dependency, React, candidate engine, real render-clock sampling or accessible-name probe; 009B.3 and 009B.4 are not started. Accepted: see [Task 009B.2 acceptance](#task-009b2-acceptance). [Audit 027](audits/027-task-009b2-emulation-and-clock-preflight.md). [Brief](tasks/009b-technical-preflight.md#checkpoint-009b2--browser-emulation-and-plain-javascript-clock-preflight)

**Checkpoint 009B.3 — Render clock and accessibility evidence: approved** by the Creative Director on December 4, 2026, with the acceptance of 009B.2, limited to two minimal feasibility probes. T4: a real render clock in a separate context without the fake clock, sampling computed styles in real `requestAnimationFrame`, detecting compliant and non-compliant colour transitions with positive and negative controls, and keeping frame timestamps and measured values. N1: accessible-name sampling on all four approved routes, before and after a controlled name change, with an incorrect-name negative control, kept apart from actual assistive-technology delivery. It reuses the readiness gate, fixtures, runner and pinned Playwright and extends the readiness infrastructure only for a concrete defect. No React, new dependency, candidate engine, full T4 or N1 acceptance suite or production component; 009B.4 is not started. Accepted: see [Task 009B.3 acceptance](#task-009b3-acceptance). [Audit 028](audits/028-task-009b3-render-clock-and-accessible-name.md). [Brief](tasks/009b-technical-preflight.md#checkpoint-009b3--render-clock-and-accessibility-evidence)

### Other proposed directions

- Evaluate React Aria and Base UI as headless behavior candidates against iodisUI interaction and accessibility requirements.
- Use kickstartDS to study deterministic token automation and Google DESIGN.md to evaluate AI-readable design documentation.
- Consider the shadcn Universal Registry as optional distribution infrastructure.
- The Phase 2B to 2D.3 conventions proposed in Audits 011 to 015 were adopted at [Phase 2 acceptance](#phase-2-acceptance), subject to Audits 017 and 018.

## Unresolved technical decisions

- Behavior engine selection and integration boundaries, system-wide: pending a future Dialog pilot (not authorized). For Button, native HTML with a minimal unavailable-state guard is the implementation foundation ([acceptance](#button-minimal-behavior-engine-experiment-acceptance)).
- Runtime feasibility of the Task 009A Button fixture and its tooling, to be assessed by [Task 009B](#proposed-task-009b-technical-preflight). The browsers, tooling and native baselines were established in [Checkpoint 009B.1](#task-009b1-acceptance), the emulation and plain JavaScript clock capabilities in [Checkpoint 009B.2](#task-009b2-acceptance), the real render clock and accessible-name sampling in [Checkpoint 009B.3](#task-009b3-acceptance) ([consolidated outcome](tasks/009b-technical-preflight.md#consolidated-outcome-of-009b1009b3)), React commit and mutation logging under the emulated clock in [Checkpoint 009B.4 Chunk 2](#task-009b4-chunk-2-acceptance), and the candidates' built-in Button capabilities in [Chunk 3](#task-009b4-chunk-3-acceptance). Feasibility of the full fixture with candidate adapters is not established. The Button Comparative Pilot it belonged to is superseded ([strategy](#button-minimal-behavior-engine-strategy)), and Audit 024 is a regression inventory.
- The adapter responses the [PD-1–PD-7 rulings](#button-comparative-pilot-contract-rulings-pd-1pd-7) permitted remain unverified: removing or neutralizing the candidates' `tabindex` (PD-4), React Aria's native-click activation (PD-6) and its adapter-owned unavailable behavior (PD-1). The pilot they served is superseded. Base UI's loading mapping is verified in [Audit 031](audits/031-button-minimal-behavior-engine-experiment.md).
- Production accessibility validation: real assistive technology, axe, real Safari and real forced-colours modes ([Audit 024 §8](audits/024-task-009a-button-behavior-pilot-contract.md#8-exclusions-and-deferred-evidence)).
- Selection and scope of a reference implementation.
- The complete contract for authoring future tokens, beyond the frozen-snapshot alias profile accepted in Phase 2.
- Package boundaries and the migration sequence beyond the approved token directories.
- The production build that consumes `media.css` (Vite or another chain, the minifier and CSS Modules) and production adoption of its PostCSS dependencies. Phase 2D.3 validated the ADR-0013 chain only on a minimal fixture.
- The workflow for changing canonical token inputs after Phase 2A.
- Figma-to-code mapping and documentation workflows after the legacy audit.
- Whether a registry is needed and what it would distribute.

## Unresolved design-review questions

- **Opaque inner focus band on coloured surfaces.** Raised by the Creative Director during Task 007. The inner focus band (`color/focus/inner`, `--io-color-focus-inner`) is opaque, and its appearance on coloured surfaces is a visual concern for design review. **Unresolved.** It is not a parity finding. The approved focus recipe is unchanged (legacy ADR-0010 in CSS, legacy ADR-0029 in Figma), and no change is proposed or authorized. [Audit 020 §8](audits/020-task-007-figma-link-mapping-pilot.md#8-unresolved-questions)

## Rejected approaches

- A visual redesign or replacement of approved iodisUI decisions during bootstrap.
- Framework-specific styling or composition as the design authority for the core.
- Stock shadcn/ui components, styles, themes, and composition defaults.
- A disposable full-snapshot compile experiment (the proposed Phase 1C). Replaced by Phase 2 on December 2, 2026.
