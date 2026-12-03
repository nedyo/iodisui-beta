# 009A — Behavior engine pilot contract assessment (Button)

**Status** **Completed by the owner; awaiting independent Codex review.** Not accepted. Authorized by the Creative Director on December 3, 2026 as a read-only assessment, then as a corrective assessment with documentation changes.

**Owner** Claude Code · **Base** `4b727dddafce80ef4914e710031c2d9f56acfd43` on `master` · **Findings** [Audit 024](../audits/024-task-009a-button-behavior-pilot-contract.md) · **Pilot resolutions** [decision register](../DECISIONS.md#task-009a-pilot-resolutions)

## Objective

Define a minimal, engine-independent acceptance fixture for comparing three implementations of the existing iodisUI Button: native HTML within React, React Aria Components and Base UI.

## Sources

The approved Button specification `specs/components/button.md` in the read-only legacy checkout `E:\Dev Vibe\iodisUI` at the pinned `8ec83455c018ecb914affea4132c95381e7f85e0`, and only the directly relevant approved ADRs and review findings.

## Scope

- Required component anatomy.
- Native semantics and accessible name.
- Keyboard, pointer, disabled, loading and form submission behavior.
- Focus management and the approved two-band focus ring.
- Canonical token consumption and contextual surface inheritance.
- Minimal Light/Dark and Default/Compact coverage.
- Mandatory contracts distinguished from implementation conventions. For each criterion: source, expected behavior and verification method.
- Missing tokens, conflicting requirements and unresolved design questions identified, not resolved.
- **Corrective assessment.** The Codex reassessment's corrections, the Q1–Q8 resolutions, the reduction to three parameterized specimens, and the separation of shared styling and behavior from candidate adapter responsibilities.

## Out of scope

- Component implementation and runtime experiments.
- Dependency installation and pin changes.
- Token, Figma, legacy repository and architecture changes.
- Behavior engine selection and permanent public API commitments.
- A comprehensive repository scan.

Repository changes are limited to this brief, Audit 024, the decision register and the project state.

## Acceptance criteria

- One fixture, the same for all three candidates, with only enough complexity to expose meaningful integration differences.
- Every criterion has a source, an expected result and a verification method.
- The combined disabled and loading states, the guarded handlers, and explicit and implicit form submission are covered.
- The loading status lifecycle covers aged, initially loading and late first-mount regions, and checks for a single authored announcement source.
- The ring is checked against native `:focus-visible`. Colour transitions are checked by their effective value and per frame, with the 120 ms negative control.
- Shared layer and candidate adapter responsibilities are distinguished.
- Approved legacy contracts and architecture decisions are preserved.

## Validation

Documentation only. The relative links in the changed files resolve, the Markdown tables are well formed, `git diff --check` is clean, and no path outside `docs/` changes.
