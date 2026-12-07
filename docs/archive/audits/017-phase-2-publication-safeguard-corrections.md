# Audit 017 — Phase 2 publication safeguard corrections

- **Date** December 3, 2026
- **Beta base revision** `e45e0bf3454b96ca636d7f9d265b59179549c223` (`master`, equal to `origin/master` after `git fetch`)
- **Mandate** The Creative Director authorized the corrections for the blocking publication finding in [Audit 016](016-phase-2-independent-review.md).
- **Toolchain** Node `24.13.0`, Python `3.13.8`, Windows 11. No dependency changed.
- **Scope** `publish()` and the output guard in [`tooling/tokens/compile.mjs`](../../../tooling/tokens/compile.mjs), and their tests in [`tooling/tokens/tests/generated.test.mjs`](../../../tooling/tokens/tests/generated.test.mjs). Token values, the compilation stages and transformations, the inputs, the generated artifacts, dependencies, the architecture, CI, alias validation and the browser suites are unchanged.
- **Status** Implementation-complete. It awaits targeted independent Codex verification. Phase 2 is not accepted.

**Verdict.** Both Audit 016 reproductions now fail safely. Before the correction, the new regression tests reproduced both defects: 8 of the 21 publication tests failed, and the CLI exited 0 after writing `tooling/tokens/fresh/` through a junction. That test output was removed. After the correction, all 21 pass and the full suite passes 111/111. The artifact hashes are unchanged, and an identical build still rewrites nothing.

## Corrections

| Audit 016 requirement | Correction |
| --- | --- |
| Exclusively allocated scratch paths | The staging directory `<out>.partial-XXXXXX` and the backup directory `<out>.previous-XXXXXX` are allocated next to `<out>` with `mkdtemp`, which never reuses an existing name. Staged files are created with the `wx` flag. The previous output moves into the backup directory as `<out>.previous-XXXXXX/<name>`, so the rename never targets an existing path. The PID-based names are gone. |
| Preserve pre-existing and retained directories | Publication no longer removes anything before it writes. A sibling with any staging or backup name, including a backup kept by an earlier failed restore, is never written, renamed or removed. A successful publication names them in its warning (`left untouched: …`). |
| Clean up only what this operation created | Clean-up covers only the directories this call allocated and the parent directories it created. It deletes the three output file names, then removes each directory non-recursively, so a directory holding anything else stays and is reported. Parent directories are recorded before creation, stopping at the first one that already exists. |
| Resolved-path safeguards | The guard compares resolved locations: the deepest existing ancestor is resolved with `realpathSync.native`, which follows symbolic links and Windows junctions, and the components still to be created are appended. A dangling link on the path is refused. An output that is itself a link or junction, or that is not a directory, is refused. `compile()` runs the guard again just before publication. |
| Preserve the last valid artifacts on failure | A failure before the swap leaves the previous output untouched. A failure during the swap renames it back. If that rename also fails, the error names the retained location, and later publications leave that location intact. |
| Single writer and interruption recovery | Documented at `publish()` and in the [repository structure](../../architecture/token-repository-structure.md#build-and-check). |

### Single writer and interruption recovery

Nothing locks the output. Exactly one process at a time may publish a given output directory, such as one developer or one CI job. If the process is interrupted, `<out>` holds either the previous or the new output, except between the two renames of the swap. In that interval, `<out>` is absent and the previous output is intact in `<out>.previous-XXXXXX/<name>`. To recover, rename that directory back to `<out>` or rebuild. Remove leftover `.partial-` and `.previous-` directories by hand once they are no longer needed. The compiler never removes them.

## Regression tests

All 21 tests in `generated.test.mjs` pass: 14 existing tests, some updated, and 7 new ones. A test with **R** in the table reproduces an Audit 016 blocker.

| Test | Coverage |
| --- | --- |
| **R1** Pre-existing backup- and staging-named siblings | Four siblings survive byte for byte through publication with no previous output (the audit case), through replacement, and through a failure at each of the six fault points. The siblings are the exact former PID names `<out>.previous-<pid>` and `<out>.partial-<pid>`, a retained backup and an unrelated directory. |
| **R2** CLI through a junction into `tooling/tokens/` | `--out <junction>/fresh` exits 1 with `refusing to write into tooling/tokens`. `tooling/tokens/` is unchanged and `fresh/` is not created. |
| Protected trees through aliases | Eight cases: `tooling/tokens/` and `tokens/` themselves and directories below them, below `src/tokens/`, `src/tokens/` from other inputs through an aliased parent, an output that is itself a junction, and a dangling junction on the path. Each is refused before any build, and the three protected trees are unchanged. |
| Allowed alias and no-op | An ordinary scratch output under an aliased parent is published once. An identical second build returns `unchanged` and keeps the file times. |
| Fault injection | Six fault points (creating the parent, allocating the staging directory, writing a staged file, allocating the backup, moving aside, moving into place) leave the previous output byte- and time-identical, with no leftovers. |
| Failed restore and recovery | The previous output is kept intact in the reported backup location. The next publication leaves it byte for byte and reports it. The documented manual recovery restores the original bytes. |
| Created parents only | A failed publication into a new nested path removes the parents it created and leaves an existing parent and its contents. |
| Clean-up warning | A failure to remove the backup after a successful swap is a warning, and the new output is in place. |

Test clean-up removes each link on its own, before the recursive removal of the scratch directories.

## Validation

| Check | Result |
| --- | --- |
| `npm test --prefix tooling/tokens` | **111/111**: the 104 earlier tests and 7 new ones |
| `npm run check --prefix tooling/tokens` | `src/tokens/` matches a fresh build |
| `npm run verify --prefix tooling/tokens` | 313,733/313,733 independent checks |
| `python -I tooling/tokens/verify-provenance.py` | 20/20, including the Git index check |
| `npm run build --prefix tooling/tokens` | `already up to date, not rewritten`, with file times unchanged |
| `tokens.css` | `29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a`, unchanged |
| `media.css` | `c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495`, unchanged |
| `properties.json` | `1f2928fa11275ae3728575b7e4f77dd0802ff0806079f535bc884c64b1724ccb`, unchanged |

The browser regression and custom-media suites were not rerun. The generated CSS and their harnesses are unchanged.

## Remaining limitations

- **The swap gap remains.** Neither Windows nor Node offers an atomic exchange of two directories. For the moment between the two renames, the public path is absent. This is now documented with its recovery path, and the previous output is never lost.
- **Single writer by assumption.** There is no lock. Concurrent publishers to the same output cannot delete each other's or earlier directories, but their outcome is not defined.
- **Time-of-check window.** The guard runs before the build and again just before publication. A link created between that second check and the renames is outside this model, which assumes a single writer.
- **Platforms.** The alias tests ran on Windows with NTFS junctions. On other platforms, `symlinkSync(…, "junction")` creates a directory symbolic link and exercises the same code path, but those platforms were not run here.
- **Leftovers accumulate.** Directories retained after an interruption or a failed restore are reported, never removed automatically.
