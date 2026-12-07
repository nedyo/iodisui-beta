# Audit 018 — Phase 2 publication corrective verification

- **Review date** December 3, 2026
- **Reviewed revision** `88b1d7b50b9ba4ba3e664073b92816c58d5d3ec9` on `master`. The working tree was clean. After `git fetch origin`, `HEAD` and `origin/master` matched with zero commits ahead or behind.
- **Comparison base** `e45e0bf3454b96ca636d7f9d265b59179549c223`
- **Environment** Windows with NTFS junctions, Node 24.13.0, npm 11.6.2 and Python 3.13.8. The base and corrected publication controls and the test suite ran in isolated temporary checkouts with Git indexes, using the existing Style Dictionary 5.8.0 installation.

## Verdict

**The Audit 016 publication blocker is resolved. No material blocker remains within the defined Phase 2 scope. Phase 2 can be accepted within that scope.** Final acceptance and compiler adoption remain Creative Director decisions. This finding applies to the reviewed canonical snapshot, generated contract and single-writer publication workflow. The deferred evidence in Audit 016 remains open. [Audit 016](016-phase-2-independent-review.md) · [Audit 017](017-phase-2-publication-safeguard-corrections.md)

## Corrective diff

The only code changes against `e45e0bf` are the compiler's output guard and publication flow and their tests. The guard resolves the deepest existing ancestor of a prospective output, follows junctions and appends the remaining path components. The compiler checks the output before building and again before publication. Publication allocates staging and backup siblings with `mkdtemp`, creates the staged files with `wx` and moves the previous output into a fresh path inside the backup. Cleanup removes known output names and uses non-recursive directory removal. The remaining diff documents the correction and recovery procedure. [Compiler](../../../tooling/tokens/compile.mjs) · [Publication tests](../../../tooling/tokens/tests/generated.test.mjs) · [Build and check](../../architecture/token-repository-structure.md#build-and-check)

The diff leaves the canonical inputs, generated artifacts, independent resolver, dependency locks and browser and custom-media harnesses unchanged. The relevant inputs, generated files, resolver and harnesses also match Audit 016's reviewed tree at `848ffb7`. The full npm run included its fast tooling tests. The browser and custom-media suites were carried forward from Audit 016. [Audit 016 results](016-phase-2-independent-review.md#reproduced-validation-and-controls)

## Independent reproduction of Audit 016

I ran the same two standalone controls against both revisions, separately from the checked-in regression tests. The junction target was inside each revision's disposable checkout.

| Audit 016 control | Base `e45e0bf` | Corrected `88b1d7b` |
| --- | --- | --- |
| Plant marker files under the former PID-based backup and staging names before publishing a previously absent output | Publication succeeded and removed both markers. | Publication succeeded, preserved both markers and reported the siblings it left in place. |
| Use the CLI to publish through an NTFS junction into a fresh subdirectory of `tooling/tokens/` | The CLI exited 0 and wrote all three artifacts under the protected tree. | The CLI exited 1 with `refusing to write into tooling/tokens`. The target directory was absent and the tooling directory listing matched its pre-run state. |

## Scratch allocation and preservation

I observed two distinct, empty sibling allocations when replacing an output and verified that all three staged writes used `wx`. The successful swap removed its scratch directories and preserved two planted scratch-name siblings and an unrelated sibling, including their nested marker bytes and file times. A staged-write fault under a new nested parent removed the empty parents it created and preserved the existing parent and marker. An injected stage containing unexpected nested data survived cleanup, and the error identified the retained path. [Publication helper](../../../tooling/tokens/compile.mjs#L196)

## Resolved paths and junctions

The guard refused nested destinations reached through aliases into each protected tree, including a two-hop junction to `tooling/tokens/` with multiple nonexistent path components. It refused a dangling junction, an output that was itself a junction and an aliased canonical destination without verified canonical inputs. An ordinary scratch destination beneath an aliased parent published successfully. I also redirected a scratch parent junction during the build, after successful provenance verification. The second guard rejected the new protected target before publication. [Output guard](../../../tooling/tokens/compile.mjs#L149)

## Failure recovery and retained backups

The regression suite injected faults during parent creation, stage allocation, a staged write, backup allocation, moving the previous directory aside and moving the stage into place. In those controls the previous output retained its bytes and file times. In a separate double-rename failure, the attempted publication and restore both failed after the previous directory had moved aside. The error identified its exact backup location. A later successful publication reported that backup and left it byte- and time-identical. Cleanup faults after a successful swap leave the new output in place. [Publication and fault tests](../../../tooling/tokens/tests/generated.test.mjs)

One non-blocking diagnostic edge remains. I injected an error in the final parent-directory scan for earlier leftovers. The helper propagated the error after the new output was already in place and the current backup had been cleaned up. A failure from that scan therefore indicates failed leftover reporting, and the published output can still be valid. [Post-swap reporting](../../../tooling/tokens/compile.mjs#L226)

## Single writer and interruption recovery

I terminated the publishing child process immediately after the first rename. The public path was absent, the stage held the complete replacement, and the backup held the previous files with their original bytes and file times. Renaming the backup's inner directory back to the public path restored all three. A rebuild can also recreate the public output, with earlier scratch directories left for manual cleanup.

This procedure is adequate for the documented single-writer workflow. A developer or CI job must serialize publication to each physical destination, even when it can be addressed through different aliases. Readers can encounter the gap between the renames, and the second guard still leaves a window for later filesystem changes. The test establishes recovery from process termination on the tested filesystem. The compiler does not explicitly flush staged contents or directory metadata, so Audit 017's interruption guidance cannot establish durability through power loss. Concurrent writing and power-loss durability are outside the verified contract. [Build and recovery procedure](../../architecture/token-repository-structure.md#build-and-check)

## Reproduced validation

### Publication regressions and full npm suite

`node --test tooling/tokens/tests/generated.test.mjs` passed **21/21**. `npm test --prefix tooling/tokens` passed **111/111**, with zero failures and zero skips.

### Provenance

`python -I tooling/tokens/verify-provenance.py` passed **20/20**, including the Git-index comparison. With `--legacy` pointing to the read-only legacy checkout, it passed **22/22**. All 17 canonical inputs matched the pinned legacy Git objects byte for byte, and the regenerated provenance record matched the committed record.

### Freshness

`npm run check --prefix tooling/tokens` passed. A fresh in-memory build emitted 205 properties in 19 blocks from 15 Style Dictionary runs and matched `src/tokens/` byte for byte.

### Independent verification

`npm run verify --prefix tooling/tokens` passed **313,733/313,733**. The previously documented absent token paths were still reported.

### Unchanged-build behavior

Two fresh CLI publications into independent temporary directories matched each other and the tracked artifacts. A repeat on the first directory reported `already up to date, not rewritten` and preserved all file times. `npm run build --prefix tooling/tokens` in the corrected temporary checkout took the same no-op path, with all three files and their modification times preserved and no scratch siblings created.

### Generated artifact hashes

I compared the working files with the Git blobs at `848ffb7`, `e45e0bf` and `88b1d7b`, and with both fresh publications. Each artifact was byte-identical across those copies and matched the reviewed SHA-256.

| Artifact | SHA-256 |
| --- | --- |
| `tokens.css` | `29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a` |
| `media.css` | `c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495` |
| `properties.json` | `1f2928fa11275ae3728575b7e4f77dd0802ff0806079f535bc884c64b1724ccb` |
