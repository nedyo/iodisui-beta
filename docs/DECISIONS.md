# iodisUI Decision Register

## Approved project constraints

- Preserve approved iodisUI design decisions and existing assets. Migrate incrementally and validate architectural choices in small working implementations before scaling.
- Keep the design system core independent of JavaScript and CSS frameworks. iodisUI owns its visual language and component anatomy. External libraries may supply behavior and accessibility.
- Prefer open standards and target WCAG 2.2 AA. Validate actual component behavior and preserve consistency across Figma, tokens, code, and AI documentation.
- Use the Practical UI Figma Library and public documentation as the primary external design references. Maintain an independent iodisUI `DESIGN.md` from approved design decisions, canonical tokens, and validated component contracts.
- The Creative Director retains final authority and must approve significant design and architecture changes.
- Keep Phase 0A to workspace setup, reference acquisition, documentation, and validation. Keep references isolated from production dependencies and prefer deterministic scripts and CI for repeatable operations.

## Approved in Phase 0B

- Preserve all approved visual, token, component, and accessibility contracts. Native CSS and CSS Custom Properties are canonical, and the core remains framework-independent. Preserve the existing theme and surface concepts. See the [beta architecture ADR and partial supersession of legacy ADR-0005](adr/ADR-0001-native-css-and-framework-independent-core.md).
- Keep React and TypeScript as reference implementation candidates, CSS Modules as an optional implementation detail, and Style Dictionary, Base UI, and React Aria as tooling candidates.
- Authorize Claude Code to build the [disposable same-tab inline Link pilot](tasks/002-native-link-pilot.md) described in the [Phase 0B audit](audits/001-legacy-architecture-audit.md).
- Designate iodisUI Beta as the future Figma migration target. Every Figma modification requires an approved implementation task that explicitly targets Beta and follows the [Figma access policies](REFERENCES.md#figma-references-and-migration-target).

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
- Adopt the [token repository structure](architecture/token-repository-structure.md): `tokens/` for canonical DTCG inputs and provenance, `tooling/tokens/` for the compiler, validation and tests, and `src/tokens/` for generated CSS and the property inventory.
- Track generated artifacts in Git once they are implemented.
- Authorize Style Dictionary `5.8.0` for the upcoming integration, pending independent review and final production adoption approval.
- Use `px` shadow geometry consistent with legacy ADR-0011.
- On December 2, 2026 the Creative Director accepted checkpoint 2A and authorized checkpoint 2B. [Audit 011](audits/011-phase-2b-compiler-integration.md) records the implementation, pending independent review.
- On December 3, 2026 the Creative Director accepted checkpoint 2B as a completed implementation checkpoint and authorized checkpoint 2C (canonical generated artifacts in `src/tokens/`). Independent technical review of 2B and production adoption remain pending. [Audit 012](audits/012-phase-2c-generated-artifacts.md) records the 2C implementation, pending independent review.
- On December 3, 2026 the Creative Director accepted checkpoint 2C as a completed implementation checkpoint and authorized checkpoint 2D (independent resolution and browser validation). Subtask 2D.1 is complete, pending review ([Audit 013](audits/013-phase-2d1-independent-resolution.md)). Subtask 2D.2 (browser regression validation) is complete, pending review ([Audit 014](audits/014-phase-2d2-browser-regression.md)). Subtask 2D.3 (custom-media validation and finalization) is complete, pending review ([Audit 015](audits/015-phase-2d3-custom-media-and-2d-final.md)). Checkpoint 2D is implementation-complete and awaits independent Codex review. Production readiness is not declared.
- On December 3, 2026 the Creative Director approved three validation-only dependencies for the Phase 2D.3 custom-media check, pinned exactly with their lockfile in `tooling/tokens/media/`: `postcss` `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0` (10 packages in all). They are not production dependencies. The Creative Director also approved the minimal build model: PostCSS only, with per-file development processing and source maps, and per-file production processing bundled in import order. Minification and CSS Modules class hashing are not modelled. [Audit 015](audits/015-phase-2d3-custom-media-and-2d-final.md#dependency-approval)
- Checkpoint 2A migrated the 17 canonical DTCG inputs from legacy `8ec83455c018ecb914affea4132c95381e7f85e0` byte for byte, read from hash-checked Git objects using the Audit 005 pattern, with recorded provenance and a verification script. Each later checkpoint requires its own start.

## Approved repository workflow

- Synchronize the workspace with the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. All agents follow the [repository synchronization rules](../AGENTS.md#repository-synchronization): no force-pushes, no history rewrites, no automatic conflict resolution, and commits limited to authorized, validated, task-related changes.

## Proposed directions

- Evaluate React Aria and Base UI as headless behavior candidates against iodisUI interaction and accessibility requirements.
- Use kickstartDS to study deterministic token automation and Google DESIGN.md to evaluate AI-readable design documentation.
- Consider the shadcn Universal Registry as optional distribution infrastructure.
- The breakdown of Phase 2 checkpoints 2C to 2E in the [Phase 2 brief](tasks/004-phase-2-token-foundations.md#checkpoints).
- Phase 2B conventions, pending review ([Audit 011](audits/011-phase-2b-compiler-integration.md)):
  - Emit no `$description` CSS comments.
  - Keep the alias rules for Brand, Semantic and Density, and "only Primitives hold literals". They are taken from the legacy exporter's output and are stricter than the ADR text.
  - Apply the ADR-0038 allowed-alias rule as written (sets of allowed targets), not as a mapping per role.
  - Run the offline provenance verification inside every compile, which requires Python 3.
- Phase 2C conventions, pending review ([Audit 012](audits/012-phase-2c-generated-artifacts.md)):
  - Keep the build and freshness commands in `tooling/tokens/package.json` (`npm run build` and `npm run check` with `--prefix tooling/tokens`). Add no root package, because package boundaries are unresolved.
  - Publish by renaming the directory aside and back: the previous output is removed only after the new one is in place. Skip publication when the output is already identical.
  - Proposed correction for the Audit 016 blocker, pending independent verification ([Audit 017](audits/017-phase-2-publication-safeguard-corrections.md)): allocate staging and backup directories exclusively with `mkdtemp`, and remove only what the current publication created, file by file. Never remove pre-existing or retained directories. Guard outputs by resolved location, through links and junctions, and refuse an output that is itself a link. Assume a single writer per output and recover manually after an interruption.
  - Disable end-of-line conversion for `src/tokens/**` in the root `.gitattributes`.
  - Assert the reviewed artifact hashes in the regression tests, so that any change to the generated output needs explicit approval.
  - Add a CI workflow that runs the freshness check and the tests. Not yet implemented.
- Phase 2D.1 conventions, pending review ([Audit 013](audits/013-phase-2d1-independent-resolution.md)):
  - Write the independent resolver in Python with only the standard library, sharing no code with the JavaScript compiler. It reuses only the Phase 2A provenance verifier.
  - Recompute expectations on every run instead of tracking an expected-values file.
  - For the serialization equivalence approved in Phase 1A, ignore only hex case, quote style and whitespace. Units and numbers must match exactly.
  - Use the ADR-0006 state matrix with an added explicit `default` density (96 states), the ADR-0013 test widths and the ADR-0038 surface trees as the static contexts.

- Phase 2D.2 conventions, pending review ([Audit 014](audits/014-phase-2d2-browser-regression.md)):
  - Keep `playwright` `1.65.1` as validation-only tooling in its own package, `tooling/tokens/browser/`, with the Phase 0C pin and lockfile integrity, so that the Style Dictionary package and lockfile stay unchanged. It is used only for WebKit. Chrome over CDP and Firefox over WebDriver BiDi need no dependency.
  - Take every browser expectation and context from the 2D.1 resolver through `independent/export.py`, recomputed on each run.
  - Compare each property twice: the raw custom property under the narrow equivalence, and a typed computed value against the same engine's computed literal. Assert alpha to four decimals in the custom property and within one 8-bit step in computed colours.
  - Treat the emulated environment as a precondition, including media-query `em`, and report engines that cannot emulate a context as not covered rather than passed.
  - Keep the browser suite out of `npm test`. It runs with `npm run browsers`, and the fast checks of its tooling run in `npm test`.

- Phase 2D.3 conventions, pending review ([Audit 015](audits/015-phase-2d3-custom-media-and-2d-final.md)):
  - Read the chain's output with the checker's own parser. Only `chain.mjs` loads PostCSS.
  - Treat the ADR-0013 output check (no `--io-breakpoint-` in browser-facing CSS) as mandatory in any build that consumes `media.css`. `postcss-custom-media` `12.0.4` passes an undefined alias through without a warning.
  - Keep the custom-media check out of `npm test`, like the browser suite. It runs with `npm run media`, or with `--browsers none` for the static groups only.
  - Disable end-of-line conversion for `tooling/tokens/media/fixture/**`.

## Unresolved technical decisions

- Behavior engine selection and integration boundaries.
- Selection and scope of a reference implementation.
- Production adoption of Style Dictionary `5.8.0` and the final transformations and generated outputs. The Phase 2 integration is authorized pending independent review.
- Package boundaries and the migration sequence beyond the approved token directories.
- The production build that consumes `media.css` (Vite or another chain, the minifier and CSS Modules) and production adoption of its PostCSS dependencies. Phase 2D.3 validated the ADR-0013 chain only on a minimal fixture.
- The workflow for changing canonical token inputs after Phase 2A.
- Figma-to-code mapping and documentation workflows after the legacy audit.
- Whether a registry is needed and what it would distribute.

## Rejected approaches

- A visual redesign or replacement of approved iodisUI decisions during bootstrap.
- Framework-specific styling or composition as the design authority for the core.
- Stock shadcn/ui components, styles, themes, and composition defaults.
- A disposable full-snapshot compile experiment (the proposed Phase 1C). Replaced by Phase 2 on December 2, 2026.
