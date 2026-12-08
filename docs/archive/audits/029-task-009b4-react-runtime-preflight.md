# Audit 029 — Task 009B.4 Chunk 2 React runtime preflight

**Status** Completed and accepted at `53f7d72` ([§8](#8-independent-review-and-acceptance)); independent review PASS WITH FINDINGS at `53f7d72`, mutation attribution claims qualified · **Date** December 4, 2026 · **Owner** Claude Code · **Task** [009B.4 Chunk 2](../tasks/009b-technical-preflight.md#chunk-2--react-runtime-preflight-accepted) · **Base** `794ae7848d6af7814d09a2092b8f15b6b864d20e` (authorization recorded at `53d4676`) · **Experiment** [`experiments/003-button-preflight/`](../../../experiments/003-button-preflight/README.md)

## 1. Scope

Audit 024 §9 item 3: React commits and mutation logging under the emulated clock for L2, including the "pending React work flushed" step of L2b and L2c. Production React build and a minimal native React fixture only. No candidate engine, adapter or behavior probe (Chunk 3), no Audit 024 criterion run, no native probe repeated.

## 2. Dependencies

Installed in `experiments/003-button-preflight/runtime/`, a private package with the five approved exact pins and a committed lockfile, by `npm install --ignore-scripts`, then reproduced by `npm ci --ignore-scripts`.

| Item | Result |
|---|---|
| Direct pins | `react` 19.3.1, `react-dom` 19.3.1, `react-aria-components` 1.23.0, `@base-ui/react` 1.9.0, `esbuild` 0.28.2 (dev) |
| Resolved tree | 26 packages installed: 5 direct, 21 transitive. The lockfile has 51 entries; the other 25 are optional esbuild binaries for other platforms, not installed |
| Transitive (21) | `scheduler` 0.28.0, `react-aria` 3.54.0, `react-stately` 3.52.0, `@react-types/shared` 3.37.1, `@internationalized/date` 3.12.4, `@internationalized/number` 3.6.10, `@internationalized/string` 3.2.10, `@swc/helpers` 0.5.24, `client-only` 0.0.1, `use-sync-external-store` 1.7.0, `aria-hidden` 1.2.6, `clsx` 2.1.1, `@base-ui/utils` 0.5.0, `@babel/runtime` 8.1.5 (above the patched 7.26.10 of GHSA-968p-4wvh-cqc8), `@floating-ui/core` 1.8.0, `@floating-ui/dom` 1.8.0, `@floating-ui/react-dom` 2.1.9, `@floating-ui/utils` 0.2.12, `reselect` 5.3.0, `tslib` 2.9.1, `@esbuild/win32-x64` 0.28.2 |
| Licences | MIT, except Apache-2.0 (`react-aria-components`, `react-aria`, `react-stately`, `@react-types/shared`, `@internationalized/*`, `@swc/helpers`) and 0BSD (`tslib`). No copyleft licence |
| Advisories | `npm audit`: 0 at every severity. `npm audit signatures`: 26 verified registry signatures, 15 verified attestations |
| Lifecycle scripts | Only `esbuild` declares one (`postinstall`, which validates the platform binary). Not run; esbuild 0.28.2 builds without it through `@esbuild/win32-x64`. `aria-hidden`'s `prepare` does not run for registry installs. **No exception needed** |

## 3. Method

- **Build.** `runtime/build.mjs` bundles `runtime/src/native-fixture.jsx` with esbuild 0.28.2: one IIFE, `process.env.NODE_ENV="production"`, automatic JSX, no minification. The probe builds first and asserts the installed versions, that every React, ReactDOM and scheduler input is a `.production.` module, that no candidate package is bundled, and that a second build is byte-identical. `runtime/dist/` is generated and ignored.
- **Fixture.** A native `<button id="sp1">` with SP1's attributes in form `F`, and a status sibling, `role="status"`, rendered when `loadingLabel` is given. It mounts empty and, from a passive effect, sets its text 100 ms later through a state update. A measuring device, not the L2 contract, a component or an adapter. Variants for the negative controls: `?delay=99`, `?delay=101`, and `?outside=1`, which writes the text into the DOM directly.
- **Commit log.** Each fixture component has a layout effect with no dependency list. React runs every layout effect of a commit after its whole mutation phase, so the first mark of a commit takes exactly that commit's mutations with `MutationObserver.takeRecords()`, at the commit's emulated time. Records that still reach the observer callback were made outside any commit (the outside log). The split is by delivery, not by origin: a mutation made outside React earlier in the same task as a commit, whose record has not yet reached the callback, is taken by that commit's first mark and attributed to the commit (§6). An inserted element is described with its descendants, because the region is first inserted inside the form.
- **Pending work.** Every scheduled update (root render or state update) has a sequence number and is pending until a commit mark of its component reports it; passive effects are pending while layout marks outnumber passive marks. Each update also records whether it was committed within its own task and within that task's microtasks.
- **Flush.** The clock is installed before load and paused (as in 009B.2). Playwright's clock replaces `setTimeout`, `requestAnimationFrame`, `performance.now` and `Date.now` but not `MessageChannel`, which React 19's production scheduler uses for its work. So `runFor()` fires timers but does not commit what they schedule. Before every checkpoint, MessageChannel round trips run on real time, with the clock still paused, until no update is uncommitted, no passive effect is outstanding, no commit is open and the commit count is unchanged over two further round trips. The emulated `Date.now()` and `performance.now()` must be unchanged across the flush. A flush that cannot be verified within 50 round trips makes the run invalid.
- **Scenarios.** L2b shape: mounted loading at emulated 0; 300 ms of real time with the clock paused; `runFor(99)`, `runFor(1)`, `runFor(50)`, each followed by a flush and a checkpoint. L2c shape: mounted without `loading` or `loadingLabel`; at 40 ms one update passes both, so the region mounts at 40; then 99, 1 and 50 ms, with a handle to the button taken before the update. Each twice in fresh contexts. The three negative variants run the L2b shape once each. A context without the clock loads the same bundle.
- **Classifier.** `classifyReactL2()` in `scripts/lib/classify.mjs`: a run is valid only with every flush verified, the clock unchanged by flushing, a commit that inserts the region, checkpoints at exactly its time + 0, 99 and 100 ms, and no merged commits. A valid run passes only if the region is inserted with `role="status"` and empty, is empty at +99 with no text commit up to then, holds "Saving" at +100 through exactly one text commit at exactly +100, no mutation occurs outside a commit, and (L2c) the button keeps its node and is never removed or reinserted.

## 4. Results

Readiness passed with no departure (Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0, WebKit 27.2, Playwright 1.65.1).

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| `react-commits` | PASS 36/36 | PASS 36/36 | PASS 36/36 | PASS 36/36 |

The canonical L2b and L2c logs are identical on all four routes. Three complete runs gave identical assertions, results and logs. Self-test: 313/313 (27 new).

**Commit logs** (identical on every route and run):

| Shape | Commits [emulated ms, components] | Checkpoints [label, `Date.now`, `performance.now`, region] |
|---|---|---|
| L2b | [0, StatusRegion + App: form, button and empty region inserted]; [100, StatusRegion: text "Saving" added] | origin 0 ""; paused-real-wait 0 ""; +99 99 ""; +100 100 "Saving"; +150 150 "Saving" |
| L2c | [0, App: form and button]; [40, StatusRegion + App: `data-loading` on the button, region inserted empty]; [140, StatusRegion: text] | mount 0 null; 40 40 null; origin 40 ""; +99 139 ""; +100 140 "Saving"; +150 190 "Saving" |

**Assertions** per route: runtime pins, production-only inputs, no candidate module, reproducible build; React and ReactDOM 19.3.1 in the page; the clock's replaced and native timing functions; pending detected in the scheduling task (three updates); the timer's update not committed within its task or microtasks and committed by the next commit at the same emulated time (L2b, L2c); every flush verified with the time unchanged; L2b and L2c classified passing, twice each, with exact checkpoint times and nothing after +100; the paused-clock control; both commit logs; the L2c mount commit touching the button by attribute only; three negative controls failing through exactly their checks; reproducibility; and, without the clock, native timing functions, React on real time and `requestAnimationFrame` on real time.

| Negative control | Classified |
|---|---|
| `?delay=99` | valid, failing: `empty-99`, `saving-100` |
| `?delay=101` | valid, failing: `saving-100` |
| `?outside=1` | valid, failing: `saving-100`, `no-outside` |
| Paused clock, 300 ms real time | no commit, region empty, time 0 |

**Observations** (real-time, not asserted, excluded from the canonical log): right after `runFor(1)` reaches 100 ms, the text commit had already landed on every route before Playwright's next evaluation, but its passive effects were still outstanding in 13 of 16 reads (11 of 12 on Chromium and WebKit, 2 of 4 on Firefox). On WebKit the mount commits landed during the flush. Flushes took 3–4 round trips. In the final run without the clock, the text commit came 102–107 ms after the region's commit on Chromium and Firefox and 167 ms on WebKit, with 19–20 `requestAnimationFrame` callbacks in 300 ms.

## 5. Findings

1. **React commits can be logged deterministically under the emulated clock** on all four routes with the production build: in the exercised fixture every mutation is attributed to a commit and its emulated time, and an outside write in a task of its own, the `?outside=1` control, is detected. The attribution is not proof of origin: an outside mutation earlier in the same task as a commit would be attributed to that commit (§6).
2. **Pending React work is not flushed by the clock.** React 19's scheduler work runs in `MessageChannel` tasks, which Playwright's clock leaves native. A timer's update is still uncommitted when the timer's task and its microtasks end (asserted). Whether the commit lands before Playwright's next evaluation is a real-time race, and passive effects usually lag. L2b and L2c therefore need the verified flush: it completes the work on real time while the emulated time stays fixed.
3. **The 99 ms and 100 ms checkpoints are exact.** After a verified flush, the region is empty at 99 ms and holds "Saving" at the first observation at exactly 100 ms, without a further advance, for both the L2b and L2c shapes. A 1 ms early or late timer is detected.
4. **Real render clock isolation holds with React loaded.** Without the clock, every timing function is native and React and `requestAnimationFrame` run on real time; with it, `requestAnimationFrame` is replaced, so T4 keeps its own context (009B.3).
5. **Measurement origin.** Because the clock is paused, the region's passive effect, and so its timer, starts at the same emulated time as its mount commit. In a real application a passive effect can run later than its commit; the fixture measures from the commit, as L2b and L2c require, but cannot show that delay.

## 6. Limitations

- **Scope.** Native React fixture only: React Aria and Base UI are installed but not bundled or exercised. No Audit 024 criterion was run; the fixture's region is not the L2 contract (no L2a, L2d–L2g, no inventory of announcement sources).
- **Commit marks** observe commits in which a fixture component rendered. Two commits in one task would be flagged as merged, which makes a run invalid; none occurred. A commit by a component without a mark (a candidate's internal component, Chunk 3) would be visible only through its mutations, in the outside log, so Chunk 3 must mark the adapter boundary or treat such mutations explicitly.
- **Mutation attribution.** A commit's first mark takes every record still queued for the observer, whatever made it. A mutation made outside React earlier in the same task as a subsequent React commit, before the observer's callback runs, would be attributed to that commit and would not appear in the outside log. The fixture makes no such write, so its logs are unaffected, but "every mutation is attributed to a commit" holds only for mutations delivered this way, and the outside log detects an outside write only when its record reaches the callback before the next commit. The isolated outside-write negative control (`?outside=1`, which writes in the timer's task with no commit in that task) remains valid. Chunk 3 must not read the commit log as proof that a mutation came from React.
- **Flush** relies on `MessageChannel` staying native and on React's scheduler using it (asserted for the native check, not for every React code path). Suspense, transitions and `useDeferredValue` were not exercised.
- **Production build.** `act()` and React's `<Profiler>` are unavailable in it; the logging does not use them. Development-build behavior was not measured.
- **N1 (unchanged).** Accessible names are still sampled per round trip, not per frame: with commits flushed under the paused clock, the DOM is quiescent at each checkpoint, so names can be read at commit boundaries, but not inside a commit or between frames. Firefox and WebKit expose no browser accessibility tree through Playwright; CDP reads Chromium's internal tree, not platform accessibility API exposure; nothing shows assistive-technology delivery. No name was sampled in this chunk.
- **Environment.** Headless Windows; Playwright WebKit is not Safari. `run-probes.mjs` is unchanged and does not include the new probe, because it would require the runtime install and would repeat the native probes; the probe runs on its own.

## 7. Validation

```powershell
npm ci --ignore-scripts --prefix experiments/003-button-preflight/runtime
```

```powershell
node experiments/003-button-preflight/scripts/environment-check.mjs
```

```powershell
node experiments/003-button-preflight/scripts/probe-react-commits.mjs
```

```powershell
node experiments/003-button-preflight/scripts/selftest.mjs
```

All exit 0. The readiness record and the native probe evidence are unchanged. Nothing under `tooling/`, `tokens/`, `src/` or `.github/` changed.

## 8. Independent review and acceptance

An independent Codex review of Chunk 2 at `53f7d72` returned **PASS WITH FINDINGS**. It found no material false-pass risk in the exercised fixture. Its finding for correction concerns the mutation attribution claims: an outside mutation made earlier in the same task as a subsequent React commit could be attributed to that commit, because the commit's first mark takes every queued record with `takeRecords()`. The isolated outside-write negative control remains valid.

**Corrections.** §3 (commit log), §5 finding 1 and §6 (new *Mutation attribution* limitation) now qualify the claims: attribution is by delivery to the observer, not by origin, and an outside write is detected only when its record reaches the observer callback before the next commit.

On December 4, 2026 the Creative Director accepted Chunk 2 of Checkpoint 009B.4 at `53f7d72381186735d07a00062e772ff5f4b42a61`, subject to this documentation correction ([decision](../DECISIONS.md#task-009b4-chunk-2-acceptance)). Chunk 3 is not authorized.

Documentation only. Code, evidence and results are unchanged by this record, and nothing was rerun.
