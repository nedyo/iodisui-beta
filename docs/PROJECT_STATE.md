# iodisUI Project State

**Last updated** December 2, 2026

**Phase** 0B closed — Legacy Architecture Audit complete and Link pilot handed off.

## Objectives and completed work

Phase 0A passed the independent Design Systems Advisor review. The [bootstrap report](audits/000-workspace-bootstrap-report.md) records its results. Local bootstrap commit `4f1bb9e` contains the reviewed workspace documentation and ignore rules.

The [Phase 0B audit](audits/001-legacy-architecture-audit.md) records approved assets, token traces, Figma mapping gaps, reusable validation, and workflow findings. The legacy checkout at `E:\Dev Vibe\iodisUI` was read with approval and was clean at `8ec83455c018ecb914affea4132c95381e7f85e0`, two commits ahead of `origin/main`.

## Approved and pending decisions

The Creative Director approved native CSS and CSS Custom Properties as the canonical foundation for a framework-independent core. Preserve the approved visual, token, component, and accessibility contracts, including the existing theme and surface concepts. React and TypeScript are reference implementation candidates. CSS Modules are optional. Style Dictionary, Base UI, and React Aria remain candidates. The [beta architecture ADR](adr/ADR-0001-native-css-and-framework-independent-core.md) records the partial supersession of legacy ADR-0005. Production tooling, repository structure, and migration sequence remain open. See the [decision register](DECISIONS.md).

## Reference availability and blockers

- Six public Git snapshots and the official React Aria Vanilla CSS Storybook Starter Kit are available locally. The starter built successfully in `.references/react-aria-starter/.validation/` after removing one unused entry from the validation copy's lockfile. The original lockfile was preserved.
- The Practical UI Figma Library and public documentation are the primary external design references. Phase 0A verified read-only Figma MCP access for the linked Practical UI and iodisUI nodes. Retrieve relevant nodes when a task needs them.
- iodisUI Beta is registered as the future Figma migration target. Beta access and mappings await verification. Figma writes require an approved implementation task that explicitly targets Beta and verifies the IDs, aliases, dependencies, and mappings listed in the [reference index](REFERENCES.md#figma-references-and-migration-target).
- Claude Code CLI is not on `PATH`. On December 2, 2026, a Claude Code desktop session confirmed that `CLAUDE.md` imports `AGENTS.md`: the session loaded the shared instructions through the `@AGENTS.md` import.

See [the reference index](REFERENCES.md) for exact versions, sources, and access details.

## Repository synchronization

The workspace is connected to the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. Branch `master` was published on December 2, 2026 with its existing history unchanged. A pre-publish check found no credentials in history, and `.references/`, dependencies, caches, and local agent settings are git-ignored. Local Codex checkpoint refs (`refs/codex/`) are not pushed. The uncommitted native Link pilot files remain local until their commit is authorized. All agents follow the [repository synchronization rules](../AGENTS.md#repository-synchronization).

## Next task

Claude Code owns the approved [disposable native HTML/CSS Link pilot](tasks/002-native-link-pilot.md). Implementation and validation are pending.
