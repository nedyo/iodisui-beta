# 003 — Phase 1B token compiler acceptance pilot

**Status** Authorized by the Creative Director on December 2, 2026 as an experiment. This is not production adoption.

**Implementation owner** Claude Code

## Objective

Determine whether Style Dictionary `5.8.0` can satisfy the approved iodisUI token contracts with a maintainable integration layer. Use the [reduced compiler-neutral acceptance fixture](../audits/007-token-pipeline-independent-review.md#approved-acceptance-fixture) from Audit 007 and the candidate proposed in [Audit 008](../audits/008-token-compiler-candidate-evaluation.md).

## Scope

- Build a disposable experiment in `experiments/002-token-compiler/`. Pin Style Dictionary to exactly `5.8.0` and retain its lockfile. Dependencies are experimental only.
- Read inputs from the pinned legacy revision `8ec83455c018ecb914affea4132c95381e7f85e0` through Git objects. Do not modify the legacy repository, canonical tokens or Figma assets.
- Establish expected results independently of the candidate output.
- Resolve the two Style Dictionary probe questions from [Audit 008, section 6](../audits/008-token-compiler-candidate-evaluation.md#6-questions-that-justify-a-technical-probe).
- Implement only the integration code that the approved fixture needs. Validate every acceptance criterion with deterministic checks and bounded Chromium probes.
- Measure the amount and complexity of custom integration code. Record failures, limitations, workarounds and unresolved questions.

## Out of scope

- The full-snapshot compiler, Terrazzo, production dependencies and premature abstractions.
- Any change to the acceptance criteria to accommodate the candidate.
- Reopening Phase 0C.

Stop and report if a mandatory contract cannot be met through a reasonable integration approach.

## Handoff evidence

Audit 009 records the results, integration complexity, limitations and open questions. The experiment then stops for independent Codex review and Creative Director approval.
