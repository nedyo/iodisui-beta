# 007 — Figma architecture and token mapping pilot (Link)

**Status** **Completed and accepted** by the Creative Director on December 3, 2026 at `34c98ec68be359958caadb62224b232633edff65`, on the basis of the corrected Audit 020 and the independent Audit 021 ([decision](../DECISIONS.md#task-007-acceptance)). Approved by the Creative Director on December 3, 2026.

**Owner** Claude Code · **Base** `682fa96b315d0923a2456ccf775a61fb94722b83` on `master` · **Findings** [Audit 020](../audits/020-task-007-figma-link-mapping-pilot.md) · **Review** [Audit 021](../audits/021-task-007-independent-review.md)

## Objective

Establish whether the existing iodisUI Figma Library can be aligned incrementally with the approved canonical DTCG tokens and the native CSS infrastructure while preserving existing design assets.

## Scope

Read-only Figma investigation, limited to Link.

| Target | File key | Nodes |
|---|---|---|
| Legacy iodisUI (must remain untouched) | `O4Zl7Rog77r6MCzweL6z03` | Link page `188:2`, component set `188:119` |
| iodisUI Beta (duplicate of Legacy, future migration target) | `VJL5k5tsvOXUysEA3pgVNC` | same |

1. Inspect the Link anatomy, variants, component properties, nested instances and styles in Legacy and Beta.
2. Identify the relevant variable collections, modes, IDs, keys, bindings, alias chains and resolved values.
3. Identify external library dependencies and existing Code Connect mappings.
4. Trace the Link bindings to canonical DTCG token paths and generated `--io-*` properties for PAGE Light and Dark, including hover and focus.
5. Identify missing mappings, discrepancies, unsupported representations and limitations of the official Figma MCP tools.

Use deterministic extraction and comparison. Distinguish matching resolved values from verified semantic mappings. Prefer official MCP tools and Plugin API capabilities, and retrieve only targeted data. ChatGPT's preliminary findings (read access to both files, identical top-level page inventories and identical Link page XML metadata) may be reused; identities and bindings relevant to this task must be verified independently.

## Out of scope

- Figma modifications, publishing, synchronization or Code Connect registration.
- Changes to canonical tokens, generated artifacts, components, dependencies or CI.
- A custom plugin, MCP server or permanent automation.
- Reopening completed phases or rerunning token validation suites.
- Copying proprietary Practical UI assets into the repository.
- Migration or implementation.

Repository changes are limited to task documentation, findings and operational checkpoints.

## Acceptance criteria

A concise, evidence-based report containing:

- verified Legacy and Beta identities within the Link scope;
- variable binding and alias-resolution evidence;
- a traceable Figma → DTCG → CSS mapping;
- library dependencies and existing Code Connect status;
- verified discrepancies and unresolved questions;
- official tooling capabilities and limitations;
- a recommendation for the smallest subsequent migration experiment.

Inaccessible or unverifiable data is marked explicitly. Identity or equivalence is not inferred from matching names or visual values alone.

## Validation

- Repository diff contains documentation changes only.
- Read-only Figma calls only; no write API is invoked.
- Comparisons are deterministic (hashes, scripted traces) with a negative control.
- Commit and push the task documentation, report the commit hash and unresolved issues, then stop for independent Codex review.

## Result

- **Investigation.** Complete. See [Audit 020](../audits/020-task-007-figma-link-mapping-pilot.md); scripts in its [appendix](../audits/020-task-007-appendix-scripts.md).
- **Independent review.** Codex reviewed `1e255ec` and returned PASS WITH NON-BLOCKING FINDINGS ([Audit 021](../audits/021-task-007-independent-review.md)). The task meets its criteria on the combined evidence.
- **Corrections applied** to Audit 020 and its appendix, documentation only (F1–F4):
  - D2 is now an approved representation difference: the Figma focus construction complies with ADR-0029, and the CSS follows ADR-0010. The proposed focus-rebinding experiment is withdrawn.
  - The consumer check, the trace and the identity, publication and Code Connect conclusions are restated at their actual strength. Codex's independent evidence is marked separately from the original evidence.
- **Limitations.** Unverified: the Beta graph and assets beyond Link, file-wide publication, downstream use of Legacy keys, Code Connect availability (plan, seat, inactive mappings), file revisions, visual equivalence and accessibility. Deferred: hardening the static CSS parser and repairing appendix §5.
- **Unresolved design-review question.** The Creative Director's separate visual concern about the opaque inner focus band on coloured surfaces, recorded in the [decision register](../DECISIONS.md#unresolved-design-review-questions). The approved focus recipe is unchanged.
- **Acceptance.** The Creative Director accepted the task on December 3, 2026 at `34c98ec`, with the limitations and deferred items above carried forward unwaived. No further investigation or validation was made for the acceptance. Legacy ADR-0010 and ADR-0029 are unchanged.
- **Subsequent task.** The read-only parity baseline of Beta's full variable graph ([Audit 020 §9](../audits/020-task-007-figma-link-mapping-pilot.md#9-recommendation-smallest-subsequent-experiment)) is authorized separately as Task 008.
- The Phase 0C obligations remain open.
