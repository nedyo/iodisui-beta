# 007 — Figma architecture and token mapping pilot (Link)

**Status** Investigation complete; awaiting independent Codex review. Approved by the Creative Director on December 3, 2026.

**Owner** Claude Code · **Base** `682fa96b315d0923a2456ccf775a61fb94722b83` on `master` · **Findings** [Audit 020](../audits/020-task-007-figma-link-mapping-pilot.md)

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

Complete. See [Audit 020](../audits/020-task-007-figma-link-mapping-pilot.md); scripts in its [appendix](../audits/020-task-007-appendix-scripts.md).
