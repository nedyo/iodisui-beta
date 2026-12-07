# Audit 012 — Phase 2C canonical generated artifacts

- **Date** December 3, 2026
- **Beta base revision** `57f172dd9620dba59ced1e36bab484366817cf44` (`master`, equal to `origin/master` after `git fetch`)
- **Inputs** The 17 canonical DTCG files in `tokens/`, unchanged since Phase 2A. Generation reads only these files and never reads the legacy repository, Figma or a network resource.
- **Dependency** `style-dictionary` `5.8.0`, unchanged. The lockfile SHA-256 is still `88f6e00c96ed80bd01fc2748a1e603be3098b28e2a9ad9cd954b451336abfd18`.
- **Scope** Checkpoint 2C of the [Phase 2 brief](../tasks/004-phase-2-token-foundations.md#checkpoints). The canonical inputs, Style Dictionary version, experiments, audits 000 to 011, legacy repository and Figma are unchanged. No alias restriction was approved, and no resolver or browser validation was started.
- **Review status** Phase 2B was accepted by the Creative Director as an implementation checkpoint. Phase 2C awaits independent review. Production adoption of the compiler and its dependency remains unresolved.

**Verdict.** The existing compiler now publishes `tokens.css`, `media.css` and `properties.json` to `src/tokens/`, and only from the provenance-verified canonical inputs. The tracked artifacts are byte-identical to the Audit 011 output: the hashes match and there are 205 properties, so no difference needs approval. A non-destructive freshness check compares a build in memory with the tracked bytes. Publication no longer removes the previous output before the new one is in place. A failed compilation or publication leaves the previous output, or restores it. The bytes are stable under every Git line-ending configuration tested. All 57 tests pass, including the 43 existing ones.

## What changed

| File | Change |
| --- | --- |
| `tooling/tokens/compile.mjs` | `build()` formats all three files in memory. `compile()` adds the output guard and publication, and `check()` adds the freshness comparison. New `publish()` and `differences()` functions, and the `--canonical` and `--check` CLI modes. Dense code grew from 213 to 264 lines (51). |
| `tooling/tokens/package.json` | `build` (`compile.mjs --canonical`) and `check` (`compile.mjs --check`) scripts. No dependency change. |
| `tooling/tokens/tests/generated.test.mjs` | New. 14 tests for the tracked artifacts, freshness, compilation failure and publication faults (133 dense lines). |
| `tooling/tokens/tests/contracts.test.mjs` | The temporary Phase 2B guard test now checks the authorized destination and its safeguards. |
| `src/tokens/` | The three generated artifacts, tracked |
| `.gitattributes` | New: `/src/tokens/** -text` |
| `.gitignore` | Ignores the publication staging and swap directories (`/src/tokens.partial-*/`, `/src/tokens.previous-*/`) |
| `docs/architecture/token-repository-structure.md` | The build workflow, toolchain and how to consume the output |

Reused unchanged: provenance verification, input validation, the Style Dictionary hooks and runs, owner assignment, the compilation checks and the output format, including the header line.

## Commands

| Command | Effect |
| --- | --- |
| `npm run build --prefix tooling/tokens` | Builds `src/tokens/` from `tokens/`. If the output is already identical, nothing is rewritten. |
| `npm run check --prefix tooling/tokens` | Builds in memory and compares bytes with `src/tokens/`. Never writes. Exits 1 and names each missing, differing or unexpected file. |
| `node tooling/tokens/compile.mjs --out <dir>` | Builds into another directory, as in Phase 2B |

Both modes print the SHA-256 of each artifact. The check takes about 1 s, including the provenance step.

## Publication: the remove-before-rename risk

Phase 2B wrote to a staging directory, removed the output directory and then renamed the staging directory. A failed rename after the removal would have left no output. `publish()` now proceeds in these steps:

1. Write the three files to the sibling directory `src/tokens.partial-<pid>`.
2. Rename `src/tokens` to `src/tokens.previous-<pid>`.
3. Rename the staging directory to `src/tokens`.
4. Remove the previous directory.

| Failure | Result |
| --- | --- |
| Compilation (any stage before publication) | Nothing is written. |
| Creating the staging directory or writing a file to it | The previous output is untouched and the staging directory is removed. |
| Step 2 | The previous output is untouched. |
| Step 3 | The previous directory is renamed back. |
| Step 3 and the restore | Reported as an error that names the directory holding the previous output |
| Step 4 | The new output is in place, and a warning names the leftover directory. |

Each case has a test that injects the fault through `publish()`'s `fs` argument. As a mutation control, reinstating the Phase 2B removal before the rename made 4 of these tests fail. The original code was then restored.

## Freshness check

`check()` runs the full pipeline: provenance, validation, Style Dictionary and compilation checks. It compares the bytes of each artifact with the build in memory and reports:

- a missing artifact (`<file> is missing`);
- a modified or stale artifact (`<file> differs from a fresh build (modified or stale)`), including a change of line endings;
- an unexpected file (`<file> is not a generated artifact`).

Bytes alone cannot tell a hand edit from an artifact left behind by an input change, so both are reported as "differs". Tests cover each case. The stale case uses a scratch input set with `primitive.duration.280` changed to 300 ms, and it reports exactly `tokens.css`. Every check run leaves its directory byte-identical with unchanged modification times. Running `--check` does not create `src/tokens/` when it is absent.

## Line endings

This workspace uses `core.autocrlf=true`. Without an attribute, Git would check the LF-only artifacts out as CRLF and the check would fail on Windows. The root `.gitattributes` sets `-text` on `src/tokens/**`, so no conversion happens on add or checkout. This is the same mechanism as `tokens/.gitattributes` in Phase 2A. The compiler always writes LF, and a test asserts that no tracked artifact contains CR.

A temporary commit object on a scratch ref was cloned into fresh directories outside the workspace. The ref was deleted afterwards, and `master` was not moved:

| Clone configuration | Checkout hashes | `npm ci`, `check` | `npm test` | Rebuild from an empty `src/tokens/` |
| --- | --- | --- | --- | --- |
| `core.autocrlf=true` | Audit 011 | pass | 57/57 | Audit 011 hashes, clean `git status` |
| `core.autocrlf=input` | Audit 011 | pass | 57/57 | Audit 011 hashes, clean `git status` |
| `core.autocrlf=false`, `core.eol=crlf` | Audit 011 | pass | 57/57 | Audit 011 hashes, clean `git status` |
| Control: `* text eol=crlf` in `.git/info/attributes` | All three differ | exit 1 at provenance (CRLF inputs) | — | Refused at provenance. The CRLF artifacts are left as they were. |
| Control: `media.css` converted to CRLF after checkout | — | exit 1, `media.css differs` | — | — |

The clones had no legacy repository and no Figma access. `npm ci` restored the dependency from the lockfile.

## Output safeguards

The compiler refuses:

- `src/tokens/` without the provenance step, or with any inputs other than the canonical `tokens/` directory;
- any directory below `src/tokens/`;
- `tokens/` and `tooling/tokens/` and anything inside them;
- any directory that holds files other than a previous build's three outputs.

On Windows and macOS, paths are compared case-insensitively, so a case variant of `src/tokens` is guarded too. A test covers each refusal. The 34 negative controls from Audit 011 still fail before any output.

## Results

On Windows with Node `24.13.0`, npm `11.6.2` and Python `3.13.8`:

- **Provenance** The offline verification passed 20/20.
- **Build** 205 properties: 97 colour, 65 base, 19 density, 3 viewport and 21 surface. They come from 15 Style Dictionary runs and form 19 blocks. Repeated builds were byte-identical, and the second build reported "already up to date, not rewritten".
- **Artifact hashes** (SHA-256), identical to Audit 011:
  - `tokens.css` `29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a` (36,537 bytes)
  - `media.css` `c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495` (349 bytes)
  - `properties.json` `1f2928fa11275ae3728575b7e4f77dd0802ff0806079f535bc884c64b1724ccb` (8,668 bytes)
- **Tests** 57/57 in `npm test --prefix tooling/tokens`: 34 negative controls, 9 contract checks (including the updated guard test) and 14 Phase 2C tests. The Phase 2C tests assert these hashes, so a change to the generated output fails until it is approved and the expected hashes are updated.
- **npm audit** The same four moderate findings as Audits 010 and 011. No dependency changed.

## Limits and open items

- **Not atomic as a whole.** Between the two renames there is a brief moment when `src/tokens/` does not exist. Concurrent builds into the same directory are not locked against each other. Both are acceptable for a developer and CI tool and are recorded for review.
- **No CI workflow.** The check is ready for CI: it is non-destructive, exits 1 with named files and needs no network after `npm ci`. Adding a workflow, which needs Node, npm and Python on the runner, is proposed and not done.
- **Path guard.** The guard compares resolved paths. It does not resolve symbolic links or junctions.
- **Consumption semantics.** The consumption notes in the [structure document](../../architecture/token-repository-structure.md#consuming-the-artifacts) describe the selectors as compiled. Browser validation of the full output and `@custom-media` consumption remain checkpoint 2D work.
- **Carried forward unchanged.** The missing ADR-0031 Spinner tokens, the ADR-0038 foreground-pair check, the proposed stricter-than-ADR alias rules, the npm findings, the [Audit 010 remaining validation](010-token-compiler-independent-review.md#remaining-validation) and the deferred Phase 0C obligations. The workflow for changing canonical inputs is still unresolved.

## Reproduce

From the workspace root:

```powershell
npm ci --prefix tooling/tokens
```

```powershell
npm run check --prefix tooling/tokens
```

```powershell
npm test --prefix tooling/tokens
```

```powershell
npm run build --prefix tooling/tokens
```

```powershell
git status --porcelain src/tokens
```
