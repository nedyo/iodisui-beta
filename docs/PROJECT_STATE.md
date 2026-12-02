# iodisUI Project State

**Last updated** December 2, 2026

**Phase** 0C — The native Link pilot is implemented, validated in Chromium, Firefox, and WebKit, and handed off. It awaits independent Codex review and is not yet accepted.

## Objectives and completed work

Phase 0A passed the independent Design Systems Advisor review. The [bootstrap report](audits/000-workspace-bootstrap-report.md) records its results. Local bootstrap commit `4f1bb9e` contains the reviewed workspace documentation and ignore rules.

The [Phase 0B audit](audits/001-legacy-architecture-audit.md) records approved assets, token traces, Figma mapping gaps, reusable validation, and workflow findings. The legacy checkout at `E:\Dev Vibe\iodisUI` was read with approval and was clean at `8ec83455c018ecb914affea4132c95381e7f85e0`, two commits ahead of `origin/main`.

Claude Code executed the approved [native Link pilot](tasks/002-native-link-pilot.md). The disposable fixture is in [`experiments/001-native-link/`](../experiments/001-native-link/README.md) and the [pilot report](audits/002-native-link-pilot.md) records the evidence. A same-tab inline Link on PAGE, with iodis brand, Default density, and Light and Dark modes, passed 76/76 checks in Chrome 158 over CDP, 70/70 in Firefox 161 over WebDriver BiDi, and 68/68 in WebKit 27.2 through Playwright 1.65.1. In WebKit, Tab and Shift+Tab skip links because its `tabsToLinks` preference is off by default, as in Safari. The run records this as engine-default behaviour, not a fixture failure. The checks covered token colours, inherited weights, the underline, the two 2px focus bands on single and wrapped fragments, keyboard behaviour, accessible names, contrast, 320px reflow, and emulated forced colors in Chromium. The fixture uses no dependencies. Its custom properties come from the legacy DTCG snapshots and match the Figma variables and `contrast-report.md`.

The Creative Director approved Playwright WebKit as validation-only tooling. It is pinned in `experiments/001-native-link/tooling/`, and its `node_modules` is git-ignored. Unverified items: Sofia Sans is not installed and has no `@font-face`, so both engines render with the Segoe UI fallback and glyph-level parity with Figma is unverified. Forced colors were emulated in Chromium only. axe-core, real Safari, screen-reader speech, and real Windows Contrast Themes were not checked.

Finalization on December 2, 2026 reran the token build, which reproduced the same bytes, and all three validators on the unchanged implementation, with the same results. The first Firefox attempt hung before producing evidence and passed on an immediate retry. The validator has no internal timeout. The [pilot report](audits/002-native-link-pilot.md#finalization-and-handoff) maps each acceptance criterion to its evidence and lists deviations and unverified checks. Three criteria are partial: visual parity (font fallback), forced colors (Chromium emulation only), and WebKit Tab order (engine default).

## Approved and pending decisions

The Creative Director approved native CSS and CSS Custom Properties as the canonical foundation for a framework-independent core. Preserve the approved visual, token, component, and accessibility contracts, including the existing theme and surface concepts. React and TypeScript are reference implementation candidates. CSS Modules are optional. Style Dictionary, Base UI, and React Aria remain candidates. The [beta architecture ADR](adr/ADR-0001-native-css-and-framework-independent-core.md) records the partial supersession of legacy ADR-0005. Production tooling, repository structure, and migration sequence remain open. See the [decision register](DECISIONS.md).

## Reference availability and blockers

- Six public Git snapshots and the official React Aria Vanilla CSS Storybook Starter Kit are available locally. The starter built successfully in `.references/react-aria-starter/.validation/` after removing one unused entry from the validation copy's lockfile. The original lockfile was preserved.
- The Practical UI Figma Library and public documentation are the primary external design references. Phase 0A verified read-only Figma MCP access for the linked Practical UI and iodisUI nodes. Retrieve relevant nodes when a task needs them.
- iodisUI Beta is registered as the future Figma migration target. Beta access and mappings await verification. Figma writes require an approved implementation task that explicitly targets Beta and verifies the IDs, aliases, dependencies, and mappings listed in the [reference index](REFERENCES.md#figma-references-and-migration-target).
- Claude Code CLI is not on `PATH`. On December 2, 2026, a Claude Code desktop session confirmed that `CLAUDE.md` imports `AGENTS.md`: the session loaded the shared instructions through the `@AGENTS.md` import.

See [the reference index](REFERENCES.md) for exact versions, sources, and access details.

## Repository synchronization

The workspace is connected to the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. Branch `master` was published on December 2, 2026 with its existing history unchanged. A pre-publish check found no credentials in history, and `.references/`, dependencies, caches, and local agent settings are git-ignored. Local Codex checkpoint refs (`refs/codex/`) are not pushed. The native Link pilot, its evidence, and its validation-only tooling manifest are committed to `master` and pushed to `origin`. All agents follow the [repository synchronization rules](../AGENTS.md#repository-synchronization).

## Next task

Codex will independently review the [Link pilot report](audits/002-native-link-pilot.md) and the committed fixture. The pilot is accepted only after that review. Afterwards, the Creative Director decides when to load the Sofia Sans webfont for glyph-level comparison and whether to add axe-core. Production components remain outside the approved scope.
