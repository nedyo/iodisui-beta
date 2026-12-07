# 009A — Behavior engine pilot contract assessment (Button)

**Status** **Completed and accepted** by the Creative Director on December 3, 2026 at `f370111ee40e76f1a5f3b36a27d1b38c6195853d`, on the basis of the corrected Audit 024 and the final independent Codex PASS with no remaining material blockers ([decision](../DECISIONS.md#task-009a-acceptance)). Authorized by the Creative Director on December 3, 2026 as a read-only assessment, then as a corrective assessment with documentation changes, then as a final targeted correction after the Codex corrective verification at `2508fd7`, then as a targeted assertion correction at `2fa90b9`.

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
- **Final targeted correction.** The remaining findings of the Codex corrective verification at `2508fd7`: effective colour-transition resolution and destination-pair sampling with isolated negative controls (T3, T4), a positive `role="status"` assertion with a competing-source inventory (L2g), enabled C7 coverage and exact recovery updates (D5), one mandatory assertion per adapter responsibility (AD1–AD7), and the A3, L2b, L2c and R2 clarifications. Test-tool feasibility is recorded as a prerequisite of a separately authorized implementation preflight. The three specimens and Q1–Q8 are unchanged.
- **Targeted assertion correction** at `2fa90b9`. Four assertions only: effective polite live-region semantics for the status sibling (L2g), expected event traces by input and combined-state row with attempted input separated from delivered events (AD3), R2's `:focus-visible` condition on ring invariance during the press (P2), and C7 in the pointer-enter assertion (D2). All other criteria, the specimens and Q1–Q8 are unchanged.

## Out of scope

- Component implementation and runtime experiments.
- Dependency installation and pin changes.
- Token, Figma, legacy repository and architecture changes.
- Behavior engine selection and permanent public API commitments.
- A comprehensive repository scan.

Repository changes are limited to this brief, Audit 024, the decision register and the project state. The final targeted correction and the targeted assertion correction change only this brief, Audit 024 and the project state.

## Acceptance criteria

- One fixture, the same for all three candidates, with only enough complexity to expose meaningful integration differences.
- Every criterion has a source, an expected result and a verification method.
- The combined disabled and loading states, the guarded handlers, and explicit and implicit form submission are covered.
- The loading status lifecycle covers aged, initially loading and late first-mount regions, and checks for a single authored announcement source.
- The ring is checked against native `:focus-visible`. Colour transitions are checked by their effective value and per frame, with the 120 ms negative control.
- Shared layer and candidate adapter responsibilities are distinguished, and each adapter responsibility has an assertion that keeps candidate differences observable.
- Every unavailable combined state has an exact recovery update, and the enabled rows C0 and C7 both have pointer, explicit and implicit submission coverage.
- No colour-transition check passes a delayed change, and the required announcement source is positively asserted.
- Approved legacy contracts and architecture decisions are preserved.

## Validation

Documentation only. The relative links in the changed files resolve, the Markdown tables are well formed, `git diff --check` is clean, and no path outside `docs/` changes.

## Outcome

- **Acceptance.** The Creative Director accepted the task on December 3, 2026 at `f370111`, on the corrected Audit 024 and the final independent Codex PASS with no remaining material blockers. The Q1–Q8 pilot resolutions, the acceptance criteria, the deferred obligations (Audit 024 §8–§10) and the architectural constraints are preserved. No criterion has been run.
- **Unresolved.** Runtime feasibility, production accessibility validation and behavior engine selection.
- **Contract amendment.** On December 6, 2026, after Task 009B, the Creative Director approved the PD-1–PD-7 rulings on the Audit 030 §7 blockers. They are recorded as [Audit 024 Amendment 1](../audits/024-task-009a-button-behavior-pilot-contract.md#11-amendment-1--comparative-pilot-contract-rulings-pd-1pd-7), which governs the Button Comparative Pilot where it differs from Audit 024 §1–§10 ([decision](../DECISIONS.md#button-comparative-pilot-contract-rulings-pd-1pd-7)). This task is not reopened and its acceptance is unchanged.
- **Role change.** On December 7, 2026 the [Button Minimal Behavior Engine strategy](../DECISIONS.md#button-minimal-behavior-engine-strategy) superseded the comparative pilot. Audit 024 is now a regression inventory, not an engine-selection gate, and the Amendment 1 task was closed as superseded, not accepted.
- **Subsequent work.** Task 009B, Technical Preflight, is [proposed](../DECISIONS.md#proposed-task-009b-technical-preflight), pending separate Creative Director authorization. Implementation, dependency installation, runtime experiments and engine selection are not authorized.
