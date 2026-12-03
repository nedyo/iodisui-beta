# 008 — Full variable parity baseline

**Status** **Completed and accepted** by the Creative Director on December 3, 2026 at `6ac0d31f6eeea666dfd144ddff109a81b4c0007a`, on the basis of the corrected Audit 022 and the independent Audit 023 ([decision](../DECISIONS.md#task-008-acceptance)). Authorized by the Creative Director on December 3, 2026.

**Owner** Claude Code · **Base** `feec40c6cd112411264141c4d0a8b9ca3a4857e1` on `master` (Task 007 acceptance) · **Findings** [Audit 022](../audits/022-task-008-full-variable-parity-baseline.md), evidence in [`audits/evidence/022-task-008/`](../audits/evidence/022-task-008/) · **Review** [Audit 023](../audits/023-task-008-independent-review.md), independent Codex review, evidence in [`audits/evidence/023-task-008-review/`](../audits/evidence/023-task-008-review/)

## Objective

Establish a reproducible, read-only baseline of iodisUI Beta's complete Figma variable graph against the canonical DTCG inputs (`tokens/`) and the generated CSS artifacts (`src/tokens/`). Determine whether the existing variable architecture can be preserved without unnecessary migration or rebinding.

## Figma targets

Both files are strictly read-only.

| Role | File | Key |
|---|---|---|
| Primary target | iodisUI Beta | `VJL5k5tsvOXUysEA3pgVNC` |
| Secondary reference | Legacy iodisUI | `O4Zl7Rog77r6MCzweL6z03` |

## Scope

- All six variable collections (Primitives, Brand, Semantic, Density, Viewport, Surface), expected to hold 553 variables. The actual inventory is verified, not assumed.
- Every declared mode, and the supported cross-collection resolution contexts (Semantic × Density × Surface; Viewport).
- Structured records extracted directly from Figma: IDs, keys, types, modes, values, alias targets, WEB code syntax and remote dependencies.
- Direct comparison of Beta records against canonical DTCG paths, mode-specific alias edges, typed terminal values and the relevant generated CSS properties, in both directions (Figma → canonical and canonical → Figma).
- Legacy per-record hashes as a screening mechanism only; differences investigated where needed.
- Classification of every unmatched record: intentional export omission, approved representation difference, unsupported Figma representation, missing mapping, genuine discrepancy, or unresolved.

## Method and evidence quality

- Reuse the official Figma MCP (`use_figma` Plugin API reads, `get_libraries`) demonstrated in Task 007. No new plugin, MCP server or permanent automation.
- No manually transcribed Figma fixtures: every extracted payload carries a hash computed inside Figma, and the local comparison refuses to run unless the stored evidence reproduces it.
- No constructed WEB syntax: the WEB strings compared are the extracted `codeSyntax.WEB` values.
- No unqualified equality claims from hashes: Legacy hashes screen, they do not prove equality.
- Type, unit and colour precision preserved: raw Figma floats are stored, and the tolerances used are stated.
- Negative controls for incorrect aliases, values, types, units, modes and missing mappings.
- Static CSS verification is distinguished from browser cascade verification, which is not rerun.
- The existing independent resolver (`tooling/tokens/independent/`) may be imported read-only. Production tooling is not modified.

## Out of scope

- Figma modifications, publishing or synchronization.
- Changes to canonical tokens, generated artifacts, production components, dependencies or CI.
- Redesign, focus-ring changes or library cleanup.
- A component-wide anatomy audit.
- A new plugin, MCP server or permanent automation infrastructure.
- Rerunning previously accepted validation suites, or reopening completed phases.
- Migration or implementation.

Repository changes are limited to task documentation and isolated, reproducible audit evidence.

## Acceptance criteria

- Complete accounting of all discovered variables, collections and modes.
- Deterministic, reproducible comparisons with explicit coverage counts.
- Every unmatched record classified and explained, or explicitly marked unresolved.
- Negative controls demonstrate that the comparison detects meaningful discrepancies.
- No unsupported claims of visual, accessibility or runtime equivalence.
- A concise recommendation identifying whether any variable migration is actually necessary.

Finding discrepancies is not task failure. Unexplained or incomplete evidence is not presented as verified parity.

## Validation

- Read-only Figma calls only; no write API is invoked.
- The evidence records source file keys, repository revision, extraction date, normalization rules and snapshot limitations, and an independent reviewer can rerun the comparison from the repository alone.
- The repository diff contains only task documentation and audit evidence.
- Update the project state, commit and push, report, then stop for independent Codex review. No migration or other task is started.

## Outcome

Full parity, recorded in [Audit 022](../audits/022-task-008-full-variable-parity-baseline.md):

- **Coverage.** All 553 Beta variables, 6 collections and 17 modes, and all 120 cross-collection contexts.
- **Classes.** 0 genuine discrepancies, 0 missing mappings and 0 unresolved items. 363 intentional export omissions, 208 findings labelled approved representation difference in `results.json`, and 1 float32 storage difference, each with its basis. Six of the 208 are an observed effect-style description convention, not an approved contract (Audit 023 F1).
- **Controls.** All 18 negative controls are detected.
- **Legacy screening.** All 553 Legacy record-body screening hashes (truncated to 64 bits) are equal to Beta's, and no key hash is equal.
- **Recommendation.** No variable migration or rebinding is necessary.
- **Independent review.** [Audit 023](../audits/023-task-008-independent-review.md): Codex confirmed the no-migration recommendation and found no actual binding discrepancy and no high-severity issue. Its four documentation corrections are applied to Audit 022 and the evidence README:
  - F1: the effect-style description suffix is an observed convention, with ADR-0011 as the basis for the shadow mappings.
  - F2: the hashes establish payload consistency, not independent Figma provenance.
  - F3: the comparator's blind spots are documented, not repaired.
  - F4: the description of the detached control is corrected.
- **Acceptance.** The Creative Director accepted the task on December 3, 2026 at `6ac0d31`. The Audit 022 and 023 limits are carried forward unwaived. No further investigation or validation was made for the acceptance.
- **Subsequent work.** None authorized. A comparator repair, migration or any other task needs separate authorization.
