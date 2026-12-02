# iodisUI Project State

**Last updated** December 2, 2026

**Phase** 1B — Token compiler acceptance pilot completed and accepted by the Creative Director as a successful architecture experiment at `28157151b0eb246c0f1e5b9944fa8a70ab2f06a8`. Phase 0C is closed. No further implementation task is authorized.

## Objectives and completed work

Phase 0A passed the independent Design Systems Advisor review. The [bootstrap report](audits/000-workspace-bootstrap-report.md) records its results. Local bootstrap commit `4f1bb9e` contains the reviewed workspace documentation and ignore rules.

The [Phase 0B audit](audits/001-legacy-architecture-audit.md) records approved assets, token traces, Figma mapping gaps, reusable validation, and workflow findings. The legacy checkout at `E:\Dev Vibe\iodisUI` was read with approval and was clean at `8ec83455c018ecb914affea4132c95381e7f85e0`, two commits ahead of `origin/main`.

Claude Code executed the approved [native Link pilot](tasks/002-native-link-pilot.md). The disposable [fixture](../experiments/001-native-link/README.md) covers a same-tab inline Link on PAGE, with iodis brand, Default density, and Light and Dark modes. The [implementation report](audits/002-native-link-pilot.md) records the three browser suites and Figma captures.

The [independent review](audits/003-native-link-independent-review.md) of `deb0b59` reproduced the token outputs byte for byte, recalculated all eight passing contrast ratios and reproduced the original suite counts in bounded runs. Chrome 158 passed 76/76, Firefox 161 passed 70/70, and Playwright WebKit 27.2 passed 68/68 counted checks with four Tab outcomes excluded. A negative-control run exposed gaps in the state, focus-ring and weight assertions. The fixture provides sufficient evidence for native HTML and CSS on the approved PAGE slice.

The review independently verified visible forced-colors outlines in Chromium emulation, Firefox's browser color override and WebKit emulation. In the pinned WebKit emulator, a diagnostic color exposed an inner shadow that the legacy contract excludes in forced colors. Explicit shadow suppression worked in the isolated diagnostic. The review left Safari link tabbing, real Windows Contrast Themes, screen-reader speech, Sofia Sans rendering, and the Figma Dark hover and focus bindings open.

Claude Code then applied the review's [corrective actions](audits/002-native-link-pilot.md#corrective-actions-after-the-independent-review). In forced colors, the fixture now suppresses the inner focus shadow explicitly. The validator adds the following checks:

- an active state without hover
- the underline in every state
- the literal PAGE `initial` declaration and weight inheritance
- an exact single outer shadow
- full-edge band scans with a diagnostic inner colour
- forced colors in all three engines

Startup, command and run deadlines, dynamic ports, and isolated outputs were added. The token builder checks legacy HEAD against `8ec83455` and uses Git status to check the inputs. Chrome 158 passed 146/146 checks and Firefox 161 passed 146/146. WebKit 27.2 passed 142/142, with four Tab outcomes recorded as engine defaults. The baseline and eight negative controls behaved as expected in every engine. Chromium and Firefox drop the forced-colors shadow themselves, so that control fails only in WebKit. Meeting edges between wrapped fragments are recorded but not asserted. The remaining visual and accessibility evidence gaps stay open.

[Audit 004](audits/004-native-link-corrective-verification.md) independently verified the corrections at `59b300b`, reproduced the three suite totals and the WebKit forced-colors fix and negative control, and confirmed the expected regression failures. The token build reproduced the tracked outputs against the clean pinned checkout. A separate control showed that an input marked `assume-unchanged` can change generated CSS while the evidence still reports the pinned blob. The run deadline worked in all engines, with temporary Chrome files remaining after forced timeout.

Claude Code then applied the [token provenance correction](audits/002-native-link-pilot.md#token-provenance-correction-after-the-corrective-verification), changing only `build-tokens.py`. All nine legacy inputs, including both helpers, are now read from the pinned commit's Git objects. The working tree and the index are never read. The builder hashes every object from the pinned commit id down to each blob, so the recorded blob ids identify the exact bytes consumed. Replace refs are disabled, and `--legacy-rev` must be a full id. The clean pinned build reproduced `tokens.css` and `tokens.resolved.json` byte for byte. All eight contrast pairs are unchanged and pass. In an isolated clone, the audit 004 `assume-unchanged` control left both outputs byte-identical, with the radius at `0.375rem`. The same held for `skip-worktree`, for ordinary and staged edits, and for a `git replace` of the blob. Wrong, abbreviated and moved-`HEAD` revisions exited 1. Altered object bytes were rejected by the hash check. No browser suite was rerun because the generated CSS and fixture are unchanged. Audits 003 and 004 are unchanged.

[Audit 005](audits/005-native-link-provenance-verification.md) independently verified `9e7c9fb` against `af4c35e` and closed the audit 004 token provenance blocker. All nine consumed inputs matched their recorded pinned blob IDs, including both compiled helpers. Hidden working-tree edits and active Git replacement refs left both generated outputs byte-identical. Revision and object hash checks rejected the invalid inputs tested. The runtime files were unchanged, and the verification found no remaining technical blocker for the limited pilot within this scope.

### Phase 0C closure

Following the independent verification in audit 005 (commit `836a61ad`), the Creative Director explicitly approved the closure of Phase 0C as a successful architecture experiment. [Decision register](DECISIONS.md#approved-in-phase-0c)

- The native Link pilot validates native HTML, native CSS, and DTCG-derived CSS Custom Properties for the tested PAGE slice.
- The forced-colors defect and the token provenance blocker are resolved.
- The pilot remains a disposable experiment. It is not a production-ready component, and its builder is not a production token compiler.
- The Creative Director explicitly deferred the remaining evidence gaps to appropriate subsequent validation phases: the full PAGE visual comparison, including the Figma Dark hover and focus bindings; Sofia Sans typography rendering; Tab and Shift+Tab in real Safari with link tabbing enabled; screen-reader and other assistive technology checks; real platform forced-colors modes such as Windows Contrast Themes; and the validator gaps recorded in the audits, such as the unasserted meeting edges between wrapped fragments.
- Deferred checks remain open obligations. They are not waived production requirements.

Audits 000 to 005 are preserved unchanged.

### Phase 1A token pipeline assessment

Claude Code completed the read-only [token pipeline assessment](audits/006-token-pipeline-assessment.md) against legacy `8ec83455` and beta `44714ae`. The [independent review and approved acceptance fixture](audits/007-token-pipeline-independent-review.md) record the review against Beta `2e41143` and the same legacy pin.

- The assessment separates design authoring sources from compilation inputs. Authoring sources are Figma variables and effect styles, the Python colour plan and the ADR rules. Canonical compilation inputs are the 17 DTCG JSON files at a pinned legacy revision. The pinned `tokens/` directory holds 19 files: those 17, `contrast-report.md` (validation evidence) and `README.md`.
- The source of truth is split. The Python colour plan defines Primitives ramps, Brand, Semantic and Surface, and Figma must match it. The exporter gets Density, Viewport, non-ramp primitives and shadow geometry from Figma. The colour tiers and all 712 contrast rows were reproduced offline. Re-exporting the remaining inputs requires the source dump or live Figma.
- All 26 snapshot sets passed the legacy exporter's checks. A same-type cycle also passed, establishing a gap in cycle detection. The review confirmed the need for iodisUI-specific integration and left the underlying engine open. The existing Style Dictionary 5.8.0 smoke test remains prior evidence for alias resolution, layered shadows and alpha serialization.
- Open gaps include property owner assignment across four global owners and a separate surface owner, single-brand and fixed-mode assumptions, a prose-only viewport mapping, the four missing ADR-0031 Spinner paths, and legacy documentation inconsistencies.
- The Creative Director approved the reduced fixture scope and pass criteria, including an assessment of the amount, complexity and maintenance burden of iodisUI-specific code, explicit distinction between required contracts and replaceable conventions, and semantically equivalent CSS serialization that preserves computed values and behavior. [Decision register](DECISIONS.md#approved-in-phase-1a)

### Token compiler candidate evaluation

Claude Code completed the read-only [candidate evaluation](audits/008-token-compiler-candidate-evaluation.md) of Style Dictionary `5.8.0` and Terrazzo `2.11.0` against the approved fixture, at Beta `cc80e9a` and the same legacy pin. It used official documentation, targeted source reading at the release tags and the credited Style Dictionary smoke test. No dependency was installed and no compiler, fixture, token or Figma asset changed.

- Each fixture criterion is classified as built in, configurable, iodisUI code, unsupported or unverified for both candidates. Documented claims are kept separate from verified behaviour. Style Dictionary states that its DTCG 2025.10 support is incomplete, but it processed the snapshot's forms in the smoke test. Terrazzo advertises full 2025.10 support, which is untested on the snapshot.
- Terrazzo has built-in typed alias validation and DTCG resolver permutations. Its CSS plugin emits aliases as `var()`, including shadow sub-values, redeclares aliases per block and silently drops duplicate CSS names. Style Dictionary has no alias type check or theme permutations, and its collision check is fatal only when configured.
- Owner assignment, selectors, surface exceptions, viewport intervals, `media.css` and the property list remain iodisUI code with either engine. Estimated integration code is about 350–500 lines for Style Dictionary and about 250–400 lines plus configuration data for Terrazzo, with higher coupling and maintainer concentration for Terrazzo.
- Audit 008 proposed Style Dictionary `5.8.0` for the first reduced-fixture experiment. Phase 1B answered its two probe questions. The Terrazzo comparison remains conditional, and production compiler selection remains unresolved.

### Phase 1B token compiler acceptance pilot

The Creative Director authorized [task 003](tasks/003-token-compiler-acceptance-pilot.md) to evaluate Style Dictionary `5.8.0` against the Audit 007 reduced fixture. Claude Code built the disposable [experiment](../experiments/002-token-compiler/README.md) at Beta base `f3c9a02` against the same legacy pin. [Audit 009](audits/009-token-compiler-acceptance-pilot.md) records the implementation. [Audit 010](audits/010-token-compiler-independent-review.md) records the independent reproduction at `2815715` and the Creative Director's acceptance.

- The fixture is sliced from the pinned snapshot through hash-checked Git objects, with a test-only `synthetic` brand. Expected values are resolved independently from the full pinned snapshot.
- The independent rerun reproduced all acceptance results and all four evidence reports byte for byte:
  - 16/16 deterministic checks, covering byte-identical reruns, the exact property list, `media.css` and the six mutations, each failing before output;
  - 383/383 Chromium 158 checks on the CSS as built and with its rules reversed, covering the 128-state theme matrix, 14 viewport widths and surface inheritance in all 8 brand × mode × density states;
  - all 8 negative controls detected.
- Integration code is one file of 202 dense code lines, or 374 formatted, inside the Audit 008 estimate. It uses four Style Dictionary hooks. iodisUI checks names across runs. Selector arrays express the selector model, and `color-scheme` uses a small custom format.
- The accepted Link-role interpretation is `context/link/default` and `context/link/inline-weight`. Shadow geometry in `px` and warning suppression in the five surface runs are accepted within the pilot. Full-snapshot integration must replace that suppression with the narrow surface formatter. [Phase 1B decisions](DECISIONS.md#approved-in-phase-1b)
- Full-snapshot validation still requires the legacy value-form, Viewport-to-Primitives aliasing, allowed-alias and mode-path parity checks, remaining unit exceptions and owner verification. Chromium computed shadow alpha is checked at 8-bit precision, with exact four-decimal alpha checked in the custom property. Audit 009's density-control transient remains unexplained. Firefox, WebKit, PostCSS `@custom-media` consumption and the deferred production evidence remain open. [Remaining validation](audits/010-token-compiler-independent-review.md#remaining-validation)
- `npm ci` restored the ignored dependency directory from the unchanged lockfile. npm reported four moderate-severity findings on the Style Dictionary → bundled glob → glob → minimatch chain. The experimental pin and findings are recorded for later evaluation. [npm findings](audits/010-token-compiler-independent-review.md#locked-dependencies-and-npm-findings)

## Approved and pending decisions

The Creative Director approved native CSS and CSS Custom Properties as the canonical foundation for a framework-independent core. Preserve the approved visual, token, component, and accessibility contracts, including the existing theme and surface concepts. React and TypeScript are reference implementation candidates. CSS Modules are optional. Base UI and React Aria remain behavior candidates. Style Dictionary `5.8.0` is the preferred candidate for the next full-snapshot evaluation. Production compiler selection, dependency adoption, repository structure and migration sequence remain open. See the [beta architecture ADR](adr/ADR-0001-native-css-and-framework-independent-core.md) and [decision register](DECISIONS.md).

## Reference availability and blockers

- Six public Git snapshots and the official React Aria Vanilla CSS Storybook Starter Kit are available locally. The starter built successfully in `.references/react-aria-starter/.validation/` after removing one unused entry from the validation copy's lockfile. The original lockfile was preserved.
- The Practical UI Figma Library and public documentation are the primary external design references. Phase 0A verified read-only Figma MCP access for the linked Practical UI and iodisUI nodes. Retrieve relevant nodes when a task needs them.
- iodisUI Beta is registered as the future Figma migration target. Beta access and mappings await verification. Figma writes require an approved implementation task that explicitly targets Beta and verifies the IDs, aliases, dependencies, and mappings listed in the [reference index](REFERENCES.md#figma-references-and-migration-target).
- Claude Code CLI is not on `PATH`. On December 2, 2026, a Claude Code desktop session confirmed that `CLAUDE.md` imports `AGENTS.md`: the session loaded the shared instructions through the `@AGENTS.md` import.

See [the reference index](REFERENCES.md) for exact versions, sources, and access details.

## Repository synchronization

The workspace is connected to the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. Branch `master` was published on December 2, 2026 with its existing history unchanged. A pre-publish check found no credentials in history, and `.references/`, dependencies, caches, and local agent settings are git-ignored. Local Codex checkpoint refs (`refs/codex/`) are not pushed. The native Link pilot, its evidence, and its validation-only tooling manifest are committed to `master` and pushed to `origin`. All agents follow the [repository synchronization rules](../AGENTS.md#repository-synchronization).

## Next task

None authorized. The [full-snapshot compile experiment](audits/006-token-pipeline-assessment.md#5-smallest-recommended-next-experiment) requires separate Creative Director authorization. Terrazzo evaluation is deferred unless a concrete limitation warrants reconsideration. Production component work and production token compiler work require separate approval. The deferred Phase 0C evidence remains open for later validation.
