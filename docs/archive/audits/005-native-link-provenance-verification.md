# Audit 005 — Native Link token provenance verification

- **Date** December 2, 2026
- **Reviewed revision** `9e7c9fb8f16345dc9f2262e315e56297e83a9142`
- **Comparison base** `af4c35e028cad0560921b38eeebd9903a585c479`
- **Pinned legacy revision** `8ec83455c018ecb914affea4132c95381e7f85e0`

**Verdict.** The token provenance blocker from audit 004 is resolved. No technical blocker remains for the limited native Link PAGE architecture pilot within the scope of this verification. Pilot acceptance remains open. The Creative Director must verify or explicitly defer the open Task 002 evidence for Tab and Shift+Tab in real Safari with link tabbing enabled and the full PAGE visual comparison, including Sofia Sans rendering and the Figma Dark hover and focus bindings. [Audit 004 blockers](004-native-link-corrective-verification.md#remaining-acceptance-blockers) · [Task 002 acceptance criteria](../tasks/002-native-link-pilot.md#acceptance-criteria)

## Consumed inputs

I copied the builder at each beta revision directly from its Git object and ran it with `python -I` against a temporary `git clone --no-hardlinks` of the legacy repository, initially clean and detached at the pin. The verification used Python 3.13.8 and Git 2.52.0.windows.1. All edits, replacement refs, revision changes and generated files were confined to the scratch directory. [Audit 002 correction](002-native-link-pilot.md#token-provenance-correction-after-the-corrective-verification)

I enumerated the nine regular-file entries with `git ls-tree`, read the raw bytes with `git cat-file`, and independently recomputed each blob ID with `git hash-object -t blob --stdin`. Every ID matched the freshly generated evidence JSON. A separate instrumented run observed all nine byte sequences as the builder accessed them and compared them directly with the pinned blobs. The Python audit hook observed no file opens under the legacy checkout. It recorded one `rev-parse HEAD` and 13 `cat-file` calls for the commit, three trees and nine blobs. Every Git invocation used both `--no-replace-objects` and `GIT_NO_REPLACE_OBJECTS=1`. [Object reads](../../../experiments/001-native-link/scripts/build-tokens.py#L146) · [Evidence JSON](../../../experiments/001-native-link/evidence/tokens.resolved.json)

| Consumed path | Verified and recorded Git blob ID |
| --- | --- |
| `scripts/export-tokens.py` | `f616b4a43fbdcd819301f604a9d2440b8db57954` |
| `scripts/semantic-colors.py` | `21b2c097f704561d76a5bfcdb0c794b3e8287233` |
| `tokens/brand.iodis.json` | `2df1e4a2f594b6d84b2bcfbb07876bafb9ffa6dd` |
| `tokens/contrast-report.md` | `225b92ab2922f38f8284779b6d2912dba6be3758` |
| `tokens/density.default.json` | `9f08e8a711568a91c18959d81b04cd98c1224909` |
| `tokens/primitives.json` | `718c3d18700df18f20603ed273a0c775ab3e531c` |
| `tokens/semantic.dark.json` | `115a5c1b764407dc4167e42b7e3d11345d27588b` |
| `tokens/semantic.light.json` | `a2aaf4b8e95c22785100f654aeda3f4445a8127a` |
| `tokens/surface.page.json` | `adf27dc69a1c2747111b1c14d2c7bfc38a33ed6c` |

The audit hook captured the exact source bytes passed to `compile` for both helpers. The run called `css_name` from the pinned `export-tokens.py` and called `ratio` from the pinned `semantic-colors.py` for all eight pairs. The token reader uses the pinned text bytes for parsing and the contrast-report lookup. [Helper compilation](../../../experiments/001-native-link/scripts/build-tokens.py#L72) · [Input consumers](../../../experiments/001-native-link/scripts/build-tokens.py#L219)

## Negative controls and revision enforcement

| Control | Observed result |
| --- | --- |
| `assume-unchanged` on `tokens/primitives.json`, with the consumed radius changed from 6px to 7px | `git status --porcelain` stayed empty. The `af4c35e` builder emitted `0.4375rem` while recording the pinned blob ID. The `9e7c9fb` builder exited 0, retained `0.375rem`, and reproduced both committed outputs byte for byte. |
| `skip-worktree` on the same input with the same edit | The status, prior-builder mismatch, and corrected outputs reproduced the `assume-unchanged` results. |
| Working-copy helper overrides under each flag | With the radius edit still in place, I also hid changes that override `css_name` and force `ratio` to return `99`. The corrected build exited 0 and both outputs stayed byte-identical for each flag. |
| Active Git replacement refs | I separately replaced the primitives blob, the `tokens/` tree and the pinned commit with objects from a scratch revision containing the radius edit. Ordinary `git cat-file` returned the replacement bytes in each case. The corrected build exited 0 and both outputs stayed byte-identical. |
| Altered bytes returned under an original object ID | In a separate in-process control I flipped one byte in each tested read. The corrected builder rejected the pinned commit, root tree, `tokens/` tree, `scripts/` tree, primitives blob and both helper blobs with a content-hash mismatch. |
| Explicit pin, wrong revisions and moved `HEAD` | The explicit full pin succeeded. An abbreviated ID, a malformed 40-character value, the pin's full parent ID while `HEAD` was pinned, and a moved `HEAD` under the default pin each exited 1 and left both existing outputs untouched. |
| Explicit full-ID override matching the moved `HEAD` | The build warned that the outputs were outside Task 002 pilot evidence. The JSON recorded the alternate commit and its actual primitives blob, and the CSS emitted `0.4375rem`. Returning `HEAD` to the pin restored the committed output bytes. |

## Generated outputs and runtime

The initial and final clean builds matched the committed bytes at both `af4c35e` and `9e7c9fb`. The regenerated JSON recorded all eight pairs as passing and matching the pinned contrast report.

| Generated output | SHA-256 |
| --- | --- |
| `fixture/tokens.css` | `c0c098ac4959a59fbe9187c53487c826f9fc6292823aeda5ac89253af6cf81ab` |
| `evidence/tokens.resolved.json` | `e2d45aa1a5bb5b0086bb14208544d623acec9086659feae89c308426d7eb9cbe` |

The revision diff leaves the entire fixture directory, evidence, browser validator, regression scripts and tooling manifests unchanged. The Python builder is the sole implementation change between the revisions. I ran only the targeted token provenance checks. [Fixture](../../../experiments/001-native-link/fixture/) · [Builder](../../../experiments/001-native-link/scripts/build-tokens.py)
