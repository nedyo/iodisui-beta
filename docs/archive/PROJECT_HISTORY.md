# iodisUI Project History

**Archive.** This document preserves, verbatim below the line, the full narrative of `docs/PROJECT_STATE.md` as it stood at `b3dbbd947a9a3e9019e3ed8ecae333014bdaab13` (December 3, 2026), covering Phases 0A to 2. It is not maintained as current status: statements such as "Next task" or "pending" reflect that date. The current checkpoint is the [project state](PROJECT_STATE.md). Append a short dated entry here when a task's detail leaves the project state.

---

**Last updated** December 3, 2026

**Phase** 2 — Token and Foundations Infrastructure. **Completed and accepted.** On December 3, 2026 the Creative Director formally accepted Phase 2 within the scope independently verified by [Audit 016](audits/016-phase-2-independent-review.md) and [Audit 018](audits/018-phase-2-publication-corrective-verification.md), and adopted Style Dictionary `5.8.0` as the canonical build-time token compiler ([ADR-0002](../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)). See [Phase 2 closure](#phase-2-closure). No next phase is authorized. Phases 0C, 1B and 2 are closed.

## Objectives and completed work

Phase 0A passed the independent Design Systems Advisor review. The [bootstrap report](audits/000-workspace-bootstrap-report.md) records its results. Local bootstrap commit `4f1bb9e` contains the reviewed workspace documentation and ignore rules.

The [Phase 0B audit](audits/001-legacy-architecture-audit.md) records approved assets, token traces, Figma mapping gaps, reusable validation, and workflow findings. The legacy checkout at `E:\Dev Vibe\iodisUI` was read with approval and was clean at `8ec83455c018ecb914affea4132c95381e7f85e0`, two commits ahead of `origin/main`.

Claude Code executed the approved [native Link pilot](tasks/002-native-link-pilot.md). The disposable [fixture](../../experiments/001-native-link/README.md) covers a same-tab inline Link on PAGE, with iodis brand, Default density, and Light and Dark modes. The [implementation report](audits/002-native-link-pilot.md) records the three browser suites and Figma captures.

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

The Creative Director authorized [task 003](tasks/003-token-compiler-acceptance-pilot.md) to evaluate Style Dictionary `5.8.0` against the Audit 007 reduced fixture. Claude Code built the disposable [experiment](../../experiments/002-token-compiler/README.md) at Beta base `f3c9a02` against the same legacy pin. [Audit 009](audits/009-token-compiler-acceptance-pilot.md) records the implementation. [Audit 010](audits/010-token-compiler-independent-review.md) records the independent reproduction at `2815715` and the Creative Director's acceptance.

- The fixture is sliced from the pinned snapshot through hash-checked Git objects, with a test-only `synthetic` brand. Expected values are resolved independently from the full pinned snapshot.
- The independent rerun reproduced all acceptance results and all four evidence reports byte for byte:
  - 16/16 deterministic checks, covering byte-identical reruns, the exact property list, `media.css` and the six mutations, each failing before output;
  - 383/383 Chromium 158 checks on the CSS as built and with its rules reversed, covering the 128-state theme matrix, 14 viewport widths and surface inheritance in all 8 brand × mode × density states;
  - all 8 negative controls detected.
- Integration code is one file of 202 dense code lines, or 374 formatted, inside the Audit 008 estimate. It uses four Style Dictionary hooks. iodisUI checks names across runs. Selector arrays express the selector model, and `color-scheme` uses a small custom format.
- The accepted Link-role interpretation is `context/link/default` and `context/link/inline-weight`. Shadow geometry in `px` and warning suppression in the five surface runs are accepted within the pilot. Full-snapshot integration must replace that suppression with the narrow surface formatter. [Phase 1B decisions](DECISIONS.md#approved-in-phase-1b)
- Full-snapshot validation still requires the legacy value-form, Viewport-to-Primitives aliasing, allowed-alias and mode-path parity checks, remaining unit exceptions and owner verification. Chromium computed shadow alpha is checked at 8-bit precision, with exact four-decimal alpha checked in the custom property. Audit 009's density-control transient remains unexplained. Firefox, WebKit, PostCSS `@custom-media` consumption and the deferred production evidence remain open. [Remaining validation](audits/010-token-compiler-independent-review.md#remaining-validation)
- `npm ci` restored the ignored dependency directory from the unchanged lockfile. npm reported four moderate-severity findings on the Style Dictionary → bundled glob → glob → minimatch chain. The experimental pin and findings are recorded for later evaluation. [npm findings](audits/010-token-compiler-independent-review.md#locked-dependencies-and-npm-findings)

### Phase 2A repository structure and canonical token migration

The Creative Director approved Phase 2 on December 2, 2026, replacing the proposed disposable Phase 1C experiment. The [Phase 2 brief](tasks/004-phase-2-token-foundations.md) lists the sequential checkpoints. Claude Code completed checkpoint 2A at Beta base `1c6ae47` against the same legacy pin. [Phase 2 decisions](DECISIONS.md#approved-in-phase-2)

- **Structure.** The [token repository structure](../architecture/token-repository-structure.md) defines three layers: design authoring sources (Figma, the legacy colour plan and the ADRs), canonical compilation inputs in `tokens/`, and generated artifacts in `src/tokens/`. Token tooling lives in `tooling/tokens/`. `src/tokens/` is not created until the compiler emits output.
- **Migration.** `tooling/tokens/migrate-legacy-tokens.py` copied the 17 DTCG files from legacy `8ec83455` into `tokens/`, reading hash-checked Git objects through `tooling/tokens/provenance.py` (the Audit 005 pattern). The pinned `tokens/` directory had exactly the 17 inputs plus `README.md` and `contrast-report.md`. Those two are recorded with their blob ids but not migrated. No value, name, alias, description or metadata changed.
- **Provenance.** `tokens/provenance.json` records the revision, root and `tokens/` tree ids, and each input's original path, Git blob id, SHA-256 and size. `tokens/.gitattributes` disables end-of-line conversion. This workspace uses `core.autocrlf=true`, which would otherwise rewrite the LF-only sources to CRLF on checkout.
- **Verification.** `python -I tooling/tokens/verify-provenance.py --legacy <legacy-root>` passed 22/22 checks: the record, the directory contents, the size, SHA-256 and blob id of all 17 files, the staged blob ids, the regenerated record and byte-for-byte equality with the pinned blobs. Without `--legacy`, the 20 offline checks pass without access to the legacy repository.
- **Negative controls.** Run on scratch copies, every one was detected: a changed byte, LF to CRLF conversion, an extra file, a missing file, an altered revision, an altered blob id, an abbreviated pin, a staged blob that differs from the record, and a commit and clone without `-text` under `core.autocrlf=true`. A legacy clone with working-tree and staged edits still verified 22/22, because only Git objects are read.
- The legacy checkout stayed clean at `8ec83455`. Experiments and audits 000 to 010 are unchanged. No dependency was installed, and no CSS was generated or Figma asset changed.

### Phase 2B compiler integration and input validation

The Creative Director accepted Phase 2A and authorized checkpoint 2B. Claude Code completed it at Beta base `bcea8b1`. [Audit 011](audits/011-phase-2b-compiler-integration.md) records the implementation. On December 3, 2026 the Creative Director accepted it as a completed implementation checkpoint. Independent technical review is pending.

- **Compiler.** `tooling/tokens/compile.mjs` reuses the Experiment 002 integration on the full snapshot: the iodis brand, Light and Dark, Default and Compact, six viewport ranges and five surfaces. It produces 205 properties in 19 blocks from 15 Style Dictionary runs. The order is offline provenance verification, then input validation, then Style Dictionary with strict warnings, then owner, name and surface checks, then a staged write of all three files. It reads only `tokens/`, never the legacy repository or Figma. `--out` is required, and `src/tokens/` is refused until 2C.
- **Surface formatter.** `io/surface-block` replaces the pilot's warning suppression. It writes one validated `var()` per role and the literal `initial` for the page inline weight. Every run keeps `log.warnings: "error"`.
- **Validation.** `tooling/tokens/validate.mjs` runs before Style Dictionary and has no dependencies. It covers DTCG value forms, typed aliases including shadow layer fields, cycles, and allowed aliases by collection. That includes the ADR-0013 Viewport rule and the ADR-0038 surface table. It also checks mode-file parity, CSS name collisions, segment-prefix conflicts, single owners, ADR-0016 naming, and the ADR-0023 and ADR-0038 export checks.
- **Evidence.** All 17 inputs pass provenance (20/20 checks offline) and validation. `npm test --prefix tooling/tokens` passes 43/43. 34 negative controls each fail with their specific message before any output. The 9 contract checks cover byte-identical repeated builds, selectors, owners, every Density and Viewport unit, the ADR table literals, the surface rules and `media.css`.
- **Size.** Integration code is 405 dense lines in three files: 50 in `rules.mjs`, 142 in `validate.mjs` and 213 in `compile.mjs`, against 202 in the pilot and the Audit 008 estimate of 350 to 500.
- **Dependency.** Style Dictionary `5.8.0` is pinned exactly with its lockfile in `tooling/tokens/`. The lockfile resolves the same 106 packages as the reviewed experiment. A fresh `npm audit` reports the same four moderate findings as Audit 010, with no material change.
- **Open items.**
  - The four ADR-0031 Spinner tokens are absent. They are reported, not invented.
  - The ADR-0038 "foreground role has its pairs" check needs the colour plan.
  - The stricter-than-ADR alias rules are proposed for review.
  - `verify-provenance.py` gained a `--tokens` option. Its default behaviour is unchanged.
  - No canonical token, experiment or earlier audit changed.

### Phase 2C canonical generated artifacts

The Creative Director authorized checkpoint 2C on December 3, 2026. Claude Code completed it at Beta base `57f172d`. [Audit 012](audits/012-phase-2c-generated-artifacts.md) records the implementation.

- **Artifacts.** `src/tokens/` tracks `tokens.css`, `media.css` and `properties.json`, generated only from the provenance-verified inputs in `tokens/`. The bytes equal the Audit 011 output (`29db26a7…`, `c43fbfb9…`, `1f2928fa…`), with 205 properties. Repeated builds are byte-identical.
- **Commands.** Run `npm run build --prefix tooling/tokens` to regenerate; it rewrites nothing when the output is unchanged. Run `npm run check --prefix tooling/tokens` to build in memory and compare bytes. The check never writes, exits 1 on a missing, differing (modified or stale) or unexpected file, and is suitable for CI. No CI workflow exists yet.
- **Publication.** The Phase 2B remove-before-rename risk is fixed. The new files are staged, the previous directory is renamed aside, the staged directory is renamed into place, and only then is the previous directory removed. Failed compilation writes nothing. A failure during publication leaves or restores the previous output, and each case has an injected-fault test.
- **Line endings.** The root `.gitattributes` disables conversion for `src/tokens/**`. Fresh clones with `core.autocrlf` set to `true` or `input`, or set to `false` with `core.eol=crlf`, reproduced the hashes and passed the check and all 57 tests. Each also rebuilt from an empty `src/tokens/` to a clean `git status`, without the legacy repository or Figma.
- **Safeguards.** `src/tokens/` is written only from the canonical inputs with provenance on, never below it. `tokens/` and `tooling/tokens/` are never written, and paths compare case-insensitively on Windows and macOS.
- **Tests.** 57/57 in `npm test --prefix tooling/tokens`: the 43 existing tests, with the Phase 2B guard test updated, and 14 Phase 2C tests. The tests assert the reviewed artifact hashes.
- **Unchanged.** The canonical inputs, Style Dictionary `5.8.0` and its lockfile, the experiments and audits 000 to 011. The npm findings, source gaps, proposed alias rules and deferred validation are carried forward.

### Phase 2D.1 independent expected-value validation

The Creative Director accepted 2C as an implementation checkpoint and authorized checkpoint 2D on December 3, 2026. Claude Code completed subtask 2D.1 at Beta base `8d5c6c2`. [Audit 013](audits/013-phase-2d1-independent-resolution.md) records it. Phase 2D is not complete.

- **Resolver.** `tooling/tokens/independent/` holds a permanent resolver and verifier in Python with no dependencies. It derives names, owners and values from the 17 canonical inputs and from contracts restated from the pinned legacy ADRs (0006, 0009 to 0013, 0020, 0024, 0031, 0038, 0041). It shares no code with the compiler and never reads compiler output for expectations. Only the Phase 2A provenance check is reused. A strict CSS reader evaluates the tracked artifacts' cascade statically.
- **Result.** `npm run verify --prefix tooling/tokens` passed 313,733/313,733 checks:
  - all 205 names and owners: 97 colour, 65 base, 19 density, 3 viewport and 21 surface;
  - complete values in the 96 ADR-0006 states at the 14 ADR-0013 widths and root sizes;
  - exactly one colour, density and viewport rule in each context, with values unchanged when the rules are reversed;
  - the five surface rules and 28 ADR-0038 surface trees, the PAGE `initial` exception, the units, alpha colours and two-layer shadows;
  - no Primitive, Brand or Figma-only names;
  - the five `@custom-media` definitions.
- **Tests.** 94/94 in `npm test --prefix tooling/tokens`: the 57 earlier tests and 37 new ones. The 32 negative controls (27 artifact, 5 input) each fail in their named check group. The freshness check, provenance (20/20 offline, 22/22 with `--legacy`) and the artifact hashes are unchanged.
- **Source gaps.** The four ADR-0031 Spinner paths are absent and are reported, not invented. `breakpoint.min` and `grid.offset` are absent from the inputs.
- **Unchanged.** The compiler, the canonical inputs, the generated artifacts, Style Dictionary and its lockfile, the experiments and audits 000 to 012.

### Phase 2D.2 browser regression validation

Claude Code completed subtask 2D.2 at Beta base `0955d6d` within the Creative Director's specification. [Audit 014](audits/014-phase-2d2-browser-regression.md) records it. Phase 2D is not complete.

- **Suite.** `tooling/tokens/browser/` loads the tracked `src/tokens/tokens.css` (`29db26a7…`) in plain HTML in three engines: Chrome 158 over CDP, Firefox 161 over WebDriver BiDi and Playwright WebKit 27.2. Each engine loads it as tracked and with its rules reversed. Every expected value and context comes from the 2D.1 resolver through the new `independent/export.py`. The harness reads no compiler code or output.
- **Coverage.** The checks cover:
  - both modes and densities;
  - valid, missing and invalid attributes, including empty and wrong-case values;
  - system colour-scheme and brand fallbacks, and the fallback rule alone;
  - all six viewport ranges and both sides of each boundary at 16px and 32px default fonts, and an author root font size that must not move the ranges;
  - all 21 roles on 28 surface trees, including nested, unknown and sibling surfaces, and the ADR-0041 weight fallback;
  - exclusivity of six rule kinds, and reverse-order identity;
  - the three composite shadows, with four-decimal source alphas.
- **Result.** `npm run browsers --prefix tooling/tokens` passed 5,840,726/5,840,726 checks: 2,239,918 each in Chromium and Firefox and 1,360,890 in WebKit. Each property is compared raw and as an engine-computed typed value. Serialization differences such as 8-bit computed alpha are neutral in that comparison, so no semantic assertion is weakened.
- **Gaps and findings.**
  - Playwright WebKit cannot emulate a 32px default font size. Its 2,304 contexts at 32px are reported as not covered.
  - In Firefox, media-query `em` follows the document's language group, from the charset and locale, not `lang="en"`. The harness sets every group and asserts media-query `em` as a precondition.
- **Controls.** The 8 pilot controls (adapted) and 13 targeted mutations fail in exactly their expected groups in each engine, and a harness self-control shows the Firefox precondition works. One expected non-detection: the `px` interval control in WebKit, because of the 32px gap. `npm test --prefix tooling/tokens` passes 99/99: the 94 earlier tests and 5 new ones.
- **Dependency.** Validation-only `playwright` `1.65.1` in its own package, with the Phase 0C pin and lockfile integrity. The placement is proposed. Style Dictionary and its lockfile are unchanged.
- **Unchanged.** The compiler, the canonical inputs, the generated artifacts (the check and the 313,733 independent checks still pass), the 2D.1 resolver and verifier, the experiments and audits 000 to 013. The ADR-0013 PostCSS `@custom-media` checks were outside the 2D.2 specification.

### Phase 2D.3 custom-media validation and Phase 2D finalization

Claude Code completed subtask 2D.3 at Beta base `f486ab0`. [Audit 015](audits/015-phase-2d3-custom-media-and-2d-final.md) records it and the consolidated Phase 2D result.

- **Dependencies.** The Creative Director approved three validation-only exact pins on December 3, 2026 before adoption: `postcss` `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0`. They are in `tooling/tokens/media/` with their own lockfile (10 packages, `npm audit` clean). Style Dictionary and its lockfile are unchanged.
- **Fixture and chain.** A global stylesheet and a page CSS Module author the five aliases. `chain.mjs` runs `postcss-global-data` (`src/tokens/media.css`) before `postcss-custom-media` on each file on its own. The development build keeps inline source maps, and the production build bundles in import order. This is the approved PostCSS-only model, not an application pipeline.
- **Result.** `npm run media --prefix tooling/tokens` passed 2,480/2,480 checks: 63 static and 946, 946 and 525 in Chromium, Firefox and WebKit. Each alias expands to exactly the independent resolver's query, nothing else changes, and no `@custom-media` or `--io-breakpoint-` reaches browser-facing output. At all 24 ADR-0013 widths and default font sizes, each alias applies exactly from its bound, agrees with the `tokens.css` range and gives identical results in both builds. An author root font size does not move it. WebKit's 32px contexts are reported as not covered.
- **Controls.** 10 controls and the Firefox harness self-control behaved as expected in 31/31 runs: a missing or misordered plugin, an uninjected production CSS Module, `preserve`, three `media.css` mutations, a `tokens.css` divergence and two fixture authoring errors.
- **Findings.** `postcss-custom-media` passes an undefined alias through silently, and a missing or misordered plugin also fails silently. The ADR-0013 output check is therefore the guard and must be part of any product build. Unprocessed aliases apply in none of the three engines.
- **Phase 2D.** All acceptance criteria are met within the documented limits. Freshness passes. Provenance passes 20/20 offline and 22/22 with `--legacy`. The independent verifier passes 313,733/313,733, the browser regression 5,840,726/5,840,726, its controls 64/64, the custom-media check 2,480/2,480 and its controls 31/31. `npm test` passes 104/104. The canonical inputs, the generated artifacts, the experiments and audits 000 to 014 are unchanged.
- **Not covered.** Vite, minification, CSS Modules class hashing, the ADR-0014 compatibility lints, WebKit at a 32px default font, real Safari and CI.

### Phase 2 publication safeguard corrections

The Creative Director authorized the corrections for the Audit 016 blocking finding. Claude Code applied them at Beta base `e45e0bf`. [Audit 017](audits/017-phase-2-publication-safeguard-corrections.md) records the work.

- **Corrections.** `publish()` allocates its staging and backup directories exclusively with `mkdtemp` and creates staged files exclusively. It no longer deletes anything before writing. Clean-up removes only the directories and parents this call created, and only the three output files in them. Pre-existing and retained directories are left intact and reported. The output guard compares resolved locations, through symbolic links and Windows junctions, and refuses an output that is itself a link or a path through a dangling link. It runs again just before publication. The single-writer assumption and interruption recovery are documented in the compiler and the [repository structure](../architecture/token-repository-structure.md#build-and-check).
- **Tests.** Both Audit 016 reproductions are regression tests, which failed on the base revision. Seven new tests cover aliases into every protected tree, retained backups, recovery, created parents and the no-op path. Six publication fault points are covered. `npm test` passes 111/111.
- **Validation.** Freshness passes, provenance passes 20/20 and the independent verifier passes 313,733/313,733. An identical build is a no-op with unchanged file times. All three artifact hashes are unchanged.
- **Unchanged.** Token values, compiler transformations, inputs, generated artifacts, dependencies and architecture. CI, alias validation and the deferred browser coverage are out of scope.
- **Limits.** The brief absence of the output between the two renames remains, now documented with its recovery path. There is no lock. Only Windows was run.

### Phase 2 targeted corrective verification

[Audit 018](audits/018-phase-2-publication-corrective-verification.md) independently verified `88b1d7b` against `e45e0bf` on Windows. The base controls removed planted siblings and published through a junction into `tooling/tokens/`. The corrected revision preserved the siblings and refused the protected destination. Exclusive scratch allocation, resolved-path checks, failed-restore backup retention and recovery after process termination passed. The verified workflow assumes one writer per destination and permits a brief gap between the renames. A fault while listing earlier leftovers can surface after a successful swap.

The publication tests passed 21/21 and the full npm suite passed 111/111. Provenance passed 20/20 offline and 22/22 against the pinned legacy objects. Freshness and 313,733/313,733 independent checks passed. Both fresh publications matched all three reviewed artifact hashes, and an unchanged build preserved the file times. The browser and custom-media evidence carries forward from Audit 016 because the inputs, artifacts and harnesses match that review.

### Phase 2 closure

On December 3, 2026 the Creative Director formally accepted Phase 2 as completed, at `75fcc8abb99716dabde56fbae8b9bd8089f85965`, within the scope independently verified by Audits 016 and 018: the reviewed canonical snapshot, the generated contract and the single-writer publication workflow. No validation suite was rerun for the acceptance. [Decision register](DECISIONS.md#phase-2-acceptance) · [Phase 2 brief](tasks/004-phase-2-token-foundations.md#acceptance)

- **Compiler.** Style Dictionary `5.8.0` is the canonical build-time token compiler, with its exact pin and lockfile in `tooling/tokens/`. [ADR-0002](../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)
- **Accepted.** The Phase 2 infrastructure and the generated artifacts in `src/tokens/` with their reviewed hashes. The conventions recommended in Audit 016, subject to the Audit 017 corrections and the Audit 018 limitations. The current alias validation rules as a frozen-snapshot compiler profile, not the complete contract for authoring future tokens. The documented single-writer publication model.
- **Ongoing obligations.** Keep the exact dependency pins and reassess the advisories periodically. Every future application build that consumes `media.css` must include the ADR-0013 browser-facing output check.
- **Still open, not waived.**
  - Source gaps: the four ADR-0031 Spinner paths, `breakpoint.min`, `grid.offset`, the ADR-0038 foreground-pair check, authoring cross-checks and visual asset fidelity.
  - Non-blocking findings: alias conformance tied to the reviewed pin, environment-dependent validation, and the publication limits (swap gap, no lock, time-of-check window, no power-loss durability, post-swap leftover-scan errors, Windows-only link controls).
  - Dependency risks: four moderate npm findings in the Style Dictionary `glob` and `minimatch` chain, with low exposure in the reviewed build path.
  - Deferred production validation: additional brands, real Safari, WebKit at a 32px default font, the browser support floor, a real application build and the [Phase 0C obligations](#phase-0c-closure).
- **Separate pending work.** The CI implementation, the workflow for changing canonical inputs, Figma integration, and application and component readiness. Each needs its own authorization.

## Approved and pending decisions

The Creative Director approved native CSS and CSS Custom Properties as the canonical foundation for a framework-independent core. Preserve the approved visual, token, component, and accessibility contracts, including the existing theme and surface concepts. React and TypeScript are reference implementation candidates. CSS Modules are optional. Base UI and React Aria remain behavior candidates. Phase 2 approves the token repository structure, tracked generated artifacts and `px` shadow geometry. At Phase 2 acceptance the Creative Director adopted Style Dictionary `5.8.0` as the canonical build-time compiler and the Audit 016 conventions. Phase 2D.3 approves PostCSS `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0` as validation-only pins. The production build that consumes `media.css`, package boundaries, the wider migration sequence, the workflow for changing canonical inputs and the complete token-authoring contract remain open. See the [beta architecture ADR](../adr/ADR-0001-native-css-and-framework-independent-core.md), the [compiler ADR](../adr/ADR-0002-style-dictionary-canonical-token-compiler.md) and the [decision register](DECISIONS.md).

## Reference availability and blockers

- Six public Git snapshots and the official React Aria Vanilla CSS Storybook Starter Kit are available locally. The starter built successfully in `.references/react-aria-starter/.validation/` after removing one unused entry from the validation copy's lockfile. The original lockfile was preserved.
- The Practical UI Figma Library and public documentation are the primary external design references. Phase 0A verified read-only Figma MCP access for the linked Practical UI and iodisUI nodes. Retrieve relevant nodes when a task needs them.
- iodisUI Beta is registered as the future Figma migration target. Beta access and mappings await verification. Figma writes require an approved implementation task that explicitly targets Beta and verifies the IDs, aliases, dependencies, and mappings listed in the [reference index](../REFERENCES.md#figma-references-and-migration-target).
- Claude Code CLI is not on `PATH`. On December 2, 2026, a Claude Code desktop session confirmed that `CLAUDE.md` imports `AGENTS.md`: the session loaded the shared instructions through the `@AGENTS.md` import.

See [the reference index](../REFERENCES.md) for exact versions, sources, and access details.

## Repository synchronization

The workspace is connected to the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. Branch `master` was published on December 2, 2026 with its existing history unchanged. A pre-publish check found no credentials in history, and `.references/`, dependencies, caches, and local agent settings are git-ignored. Local Codex checkpoint refs (`refs/codex/`) are not pushed. The native Link pilot, its evidence, and its validation-only tooling manifest are committed to `master` and pushed to `origin`. All agents follow the [repository synchronization rules](../../AGENTS.md#repository-synchronization).

## Next task

**Pending Creative Director authorization.** Phase 2 is completed and accepted. No subsequent task is authorized. The CI implementation, the workflow for changing canonical inputs, Figma integration, and application and component readiness are separate pending work, each requiring its own authorization.

## Task records

Dated entries appended after the archive above, when a task's detail leaves the project state.

### Task 006 minimal token validation CI

**December 3, 2026. Completed and accepted** at `f72684cd3968d009a70ccec9ac05f4af48618b12`. Authorized by the Creative Director following [Audit 016](audits/016-phase-2-independent-review.md#recommendations-on-proposed-conventions) convention 2C. Owner Claude Code; base commit `9e0a264`. Evidence: [Audit 019](audits/019-task-006-token-validation-ci.md). [Decision](DECISIONS.md#task-006-acceptance)

- **Objective.** Run the existing token validation automatically in one GitHub Actions workflow.
- **Scope.** `.github/workflows/token-validation.yml`: GitHub-hosted Windows runner, indexed Git checkout, Node 24.13.0 and Python 3.13.8, official actions pinned to commit SHAs, read-only permissions, path-filtered push and pull-request triggers plus manual dispatch, bounded timeout. Runs `npm ci`, `npm run check`, `npm run verify` and `npm test` in `tooling/tokens/` unchanged.
- **Out of scope.** Browser provisioning, full browser and custom-media suites, dependency changes, branch protection, new test frameworks, AI automation, Figma.
- **Acceptance criteria.** A green run on the committed revision (provenance, freshness, independent verification, 111/111 tests); a controlled stale-artifact run fails as expected without touching canonical files on `master`; documentation-only changes do not trigger; CI writes no tracked files; run URLs, tested commit, toolchain versions and duration recorded.
- **Outcome.** Workflow at `e984e46`. [Run 47069562510](https://github.com/nedyo/iodisui-beta/actions/runs/47069562510) passed on `e984e46` in 2 min 49 s: check, 313,733/313,733 verify, 111/111 tests, clean tree. The [stale-artifact control](https://github.com/nedyo/iodisui-beta/actions/runs/47070166056) failed at freshness on a temporary branch, since deleted; its commit also carried CRLF-only changes in 83 other files, disclosed in Audit 019. Documentation-only commits started no run. Codex reviewed `45a99b4` and returned PASS with one non-blocking evidence correction, applied at `f72684c` without rerunning tests or CI.

### Task 007 Figma Link mapping pilot

**December 3, 2026. Completed and accepted** at `34c98ec68be359958caadb62224b232633edff65`. Authorized by the Creative Director. Owner Claude Code; base commit `682fa96`. Evidence: [Audit 020](audits/020-task-007-figma-link-mapping-pilot.md) and its [appendix](audits/020-task-007-appendix-scripts.md); independent review: [Audit 021](audits/021-task-007-independent-review.md). [Brief](tasks/007-figma-link-mapping-pilot.md) · [Decision](DECISIONS.md#task-007-acceptance)

- **Objective.** Establish whether the iodisUI Figma Library can be aligned incrementally with the canonical DTCG tokens and the native CSS infrastructure, using Link as a read-only pilot in Legacy (`O4Zl7Rog77r6MCzweL6z03`) and Beta (`VJL5k5tsvOXUysEA3pgVNC`).
- **Outcome.** Investigation at `1e255ec`. Within the Link scope, Beta's compared node IDs, variable IDs and selected records match Legacy, and every tested key differs. Link's alias chains, WEB syntax and values match the canonical DTCG paths and `--io-*` properties for PAGE Light and Dark, including hover, pressed and focus: 52/52 replayed rows, confirmed live by Codex. Differences: D1 inline weight `initial` (ADR-0041), D2 focus recipe (ADR-0029 in Figma, ADR-0010 in CSS), D3 unmodelled motion, D4 style-based underline, D5 differing keys, D6 nine community library subscriptions that Link does not use. The Link set, its variants and the six collections are unpublished. Code Connect returned no mapping.
- **Review.** Codex reviewed `1e255ec` and returned PASS WITH NON-BLOCKING FINDINGS F1–F4. The documentation corrections were applied at `34c98ec`: D2 became an approved representation difference and the focus-rebinding experiment was withdrawn; the consumer check, trace, identity, publication and Code Connect conclusions were restated at their actual strength.
- **Carried forward.** Unverified: the Beta graph and assets beyond Link, file-wide publication, downstream use of Legacy keys, Code Connect availability, file revisions, visual equivalence and accessibility. Deferred: hardening the static CSS parser and repairing appendix §5. Unresolved design-review question: the opaque inner focus band on coloured surfaces. The Phase 0C obligations remain open.
- **Follow-up.** The Creative Director authorized Task 008, the read-only full variable parity baseline proposed in Audit 020 §9.

### Task 008 full variable parity baseline

**December 3, 2026. Completed and accepted** at `6ac0d31f6eeea666dfd144ddff109a81b4c0007a`. Authorized by the Creative Director. Owner Claude Code; base commit `feec40c`. Evidence: [Audit 022](audits/022-task-008-full-variable-parity-baseline.md) with [its evidence](audits/evidence/022-task-008/); independent review: [Audit 023](audits/023-task-008-independent-review.md) with [its evidence](audits/evidence/023-task-008-review/). [Brief](tasks/008-full-variable-parity-baseline.md) · [Decision](DECISIONS.md#task-008-acceptance)

- **Objective.** Establish a reproducible, read-only baseline of iodisUI Beta's complete Figma variable graph against `tokens/` and `src/tokens/`, and determine whether the existing variable architecture can be preserved without migration or rebinding.
- **Outcome.** Investigation at `8a572c6`. Beta (`VJL5k5tsvOXUysEA3pgVNC`) was extracted read-only with in-Figma payload hashes: 553 variables, 6 collections, 17 modes and three `Elevation/*` effect styles. The comparison ran in both directions over all 120 cross-collection contexts and found 0 genuine discrepancies, missing mappings or unresolved items. It recorded 363 intentional export omissions, 208 findings labelled approved representation difference (6 of them the observed description convention), and 1 float32 storage difference. All 18 negative controls were detected. Legacy (`O4Zl7Rog77r6MCzweL6z03`) was screened only: all 553 record-body screening hashes equal Beta's, and no key does. Recommendation: no migration.
- **Review.** Codex reviewed `8a572c6`, confirmed the no-migration recommendation, and found no actual binding discrepancy or high-severity issue. It reproduced the payloads, the results byte for byte and the controls, and corroborated a sample live. Its four documentation corrections were applied at `3a503fb`, and the review logs were added at `6ac0d31`. F1: the effect-style description suffix is an observed convention, with ADR-0011 as the basis. F2: the integrity claims are narrowed to payload consistency. F3: the comparator's blind spots are documented. F4: the description of the detached control is corrected.
- **Carried forward.** Comparator blind spots, not repaired; no independent Figma provenance beyond the live sample; snapshot and extract scope; no visual, accessibility or runtime equivalence; the Spinner source gap; the Phase 0C obligations. Missing from the review evidence: the live call log, the run transcript, the written report and evidence of ChatGPT's remote-HEAD check.
- **Follow-up.** None authorized.

### Task 009A Button behavior pilot contract

**December 3, 2026. Completed and accepted** at `f370111ee40e76f1a5f3b36a27d1b38c6195853d`. Authorized by the Creative Director. Owner Claude Code; base commit `4b727dd`. Evidence: [Audit 024](audits/024-task-009a-button-behavior-pilot-contract.md). Independent verification by Codex, reported to the Creative Director. [Brief](tasks/009a-button-behavior-pilot-contract.md) · [Pilot resolutions](DECISIONS.md#task-009a-pilot-resolutions) · [Decision](DECISIONS.md#task-009a-acceptance)

- **Objective.** Define a minimal, engine-independent acceptance fixture for comparing native HTML within React, React Aria Components and Base UI on the approved legacy Button contract at `8ec83455`.
- **Outcome.** Read-only assessment, documentation only. One fixture of three parameterized specimens with 41 criteria, the combined-state rows C0–C7, five negative controls for colour transitions, and a split between the shared layer and the adapter responsibilities AD1–AD7, each with a mandatory assertion. Q1–Q8 approved as pilot-scoped resolutions. No criterion has been run.
- **Review.** Codex reassessed the first assessment as FAIL; its findings and the Q1–Q8 resolutions were accepted and applied at `2508fd7`. The corrective verification at `2508fd7` found four blockers, corrected at `2fa90b9` (T3–T4 effective transitions and negative controls, a positive L2g assertion, C7 coverage and D5 recovery, AD1–AD7 assertions). The targeted assertion correction at `f370111` fixed L2g's polite semantics, AD3's event traces, P2's `:focus-visible` condition and D2's C7 coverage. The final independent Codex verification returned PASS with no remaining material blockers.
- **Carried forward.** Unresolved: runtime feasibility, production accessibility validation and behavior engine selection. The Audit 024 §8 exclusions, §9 preflight prerequisites and §10 limitations; the Spinner source gap; the opaque inner focus band; the Phase 0C obligations.
- **Follow-up.** Task 009B, Technical Preflight, recorded as [proposed](DECISIONS.md#proposed-task-009b-technical-preflight), pending separate Creative Director authorization.

### Task 009B.1 Browser and tooling preflight

**December 3, 2026. Completed and accepted** at `a07e94a6b9cccfd17bba5e3344db5e974d1be33b`. Authorized by the Creative Director, extended to the managed browser builds and to native browser probes. Owner Claude Code; base commit `c2a8b5a`. Evidence: [`environment.json`](../../experiments/003-button-preflight/evidence/environment.json) and [Audit 025](audits/025-task-009b1-native-browser-probes.md). [Brief](tasks/009b-technical-preflight.md) · [Decision](DECISIONS.md#task-009b1-acceptance)

- **Objective.** Establish whether the Audit 024 fixture is feasible with the approved validation tooling, starting with the browsers and the native control.
- **Outcome.** Playwright `1.65.1` unchanged; managed builds Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0 and WebKit 27.2 installed with the pinned CLI. Isolated fixture and readiness check in `experiments/003-button-preflight/`. Native probes: 140/140 assertions on each of the four routes, no invalid case, full event traces kept.
- **Findings.** Browser installs must run from an ordinary user shell (sandbox `AppData` copy). Enter events need element-level listeners in Chromium and WebKit; Playwright WebKit does not focus buttons on click or tap and drops an author `box-shadow` on a native-appearance button; touch details differ by browser; native `aria-disabled` suppresses nothing, while cancelling the click, Enter's keydown or Space's keydown or keyup does.
- **Carried forward.** Audit 025 §6 limitations (headless Windows, Playwright WebKit not Safari, synthesized input, emulated touch, single presses). Unresolved: runtime feasibility with a candidate engine, production accessibility validation, behavior engine selection.
- **Review.** Independent Codex review: PASS WITH FINDINGS, five findings. Corrected in a bounded maintenance pass from `9ac858c` with regression checks, committed at `4c94f5a`; the acceptance stands and every Audit 025 result reproduced. Codex independently reviewed the corrective pass at `4c94f5a` and returned PASS; its minor Audit 026 wording discrepancy about the R1 click coordinates was corrected with Task 009B.2. [Audit 026](audits/026-task-009b1-corrective-maintenance.md)
- **Follow-up.** Checkpoint 009B.2 authorized on December 3, 2026 ([brief](tasks/009b-technical-preflight.md#checkpoint-009b2--browser-emulation-and-plain-javascript-clock-preflight)); 009B.3 and 009B.4 proposed, not authorized.

### Task 009B.2 Browser emulation and plain JavaScript clock preflight

**December 4, 2026. Completed and accepted** at `c0579f2a71e17d175f596b49c3ad4bcee609163e`. Authorized by the Creative Director on December 3, 2026. Owner Claude Code; base commit `4c94f5a`. Evidence: [Audit 027](audits/027-task-009b2-emulation-and-clock-preflight.md). [Brief](tasks/009b-technical-preflight.md#checkpoint-009b2--browser-emulation-and-plain-javascript-clock-preflight) · [Decision](DECISIONS.md#task-009b2-acceptance)

- **Objective.** The native half of Audit 024 §9 item 2 (`(hover: none)` in 2b, forced colours in 2c) and plain JavaScript groundwork for item 3, on the 009B.1 fixture, runner and routes.
- **Outcome.** `touch-hover` PASS 20/20 and `clock-mutations` PASS 15/15 on every route; `forced-colors` PASS 22/22 on both Chromium routes and Firefox, WebKit UNSUPPORTED 18/18 for computed colour forcing. 009B.1 probes 140/140 per route. Self-test 231/231.
- **Review.** The independent Codex review FAILED the first pass on a readiness bypass and three minor findings, corrected at `c61c8ea` ([Audit 027 §8](audits/027-task-009b2-emulation-and-clock-preflight.md#8-corrective-pass-after-the-independent-codex-fail)). Its review of §8 left one blocker, the gate trusting the stored `ready` value, resolved at `c0579f2` ([§9](audits/027-task-009b2-emulation-and-clock-preflight.md#9-second-corrective-pass-readiness-derived-from-its-checks)). The final targeted independent Codex verification returned PASS.
- **Carried forward.** WebKit computed colour forcing is not evidenced by emulation; real Contrast Themes and real touch hardware remain obligations. Unresolved: runtime feasibility with a candidate engine, production accessibility validation, behavior engine selection.
- **Follow-up.** Checkpoint 009B.3 authorized on December 4, 2026 ([brief](tasks/009b-technical-preflight.md#checkpoint-009b3--render-clock-and-accessibility-evidence)); 009B.4 proposed, not authorized.

### Task 009B.3 Render clock and accessibility evidence

**December 4, 2026. Completed and accepted** at `6367b11f3869172db19b780d44806e87fb1af7d7`, subject to one documentation correction. Authorized by the Creative Director on December 4, 2026. Owner Claude Code; base commit `c0579f2`. Evidence: [Audit 028](audits/028-task-009b3-render-clock-and-accessible-name.md). [Brief](tasks/009b-technical-preflight.md#checkpoint-009b3--render-clock-and-accessibility-evidence) · [Decision](DECISIONS.md#task-009b3-acceptance)

- **Objective.** Two minimal feasibility probes for Audit 024 §9 items 4 and 5: T4 sampling on a real render clock, and N1 accessible-name sampling on every approved route.
- **Outcome.** `render-clock` PASS 48/48 on all four routes: the compliant control and NC1–NC5 were classified by component in 84/84 runs, in a context without the installed clock, which replaces `requestAnimationFrame`. `accessible-name` PASS 11/11 on both Chromium routes; Firefox and WebKit UNSUPPORTED 7/7 for the browser accessibility tree. The 009B.1 and 009B.2 probes reproduced their results. Self-test 286/286.
- **Review.** The independent Codex review at `76ae9f5` returned PASS WITH FINDINGS. The corrective pass at `6367b11` rejects missing or blank colour readings before classifying a run, and corrects Audit 028 on callback gaps, the accessible-name read window and the CDP layer. The final independent review of the corrective pass was reported to the Creative Director, who accepted the checkpoint subject to one correction of the NC4 run references in Audit 028 §8: longhand `r1` and `r3` and shorthand `r1` started at the origin fill, and shorthand `r3` at `rgb(48, 100, 140)`. The 0.00–0.17 range stands. Applied in the closing documentation commit ([Audit 028 §9](audits/028-task-009b3-render-clock-and-accessible-name.md#9-final-independent-review-and-acceptance)).
- **Consolidated.** The capabilities and limitations of 009B.1–009B.3 are consolidated in the [brief](tasks/009b-technical-preflight.md#consolidated-outcome-of-009b1009b3).
- **Carried forward.** Callback cadence, not rendered frames; per-round-trip names; no platform accessibility API exposure or assistive-technology delivery. Unresolved: runtime feasibility with a candidate engine, production accessibility validation, behavior engine selection.
- **Follow-up.** None authorized. Checkpoint 009B.4 remains proposed, not authorized.

### Task 009B.4 Chunk 2 React runtime preflight

**December 4, 2026. Completed and accepted** at `53f7d72381186735d07a00062e772ff5f4b42a61`, subject to one documentation correction. Chunk 1, the dependency authorization proposal, was accepted and Chunk 2 authorized by the Creative Director the same day ([decision](DECISIONS.md#task-009b4-dependency-authorization)). Owner Claude Code; base commit `794ae78`. Evidence: [Audit 029](audits/029-task-009b4-react-runtime-preflight.md). [Brief](tasks/009b-technical-preflight.md#chunk-2--react-runtime-preflight-accepted) · [Decision](DECISIONS.md#task-009b4-chunk-2-acceptance)

- **Objective.** Audit 024 §9 item 3: React commit and mutation logging under the emulated clock, with verified flushing of pending React work and the L2b and L2c checkpoints, on the production React build and a minimal native React fixture.
- **Outcome.** The five approved pins installed in `experiments/003-button-preflight/runtime/` with `--ignore-scripts` (26 packages, 0 advisories, no lifecycle exception). `react-commits` PASS 36/36 on all four routes; canonical logs identical across routes and three runs; self-test 313/313. React 19's scheduler runs in `MessageChannel` tasks, which the installed clock leaves native, so checkpoints follow a verified flush on real time with the emulated time unchanged.
- **Review.** The independent Codex review at `53f7d72` returned PASS WITH FINDINGS, with no material false-pass risk found in the exercised fixture. The Creative Director accepted the chunk subject to qualifying Audit 029's mutation attribution claims: an outside mutation earlier in the same task could be attributed to the subsequent React commit. The isolated outside-write negative control remains valid. Applied in the closing documentation commit ([Audit 029 §8](audits/029-task-009b4-react-runtime-preflight.md#8-independent-review-and-acceptance)).
- **Carried forward.** Attribution by delivery, not origin; commits seen only through fixture marks; Suspense, transitions and `useDeferredValue` not exercised; per-round-trip names. Unresolved: runtime feasibility with a candidate engine, production accessibility validation, behavior engine selection.
- **Follow-up.** None authorized. Chunk 3 (candidate bundles and behavior probes) is pending authorization.

### Task 009B.4 Chunk 3 Candidate capabilities

**December 6, 2026. Completed and accepted** at `88bd7755224113a3854def102cc1cc5b9d11d742`. Authorized by the Creative Director on December 4, 2026 ([decision](DECISIONS.md#task-009b4-chunk-3-authorization)). Owner Claude Code; base commit `edb6d26`. Evidence: [Audit 030](audits/030-task-009b4-candidate-capabilities.md). [Brief](tasks/009b-technical-preflight.md#chunk-3--candidate-capabilities-accepted) · [Decision](DECISIONS.md#task-009b4-chunk-3-acceptance)

- **Objective.** The actual Button behavior capabilities of React Aria Components 1.23.0 and Base UI 1.9.0, with native HTML within React 19.3.1 as the control, from built-in props only, separating what a candidate supplies from what an iodisUI adapter would have to supply (Audit 024 AD1–AD7).
- **Outcome.** `candidate-capabilities` PASS 41/41 on all four routes, two runs per route identical; self-test 381/381 (68 Chunk 3 checks). All three supply AD1, AD4 (except React Aria's Enter `onClick` on key up, against K2) and AD7. Both candidates default `type` to `button` and add `tabindex="0"`, which changes WebKit pointer focus. React invokes `onPointerDown` on natively disabled buttons; Base UI guards it. Base UI's `focusableWhenDisabled` blocks every tested input in C3 and C5 but departs AD3's written trace. React Aria's `isPending` conflicts with Q3 and D1/F4.
- **Review.** Independent Codex review at `38ba81f`: PASS WITH FINDINGS, two medium findings corrected at `0180923`. Targeted verification at `0180923` held acceptance on keyboard classifier gaps, corrected at `7a63aee`, which exposed React Aria's K2 departure. Targeted verification at `7a63aee`: "Hold Chunk 3 acceptance at `7a63aee`.", on an Enter and Space cancellation-provenance false pass, corrected at `88bd775` with committed evidence reclassified unchanged. Final targeted verification at `88bd775`: PASS, ready for acceptance, all three targeted checks passed ([Audit 030 §10–§11](audits/030-task-009b4-candidate-capabilities.md#11-final-independent-verification-and-acceptance)). The closing commit is documentation only.
- **Carried forward.** The unresolved contract decisions of [Audit 030 §7](audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot) and the measurement limitations of §8. Audit 024 unchanged; no behavior engine selected.
- **Follow-up.** Task 009B closed (below). The Button Comparative Pilot is pending the §7 contract decisions and explicit authorization.

### Task 009B Technical Preflight closure

**December 6, 2026. Completed and accepted.** The Creative Director closed the entire Task 009B Technical Preflight with the acceptance of Chunk 3 ([decision](DECISIONS.md#task-009b-technical-preflight-closure)): Checkpoints 009B.1 (`a07e94a`, corrective maintenance `4c94f5a`), 009B.2 (`c0579f2`), 009B.3 (`6367b11`) and 009B.4 Chunks 1–3 (Chunk 2 `53f7d72`, Chunk 3 `88bd775`). Evidence: Audits 025–030. [Brief](tasks/009b-technical-preflight.md#task-009b-closure)

- **Outcome.** The Audit 024 §9 preflight prerequisites are addressed within their recorded limits: managed browser routes and a fail-closed readiness gate; native input, focus and submission baselines; `(hover: none)` and forced-colours emulation; plain JavaScript and React clock, commit and mutation logging; real render-clock sampling; accessible-name sampling; and the candidates' built-in Button capabilities.
- **Carried forward.** The Audit 030 §7 contract decisions; the limitations of Audits 025–030; the Phase 0C obligations. Unresolved: behavior engine selection, runtime feasibility of the full fixture with candidate adapters, production accessibility validation.
- **Follow-up.** None authorized. The Button Comparative Pilot is pending the contract decisions and explicit Creative Director authorization.

### Button Comparative Pilot contract rulings

**December 6, 2026. Recorded; closed as superseded, not accepted, on December 7, 2026** by the [Button Minimal Behavior Engine strategy](DECISIONS.md#button-minimal-behavior-engine-strategy). Recorded at `fe974f6`. The Creative Director approved the rulings PD-1–PD-7 on the material blockers of [Audit 030 §7](audits/030-task-009b4-candidate-capabilities.md#7-material-blockers-for-the-comparative-pilot) and authorized their recording as a documentation-only task. Owner Claude Code; base commit `daf8942`. Evidence: [Audit 024 Amendment 1 (§11)](audits/024-task-009a-button-behavior-pilot-contract.md#11-amendment-1--comparative-pilot-contract-rulings-pd-1pd-7). [Decision](DECISIONS.md#button-comparative-pilot-contract-rulings-pd-1pd-7)

- **Objective.** Record the approved rulings and turn them into one unambiguous, candidate-neutral acceptance framework for the Button Comparative Pilot, without reopening Tasks 009A or 009B.
- **Outcome.**
  - Audit 024 §1–§10 are preserved as accepted at `f370111`, with marked pointers to Amendment 1 (§11), which governs the pilot where it differs from them.
  - The amendment records the *supplied*, *glue* and *conflict* evaluation of AD1–AD7, with conflict weighted more negatively and no numerical weights (PD-1, PD-5).
  - AD3 is accepted by outcome in C1–C6, with traces kept as diagnostics (PD-3).
  - AD5 keeps strict equality in the enabled rows and permits recorded `:hover`, `:active` and pointer-focus differences in the unavailable rows, with the added `tabindex` judged by its consequences (PD-2, PD-4).
  - A native-click activation alternative is permitted for React Aria, as conflict (PD-6).
  - The pilot's measurement prerequisites are fail closed (PD-7).
  - No criterion is added, removed or weakened. The 41 criteria, Q1–Q8, D2 and K2 are unchanged. Audit 030's evidence is unchanged, with a ruling note at §7.
- **Carried forward.** Unverified feasibility of `tabindex` removal (PD-4), React Aria's native-click activation (PD-6), React Aria's adapter-owned unavailable behavior (PD-1) and Base UI's inferred loading rows. Unresolved: behavior engine selection and production accessibility validation.
- **Follow-up.** The Button Comparative Pilot was never authorized and is superseded (below).

### Button Minimal Behavior Engine strategy and experiment

**December 7, 2026. Strategy approved; experiment completed and accepted at `ffd089b`.** The Creative Director approved the strategy after a joint assessment by Codex, Claude Code and ChatGPT, and authorized the experiment. Owner Claude Code; base commit `fe974f6`. Evidence: [Audit 031](audits/031-button-minimal-behavior-engine-experiment.md). [Strategy](DECISIONS.md#button-minimal-behavior-engine-strategy) · [Experiment](DECISIONS.md#button-minimal-behavior-engine-experiment)

- **Strategy.**
  - The comparative pilot is superseded, and the Amendment 1 task is closed as superseded, not accepted.
  - Audit 024, PD-1–PD-7 and all evidence are preserved. Audit 024 becomes a regression inventory, subject to a later relevance review.
  - For Button, native HTML is the provisional choice and Base UI the comparative candidate. React Aria is excluded from further Button experiments and remains a candidate for complex components.
  - System-wide engine selection waits for a Dialog pilot.
  - Manifesto principle 13 records the delegation principle. WCAG 2.2 AA is kept.
- **Objective.** Close two evidence gaps on the existing runtime and harness: native HTML with the smallest unavailable-state guard, and Base UI with loading through `disabled` and `focusableWhenDisabled`.
- **Outcome.**
  - `button-engine` PASS 85/85 on all four routes; two runs per route identical; cross-route matrix identical; self-test 381/381.
  - Both configurations meet every gate.
  - The native guard is 7 marked glue lines with no dependency. Base UI needs 2, adds 2.8 KB minified and gzipped and one runtime dependency (8 transitive packages), and keeps its `tabindex="0"` and cancelled-`pointerdown` differences.
  - No conflict code was needed in this scope.
- **Recommendation.** Confirm native HTML for Button; keep Base UI as the comparative candidate.
- **Review and acceptance.** A targeted independent Codex review returned PASS WITH FINDINGS, with no material blockers and no correction or rerun needed. Its non-blocking finding: the transition probe records state attributes without asserting them, and exercises the click and implicit submission in the partial recovery while the button is unfocused; the saved evidence and the separate loading cases cover the gap. On December 7, 2026 the Creative Director formally accepted Audit 031 at `ffd089b`, closed documentation only. [Acceptance](DECISIONS.md#button-minimal-behavior-engine-experiment-acceptance) · [Audit 031 §10](audits/031-button-minimal-behavior-engine-experiment.md#10-independent-review-and-acceptance)
  - Native HTML with a minimal unavailable-state guard is the implementation foundation for Button.
  - Base UI and React Aria remain candidates for complex components.
  - System-wide engine selection remains unresolved, pending the Dialog pilot. WCAG 2.2 AA remains the target.
  - Production Button implementation and accessibility validation remain separate, unauthorized work.
- **Carried forward.** Audit 031 §8 limitations; the pre-production re-verification of Audit 031 §7 after the Audit 024 relevance review; production accessibility validation; system-wide engine selection; the Phase 0C obligations.
- **Follow-up.** Dialog Pilot scope definition, pending Creative Director authorization.
