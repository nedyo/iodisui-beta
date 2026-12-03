# Audit 019 — Task 006 minimal token validation CI

- **Date** December 3, 2026
- **Owner** Claude Code. Implementation evidence for independent Codex review; not a review.
- **Mandate** Task 006, authorized by the Creative Director, following [Audit 016](016-phase-2-independent-review.md#recommendations-on-proposed-conventions) convention 2C. Brief: [project state](../PROJECT_STATE.md#active-task).
- **Base** `9e0a2643bc7d111737aca6e2d9fba8ab8536df12`. **Workflow commit** `e984e46bca8102686d5637b6ecf45774a87cd55b`.

## Workflow

[`.github/workflows/token-validation.yml`](../../.github/workflows/token-validation.yml) runs one job on the GitHub-hosted `windows-2025` runner with `contents: read` permissions and a 20-minute timeout. It runs `npm ci`, `npm run check`, `npm run verify` and `npm test` in `tooling/tokens/`, then fails if the working tree has any change or untracked file. The scripts, tests, inputs, artifacts and dependency locks are unchanged.

| Element | Choice |
|---|---|
| Checkout | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1), Git checkout with an index, `persist-credentials: false` |
| Node | `actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1` (v7.1.0), Node `24.13.0`. v7.2.0 was one day old and was not adopted |
| Python | `actions/setup-python@6d4fd22b20465ccc0f7354476588e8df7c9ca0e0` (v7.1.0), Python `3.13.8` |
| Triggers | Push to `master` and pull requests touching `tokens/**`, `src/tokens/**`, `tooling/tokens/**`, `.gitattributes` or the workflow; manual `workflow_dispatch` |
| Concurrency | One run per ref; a newer run cancels an older one |

The SHAs were resolved from the official repositories' release tags and confirmed as commits with the GitHub API. Node and Python match the Phase 2 review environment ([Audit 018](018-phase-2-publication-corrective-verification.md)). npm, Python and Git ship with the runner image `windows-2025-vs2026` `20261123.321.1`.

## Results

| Run | Commit | Event | Result | Job duration |
|---|---|---|---|---|
| [47069562510](https://github.com/nedyo/iodisui-beta/actions/runs/47069562510) | `e984e46` on `master` | push | **success** | 2 min 49 s |
| [47070166056](https://github.com/nedyo/iodisui-beta/actions/runs/47070166056) | `6763f0e` stale control | `workflow_dispatch` | **failure, as expected** | 1 min 18 s |

**Toolchain recorded by the run.** Node v24.13.0, npm 11.6.2, Python 3.13.8, Git 2.56.1.windows.1.

**Committed revision.** `npm ci` restored the lock in 7 s. Freshness passed: 205 properties, 19 blocks, 15 Style Dictionary runs, and `src/tokens/` matched a fresh build (2 s). The independent resolver passed **313,733/313,733** with offline provenance 1/1 (3 s). `npm test` passed **111/111** (1 min 33 s), including the provenance negative controls and the fast browser tooling test that requires the 20 Git-index provenance checks, which confirms the indexed checkout. Python setup took 42 s, the largest fixed cost. The working-tree check found no change.

**Stale-artifact control.** A temporary branch `ci/task-006-stale-control` changed one byte in `src/tokens/tokens.css` (`--io-color-bg-default` `#ffffff` to `#fffffe`). The push to that branch did not start a run, because push triggers are limited to `master`. A manual dispatch ran the workflow on it. `npm run check` reported `tokens.css differs from a fresh build (modified or stale)` and exited 1, the verification and test steps were skipped, and the working-tree check still passed. The branch was then deleted from `origin` and locally. `master` and its canonical files were never changed. A locally prepared clean clone of `9e0a264`, installing only `tooling/tokens/`, had passed the same four commands before the workflow was committed.

**Documentation-only changes.** The evidence commit `514e590`, which changed only `docs/`, was pushed to `master` and started no workflow run (checked 30 s after the push and again with `gh run list --commit`). This follow-up commit is documentation-only as well.

## Limits

- The browser and custom-media suites, and their provisioning, remain outside this workflow.
- No branch protection requires the check. A failed run blocks nothing by itself.
- The provenance comparison with the legacy repository (`verify-provenance.py --legacy`) is not run; CI verifies the committed record and the Git index only.
- `npm ci` reports the four known moderate advisories ([Audit 016](016-phase-2-independent-review.md#locked-dependencies-and-npm-findings)); CI does not gate on `npm audit`.
- Runner image updates can change Git and npm patch levels; Node and Python are pinned exactly.
