# iodisUI Decision Register

## Approved project constraints

- Preserve approved iodisUI design decisions and existing assets. Migrate incrementally and validate architectural choices in small working implementations before scaling.
- Keep the design system core independent of JavaScript and CSS frameworks. iodisUI owns its visual language and component anatomy. External libraries may supply behavior and accessibility.
- Prefer open standards and target WCAG 2.2 AA. Validate actual component behavior and preserve consistency across Figma, tokens, code, and AI documentation.
- Use the Practical UI Figma Library and public documentation as the primary external design references. Maintain an independent iodisUI `DESIGN.md` from approved design decisions, canonical tokens, and validated component contracts.
- The Creative Director retains final authority and must approve significant design and architecture changes.
- Keep Phase 0A to workspace setup, reference acquisition, documentation, and validation. Keep references isolated from production dependencies and prefer deterministic scripts and CI for repeatable operations.

## Approved in Phase 0B

- Preserve all approved visual, token, component, and accessibility contracts. Native CSS and CSS Custom Properties are canonical, and the core remains framework-independent. Preserve the existing theme and surface concepts. See the [beta architecture ADR and partial supersession of legacy ADR-0005](adr/ADR-0001-native-css-and-framework-independent-core.md).
- Keep React and TypeScript as reference implementation candidates, CSS Modules as an optional implementation detail, and Style Dictionary, Base UI, and React Aria as tooling candidates.
- Authorize Claude Code to build the [disposable same-tab inline Link pilot](tasks/002-native-link-pilot.md) described in the [Phase 0B audit](audits/001-legacy-architecture-audit.md).
- Designate iodisUI Beta as the future Figma migration target. Every Figma modification requires an approved implementation task that explicitly targets Beta and follows the [Figma access policies](REFERENCES.md#figma-references-and-migration-target).

## Approved in Phase 0C

- Use Playwright `1.65.1`, pinned exactly with its lockfile in `experiments/001-native-link/tooling/`, only to validate the Link pilot in WebKit. It is not a production dependency. Approved by the Creative Director on December 2, 2026. See the [pilot report](audits/002-native-link-pilot.md).
- Close Phase 0C as completed and accepted, a successful architecture experiment. Approved by the Creative Director on December 2, 2026, following the independent verification in [audit 005](audits/005-native-link-provenance-verification.md) (commit `836a61ad`).
  - The native Link pilot validates native HTML, native CSS, and DTCG-derived CSS Custom Properties for the tested PAGE slice.
  - The forced-colors defect and the token provenance blocker are resolved.
  - The pilot remains a disposable experiment. It is not a production-ready component, and its builder is not a production token compiler.
  - The Creative Director explicitly defers the remaining visual, typography, Safari keyboard, assistive technology, forced-colors platform, and validator evidence gaps to appropriate subsequent validation phases. Deferred checks remain open obligations, not waived production requirements.
  - No subsequent implementation task is authorized.

## Approved in Phase 1A

- On December 2, 2026, the Creative Director approved the scope and pass criteria of the [compiler-neutral acceptance fixture](audits/007-token-pipeline-independent-review.md#approved-acceptance-fixture) following the [independent review of Audit 006](audits/007-token-pipeline-independent-review.md#independent-review). Implementation requires separate authorization. Compiler selection remains unresolved.
- Evaluate the amount, complexity and maintenance burden of iodisUI-specific integration code alongside functional results. Distinguish mandatory design and behavioral contracts from replaceable implementation conventions. Accept semantically equivalent CSS serialization when it preserves computed values and behavior.
- Preserve the [Style Dictionary 5.8.0 smoke test](audits/007-token-pipeline-independent-review.md#prior-evidence) as prior evidence. Defer the full-snapshot compilation experiment until a candidate passes the reduced fixture. The full-snapshot experiment remains a proposal requiring separate authorization.

## Approved in Phase 1B

- On December 2, 2026 the Creative Director authorized [task 003](tasks/003-token-compiler-acceptance-pilot.md) and accepted Phase 1B as a completed, successful architecture experiment at `28157151b0eb246c0f1e5b9944fa8a70ab2f06a8`. [Audit 009](audits/009-token-compiler-acceptance-pilot.md) records the pilot and [Audit 010](audits/010-token-compiler-independent-review.md) records the independent review.
- Prefer Style Dictionary `5.8.0` for the next full-snapshot evaluation. Its exact pin remains an experimental dependency in `experiments/002-token-compiler/`. Production dependency adoption and compiler selection remain unresolved. Defer Terrazzo evaluation unless a concrete limitation justifies reconsideration.
- Accept `context/link/default` and `context/link/inline-weight` as the two Link roles in the reduced fixture and accept `px` shadow geometry for this experiment.
- Accept warning suppression for the five surface runs in the completed pilot. Full-snapshot integration must replace it with a narrow formatter that emits validated `var()` references and literal `initial` for PAGE inline weight, with strict warnings retained.
- Carry forward the outstanding full-snapshot validation, npm advisory findings, harness limitations and deferred production validation obligations. No subsequent implementation task is authorized. [Audit 010 findings and validation](audits/010-token-compiler-independent-review.md)

## Approved repository workflow

- Synchronize the workspace with the private GitHub repository [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) as `origin`. All agents follow the [repository synchronization rules](../AGENTS.md#repository-synchronization): no force-pushes, no history rewrites, no automatic conflict resolution, and commits limited to authorized, validated, task-related changes.

## Proposed directions

- Evaluate React Aria and Base UI as headless behavior candidates against iodisUI interaction and accessibility requirements.
- Use kickstartDS to study deterministic token automation and Google DESIGN.md to evaluate AI-readable design documentation.
- Consider the shadcn Universal Registry as optional distribution infrastructure.
- Run a disposable compile of the full pinned legacy token snapshot for the iodis brand, checked by an independent resolver in Chromium. The [Audit 006 proposal](audits/006-token-pipeline-assessment.md#5-smallest-recommended-next-experiment) requires separate Creative Director authorization and the [Phase 1B integration and validation requirements](#approved-in-phase-1b).

## Unresolved technical decisions

- Behavior engine selection and integration boundaries.
- Selection and scope of a reference implementation.
- Token compiler, transformations, and generated outputs after reviewing the existing DTCG tokens and semantic naming.
- Production repository structure, package boundaries, and migration sequence.
- Figma-to-code mapping and documentation workflows after the legacy audit.
- Whether a registry is needed and what it would distribute.

## Rejected approaches

- A visual redesign or replacement of approved iodisUI decisions during bootstrap.
- Framework-specific styling or composition as the design authority for the core.
- Stock shadcn/ui components, styles, themes, and composition defaults.
