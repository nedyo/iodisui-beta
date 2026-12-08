# iodisUI — Living Product Roadmap

**Version:** 1.2 · **Verified:** 2026-12-07  
**Repository:** [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta) · `master` · base `68a5dd7`, plus the Reusable Link delivery record (§7)  
**Status:** Adopted by the Creative Director on 2026-12-07 as the living product roadmap. It summarizes product maturity and priorities; it does not authorize tasks. Operational status and authorization are in [the project state](PROJECT_STATE.md).

## 1. Purpose

Build iodisUI as an independent, design-led, AI-native design system: native Figma assets, DTCG tokens, framework-agnostic contracts, native CSS, accessible functional components, DESIGN.md and AI-assisted production applications. Evolve the existing system; preserve approved design decisions. Architecture serves the product.

Measure progress through visible, functional, reusable outcomes, not the number of audits, tests or closed engineering tasks. Do not equate experiment acceptance with product readiness. The workstreams below are not sequential gates.

## 2. Current roadmap

| Workstream | Status | Evidence / remaining outcome |
|---|---|---|
| 00 — Strategy & Architecture | Foundations accepted | Manifesto; native CSS and framework independence (ADR-0001); DTCG and Style Dictionary 5.8.0 (ADR-0002). Global behavior engine, package boundaries and reference implementation remain unresolved. |
| 01 — Repository Audit & Migration | Foundational audit complete | Legacy baseline and approved decisions preserved. Component migration is not complete. |
| 02 — Design Tokens & Foundations | Infrastructure accepted | Phase 2, 17 canonical DTCG inputs, generated CSS, minimal token CI, parity baseline of 553 Beta variables / 6 collections / 17 modes. Deferred production validation and authoring workflow remain open. |
| 03 — Figma Library Architecture | Partially verified | Beta exists; Link mapping verified (Audit 020/021). Broader component bindings, publication and visual equivalence are unverified. |
| 04 — Engineering & Accessibility | First component delivered, awaiting acceptance | Inline Link in `src/components/link.css` with a working PAGE example, checked in three engines (Audit 032). Native HTML Button with minimal unavailable guard accepted within Audit 031 scope. Production accessibility remains open; WCAG 2.2 AA is the target. |
| 05 — AI Workflow & Automation | First reuse demonstrated, awaiting acceptance | Agent roles, bounded tasks and validation tooling established. One fresh-agent run discovered and reused Link through `DESIGN.md` (Audit 032 §4); one run, not a reliability measure. |
| 06 — Design Reviews | Ongoing | Preserve Warm Ground, Sofia Sans, Ink & Signal, contextual surfaces and two-band focus recipe. Visual parity and unresolved coloured-surface focus question remain open. |
| 07 — DESIGN.md & Distribution | Minimal DESIGN.md delivered, awaiting acceptance | Root `DESIGN.md` documents Link and maps it to verified Beta instances. No distribution workflow. Registry and Code Connect are not prerequisites for the first slice. |

**Current position:** The first integrated product delivery, Reusable Link, is delivered and awaiting review and acceptance: one reusable component in `src/` and one demonstrated end-to-end AI reuse scenario, neither yet accepted. Existing Figma components and experiments are valuable assets, not counted as integrated code deliveries. No completion percentage is assigned.

## 3. Immediate priority — one deliverable

**Reusable Link — Figma → Code → AI → Working UI**

- Status: **Delivered, awaiting acceptance** (authorized by the Creative Director, 2026-12-07). Checkpoint 1 (roadmap adoption) accepted. Implementation at `7c8cc86`; AI reuse demonstration passed ([Audit 032](audits/032-reusable-link-delivery.md)). Independent Codex review: HOLD on Sofia Sans rendering, corrected (Audit 032 §6). Next action: Creative Director acceptance. Dialog Pilot scope definition stays pending, not cancelled.
- Owner: Claude Code. Independent technical review: Codex. Final acceptance: Creative Director.
- Why Link: existing native Beta component and PAGE Light/Dark instances, verified token mapping, runnable native HTML/CSS fixture, no global behavior-engine dependency for a same-tab anchor.
- Deliver: reusable inline Link CSS in `src/`, consuming canonical `src/tokens/tokens.css`; a reproducible PAGE terms-of-use example; minimal root DESIGN.md guidance linked to a verified Beta instance. Preserve the historical experiment and evidence.
- Demonstrate: a fresh agent receives only “Add another terms-of-use link to the existing PAGE example.” It discovers and reuses the documented component, without a supplied component spec or duplicated styles.
- Verify: actual PAGE Light/Dark visual comparison; typography and contextual inheritance; hover/pressed; visible keyboard focus; Tab and Enter navigation to the intended destination. Provide runnable instructions, screenshots and remaining limitations. A styled text range is not a Figma component instance; use a verified instance for mapping.
- Stop: one bounded implementation, one independent Codex review, material corrections only, and Creative Director acceptance. Do not begin a second task. Do not claim production readiness, full accessibility or cross-file Figma library reuse from this demonstration.
- Excluded: Figma writes/publishing, Code Connect, Dialog, Button, new dependencies, token input/artifact changes, global harnesses and additional component implementation. Dialog remains pending, not cancelled. No accepted work is reopened.

After acceptance, choose the next smallest useful component or composition from actual consumer needs and observed workflow gaps. Do not precommit to a component catalogue or a new phase sequence. Longer-term outcomes remain a reusable library, demonstrable AI interoperability and production-ready applications; scope and order are not yet authorized.

## 4. Permanent maintenance protocol

**Source of truth and authority.** The canonical location is `docs/ROADMAP.md` in the repository. `AGENTS.md` governs agent operations; `docs/MANIFESTO.md`, the decision register and ADRs govern approved design and architecture; `docs/PROJECT_STATE.md` governs operational status and authorization; the roadmap summarizes product maturity and priorities. The roadmap cannot override an approved decision or authorize a task. Resolve discrepancies against current repository evidence and report them; request director approval only for material priority, scope, design or architecture changes.

**Every substantial session:** read live `AGENTS.md`, `docs/PROJECT_STATE.md` and `docs/ROADMAP.md`. Verify the branch/revision and reconcile current priority, task owner, authorization and evidence. Do not rely on an older Project attachment if the repository is accessible. If access fails, label the last verified snapshot as stale/unverified and do not invent progress or task authorization.

**Update triggers:** at each material change in delivered product capability, approved priority, task acceptance, or roadmap-relevant blocker, and check at the end of each work session. The authorized task owner updates the relevant roadmap sections alongside the operational checkpoint in the same authorized documentation change. Do not rewrite unchanged sections or create documentation-only churn. Record date, verified revision/evidence, status (proposed / authorized / in progress / delivered awaiting acceptance / accepted / deferred / blocked), and one next action. Identify the implementation/evidence commit without requiring a self-referential commit hash. Do not mark anything accepted without director acceptance; preserve outstanding obligations.

**Roles:** Claude Code maintains the canonical roadmap when authorized as task owner. ChatGPT checks it, recommends bounded next actions and reports needed updates; Codex independently reviews material claims. Reviewers remain read-only unless explicitly authorized. Creative Director approves material changes and final acceptance, not routine implementation mechanics.

**Project attachment:** `IODISUI_ROADMAP.md` was the initial uploadable snapshot. Now that the roadmap is adopted in the repository, use the live repository version in preference to any attachment. Refresh/replace the attachment when material changes occur if the Project surface does not support live synchronization. Never assume an uploaded file is automatically updated or that an agent can write it. No independent competing roadmap is maintained in chat.

## 5. Operating guardrails

One actionable delivery at a time. Reuse existing Figma assets, contracts, accepted tokens, official skills and mature browser/library functionality. No new research unless it removes a specific delivery blocker. No premature abstractions, blanket prerequisite chains, repeated accepted experiments, duplicated assignments or excessive audits. Use proportional validation, deterministic tooling where useful, concise evidence and clear stopping conditions. Keep WCAG 2.2 AA and deferred production checks in force. Significant changes require director approval. Work in read-only mode outside authorized implementation scope.

## 6. AGENTS.md integration

Applied on 2026-12-07 in [AGENTS.md](../../AGENTS.md) under **Session startup** and **Tasks and handoff**, which now govern roadmap reading, verification and maintenance for every agent. The wording lives there only.

## 7. Evidence and continuity

- [AGENTS.md](../../AGENTS.md)
- [PROJECT_STATE.md](PROJECT_STATE.md)
- [MANIFESTO.md](../MANIFESTO.md)
- [Decision: roadmap adoption](DECISIONS.md#living-product-roadmap-adoption)
- [Audit 020 — Link mapping](audits/020-task-007-figma-link-mapping-pilot.md)
- [Native Link experiment](../../experiments/001-native-link)
- [Audit 031 — Button foundation](audits/031-button-minimal-behavior-engine-experiment.md)
- Project attachments, outside the repository: CONTEXT_HANDOFF.md (2026-12-03), IODISUI_RECOVERY_HANDOFF.md (2026-12-07); independent Codex recovery assessment (2026-12-07).

**Checkpoints**

- 2026-12-07 · `2057465` · **Initial checkpoint.** Foundations accepted; first integrated delivery proposed. No active task; roadmap adoption and Link task authorization pending. Prepared read-only, with no repository or Figma changes.
- 2026-12-07 · base `2057465`, adoption commit · **Adopted; Reusable Link authorized, in progress.** Roadmap added to the repository, reconciled with the project state, and its maintenance protocol applied to AGENTS.md as checkpoint 1 of the Link delivery task. No product capability changed: zero integrated reusable components in `src/`. Next action: the bounded Link implementation, after Creative Director review of checkpoint 1.
- 2026-12-07 · implementation `7c8cc86`, evidence Audit 032 · **Reusable Link delivered, awaiting acceptance.** Checkpoint 1 accepted. Inline Link in `src/`, PAGE terms-of-use example, minimal root `DESIGN.md`; Light/Dark Figma comparison, focus, Tab and Enter checked in three engines; one fresh-agent reuse run passed. Sofia Sans rendering and the other Phase 0C obligations stay open. Next action: independent Codex review, then Creative Director acceptance.
- 2026-12-07 · review at `cde5a36`, correction in Audit 032 §6 · **Codex HOLD corrected, awaiting acceptance.** The PAGE example loads a pinned official Sofia Sans asset; the check asserts the rendered face in three engines and the Light/Dark comparisons are regenerated with the same label. Real Safari, assistive technology and platform forced colours stay open. Next action: Creative Director acceptance.
