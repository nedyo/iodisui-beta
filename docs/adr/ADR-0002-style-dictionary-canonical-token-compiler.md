# ADR-0002 — Style Dictionary 5.8.0 as the canonical token compiler

**Status** Approved by the Creative Director on December 3, 2026, with the formal acceptance of Phase 2

**Scope** iodisUI Beta token infrastructure: `tokens/`, `packages/tokens/` and `packages/tokens/generated/`

## Context

[ADR-0001](ADR-0001-native-css-and-framework-independent-core.md) kept Style Dictionary as a candidate and left the compiler choice open. Phase 1B accepted Style Dictionary `5.8.0` on a reduced fixture ([Audit 010](../archive/audits/010-token-compiler-independent-review.md)). Phase 2 integrated it on the full canonical snapshot ([Audits 011 to 015](../archive/tasks/004-phase-2-token-foundations.md#checkpoints)). [Audit 016](../archive/audits/016-phase-2-independent-review.md) recommended adoption and found a publication blocker in the compiler wrapper. [Audit 017](../archive/audits/017-phase-2-publication-safeguard-corrections.md) corrected it, and [Audit 018](../archive/audits/018-phase-2-publication-corrective-verification.md) verified the correction and found no material blocker within the Phase 2 scope.

## Decision

- Adopt Style Dictionary `5.8.0` as the canonical build-time compiler from the provenance-verified DTCG inputs in `tokens/` to the generated artifacts in `packages/tokens/generated/`. It runs only at build time inside the private package in `packages/tokens/`. The generated CSS and JSON have no npm runtime dependency.
- Keep the exact pin and its lockfile. Run the locked `npm audit` periodically. Reassess the pin when pattern-based input is introduced, the dependency chain changes or an advisory affects the reviewed build path. A version change, including npm's proposed move to `5.3.2`, which is a downgrade, needs the full regression evidence and Creative Director approval.
- Accept the current alias validation rules as a frozen-snapshot compiler profile. They are not the complete contract for authoring future tokens. The ADR-0006 role constraints and their amendments, and the role-to-target correctness of ADR-0038 surfaces, need separate evidence when canonical inputs change. The ADR-0013 Viewport-to-Primitives rule remains an ADR requirement.
- Accept the single-writer publication model as corrected in Audit 017 and verified in Audit 018. One process at a time publishes a given physical destination. Concurrent writing and durability through power loss are outside the verified contract.
- Under legacy ADR-0013, any application build that consumes `media.css` must check that no browser-facing output contains `--io-breakpoint-`, in every build mode that uses the chain. `postcss-custom-media` `12.0.4` passes undefined, missing or misordered aliases through without a warning.

Legacy ADR-0006, ADR-0013 and ADR-0038 are at the pinned legacy revision `8ec83455c018ecb914affea4132c95381e7f85e0`.

## Consequences

- The ADR-0001 provision that left the compiler choice open is resolved by this ADR. The behavior layer, the reference implementation and the other production tooling remain open.
- Four moderate npm findings in the `style-dictionary → @bundled-es-modules/glob → glob → minimatch` chain stay accepted risks with low exposure in the reviewed build path. [Audit 016 dependency risk](../archive/audits/016-phase-2-independent-review.md#dependency-risk)
- The compiler's integration code, the independent resolver and the browser and custom-media harnesses are maintained with it. The validation-only Playwright and PostCSS pins are not production dependencies.
- This decision does not authorize CI, a workflow for changing canonical inputs, Figma integration, an application build or production components. Each requires separate authorization.
