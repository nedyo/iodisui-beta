# iodisUI Project State

**Last updated** December 2, 2026  
**Phase** 0A — Workspace Bootstrap complete.

## Objectives and completed work

The minimal workspace is ready for research and incremental migration planning. Local Git, the architecture manifesto, shared agent instructions, reference index, and decision register are in place. The [bootstrap report](audits/000-workspace-bootstrap-report.md) records the verified results. The [legacy audit brief](tasks/001-legacy-architecture-audit.md) is ready for review.

## Approved and pending decisions

Preserve approved iodisUI decisions and assets, keep the core framework-independent, and target WCAG 2.2 AA. Practical UI is the primary external reference. Significant changes require Creative Director approval. Native CSS as the canonical foundation is proposed. Behavior engine, token tooling, and production repository structure are open. See [the decision register](DECISIONS.md).

## Reference availability and blockers

- Six public Git snapshots and the official React Aria Vanilla CSS Storybook Starter Kit are available locally. The starter built successfully in `.references/react-aria-starter/.validation/` after removing one unused entry from the validation copy's lockfile. The original lockfile was preserved.
- Read-only Figma MCP access was verified for the linked Practical UI and iodisUI nodes. Licensed Practical UI documents are awaiting delivery.
- `E:\Dev Vibe\iodisUI` is the likely legacy checkout. Its Git root and revision remain unverified after the access restriction observed in step 1.
- Claude Code CLI was unavailable on `PATH` during the local check. The `@AGENTS.md` import was verified against Claude Code documentation.

See [the reference index](REFERENCES.md) for exact versions, sources, and access details.

## Next task

After separate Creative Director approval, confirm read access to the legacy checkout and begin the read-only architecture audit described in the brief.
