# 004 — Phase 2 token and foundations infrastructure

**Status** Completed and accepted. The Creative Director formally accepted Phase 2 on December 3, 2026, within the scope independently verified by [Audit 016](../audits/016-phase-2-independent-review.md) and [Audit 018](../audits/018-phase-2-publication-corrective-verification.md), and adopted Style Dictionary `5.8.0` as the canonical build-time compiler ([ADR-0002](../../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)). Phase 2 was approved on December 2, 2026 and replaced the proposed disposable full-snapshot experiment (Phase 1C). Checkpoints 2A to 2E are complete. See [Acceptance](#acceptance) for the approved decisions and the work that remains outstanding.

**Implementation owner** Claude Code

## Objective

Build the production token infrastructure on the [approved repository structure](../../architecture/token-repository-structure.md): canonical DTCG inputs in `tokens/`, tooling in `tooling/tokens/` and tracked generated artifacts in `src/tokens/`. Preserve every approved design value. The compiler derives output from the canonical inputs and never invents or modifies values.

## Approved constraints

- Read canonical inputs only from `tokens/`, whose provenance must verify.
- Style Dictionary `5.8.0` was authorized for the integration, pending independent review and final production adoption approval. The Creative Director adopted it at acceptance ([ADR-0002](../../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)).
- Use `px` shadow geometry consistent with legacy ADR-0011.
- Track generated artifacts in Git once implemented.
- Carry forward the [Audit 010 remaining validation](../audits/010-token-compiler-independent-review.md#remaining-validation), the npm advisory findings and the deferred Phase 0C obligations.

## Checkpoints

The checkpoints run in order. Each one ends with a report and stops for review before the next one begins. The Creative Director endorsed the 2B to 2E sequence at acceptance.

1. **2A — Repository structure and canonical token migration. Complete.** Migrate the 17 DTCG inputs from legacy `8ec83455c018ecb914affea4132c95381e7f85e0` byte for byte, record their provenance and provide a verification script.
2. **2B — Compiler integration and input validation. Complete.** Pin Style Dictionary `5.8.0` exactly with its lockfile in `tooling/tokens/`. Port the legacy input checks: value forms, typed aliases, cycles, segment-prefix conflicts, CSS name collisions, the ADR-0013 Viewport-to-Primitives alias rule, the ADR-0038 allowed aliases and mode-file path parity. Implement owner assignment and the selector model, and replace the pilot's surface warning suppression with the narrow surface formatter. [Audit 011](../audits/011-phase-2b-compiler-integration.md) records the result: the full snapshot compiles to a temporary directory with strict warnings and byte-identical repeated builds, and 34 negative controls each fail before output. Nothing is written to `src/tokens/`.
3. **2C — Generated artifacts. Complete.** Emit `tokens.css`, `media.css` and the property inventory into `src/tokens/`, deterministically, and check that the tracked output equals a fresh build. [Audit 012](../audits/012-phase-2c-generated-artifacts.md) records the result. The three artifacts are tracked with the Audit 011 hashes and 205 properties. The `npm run build` and `npm run check` commands live in `tooling/tokens/`, and the check is non-destructive. Publication keeps the previous output until the new one is in place. End-of-line conversion is disabled for `src/tokens/`, and fresh clones reproduce the bytes under each line-ending configuration tested.
4. **2D — Independent resolution and browser validation. Complete.** [Audit 015](../audits/015-phase-2d3-custom-media-and-2d-final.md) consolidates the results and maps them to the acceptance criteria. Compare names, owners, values and order independence against an independent resolver. Run exclusivity and reverse-order checks in Chromium, Firefox and WebKit, and the ADR-0013 `@custom-media` checks. Report missing Spinner paths and other source gaps without inventing values.
   - **2D.1 — Independent expected-value validation. Complete.** [Audit 013](../audits/013-phase-2d1-independent-resolution.md) records the result. A permanent Python resolver in `tooling/tokens/independent/` derives expectations from the inputs and the legacy ADRs without compiler code. The tracked artifacts pass all 313,733 checks: names, owners, values in 96 states × 14 viewport conditions, 28 surface trees, exclusions and `@custom-media`. 32 negative controls fail as expected.
   - **2D.2 — Browser regression validation. Complete.** [Audit 014](../audits/014-phase-2d2-browser-regression.md) records the result. `tooling/tokens/browser/` loads the tracked `tokens.css` in plain HTML in Chromium, Firefox and WebKit, in source and reversed rule order, against the 2D.1 resolver's expectations. All 5,840,726 checks pass. They cover both modes and densities, valid, missing and invalid attributes, scheme and brand fallbacks, six ranges and their boundaries at 16px and 32px default fonts, 28 surface trees, exclusivity, order and three shadow levels. WebKit cannot emulate a 32px default font, so those contexts are reported as not covered. 21 regressions and a harness self-control fail as expected. The ADR-0013 PostCSS `@custom-media` checks were not part of the 2D.2 specification.
   - **2D.3 — Custom-media validation and Phase 2D finalization. Complete.** [Audit 015](../audits/015-phase-2d3-custom-media-and-2d-final.md) records the result. `tooling/tokens/media/` runs the ADR-0013 chain on a minimal fixture (a global stylesheet and a page CSS Module) in a development and a production build. The chain is `@csstools/postcss-global-data` `4.0.0`, then `postcss-custom-media` `12.0.4`, on `postcss` `8.5.34`, as validation-only exact pins approved by the Creative Director. All 2,480 checks pass: expansion to the independent resolver's queries, no alias in browser-facing output, and breakpoint behaviour consistent with `tokens.css` and identical in both builds in Chromium, Firefox and WebKit. 31 control runs behave as expected. Vite, minification and CSS Modules class hashing are not covered.
5. **2E — Independent review and production adoption. Complete.** [Audit 016](../audits/016-phase-2-independent-review.md) reproduced the Phase 2 evidence, evaluated the npm findings, recommended compiler adoption and found one blocking publication defect. [Audit 017](../audits/017-phase-2-publication-safeguard-corrections.md) corrected it. [Audit 018](../audits/018-phase-2-publication-corrective-verification.md) verified the correction and found no material blocker within the Phase 2 scope. The Creative Director accepted Phase 2 and adopted the compiler on December 3, 2026.

## Out of scope for every checkpoint

Changes to design values, the legacy repository or Figma, and production component work, unless separately approved.

## Acceptance

On December 3, 2026 the Creative Director formally accepted Phase 2, Token and Foundations Infrastructure, at `75fcc8abb99716dabde56fbae8b9bd8089f85965`, within the scope independently verified by Audits 016 and 018. [Decision register](../DECISIONS.md#phase-2-acceptance)

### Approved decisions

- Adopt Style Dictionary `5.8.0` as the canonical build-time token compiler ([ADR-0002](../../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)).
- Accept the Phase 2 infrastructure in `tokens/` and `tooling/tokens/`, and the generated artifacts in `src/tokens/` with their reviewed hashes.
- Adopt the conventions recommended in Audit 016, subject to the corrections in Audit 017 and the limitations verified in Audit 018.
- Accept the current alias validation rules as a frozen-snapshot compiler profile, not as the complete future contract for authoring tokens.
- Accept the documented single-writer publication model.
- Retain the exact dependency pins and reassess the dependency advisories periodically.
- Require the ADR-0013 browser-facing output check in every future application build that consumes `media.css`.

### Outstanding after acceptance

Acceptance covers the reviewed canonical snapshot, the generated contract and the single-writer workflow. It does not waive the following items.

- **Source gaps.** The four ADR-0031 Spinner paths, `breakpoint.min` and `grid.offset` are absent from the canonical inputs. The ADR-0038 check that each foreground role has its pairs needs the colour plan. Authoring cross-checks and visual asset fidelity need their source evidence.
- **Non-blocking findings.**
  - Alias conformance depends on the reviewed pin. When the workflow for changing canonical inputs is first adopted, it needs an ADR-level comparison or Creative Director review of changed targets ([Audit 016](../audits/016-phase-2-independent-review.md#material-findings)).
  - The validation assumes a specific environment: an indexed Git checkout for provenance, installed browser executables, local debugging endpoints and Firefox locale and profile behaviour.
  - Publication has a brief gap between its two renames, no lock and a time-of-check window after the second guard. It does not establish durability through power loss. An error from the final scan for earlier leftovers can surface after a successful swap. Leftover directories are reported and never removed automatically. The link and junction controls ran only on Windows ([Audit 018](../audits/018-phase-2-publication-corrective-verification.md#single-writer-and-interruption-recovery)).
- **Dependency risks.** Four moderate npm findings remain in the Style Dictionary `glob` and `minimatch` chain, with low exposure in the reviewed build path. The validation-only Playwright and PostCSS locks reported no findings. A product that adopts the PostCSS chain must review its own lock, final CSS and browser targets ([Audit 016](../audits/016-phase-2-independent-review.md#dependency-risk)).
- **Deferred production validation.** Additional brands, real Safari, WebKit at a 32px default font, the browser support floor, a real application build (Vite or another chain, CSS Modules class hashing, minification and the ADR-0014 compatibility lints) and the deferred [Phase 0C obligations](../PROJECT_STATE.md#phase-0c-closure).
- **Separate pending work.** Each needs its own Creative Director authorization: the CI implementation, the workflow for changing canonical inputs, Figma integration, and application and component readiness.
