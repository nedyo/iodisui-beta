# 001 — Legacy iodisUI Architecture Audit

## Objective

Identify which approved design decisions, tokens, component contracts, and workflows should carry forward. Recommend the smallest experiment that can validate a migration path. Start this audit after workspace bootstrap and explicit Creative Director approval.

## Scope and evidence

- Read the [manifesto](../../MANIFESTO.md), [project state](../PROJECT_STATE.md), and [reference index](../../REFERENCES.md). Confirm the legacy Git root at the candidate path `E:\Dev Vibe\iodisUI`. Record the resolved root, HEAD commit, and working tree status. Flag evidence from uncommitted changes. If access or the source remains uncertain, record the blocker before attributing findings to the legacy repository.
- Limit the audit to file reads and read-only Git commands. Use the legacy repository’s checked-in Figma links and mappings as evidence. Write audit findings in this workspace. Exclude dependency trees, generated output, and caches from the review.
- Start with repository indexes and configuration entry points. Inventory the relevant token sources, specifications, mapping files, and workflows. Trace up to three representative components in depth. Cite repository-relative paths and symbols or line numbers. Distinguish documented approvals, proposals, inferences, and missing evidence.

## Review

1. **Design decisions.** Inventory existing approvals and their evidence. Record the scope of each approval and flag conflicts or unclear decision authority.
2. **DTCG tokens.** Identify source files, token tiers, types, naming conventions, aliases, and generated outputs. Trace representative semantic tokens to their source values. Flag naming inconsistencies, duplicate semantics, and divergent outputs.
3. **Component specifications and Figma mappings.** Identify the available specs and mappings. For the sample, trace the approved anatomy, variants, states, accessibility requirements, and tokens to the corresponding Figma and code references. Use recorded IDs and flag mapping gaps.
4. **AI instructions and automation.** Review agent instructions, prompts, scripts, and CI definitions as evidence. Trace what triggers the workflows and what they produce. Identify redundant abstractions, overlapping instructions, and repeated LLM work that could be handled by deterministic scripts or validation.

## Deliverable

Write the audit findings to `docs/audits/001-legacy-architecture-audit.md`. Include the source revision, reviewed scope, evidence and gaps, and a **Keep / Adopt / Adapt / Replace** matrix. For each item, give the recommended action, its rationale, the supporting evidence, and any approval needed.

Recommend one migration experiment using a component with an approved specification and enough traceable token and Figma evidence. Specify the smallest token and state set, the implementation boundary, and observable success criteria for visual consistency, keyboard behavior, and relevant WCAG 2.2 AA checks. If no component meets the evidence threshold, identify the smallest missing input that would unblock the experiment. Present the experiment for Creative Director approval.
