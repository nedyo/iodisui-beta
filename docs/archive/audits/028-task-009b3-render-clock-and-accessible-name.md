# Audit 028 — Task 009B.3 render clock and accessible-name evidence

**Status** Completed and accepted at `6367b11` ([§9](#9-final-independent-review-and-acceptance)); independent review PASS WITH FINDINGS at `76ae9f5`, findings addressed ([§8](#8-independent-review-and-corrections)) · **Date** December 4, 2026 · **Owner** Claude Code · **Task** [009B.3](../tasks/009b-technical-preflight.md#checkpoint-009b3--render-clock-and-accessibility-evidence) · **Base** `c0579f2a71e17d175f596b49c3ad4bcee609163e` · **Experiment** [`experiments/003-button-preflight/`](../../../experiments/003-button-preflight/README.md)

## 1. Scope

The Creative Director authorized two minimal feasibility probes on December 4, 2026:

- **T4, real render clock** ([Audit 024 §9](024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) item 4). Sample computed styles in real `requestAnimationFrame` callbacks, in a separate context without the fake clock. Show that compliant and non-compliant colour transitions are detected, with positive and negative controls. Keep the frame timestamps and measured values.
- **N1, accessible-name inspection** (item 5). Sample accessible names reliably on all four approved routes, before and after a controlled name change, with an incorrect-name negative control. Keep accessible-name evidence apart from actual assistive-technology delivery.

Audit 024 criteria read for this checkpoint: T4, its negative controls NC1–NC5, N1, A3 (aria-hidden spinner) and the §4.5 harness note that T4 runs on the real render clock. These probes run on plain elements and native `#sp1`. They do not run T4 or N1: there is no Button, token pair, surface, compositing, contrast minimum, loading cycle or per-frame name sampling across C0 → C1 → C0. Out of scope: React, new dependencies, candidate engines, the full T4 and N1 acceptance suites, production components and 009B.4.

## 2. Environment

As in [Audit 027 §2](027-task-009b2-emulation-and-clock-preflight.md#2-environment): Windows 11 `10.0.26200` x64, Node `v24.13.0`, Playwright `1.65.1` from the locked `tooling/tokens/browser/` package, headless, viewport 1280×720, on the four approved routes: Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0 and WebKit 27.2. No package, lockfile, pin, install or fixture file changed. Readiness passed with no departure.

## 3. Method

- **Reuse.** The 009B.1 fixture, the readiness gate and statuses of 009B.2 ([Audit 027 §3](027-task-009b2-emulation-and-clock-preflight.md#3-method), §8 and §9) and `runProbe()` are reused without change. A route is admitted only by a passing readiness record and its approved launched version, or it is NOT RUN. `run-probes.mjs` gains the two probe steps. The readiness infrastructure is not extended.
- **Classifiers.** Two pure functions are added to [`lib/classify.mjs`](../../../experiments/003-button-preflight/scripts/lib/classify.mjs) so that the self-test can feed them failing records. `classifyRenderRun()` judges whether a sample run is valid and whether it is compliant. `nameVerdict()` returns match, mismatch or invalid.
- **T4 probe** ([`probe-render-clock.mjs`](../../../experiments/003-button-preflight/scripts/probe-render-clock.mjs)). Each run uses a fresh context in which `page.clock` is never installed.
  - An injected host `#t4-host[data-surface]` holds a fill and a label span. The origin is `info`: label `rgb(250, 250, 250)` on fill `rgb(10, 80, 160)`. The destination is `warning`: label `rgb(20, 20, 20)` on fill `rgb(240, 200, 40)`. The label inherits its colour from the fill. As in T4, the foreground is sampled on the label and the background on the fill.
  - Two `requestAnimationFrame` callbacks let the origin pair render. Inside the second, the origin pair is read and the commit point is the synchronous `data-surface` write. Each `requestAnimationFrame` callback from the next one on records the frame number, its frame timestamp, `performance.now()` and the computed pair. Sampling stops once the samples span 300 ms after the commit.
  - Runs:
    - a compliant positive control, with no transition;
    - NC1 to NC5 as written in Audit 024 §6, with NC4 as both a longhand run and a shorthand run, each rule added on its own to the fill;
    - each of these seven controls three times, for 21 runs.
  - A run is **valid** only if all of the following hold. Otherwise it is never classified compliant.
    - Every colour reading is a non-blank string: origin, destination, the pre-commit read, and each sample's foreground and background. A missing, empty or whitespace-only reading makes the run invalid (§8).
    - Origin and destination differ in both components.
    - The origin pair rendered before the commit.
    - There are at least two samples, all taken after the commit.
    - Frame timestamps strictly increase.
    - Sample times never decrease.
    - The samples span at least 300 ms.
    - The first sample comes less than 100 ms after the commit.
  - A run is **compliant** when its first sample and every later sample equal the destination pair exactly.
  - Control context: `page.clock.install()`, then `pauseAt()`, then a `requestAnimationFrame` loop, 300 ms of real waiting and `runFor(100)`.
- **N1 probe** ([`probe-accessible-name.mjs`](../../../experiments/003-button-preflight/scripts/probe-accessible-name.mjs)). Three cases, each in a fresh context:
  - **name change:** `#sp1`'s label text "Save changes" is replaced with "Save draft" synchronously in the page;
  - **repeat:** the name change again;
  - **hidden spinner:** a spinner-like `<span aria-hidden="true">Loading</span>` child is added; the name must not change (A3).

  Each case samples before and after the change. Every sample records the following, in this order, each name tagged with its evidence layer:
  - **start:** the page's count of `requestAnimationFrame` callbacks;
  - the computed name from `locator.ariaSnapshotJSON()`;
  - on Chromium only, the name in Chromium's internal accessibility tree from CDP `Accessibility.getPartialAXTree`;
  - **end:** a second callback count. The read time (`sampleMs`) covers only the snapshot and the optional CDP read, between the two counts;
  - after the window, untimed and uncounted: the buttons that the role and name matcher `getByRole("button", { name, exact: true })` finds by the original name, the new name and three incorrect names: "Save change" (a prefix), "Cancel" (#sp2's name) and "Save changes now" (a superset);
  - after the window, untimed and uncounted: `Element.computedName`.

  The evidence reports the callbacks between the change and the start count, and between the start and end counts. Callback counts are not rendered-frame counts (§5, finding 2).
- **Runs.** Six full runs of `run-probes.mjs`, all exit 0. In all six, every assertion of all nine probes was identical by identifier, kind, outcome, expected value and actual value, and so were the observations of the seven earlier probes.
  - The whole-millisecond refinement (§5, finding 4) came from the first standalone run of the T4 probe, before the full runs.
  - Runs 1 to 3 used the classifier before the first-sample latency refinement (finding 3); runs 4 to 6 used the final classifier.
  - The accessible-name evidence comes from run 6. At `76ae9f5` the render-clock evidence and the self-test result also came from run 6. They now come from the corrective rerun of §8, and run 6's render-clock evidence is preserved at `76ae9f5`.
  - The readiness record and the 009B.1 and 009B.2 evidence are left as committed. Run 6 reproduced them byte for byte, except for real-time `t` trace timestamps in twelve 009B.1 files. The self-test was rerun against that set: 269/269; 286/286 after §8.

```powershell
node experiments/003-button-preflight/scripts/run-probes.mjs
```

## 4. Results

| Probe | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Readiness, approved versions | ready | ready | ready | ready |
| 009B.1 probes (unchanged) | PASS 140/140 | PASS 140/140 | PASS 140/140 | PASS 140/140 |
| 009B.2 probes (unchanged) | PASS 57/57 | PASS 57/57 | PASS 57/57 | PASS 35/35, UNSUPPORTED 18/18 forced colours |
| `render-clock` (22 cases) | **PASS** 48/48 | **PASS** 48/48 | **PASS** 48/48 | **PASS** 48/48 |
| `accessible-name` (3 cases) | **PASS** 11/11 | **PASS** 11/11 | **UNSUPPORTED** 7/7: browser tree | **UNSUPPORTED** 7/7: browser tree |
| Self-test | 286/286 (231 earlier, 38 for 009B.3, 17 corrective in §8) | | | |

No route is FAIL or NOT RUN. Firefox and WebKit are UNSUPPORTED only for the browser accessibility tree (`tree.unavailable`). Every computed-name assertion and control passes on both.

### 4.1 T4: real render clock

| Measure (committed corrective rerun of §8, 21 runs per route; run 6 in §8) | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Samples kept | 386 | 369 | 388 | 408 |
| Sampling callbacks per run | 18–19 | 5–19 | 18–19 | 19–20 |
| First sample after the commit, ms | 15.4–17.1 | 15.8–17.2 | 15.0–17.0 | 13.0–16.0 |
| Interval between `requestAnimationFrame` callback timestamps, median / max ms | 16.7 / 16.8 | 16.7 / **250.2** | 16.7 / 18.7 | 16.0 / 31.0 |
| Timer resolution | sub-millisecond | sub-millisecond | `performance.now()` whole ms; frame timestamp 0.02 ms | both whole ms |
| Compliant control: compliant | 3/3 | 3/3 | 3/3 | 3/3 |
| NC1–NC5 (18 runs): non-compliant, through the expected components, then settled | 18/18 | 18/18 | 18/18 | 18/18 |
| NC5: old pair intact in the first sample | 3/3 | 3/3 | 3/3 | 3/3 |
| First-sample progress of the duration controls | 0.00–0.17 | 0.00–0.17 | 0.16–0.18 | 0.05–0.15 |
| Samples off the destination, duration controls | 6–7 | 6–7 | 6 | 7 |

- **Real clock.** In all 84 sampling contexts, `requestAnimationFrame` is the browser's own (`real.raf-native`). Every sample span lies within the real time that Node measured around the run (`real.wall-time`).
- **Installed clock, control.** On every route, `requestAnimationFrame` is replaced. No callback runs in 300 ms of real time while the clock is paused. `runFor(100)` runs six callbacks, at emulated 10,016, 10,032, … ms, with the frame timestamp equal to the emulated `performance.now()`. T4 cannot be sampled in a context where the clock is installed. The separate context is required, as Audit 024 §4.5 states.
- **Detection.** The detection is component-specific:
  - NC3 is reported off on the foreground only.
  - NC4, longhand and shorthand, is reported off on the fill only.
  - NC1, NC2 and NC5 are reported off on both components.
  - Every negative control reaches the destination within the span; at the latest, it is off for 7 samples, about 117 ms.
- **First sample of a duration transition.** The first sample of NC1 to NC4 is usually one frame into the transition, at progress 0.06–0.23, not the intact old pair. Only NC5's delay keeps the whole old pair in the first sample. T4's assertion is that the first sample equals the destination, so these controls fail it whether or not the old pair is intact.
- **Frames and values kept.** Each run keeps its origin read, its commit time, and every sample's frame number, frame timestamp, sample time, label colour and fill colour (`evidence/<route>/render-clock.json`). Each run's cadence observation adds the frame intervals and the first-sample latency.

### 4.2 N1: accessible-name inspection

| Measure | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Computed name before / after the change | Save changes / Save draft | same | same | same |
| Computed name after the aria-hidden spinner | Save changes | same | same | same |
| Matcher: #sp1 by its current name only; #sp2 by "Cancel" | yes | yes | yes | yes |
| Incorrect names, verdict before and after | mismatch ×6 | mismatch ×6 | mismatch ×6 | mismatch ×6 |
| Chromium's internal accessibility tree (CDP) | Save changes / Save draft; spinner unchanged; role `button`, not ignored | same | unavailable | unavailable |
| Computed and browser-tree names agree | 6/6 samples | 6/6 | — | — |
| Repeat in a fresh context | identical | identical | identical | identical |
| `Element.computedName` | `null` | `null` | `null` | `null` |
| Snapshot and optional CDP read (`sampleMs`), first sample / later samples, ms | 18–24 / 4–5 | 19–21 / 5–6 | 25–53 / 5–18 | 23–26 / 5–6 |
| `requestAnimationFrame` callbacks from the change to the start of the after-sample read | 0 | 0 | 0 | 0–1 |
| Callbacks during the after-sample read | 0 | 0 | 0–1 | 0–1 |

The read time and the callback counts cover only the snapshot and, on Chromium, the CDP read. The matcher and `Element.computedName` checks run after the end count, so they are neither timed nor counted. In WebKit's repeat, one callback ran before the after-sample read started and one during it; in Firefox's name change, one ran during it.

**Evidence layers.** Every sample tags its source with one of these layers:

- **`computed`.** Playwright's own accessible-name computation over the DOM, from its injected script. It is the only source available on all four routes. It is not the browser's accessibility tree.
- **`browser-tree`.** Chromium's internal accessibility tree, through CDP. It is not what reaches platform accessibility APIs: Chromium maps its tree to each platform's API separately, and that exposure is not observed ([Chromium accessibility documentation](https://developer.chrome.com/blog/full-accessibility-tree#platforms)). It is available on Chromium only. Playwright `1.65.1` has no `page.accessibility`, and CDP does not exist for Firefox or WebKit.

Neither layer is assistive-technology delivery. No platform accessibility API (UIA, MSAA, IAccessible2, AX) or screen reader is queried, and what is announced is not observed (`layers` observation).

## 5. Findings

1. **T4 is feasible on the real render clock on all four routes.** A context without the installed clock gives native `requestAnimationFrame` callbacks, about 60 per second. The sampler classified the compliant control and NC1–NC5 correctly, by component, in 84 of 84 runs, identically in all six full runs and again in the corrective rerun (§8). The installed clock replaces `requestAnimationFrame`, so T4 must keep its own context, separate from L2's emulated clock.
2. **Callback cadence is not guaranteed.** The probe commits inside a `requestAnimationFrame` callback and starts sampling in the next one, so its timestamps establish the cadence of callbacks, not of rendered frames. In run 6, Chrome for Testing had one 250.3 ms gap between callbacks: `compliant.r1`, between its first and second samples, which left 4 samples in 300 ms. The corrective rerun (§8) shows the same gap, 250.2 ms, at the same place, leaving 5 samples. Firefox reached 21.6 ms and WebKit 31.0 ms in run 6. Earlier, uncommitted runs showed a 116 ms gap on Chrome for Testing (an exploratory script), a 47 ms Firefox callback interval (finding 4) and a 74.4 ms Firefox maximum (run 3). A gap leaves the run valid as long as its first sample is on time. No sample is taken during a gap. The timestamps do not show whether the browser rendered or presented frames in it, so a value shown only inside a gap would go unobserved. A gap before the first sample makes the run invalid, which is finding 3.
3. **First-sample latency bounds what T4 can detect (refinement).** If the first sampling callback came 120 ms or more after the commit, NC5 would show only the destination and pass as compliant. The classifier now requires the first sample to come less than 100 ms after the commit, below the 120 ms of the shortest control. A late first callback makes the run invalid, never compliant. Observed first latencies were 10–33 ms in the runs whose samples were inspected: the committed run 6 and run 3. Self-test: `t4.late-first-frame`.
4. **Firefox reports `performance.now()` in whole milliseconds (refinement).** WebKit reports both `performance.now()` and frame timestamps in whole milliseconds. In the first standalone run of the probe, Firefox `nc5-delay.r3` (commit at 198 ms) had frames 5 and 6 with distinct frame timestamps, 336.46 and 346.46, in the same millisecond, 351, after a 47 ms frame. The first rule, that sample times strictly increase, marked this run invalid, a false FAIL. The rule now requires strictly increasing frame timestamps, one sample per frame, and sample times that never decrease. That run's evidence was overwritten by later runs; the values above are quoted from it. Self-test: `t4.time-repeats` and `t4.time-decreases`.
5. **Firefox can start a transition ahead of the commit's frame.** In run 3, Firefox `nc1-combined.r3` read about 94% of the colour change 14 ms after the commit: label `rgb(33, 33, 33)`, fill `rgb(227, 193, 47)`. It reached the destination by the second sample, 35 ms after the commit. The run was still detected non-compliant, but by a single sample. The evidence was overwritten; the values are quoted from that run. In the committed run, Firefox's first-sample progress was 0.16–0.23. Frame sampling alone can miss a short transition that the browser has already advanced. Audit 024 already requires each negative control to fail T3's static transition resolution as well as T4, and this finding supports keeping both.
6. **Reliable name sampling on all four routes is Playwright's computed name, not the browser's.** `ariaSnapshotJSON()` and the role and name matcher gave the same names, followed the controlled change at once, ignored the aria-hidden spinner, rejected every incorrect name and reproduced in fresh contexts on every route. A browser's own accessibility tree is available only on Chromium, where CDP reads Chromium's internal tree. There it agreed with the computed name at every sample. That is not platform accessibility API exposure (§4.2). On Firefox and WebKit, Playwright `1.65.1` provides only the computed name, so N1 evidence on those engines is Playwright's accname computation over the DOM, not the engine's tree. `Element.computedName` is not exposed on any route.
7. **Name samples are taken per round trip, not per frame.** A sample starts with a `requestAnimationFrame` callback count and ends with a second one. Between them the probe reads the snapshot and, on Chromium, the CDP tree, and the reported duration covers only that read: 4–18 ms after warm-up, 18–53 ms for the first sample. The matcher and `Element.computedName` checks run after the end count, outside the timed and counted window. At most one callback ran between the change and the start of the after-sample read (WebKit), and at most one during that read (WebKit's repeat and Firefox's name change). These are callback counts, not rendered-frame counts (finding 2). N1 requires a name at every frame across C0 → C1 → C0, and this probe does not establish that. Out-of-page round trips cannot be aligned to frames on the real clock. Matching samples to frames needs another approach, for example checkpoints under L2's paused clock, which runs no frames, or an in-page computation. It is open for the N1 implementation.
8. **Not assistive-technology delivery.** No result here shows what a screen reader announces, or what any engine, Chromium included, exposes to platform accessibility APIs. Platform API exposure, per-frame name sampling and real assistive-technology delivery remain open. Real assistive-technology checks remain a Phase 0C and Audit 024 §8 obligation.

## 6. Regression and control checks

The self-test adds 38 checks for 009B.3 and 17 corrective checks (§8), all passing. Total: 286/286.

| Area | Checks |
|---|---|
| `classifyRenderRun` (19) | Compliant run; stale first sample; intermediate first sample; one late off-destination sample; foreground-only delay reported on colour only; a run that never settles; no samples; no samples list; one sample; a sample at the commit; no commit time; repeated frame timestamp; decreasing sample time; repeated whole-millisecond sample time with distinct frames (valid); span under 300 ms; first sample 100 ms or more late; origin equal to destination; origin differing in one component; origin not rendered. Each invalid run is never compliant |
| `classifyRenderRun`, blank readings (17, §8) | For each of missing, empty and whitespace-only: the first foreground reading (the review's case, which must not be reported as a foreground-only transition), the first background reading, a later foreground reading, the pre-commit read (also with an equally blank origin), and the origin or destination pair. Also a null sample and a non-string reading. Each is invalid, never compliant |
| `nameVerdict` (7) | Match; incorrect names; case difference; null name; source error with a name; missing sample; non-string name. A sample without a readable name is invalid, never a match |
| Gate, end to end (2) | Without a readiness record, `probe-render-clock.mjs` and `probe-accessible-name.mjs` each exit 1, all four routes NOT RUN with a reason, no browser starts, and the committed evidence is untouched |
| Evidence (10) | The render-clock summary is PASS on four routes. The accessible-name summary is PASS on both Chromium routes and UNSUPPORTED only for `tree.unavailable` on Firefox and WebKit. On every route, all 21 sampling runs keep their commit time and each sample's frame timestamp, sample time and pair. Every name sample labels its layer, and only Chromium holds browser-tree samples |

## 7. Limitations

- These are feasibility probes on plain elements and native `#sp1`, not T4 or N1. They do not cover the Button, the SP3 host surfaces, Light ↔ Dark, hover and press states, C3 → C0, the `MutationObserver` commit point, compositing over the host (T7), contrast minima, destination pairs from resolved tokens, or a name at every frame through a loading cycle.
- The colours are literal values, not `--io-*` tokens. The transitions use the default `ease` timing function.
- Headless Windows only. The callback cadence is the headless compositor's, not a display's. Sampling observes `requestAnimationFrame` callbacks, not presented frames. Playwright WebKit is not Safari.
- Sample timing depends on the machine and on concurrent load. Findings 2, 4 and 5 come from individual runs.
- The computed name is Playwright's implementation of accessible-name computation, not a browser's. Its conformance on content that differs from these cases is not established.
- No assistive technology, platform accessibility API, axe, real Safari or real forced-colours mode is involved.

## 8. Independent review and corrections

An independent Codex review of 009B.3 at `76ae9f5` returned **PASS WITH FINDINGS**. The Creative Director authorized a bounded corrective pass: no new audit, dependency, readiness change or experiment, and no start on 009B.4.

**Reviewer's independent rerun.** In a temporary copy, both probes and the self-test exited 0. `render-clock` passed 48/48 on all four routes, including NC1–NC5. `accessible-name` passed 11/11 on each Chromium route and 7/7 computed-name assertions on Firefox and WebKit, where the browser tree was UNSUPPORTED. The self-test passed 269/269. The earlier probe evidence and all 231 earlier self-test records were preserved. The reviewer's first self-test invocation rewrote its tracked JSON byte for byte, and the working tree stayed clean.

| Finding | Correction |
|---|---|
| **Render clock, classifier.** A blank first foreground reading followed by the destination pair was classified valid, foreground-only non-compliant and settled. That met NC3's assertion without measuring a foreground transition | `classifyRenderRun()` now rejects a run before classifying it when any colour reading is missing, empty or whitespace-only, or not a string: origin, destination, the pre-commit read, or either component of any sample. Null samples no longer throw. The probe's `.detected` assertion for negative controls now also requires `valid: true`. 17 self-test checks (§6). Against the `76ae9f5` classifier, the review's input gives `valid: true` and colour-only off. Against the corrected classifier it gives `valid: false`, with the reason "a sample has a missing or blank colour reading" |
| **Render clock, Audit 028.** The 250.3 ms Chrome for Testing gap is a gap between `requestAnimationFrame` callbacks. The claim that no frame rendered during it is unsupported | §3, §4.1, §5 findings 1 to 3 and §7 now describe callbacks and callback intervals. Finding 2 no longer says that no frame rendered during the gap. It records that a value shown only inside a gap would go unobserved |
| **Accessible name, sampling window.** The start and end of the name read were not distinguished. The reported duration covers only the snapshot and the optional CDP read | §3, §4.2 and §5 finding 7 now give the start count, the timed snapshot and CDP read, the end count, and the matcher and `Element.computedName` checks after the window. WebKit's repeat had one callback before the read and one during it |
| **Accessible name, CDP layer.** CDP is Chromium's internal accessibility tree, not platform accessibility API exposure | §4.2, §5 findings 6 and 8 and the probe's header comment now say so. Platform API exposure, per-frame name sampling and real assistive-technology delivery remain open |

**Also corrected.** The §4.1 first-sample progress for Chrome for Testing in run 6 was misreported as 0.16–0.17. Recomputed from run 6's evidence at `76ae9f5`, it is 0.00–0.17. The first samples of NC4 longhand `r1` and `r3` and shorthand `r1` still held the origin fill, `rgb(10, 80, 160)`. Shorthand `r3` started at `rgb(48, 100, 140)` (§9). The other run 6 figures in §4.1 reproduce exactly.

**Corrective validation.** Only the render-clock probe and the self-test were rerun:

```powershell
node experiments/003-button-preflight/scripts/probe-render-clock.mjs
node experiments/003-button-preflight/scripts/selftest.mjs
```

- `render-clock`: PASS 48/48 on all four routes. The compliant control was compliant in 3/3 runs, NC1–NC5 were detected in 18/18 and NC5's old pair was intact first in 3/3. The installed-clock control was unchanged. §4.1 now gives this run's figures. Against run 6, the differences are a 250.2 ms Chrome for Testing gap in the same place, a Firefox maximum interval of 18.7 ms instead of 21.6, first-sample latencies of 13–17.2 ms and Firefox progress of 0.16–0.18. The verdicts are unchanged.
- Self-test: 286/286. All 269 earlier records are kept with the same identifiers and all pass. Three render-clock evidence records differ only in their sample counts, and 17 are new.
- Changed evidence: the four `evidence/<route>/render-clock.json` files and `evidence/selftest.json`. Every other evidence file is byte for byte as committed at `76ae9f5`, by SHA-256: readiness, 009B.1, 009B.2, all accessible-name evidence and `render-clock.summary.json`. Run 6's render-clock evidence remains at `76ae9f5`.
- The accessible-name probe was not rerun. Its correction is documentation and one header comment. Its committed `timing` observation still uses the older label "real frames", which §4.2 and §5 finding 7 interpret.
- No dependency, lockfile, pin, fixture, readiness gate or file under `tooling/`, `tokens/`, `src/` or `.github/` changed.

## 9. Final independent review and acceptance

The final independent review of the corrective pass at `6367b11` was reported to the Creative Director. On December 4, 2026 the Creative Director accepted Checkpoint 009B.3 at `6367b11f3869172db19b780d44806e87fb1af7d7`, subject to one documentation correction ([decision](../DECISIONS.md#task-009b3-acceptance)).

**NC4 run references in §8.** At `76ae9f5`, §8 said that the first samples of NC4 `r1` and `r3` held the origin fill for both the longhand and the shorthand run. In run 6's Chrome for Testing evidence at `76ae9f5`, longhand `r1` and `r3` and shorthand `r1` started at the origin fill, `rgb(10, 80, 160)`. Shorthand `r3` started at `rgb(48, 100, 140)`, progress 0.17, as did longhand and shorthand `r2`. §8 is corrected. The corrected range, 0.00–0.17, remains valid.

Documentation only. Code, evidence and results are unchanged by this record, and nothing was rerun.
