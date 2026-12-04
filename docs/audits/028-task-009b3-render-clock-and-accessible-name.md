# Audit 028 — Task 009B.3 render clock and accessible-name evidence

**Status** Completed, awaiting review · **Date** December 4, 2026 · **Owner** Claude Code · **Task** [009B.3](../tasks/009b-technical-preflight.md#checkpoint-009b3--render-clock-and-accessibility-evidence) · **Base** `c0579f2a71e17d175f596b49c3ad4bcee609163e` · **Experiment** [`experiments/003-button-preflight/`](../../experiments/003-button-preflight/README.md)

## 1. Scope

The Creative Director authorized two minimal feasibility probes on December 4, 2026:

- **T4, real render clock** ([Audit 024 §9](024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) item 4). Sample computed styles in real `requestAnimationFrame` callbacks, in a separate context without the fake clock. Show that compliant and non-compliant colour transitions are detected, with positive and negative controls. Keep the frame timestamps and measured values.
- **N1, accessible-name inspection** (item 5). Sample accessible names reliably on all four approved routes, before and after a controlled name change, with an incorrect-name negative control. Keep accessible-name evidence apart from actual assistive-technology delivery.

Audit 024 criteria read for this checkpoint: T4, its negative controls NC1–NC5, N1, A3 (aria-hidden spinner) and the §4.5 harness note that T4 runs on the real render clock. These probes run on plain elements and native `#sp1`. They do not run T4 or N1: there is no Button, token pair, surface, compositing, contrast minimum, loading cycle or per-frame name sampling across C0 → C1 → C0. Out of scope: React, new dependencies, candidate engines, the full T4 and N1 acceptance suites, production components and 009B.4.

## 2. Environment

As in [Audit 027 §2](027-task-009b2-emulation-and-clock-preflight.md#2-environment): Windows 11 `10.0.26200` x64, Node `v24.13.0`, Playwright `1.65.1` from the locked `tooling/tokens/browser/` package, headless, viewport 1280×720, on the four approved routes: Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0 and WebKit 27.2. No package, lockfile, pin, install or fixture file changed. Readiness passed with no departure.

## 3. Method

- **Reuse.** The 009B.1 fixture, the readiness gate and statuses of 009B.2 ([Audit 027 §3](027-task-009b2-emulation-and-clock-preflight.md#3-method), §8 and §9) and `runProbe()` are reused without change. A route is admitted only by a passing readiness record and its approved launched version, or it is NOT RUN. `run-probes.mjs` gains the two probe steps. The readiness infrastructure is not extended.
- **Classifiers.** Two pure functions are added to [`lib/classify.mjs`](../../experiments/003-button-preflight/scripts/lib/classify.mjs) so that the self-test can feed them failing records. `classifyRenderRun()` judges whether a sample run is valid and whether it is compliant. `nameVerdict()` returns match, mismatch or invalid.
- **T4 probe** ([`probe-render-clock.mjs`](../../experiments/003-button-preflight/scripts/probe-render-clock.mjs)). Each run uses a fresh context in which `page.clock` is never installed.
  - An injected host `#t4-host[data-surface]` holds a fill and a label span. The origin is `info`: label `rgb(250, 250, 250)` on fill `rgb(10, 80, 160)`. The destination is `warning`: label `rgb(20, 20, 20)` on fill `rgb(240, 200, 40)`. The label inherits its colour from the fill. As in T4, the foreground is sampled on the label and the background on the fill.
  - Two frames let the origin pair render. The origin pair is read, and the commit point is the synchronous `data-surface` write. Each `requestAnimationFrame` callback from the next frame on records the frame number, its frame timestamp, `performance.now()` and the computed pair. Sampling stops once the samples span 300 ms after the commit.
  - Runs:
    - a compliant positive control, with no transition;
    - NC1 to NC5 as written in Audit 024 §6, with NC4 as both a longhand run and a shorthand run, each rule added on its own to the fill;
    - each of these seven controls three times, for 21 runs.
  - A run is **valid** only if all of the following hold. Otherwise it is never classified compliant.
    - Origin and destination differ in both components.
    - The origin pair rendered before the commit.
    - There are at least two samples, all taken after the commit.
    - Frame timestamps strictly increase.
    - Sample times never decrease.
    - The samples span at least 300 ms.
    - The first sample comes less than 100 ms after the commit.
  - A run is **compliant** when its first sample and every later sample equal the destination pair exactly.
  - Control context: `page.clock.install()`, then `pauseAt()`, then a `requestAnimationFrame` loop, 300 ms of real waiting and `runFor(100)`.
- **N1 probe** ([`probe-accessible-name.mjs`](../../experiments/003-button-preflight/scripts/probe-accessible-name.mjs)). Three cases, each in a fresh context:
  - **name change:** `#sp1`'s label text "Save changes" is replaced with "Save draft" synchronously in the page;
  - **repeat:** the name change again;
  - **hidden spinner:** a spinner-like `<span aria-hidden="true">Loading</span>` child is added; the name must not change (A3).

  Each case samples before and after the change. Every sample records the following, each tagged with its evidence layer:
  - the computed name from `locator.ariaSnapshotJSON()`;
  - on Chromium only, the browser accessibility-tree name from CDP `Accessibility.getPartialAXTree`;
  - the buttons that the role and name matcher `getByRole("button", { name, exact: true })` finds by the original name, the new name and three incorrect names: "Save change" (a prefix), "Cancel" (#sp2's name) and "Save changes now" (a superset);
  - `Element.computedName`;
  - its read time, the real frames between the change and the sample, and the real frames during the sample.
- **Runs.** Six full runs of `run-probes.mjs`, all exit 0. In all six, every assertion of all nine probes was identical by identifier, kind, outcome, expected value and actual value, and so were the observations of the seven earlier probes.
  - The whole-millisecond refinement (§5, finding 4) came from the first standalone run of the T4 probe, before the full runs.
  - Runs 1 to 3 used the classifier before the first-sample latency refinement (finding 3); runs 4 to 6 used the final classifier.
  - The committed render-clock and accessible-name evidence and the self-test result come from run 6.
  - The readiness record and the 009B.1 and 009B.2 evidence are left as committed. Run 6 reproduced them byte for byte, except for real-time `t` trace timestamps in twelve 009B.1 files. The self-test was rerun against that set: 269/269.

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
| Self-test | 269/269 (231 earlier, 38 for 009B.3) | | | |

No route is FAIL or NOT RUN. Firefox and WebKit are UNSUPPORTED only for the browser accessibility tree (`tree.unavailable`). Every computed-name assertion and control passes on both.

### 4.1 T4: real render clock

| Measure (committed run, 21 runs per route) | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|
| Samples kept | 386 | 364 | 393 | 409 |
| Frames per run | 18–19 | 4–18 | 18–19 | 19–20 |
| First sample after the commit, ms | 15.8–17.7 | 16.2–19.3 | 14.0–17.0 | 10.0–16.0 |
| Frame interval, median / max ms | 16.7 / 16.8 | 16.7 / **250.3** | 16.7 / 21.6 | 16.0 / 31.0 |
| Timer resolution | sub-millisecond | sub-millisecond | `performance.now()` whole ms; frame timestamp 0.02 ms | both whole ms |
| Compliant control: compliant | 3/3 | 3/3 | 3/3 | 3/3 |
| NC1–NC5 (18 runs): non-compliant, through the expected components, then settled | 18/18 | 18/18 | 18/18 | 18/18 |
| NC5: old pair intact in the first sample | 3/3 | 3/3 | 3/3 | 3/3 |
| First-sample progress of the duration controls | 0.00–0.17 | 0.16–0.17 | 0.16–0.23 | 0.06–0.13 |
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
| Browser accessibility tree (CDP) | Save changes / Save draft; spinner unchanged; role `button`, not ignored | same | unavailable | unavailable |
| Computed and browser-tree names agree | 6/6 samples | 6/6 | — | — |
| Repeat in a fresh context | identical | identical | identical | identical |
| `Element.computedName` | `null` | `null` | `null` | `null` |
| Read time, first sample / later samples, ms | 18–24 / 4–5 | 19–21 / 5–6 | 25–53 / 5–18 | 23–26 / 5–6 |
| Real frames between the change and the after-sample | 0 | 0 | 0 | 0–1 |

**Evidence layers.** Every sample tags its source with one of these layers:

- **`computed`.** Playwright's own accessible-name computation over the DOM, from its injected script. It is the only source available on all four routes. It is not the browser's accessibility tree.
- **`browser-tree`.** Chromium's accessibility tree, through CDP: what Chromium exposes to platform accessibility APIs. It is available on Chromium only. Playwright `1.65.1` has no `page.accessibility`, and CDP does not exist for Firefox or WebKit.

Neither layer is assistive-technology delivery. No platform accessibility API (UIA, MSAA, IAccessible2, AX) or screen reader is queried, and what is announced is not observed (`layers` observation).

## 5. Findings

1. **T4 is feasible on the real render clock on all four routes.** A context without the installed clock gives native `requestAnimationFrame` at about 60 frames per second. The sampler classified the compliant control and NC1–NC5 correctly, by component, in 84 of 84 runs, and identically in all six full runs. The installed clock replaces `requestAnimationFrame`, so T4 must keep its own context, separate from L2's emulated clock.
2. **Frame cadence is not guaranteed.** In the committed run, Chrome for Testing had one 250 ms stall: `compliant.r1`, between its first and second samples, which leaves 4 frames in 300 ms. Firefox reached 21.6 ms and WebKit 31.0 ms. Earlier, uncommitted runs showed a 116 ms gap on Chrome for Testing (an exploratory script), a 47 ms Firefox frame (finding 4) and a 74.4 ms Firefox maximum (run 3). A stall leaves the run valid as long as its first sample is on time, because no frame is rendered during a stall. A stall before the first sample is not, which is finding 3.
3. **First-sample latency bounds what T4 can detect (refinement).** If the first frame came 120 ms or more after the commit, NC5 would show only the destination and pass as compliant. The classifier now requires the first sample to come less than 100 ms after the commit, below the 120 ms of the shortest control. A late first frame makes the run invalid, never compliant. Observed first latencies were 10–33 ms in the runs whose samples were inspected: the committed run 6 and run 3. Self-test: `t4.late-first-frame`.
4. **Firefox reports `performance.now()` in whole milliseconds (refinement).** WebKit reports both `performance.now()` and frame timestamps in whole milliseconds. In the first standalone run of the probe, Firefox `nc5-delay.r3` (commit at 198 ms) had frames 5 and 6 with distinct frame timestamps, 336.46 and 346.46, in the same millisecond, 351, after a 47 ms frame. The first rule, that sample times strictly increase, marked this run invalid, a false FAIL. The rule now requires strictly increasing frame timestamps, one sample per frame, and sample times that never decrease. That run's evidence was overwritten by later runs; the values above are quoted from it. Self-test: `t4.time-repeats` and `t4.time-decreases`.
5. **Firefox can start a transition ahead of the commit's frame.** In run 3, Firefox `nc1-combined.r3` read about 94% of the colour change 14 ms after the commit: label `rgb(33, 33, 33)`, fill `rgb(227, 193, 47)`. It reached the destination by the second sample, 35 ms after the commit. The run was still detected non-compliant, but by a single sample. The evidence was overwritten; the values are quoted from that run. In the committed run, Firefox's first-sample progress was 0.16–0.23. Frame sampling alone can miss a short transition that the browser has already advanced. Audit 024 already requires each negative control to fail T3's static transition resolution as well as T4, and this finding supports keeping both.
6. **Reliable name sampling on all four routes is Playwright's computed name, not the browser's.** `ariaSnapshotJSON()` and the role and name matcher gave the same names, followed the controlled change at once, ignored the aria-hidden spinner, rejected every incorrect name and reproduced in fresh contexts on every route. The browser's own accessibility tree is available only on Chromium (CDP). There it agreed with the computed name at every sample. On Firefox and WebKit, Playwright `1.65.1` provides only the computed name, so N1 evidence on those engines is Playwright's accname computation over the DOM, not the engine's tree. `Element.computedName` is not exposed on any route.
7. **Name samples are taken per round trip, not per frame.** A sample reads in 4–18 ms after warm-up, and the first one in 18–53 ms. In these cases, no more than one real frame passed between the change and the next sample. N1 requires a name at every frame across C0 → C1 → C0, and this probe does not establish that. Out-of-page round trips cannot be aligned to frames on the real clock. Matching samples to frames needs another approach, for example checkpoints under L2's paused clock, which runs no frames, or an in-page computation. It is open for the N1 implementation.
8. **Not assistive-technology delivery.** No result here shows what a screen reader announces, or what Firefox or WebKit expose to platform accessibility APIs. Real assistive-technology checks remain a Phase 0C and Audit 024 §8 obligation.

## 6. Regression and control checks

The self-test adds 38 checks, all passing. Total: 269/269.

| Area | Checks |
|---|---|
| `classifyRenderRun` (19) | Compliant run; stale first sample; intermediate first sample; one late off-destination sample; foreground-only delay reported on colour only; a run that never settles; no samples; no samples list; one sample; a sample at the commit; no commit time; repeated frame timestamp; decreasing sample time; repeated whole-millisecond sample time with distinct frames (valid); span under 300 ms; first sample 100 ms or more late; origin equal to destination; origin differing in one component; origin not rendered. Each invalid run is never compliant |
| `nameVerdict` (7) | Match; incorrect names; case difference; null name; source error with a name; missing sample; non-string name. A sample without a readable name is invalid, never a match |
| Gate, end to end (2) | Without a readiness record, `probe-render-clock.mjs` and `probe-accessible-name.mjs` each exit 1, all four routes NOT RUN with a reason, no browser starts, and the committed evidence is untouched |
| Evidence (10) | The render-clock summary is PASS on four routes. The accessible-name summary is PASS on both Chromium routes and UNSUPPORTED only for `tree.unavailable` on Firefox and WebKit. On every route, all 21 sampling runs keep their commit time and each sample's frame timestamp, sample time and pair. Every name sample labels its layer, and only Chromium holds browser-tree samples |

## 7. Limitations

- These are feasibility probes on plain elements and native `#sp1`, not T4 or N1. They do not cover the Button, the SP3 host surfaces, Light ↔ Dark, hover and press states, C3 → C0, the `MutationObserver` commit point, compositing over the host (T7), contrast minima, destination pairs from resolved tokens, or a name at every frame through a loading cycle.
- The colours are literal values, not `--io-*` tokens. The transitions use the default `ease` timing function.
- Headless Windows only. The frame cadence is the headless compositor's, not a display's. Playwright WebKit is not Safari.
- Sample timing depends on the machine and on concurrent load. Findings 2, 4 and 5 come from individual runs.
- The computed name is Playwright's implementation of accessible-name computation, not a browser's. Its conformance on content that differs from these cases is not established.
- No assistive technology, platform accessibility API, axe, real Safari or real forced-colours mode is involved.
