# 004 — Phase 2 token and foundations infrastructure

**Status** Phase 2 approved by the Creative Director on December 2, 2026. It replaces the proposed disposable full-snapshot experiment (Phase 1C). Checkpoints 2A, 2B and 2C are complete. The Creative Director accepted 2B and 2C as implementation checkpoints, pending independent review. Checkpoint 2D was authorized on December 3, 2026. Subtasks 2D.1, 2D.2 and 2D.3 are complete. Checkpoint 2D is implementation-complete and awaits independent Codex review. 2E has not started.

**Implementation owner** Claude Code

## Objective

Build the production token infrastructure on the [approved repository structure](../architecture/token-repository-structure.md): canonical DTCG inputs in `tokens/`, tooling in `tooling/tokens/` and tracked generated artifacts in `src/tokens/`. Preserve every approved design value. The compiler derives output from the canonical inputs and never invents or modifies values.

## Approved constraints

- Read canonical inputs only from `tokens/`, whose provenance must verify.
- Style Dictionary `5.8.0` is authorized for the integration, pending independent review and final production adoption approval.
- Use `px` shadow geometry consistent with legacy ADR-0011.
- Track generated artifacts in Git once implemented.
- Carry forward the [Audit 010 remaining validation](../audits/010-token-compiler-independent-review.md#remaining-validation), the npm advisory findings and the deferred Phase 0C obligations.

## Checkpoints

The checkpoints run in order. Each one ends with a report and stops for review before the next one begins. The breakdown of 2B to 2E is proposed and may be adjusted by the Creative Director.

1. **2A — Repository structure and canonical token migration. Complete.** Migrate the 17 DTCG inputs from legacy `8ec83455c018ecb914affea4132c95381e7f85e0` byte for byte, record their provenance and provide a verification script.
2. **2B — Compiler integration and input validation. Complete, pending review.** Pin Style Dictionary `5.8.0` exactly with its lockfile in `tooling/tokens/`. Port the legacy input checks: value forms, typed aliases, cycles, segment-prefix conflicts, CSS name collisions, the ADR-0013 Viewport-to-Primitives alias rule, the ADR-0038 allowed aliases and mode-file path parity. Implement owner assignment and the selector model, and replace the pilot's surface warning suppression with the narrow surface formatter. [Audit 011](../audits/011-phase-2b-compiler-integration.md) records the result: the full snapshot compiles to a temporary directory with strict warnings and byte-identical repeated builds, and 34 negative controls each fail before output. Nothing is written to `src/tokens/`.
3. **2C — Generated artifacts. Complete, pending review.** Emit `tokens.css`, `media.css` and the property inventory into `src/tokens/`, deterministically, and check that the tracked output equals a fresh build. [Audit 012](../audits/012-phase-2c-generated-artifacts.md) records the result. The three artifacts are tracked with the Audit 011 hashes and 205 properties. The `npm run build` and `npm run check` commands live in `tooling/tokens/`, and the check is non-destructive. Publication keeps the previous output until the new one is in place. End-of-line conversion is disabled for `src/tokens/`, and fresh clones reproduce the bytes under each line-ending configuration tested.
4. **2D — Independent resolution and browser validation. Implementation-complete, pending independent review.** [Audit 015](../audits/015-phase-2d3-custom-media-and-2d-final.md) consolidates the results and maps them to the acceptance criteria. Compare names, owners, values and order independence against an independent resolver. Run exclusivity and reverse-order checks in Chromium, Firefox and WebKit, and the ADR-0013 `@custom-media` checks. Report missing Spinner paths and other source gaps without inventing values.
   - **2D.1 — Independent expected-value validation. Complete, pending review.** [Audit 013](../audits/013-phase-2d1-independent-resolution.md) records the result. A permanent Python resolver in `tooling/tokens/independent/` derives expectations from the inputs and the legacy ADRs without compiler code. The tracked artifacts pass all 313,733 checks: names, owners, values in 96 states × 14 viewport conditions, 28 surface trees, exclusions and `@custom-media`. 32 negative controls fail as expected.
   - **2D.2 — Browser regression validation. Complete, pending review.** [Audit 014](../audits/014-phase-2d2-browser-regression.md) records the result. `tooling/tokens/browser/` loads the tracked `tokens.css` in plain HTML in Chromium, Firefox and WebKit, in source and reversed rule order, against the 2D.1 resolver's expectations. All 5,840,726 checks pass. They cover both modes and densities, valid, missing and invalid attributes, scheme and brand fallbacks, six ranges and their boundaries at 16px and 32px default fonts, 28 surface trees, exclusivity, order and three shadow levels. WebKit cannot emulate a 32px default font, so those contexts are reported as not covered. 21 regressions and a harness self-control fail as expected. The ADR-0013 PostCSS `@custom-media` checks were not part of the 2D.2 specification.
   - **2D.3 — Custom-media validation and Phase 2D finalization. Complete, pending review.** [Audit 015](../audits/015-phase-2d3-custom-media-and-2d-final.md) records the result. `tooling/tokens/media/` runs the ADR-0013 chain on a minimal fixture (a global stylesheet and a page CSS Module) in a development and a production build. The chain is `@csstools/postcss-global-data` `4.0.0`, then `postcss-custom-media` `12.0.4`, on `postcss` `8.5.34`, as validation-only exact pins approved by the Creative Director. All 2,480 checks pass: expansion to the independent resolver's queries, no alias in browser-facing output, and breakpoint behaviour consistent with `tokens.css` and identical in both builds in Chromium, Firefox and WebKit. 31 control runs behave as expected. Vite, minification and CSS Modules class hashing are not covered.
5. **2E — Independent review and production adoption. Proposed.** Codex review, evaluation of the npm findings, and the Creative Director's decision on production adoption of the compiler and its dependency.

## Out of scope for every checkpoint

Changes to design values, the legacy repository or Figma, and production component work, unless separately approved.
