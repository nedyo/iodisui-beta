# Audit 021 — Independent review of Task 007 (Figma Link mapping pilot)

- **Review date** December 3, 2026
- **Reviewer** Codex, independent and read-only. Claude Code, the task owner, recorded this audit from the review report the Creative Director supplied. The reviewer made no repository or Figma changes and did not rerun the accepted token suites.
- **Reviewed revision** `1e255ec9759f4acce48e12720bf177875a205a40` on `master`. Its parent is the investigation base `682fa96b315d0923a2456ccf775a61fb94722b83`.
- **Subject** [Audit 020](020-task-007-figma-link-mapping-pilot.md) and its [appendix](020-task-007-appendix-scripts.md), under the [Task 007 brief](../tasks/007-figma-link-mapping-pilot.md).
- **Legacy references** ADR and specification citations refer to the read-only legacy checkout at `8ec83455c018ecb914affea4132c95381e7f85e0`.

## Verdict

**PASS WITH NON-BLOCKING FINDINGS.** Task 007 meets the Link pilot criteria on the combined evidence of Audit 020 and this review. Live reads of both Figma files confirmed the PAGE Light and Dark alias chains, WEB code syntax and consumer resolution. Audit 020 needed four factual corrections, F1 to F4, before it could be accepted as the project record. No further Link investigation or implementation is required for acceptance. Creative Director acceptance is pending.

## Repository synchronization and scope

The working tree was clean. Local `master`, its tracking ref and live `origin/master` matched `1e255ec`. The reviewed diff contains five Markdown files and passes `git diff --check`.

## Evidence status

Codex's results come from live reads of Legacy `O4Zl7Rog77r6MCzweL6z03` and Beta `VJL5k5tsvOXUysEA3pgVNC`. The review report states results, not scripts or raw output, so they are recorded here as reported and cannot be reproduced from the repository. Audit 020 marks them **[Codex]** to keep them apart from the original investigation evidence, whose scripts are in its appendix.

## Findings

### F1 — D2 misclassified the approved Figma focus recipe

**Finding.** ADR-0029 requires stacked 4px and 2px OUTSIDE strokes on nodes without a fill (legacy `decisions/ADR-0029-figma-focus-ring-unfilled.md`, *Rules for agents*). The approved Link specification applies that decision to `focusOuter` and `focusInner` (legacy `specs/components/link.md`, *Anatomy*). ADR-0010 separately governs the CSS outline and shadow. The token descriptions of `stroke.focus.inner` and `stroke.focus.total` are incomplete for this case.

**Required correction.** Record D2 as an approved representation difference, qualify the 2+2px geometry as nominal, and remove the proposed focus-rebinding experiment.

**Applied.** Audit 020 §§2, 4, 6 (D2), 8 and 9. The existing Figma focus construction complies with ADR-0029, and the CSS representation follows ADR-0010. The focus-rebinding experiment is withdrawn. No ADR, token or Figma node changed.

### F2 — The consumer script overstated its coverage

**Finding.** The script counts every qualifying instance, but only first-paint binding IDs and rounded RGB enter the mismatch count. Weights, top stroke widths and instance-level modes are recorded for 16 selected rows. Missing parts are skipped, glyphs are omitted, and the script never inspects `overrides`.

**Independent evidence.** Codex found 20 distinct variants in each of `189:44` and `189:190`, in both files. Per file, 92 paint checks, 40 font-weight checks and 80 stroke-side checks agreed, and the effective PAGE, density and semantic modes agreed. Every instance reported direct width and height overrides.

**Applied.** Audit 020 §§1 and 3 and appendix §3 separate the original script's coverage from Codex's checks and record the overrides.

### F3 — Trace results were reported above their strength

**Finding.** The appendix's Figma fixture is transcribed, and 21 of its 26 WEB strings are constructed from the expected naming rule. The replay produced 52/52 DTCG path-chain, normalized terminal-value and property-index matches, and 50/52 static CSS value matches. The two exceptions are PAGE `inline-weight: initial` (`src/tokens/tokens.css`, PAGE block).

**Independent evidence.** Live extraction confirmed all 26 WEB strings and all 52 Figma chains and terminal values in each file. The two published controls detect a changed path and a changed number in the fixture. The path control holds the terminal value fixed by construction. An additional in-memory control changing `2px` to `2ms` passed, which confirms that the static parser does not validate units or browser cascade behaviour.

**Required labelling.** The 52 rows are 20 variant variables, 3 set-frame variables and 3 unbound variables, each checked twice.

**Applied.** Audit 020 §4 and appendix §4.

### F4 — Identity, publication and Code Connect conclusions were too broad

**Finding.** FNV-1a matches compare selected, normalized fields. The scripts round colours, substitute style IDs by name, omit descendant IDs from the anatomy payload, and label UTF-16 lengths as bytes.

**Independent evidence.** Codex's direct comparison found matching IDs and names for all 20 variants, and matching selected records for 94 variables in the Link-related graph. The tested keys differed, including both text-style keys and IDs. Live reads confirmed `UNPUBLISHED` for the Link set, its 20 variants and the six collections. A real PAGE Link instance returned `{}` from Code Connect in both files.

**Required correction.** Leave file-wide publication and downstream use of Legacy keys unverified. Report that no Code Connect mapping was returned, with plan, seat and inactive mappings unresolved ([Figma Code Connect documentation](https://developers.figma.com/docs/code-connect/code-connect-ui-setup/)). Apply these limits to Audit 020, the project state and the reference index.

**Applied.** Audit 020 verdict, §§1, 5, 7 and 8, appendix introduction and §1, the [project state](../PROJECT_STATE.md) and the [reference index](../../REFERENCES.md#figma-references-and-migration-target).

## Remaining discrepancies and limits

- **D1** is the approved PAGE weight difference under ADR-0041. The live strong specimens `189:677` and `189:683` use 600-weight styled text ranges.
- **D2** is the approved representation difference recorded under F1.
- **D3** is unmodelled Link motion. ADR-0012 approves the STRING easing.
- **D4** is the approved style-based underline.
- **D5** is a constraint on migrating references that use keys.
- **D6** is dependency hygiene. Both files have the same nine subscriptions, and the inspected Link assets and alias graph are local.
- **Unverified.** File revisions, visual equivalence and accessibility.
- **Deferred.** Hardening the static CSS parser, and repairing appendix §5, whose JavaScript does not parse as printed. Both can wait, because Codex independently confirmed the relevant specimen and reaction evidence.

## Proposed full-variable parity baseline

**Proposed subsequent task, pending Creative Director authorization. Not implemented.** A separately approved read-only Beta baseline is justified before any broader migration. It compares the six collections across supported modes using direct record comparisons, extracted WEB syntax, mode-specific alias edges and typed terminal values. It records intentional export omissions and representation differences explicitly. Legacy hashes can serve as a screening check. The baseline provides evidence for a later migration decision. The Phase 0C obligations remain open. [Audit 020 §9](020-task-007-figma-link-mapping-pilot.md#9-recommendation-smallest-subsequent-experiment)

## Separate design-review question

Not part of the Codex review. The Creative Director raised a separate visual concern about the opaque inner focus band (`color/focus/inner`) on coloured surfaces. It is recorded as an **unresolved design-review question** in [Audit 020 §8](020-task-007-figma-link-mapping-pilot.md#8-unresolved-questions). The approved focus recipe (ADR-0010, ADR-0029) is unchanged, and no change is proposed.

## Corrections applied

Documentation only, on `1e255ec`: [Audit 020](020-task-007-figma-link-mapping-pilot.md), its [appendix](020-task-007-appendix-scripts.md), this audit, the [Task 007 brief](../tasks/007-figma-link-mapping-pilot.md), the [project state](../PROJECT_STATE.md) and the [reference index](../../REFERENCES.md). No Figma investigation or write, token, component or ADR change was made, and no validation suite was rerun.
