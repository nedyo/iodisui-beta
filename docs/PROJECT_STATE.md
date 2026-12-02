# iodisUI Project State

**Last updated** December 2, 2026

**Phase** 0C — The forced-colors defect and token provenance blocker are resolved for the native Link PAGE pilot. Creative Director acceptance remains open.

## Objectives and completed work

Phase 0A passed the independent Design Systems Advisor review. The [bootstrap report](audits/000-workspace-bootstrap-report.md) records its results. Local bootstrap commit `4f1bb9e` contains the reviewed workspace documentation and ignore rules.

The [Phase 0B audit](audits/001-legacy-architecture-audit.md) records approved assets, token traces, Figma mapping gaps, reusable validation, and workflow findings. The legacy checkout at `E:\Dev Vibe\iodisUI` was read with approval and was clean at `8ec83455c018ecb914affea4132c95381e7f85e0`, two commits ahead of `origin/main`.

Claude Code executed the approved [native Link pilot](tasks/002-native-link-pilot.md). The disposable [fixture](../experiments/001-native-link/README.md) covers a same-tab inline Link on PAGE, with iodis brand, Default density, and Light and Dark modes. The [implementation report](audits/002-native-link-pilot.md) records the three browser suites and Figma captures.

The [independent review](audits/003-native-link-independent-review.md) of `deb0b59` reproduced the token outputs byte for byte, recalculated all eight passing contrast ratios and reproduced the original suite counts in bounded runs. Chrome 158 passed 76/76, Firefox 161 passed 70/70, and Playwright WebKit 27.2 passed 68/68 counted checks with four Tab outcomes excluded. A negative-control run exposed gaps in the state, focus-ring and weight assertions. The fixture provides sufficient evidence for native HTML and CSS on the approved PAGE slice.

The review independently verified visible forced-colors outlines in Chromium emulation, Firefox's browser color override and WebKit emulation. In the pinned WebKit emulator, a diagnostic color exposed an inner shadow that the legacy contract excludes in forced colors. Explicit shadow suppression worked in the isolated diagnostic. The review left Safari link tabbing, real Windows Contrast Themes, screen-reader speech, Sofia Sans rendering, and the Figma Dark hover and focus bindings open.

Claude Code then applied the review's [corrective actions](audits/002-native-link-pilot.md#corrective-actions-after-the-independent-review). In forced colors, the fixture now suppresses the inner focus shadow explicitly. The validator adds the following checks:

- an active state without hover
- the underline in every state
- the literal PAGE `initial` declaration and weight inheritance
- an exact single outer shadow
- full-edge band scans with a diagnostic inner colour
- forced colors in all three engines

Startup, command and run deadlines, dynamic ports, and isolated outputs were added. The token builder checks legacy HEAD against `8ec83455` and uses Git status to check the inputs. Chrome 158 passed 146/146 checks and Firefox 161 passed 146/146. WebKit 27.2 passed 142/142, with four Tab outcomes recorded as engine defaults. The baseline and eight negative controls behaved as expected in every engine. Chromium and Firefox drop the forced-colors shadow themselves, so that control fails only in WebKit. Meeting edges between wrapped fragments are recorded but not asserted. The remaining visual and accessibility evidence gaps stay open.

[Audit 004](audits/004-native-link-corrective-verification.md) independently verified the corrections at `59b300b`, reproduced the three suite totals and the WebKit forced-colors fix and negative control, and confirmed the expected regression failures. The token build reproduced the tracked outputs against the clean pinned checkout. A separate control showed that an input marked `assume-unchanged` can change generated CSS while the evidence still reports the pinned blob. The run deadline worked in all engines, with temporary Chrome files remaining after forced timeout.

Claude Code then applied the [token provenance correction](audits/002-native-link-pilot.md#token-provenance-correction-after-the-corrective-verification), changing only `build-tokens.py`. All nine legacy inputs, including both helpers, are now read from the pinned commit's Git objects. The working tree and the index are never read. The builder hashes every object from the pinned commit id down to each blob, so the recorded blob ids identify the exact bytes consumed. Replace refs are disabled, and `--legacy-rev` must be a full id. The clean pinned build reproduced `tokens.css` and `tokens.resolved.json` byte for byte. All eight contrast pairs are unchanged and pass. In an isolated clone, the audit 004 `assume-unchanged` control left both outputs byte-identical, with the radius at `0.375rem`. The same held for `skip-worktree`, for ordinary and staged edits, and for a `git replace` of the blob. Wrong, abbreviated and moved-`HEAD` revisions exited 1. Altered object bytes were rejected by the hash check. No browser suite was rerun because the generated CSS and fixture are unchanged. Audits 003 and 004 are unchanged.

[Audit 005](audits/005-native-link-provenance-verification.md) independently verified `9e7c9fb` against `af4c35e` and closed the audit 004 token provenance blocker. All nine consumed inputs matched their recorded pinned blob IDs, including both compiled helpers. Hidden working-tree edits and active Git replacement refs left both generated outputs byte-identical. Revision and object hash checks rejected the invalid inputs tested. The runtime files were unchanged, and the verification found no remaining technical blocker for the limited pilot within this scope.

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

The Creative Director decides whether to verify or explicitly defer the open Task 002 evidence for real Safari keyboard navigation and the complete PAGE visual comparison, including Sofia Sans rendering and the Figma Dark hover and focus bindings. Pilot acceptance and Phase 0C closure remain pending that decision and Creative Director approval. Any follow-up implementation or production component work requires separate approval.
