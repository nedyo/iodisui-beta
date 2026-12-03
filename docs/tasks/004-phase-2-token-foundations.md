# 004 — Phase 2 token and foundations infrastructure

**Status** Phase 2 approved by the Creative Director on December 2, 2026. It replaces the proposed disposable full-snapshot experiment (Phase 1C). Checkpoints 2A, 2B and 2C are complete. The Creative Director accepted 2B as an implementation checkpoint. 2C awaits independent review. Checkpoint 2D has not started.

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
4. **2D — Independent resolution and browser validation. Proposed.** Compare names, owners, values and order independence against an independent resolver. Run exclusivity and reverse-order checks in Chromium, Firefox and WebKit, and the ADR-0013 `@custom-media` checks. Report missing Spinner paths and other source gaps without inventing values.
5. **2E — Independent review and production adoption. Proposed.** Codex review, evaluation of the npm findings, and the Creative Director's decision on production adoption of the compiler and its dependency.

## Out of scope for every checkpoint

Changes to design values, the legacy repository or Figma, and production component work, unless separately approved.
