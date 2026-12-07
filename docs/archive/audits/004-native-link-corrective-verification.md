# 004 — Native Link corrective verification

**Verdict** CONDITIONAL PASS. The forced-colors defect is resolved for the approved PAGE pilot. The token builder can still certify a modified input as pinned. Creative Director acceptance is pending.

Reviewed `59b300b13a0275e706e4de60e29659430f0e24b6` against `6d74f9b` on December 2, 2026. Verification covers the corrective diff and the findings it addresses. [Audit 003 corrective actions](003-native-link-independent-review.md#minimum-corrective-actions) · [Audit 002 corrective work](002-native-link-pilot.md#corrective-actions-after-the-independent-review)

## Status of prior corrective actions

| Action | Status | Independent result |
| --- | --- | --- |
| Preserve the outer focus outline and explicitly suppress the inner shadow in forced colors | Resolved | All three engines passed in Light and Dark for single and wrapped links. The direct WebKit probe reproduced the defect with the one-declaration negative control. |
| Isolate pressed color from hover and check the underline in each state | Resolved | Deleting the active color rule failed both themes in all engines at pressed without hover. The original pressed-with-hover checks still passed. Removing underlines in normal interaction states or forced colors failed both computed and pixel checks. |
| Verify literal PAGE `initial` and weight inheritance | Resolved for the prior regression | An unresolved custom property still passed the computed inheritance checks. It failed the served-source literal check in all engines and both additional CSSOM checks in Firefox. |
| Reject an inset focus shadow and distinguish the inner band from PAGE | Resolved on the asserted edges | An inset shadow failed the exact computed check and band scans. Painting the inner band with PAGE color failed the diagnostic assertions. Removing both clone declarations failed wrapped-band assertions in every engine. |
| Bound browser execution and isolate outputs | Verified with a cleanup limitation | The watchdog exited with a recorded error in all engines. Concurrent runs used separate output paths and left no staging directories. Chrome can leave temporary files when timed out. |
| Record and enforce the legacy token revision | Partially resolved | The clean build matches the committed evidence byte for byte. Wrong pins and ordinary input edits are rejected. An input hidden by Git's `assume-unchanged` flag can change output while the evidence names the pinned blob. |
| Keep font availability out of pass totals | Resolved | All three engines record the Sofia Sans width probe and platform-font information under observations. |
| Keep outstanding acceptance evidence open | Open | Safari keyboard behavior and full PAGE visual comparison still require evidence or a Creative Director decision. |

## Forced colors and contract fidelity

In a separate Playwright 1.65.1 probe, WebKit 27.2 matched `forced-colors: active` and `:focus-visible`. Both shapes in both themes retained the `LinkText` underline and a 2px solid outline at a 2px offset. With a magenta diagnostic inner token, computed `box-shadow` was `none`. An independent PNG read at the left midpoint of each fragment found two PAGE-colored pixels followed by two outline-colored pixels. In a scratch fixture with only the new `box-shadow: none` rule removed, every sampled fragment instead painted two magenta pixels and kept the same visible outline. The suite also caught the control through the computed-shadow, diagnostic-pixel and outline-gap assertions. Chromium and Firefox still passed that control because their tested forced-colors configurations suppress the shadow.

The only runtime change is scoped to `:focus-visible` within `@media (forced-colors: active)`. It implements the pinned legacy Link spec's outer-only treatment and retains the outline and `LinkText` already specified there. The corrective diff preserves the HTML, generated token CSS, normal-colors treatment, tooling manifest and lockfile, Figma evidence, architecture records, and audit 003. No unauthorized dependency, design, or architecture change was found. [Component CSS](../../../experiments/001-native-link/fixture/link.css#L46) · [Approved task](../tasks/002-native-link-pilot.md)

## Regression controls

Concurrent isolated runs on Windows at DPR 1 returned Chrome 158.0.8127.36 **146/146**, Firefox 161.0 **146/146**, and WebKit 27.2 **142/142**. WebKit recorded four separate Tab and Shift+Tab outcomes with focus on `BODY`. Each output directory replaced its own sentinel and contained its own result and 26 screenshots. The separate nine-case control run, including the clean baseline, reproduced all expected outcomes. The tracked fixture and evidence stayed intact. [Validator](../../../experiments/001-native-link/scripts/validate.mjs) · [Negative controls](../../../experiments/001-native-link/scripts/negative-controls.mjs)

## Execution bounds and output isolation

Missing executables exited 2 with recorded errors in under one second for Chrome and Firefox. A 3s watchdog exited 3 in roughly 5.4–5.7s including cleanup, with error records for all engines. Both Chrome deadline probes left browser temporary files and one left the validator profile directory. No matching browser process was observed afterward. The source applies a 15s protocol-command timeout and 30s startup waits. Chromium has several sequential startup waits, so 30s is a per-wait limit there. The whole-run watchdog also applies to startup and begins cleanup when it fires. I verified the watchdog and startup failure paths directly and inspected the individual command timers in source. [Deadlines and cleanup](../../../experiments/001-native-link/scripts/validate.mjs#L30) · [Chromium startup](../../../experiments/001-native-link/scripts/validate.mjs#L286)

## Remaining acceptance blockers

- **Token provenance.** In a separate checkout at `8ec83455c018ecb914affea4132c95381e7f85e0`, rebuilding reproduced the tracked CSS and resolved JSON and all nine recorded blob IDs matched the pinned tree. A wrong pin, an unstaged token edit, and a staged helper edit each exited 1. I then marked `tokens/primitives.json` as `assume-unchanged` and changed the consumed radius primitive from 6px to 7px. The build exited 0 and emitted `--io-radius-inline: 0.4375rem` in place of `0.375rem`, while the evidence still named the original blob and claimed nine unmodified inputs. The builder checks Git status and lists the pinned blobs, then reads the working copy. Verify the actual inputs against the pinned tree or read them from that tree before treating the guard as enforced. The clean reproduction supports the committed artifacts. [Revision check and input reads](../../../experiments/001-native-link/scripts/build-tokens.py#L143)
- **Creative Director decision.** Task 002 still has open evidence for Tab and Shift+Tab in real Safari with link tabbing enabled and for the complete visual comparison, including the Sofia Sans render and Figma Dark hover and focus bindings. These items require verification or explicit deferral by the Creative Director before pilot acceptance. [Task 002 acceptance criteria](../tasks/002-native-link-pilot.md#acceptance-criteria) · [Audit 003 evidence gaps](003-native-link-independent-review.md#minimum-corrective-actions)

## Residual limitations and Phase 0C recommendation

Real Windows Contrast Themes, axe-core, NVDA and VoiceOver speech, the legacy browser floor, production surfaces, and other DPRs can be deferred beyond this architecture pilot. WebKit emulation applies the media query without a system contrast palette. Band scans assert the straight facing edges and record overlapping meeting edges, while rounded corners fall outside the scans. Chrome timeout cleanup and independent token arithmetic in the repeatable builder can also be deferred. Audit 003 independently recalculated the committed contrast ratios. [Audit 003 contrast recalculation](003-native-link-independent-review.md#independent-contrast-recalculation) · [Audit 002 remaining limitations](002-native-link-pilot.md#remaining-limitations)

Keep Phase 0C open until the input guard is corrected or the Creative Director explicitly accepts the clean-checkout-only evidence. The Creative Director can then close Phase 0C after deciding whether to defer the remaining Task 002 evidence and approving pilot acceptance. The corrected PAGE fixture supports the native HTML and CSS architecture conclusion.
