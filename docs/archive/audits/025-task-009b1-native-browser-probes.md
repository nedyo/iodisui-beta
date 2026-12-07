# Audit 025 — Task 009B.1 native browser probes

**Status** Accepted by the Creative Director on December 3, 2026 at `a07e94a` ([decision](../DECISIONS.md#task-009b1-acceptance)); corrected after the independent review, see §7 and [Audit 026](026-task-009b1-corrective-maintenance.md) · **Date** December 3, 2026 · **Owner** Claude Code · **Task** [009B.1](../tasks/009b-technical-preflight.md#native-browser-probes-extension) · **Base** `8348b406c75e23d957c9d58c57353ac40de5a383` · **Experiment** [`experiments/003-button-preflight/`](../../../experiments/003-button-preflight/README.md)

## 1. Scope

The Creative Director extended Checkpoint 009B.1 on December 3, 2026 to minimal browser probes of the native control and the native reference, on the pinned Playwright `1.65.1` and its managed builds:

- coordinate mouse and touch input to enabled, native disabled and `aria-disabled` controls, bypassing locator actionability;
- hit-testing, focus preconditions, attempted input kept apart from delivered events, and activation;
- pointer-enter on a native disabled control, recorded without assuming uniform delivery;
- Tab, Shift+Tab and native `:focus-visible`;
- Enter key-down and Space key-up activation timing, single activation and native suppression;
- explicit and implicit form submission, including a disabled default submitter;
- `SubmitEvent.submitter` and `new FormData(form, submitter)`, including the submitter's name and value.

This covers [Audit 024 §9](024-task-009a-button-behavior-pilot-contract.md#9-blockers-missing-inputs-and-open-questions) item 2a, the touch-delivery half of 2b, 2d and 2e, natively. Not run: `(hover: none)` (2b, recorded as metadata only), forced-colours emulation (2c), items 1 and 3–5, React and any behavior engine. No criterion of the Audit 024 fixture is assessed: these are native baselines.

## 2. Environment

Windows 11 `10.0.26200` x64, Node `v24.13.0`, Playwright `1.65.1` loaded from the locked `tooling/tokens/browser/` package, headless, viewport 1280×720. No package, lockfile, pin or install changed.

| Route | Build | Version |
|---|---|---|
| `chromium-headless-shell` | `chromium.launch()`, Chrome Headless Shell `1255` | 159.0.8154.6 |
| `chromium-cft` | `chromium.launch({ channel: "chromium" })`, Chrome for Testing `1255` | 159.0.8154.6 |
| `firefox` | `firefox.launch()`, `1572` | 159.0 |
| `webkit` | `webkit.launch()`, `2388` | 27.2 |

## 3. Method

- **Fixture.** The 009B.1 fixture, plus form `H` with `#c5h`, an `aria-disabled` default submitter, so implicit submission through it is observed without a canceller. Form `G`'s default button stays the natively disabled `#c3`. The harness records pointer, mouse, touch, key, focus and `submit` events by window capture listeners, and enter and leave events by listeners on each button (§5, finding 3), with target, `isTrusted`, `pointerType`, `key`, click `detail` and the **final** `defaultPrevented`. It cancels every submit after recording `event.submitter`, `new FormData(form, submitter)` and `new FormData(form)`.
- **Input.** `page.mouse` and `page.touchscreen.tap` at the button's centre coordinates (a `hasTouch` context for touch), and `page.keyboard`. No locator action is used, so actionability checks cannot refuse or retarget an attempt.
- **Attempt proof, taken before each step and stored apart from the trace.** Coordinate input: `document.elementFromPoint` at the coordinates is the target. Keyboard on a button: the button is `document.activeElement`, reached by Tab. Implicit submission: the field is focused. A missing proof records the case as invalid, never as a pass.
- **Assert or observe.** Spec-defined or contract-relevant native results are asserted. Outcomes that may legitimately differ by browser (pointer focus, pointer-enter on `#c3`, delivered events on `#c3`, the effect of cancelling a key event) are recorded as observations.
- **Positive references.** `#ref` (`type=button`), `#sp1` (enabled submitter) and `#c5`/`#c5h` (native `aria-disabled`, which suppresses nothing) are run beside every unavailable case.
- **Runs.** Every case uses a fresh context. Two complete runs from clean evidence gave the same assertion results; the committed evidence is the second.

**Scripts and evidence.** [`run-probes.mjs`](../../../experiments/003-button-preflight/scripts/run-probes.mjs) runs the environment check and the four probes. Each probe writes `evidence/<route>/<probe>.json` (cases with attempt proofs, full event traces and `state()` snapshots, and every assertion and observation) and `evidence/<probe>.summary.json`.

```powershell
node experiments/003-button-preflight/scripts/run-probes.mjs
```

## 4. Results

Every assertion passed on every route; no case was invalid.

| Probe | Script | Chromium (shell) | Chromium (CfT) | Firefox | WebKit |
|---|---|---|---|---|---|
| Coordinate input | `probe-coordinate-input.mjs` | 33/33 | 33/33 | 33/33 | 33/33 |
| Focus sequence | `probe-focus-sequence.mjs` | 43/43 | 43/43 | 43/43 | 43/43 |
| Keyboard activation | `probe-keyboard-activation.mjs` | 32/32 | 32/32 | 32/32 | 32/32 |
| FormData and submitter | `probe-formdata-submitter.mjs` | 32/32 | 32/32 | 32/32 | 32/32 |
| **Total asserted** | | **140/140** | **140/140** | **140/140** | **140/140** |
| Observations recorded | | 51 | 51 | 51 | 51 |

The two Chromium routes gave identical assertions and observations.

### 4.1 Coordinate mouse and touch (asserted, all routes)

| Target | Hit test | Mouse click | Touch tap |
|---|---|---|---|
| `#ref` | `ref` | one trusted, uncancelled `click`; no submit | `pointerdown` (`touch`), one `click`; no submit |
| `#sp1` | `sp1` | one `click`; one submit of `F`, submitter `sp1`; `FormData(form, submitter)` has `intent=save`, `FormData(form)` lacks `intent` | as for the mouse |
| `#c3` (native `disabled`) | `c3` | no `click`, no submit, not focused | no `click`, no submit |
| `#c5` (`aria-disabled`) | `c5` | one `click`; one submit of `G`, submitter `c5` | as for the mouse |

`#c5` is the native reference for what an adapter must cancel: native `aria-disabled` blocks no activation.

### 4.2 Delivered events and focus (observed)

| Observation | Chromium (both) | Firefox | WebKit |
|---|---|---|---|
| Mouse on `#c3`: `pointerdown` / `mousedown` / `pointerup` / `mouseup` / `click` | 1 / 0 / 1 / 0 / 0 | 1 / 0 / 1 / 0 / 0 | 1 / 0 / 1 / 0 / 0 |
| Touch on `#c3`, besides `pointerover`/`enter`/`down`/`up`/`out`/`leave` (`touch`) | `touchstart`, `touchend`, `mouseover`, `mouseenter` | `mouseover`, `mouseenter`; no touch events | `touchstart`, `touchend`; no compatibility mouse events |
| Touch on an enabled button: compatibility events, then `click` | `mouseover`, `mouseenter`, `mousedown`, `mouseup`, `click` | same | same |
| `pointerType` of the tap's `click` | `touch` | `touch` | `mouse` |
| Mouse click or tap focuses `#ref`, `#sp1`, `#c5` | yes, on `mousedown` | yes, on `mousedown` | **no** (focus stays on `BODY`) |
| Pointer-enter on `#c3`: `pointerover` / `pointerenter` / `mouseover` / `mouseenter`, `:hover` | 1 / 1 / 1 / 1, `:hover` | 1 / 1 / 1 / 1, `:hover` | 1 / 1 / 1 / 1, `:hover` |
| `hasTouch` context: `(hover: none)` and `(pointer: coarse)` (matchMedia and the CSS probe), `(any-hover: none)` (matchMedia only; the CSS probe has no any-hover property); `maxTouchPoints` | all match; 1 | all match; 0 | all match; 0 |

Pointer-enter on the enabled and `aria-disabled` buttons was asserted: each of the four boundary events once. On `#c3` it is recorded, not asserted (Audit 024 §9); in these builds it is uniform. The `hasTouch` media row is metadata; `(hover: none)` is not assessed.

### 4.3 Tab, Shift+Tab and `:focus-visible`

Asserted on every route: Tab from the document start visits `field`, `sp1`, `sp2`, `field-g`, `c5`, `field-h`, `c5h`, `ref`, skipping `#c3`; Shift+Tab reverses it; every button reached by Tab or Shift+Tab matches `:focus-visible` and shows the R2 outline; and at every step of every sequence, on every button, the outline is present exactly when `:focus-visible` matches.

R1's sequence on `#sp1` and on `#c5` (observed; `active` / `:focus-visible`):

| Step | Chromium (both) | Firefox | WebKit |
|---|---|---|---|
| Tab to target | target / true | target / true | target / true |
| Click `#sp2` | `sp2` / false | `sp2` / false | `BODY` |
| Tab after that click | `field-g` | `field-g` | `field-g` (apparently from the click point, since `#sp2` was not focused) |
| Click target | target / false | target / false | `BODY` |
| Space | target / **true** | target / **false** | `BODY` |
| Script `focus()` after a key event | target / true | target / true | target / true |
| Script `focus()` after a pointer event (click on the page background at 6,6) | target / true | target / true | target / true |

### 4.4 Keyboard activation (asserted, all routes)

On `#sp1`, `#sp2`, `#c5` and `#ref`, focused by Tab:

- **Enter:** exactly one trusted `click` after `keydown` and before `keyup`, none after `keyup`; trace order `keydown` < `click` < `keyup`.
- **Space:** no `click` after `keydown`; exactly one after `keyup`; trace order `keyup` < `click`.
- **Submits:** `#sp1` submits `F` with submitter `sp1` and `intent=save`; `#sp2` (type omitted) submits `F` with submitter `sp2` and `plain=cancel`; `#c5` submits `G` with submitter `c5`; `#ref` submits nothing. The keyboard `click` has `detail` 0 (observed).
- **Cancelled `click`** (Enter or Space on `#sp1`): the `click` is delivered with `defaultPrevented` true and nothing is submitted.

Observed, identical on all routes: cancelling Enter's `keydown`, Space's `keydown` or Space's `keyup` on `#sp1` suppresses the activation: no `click`, no submit.

### 4.5 Submission and `FormData` (asserted, all routes)

| Case | Result |
|---|---|
| Constructor support; `SubmitEvent` exposed; every submit event is a `SubmitEvent` | yes |
| `FormData(F, #sp1)` / `(F, #sp2)` | `note=x, intent=save` / `note=x, plain=cancel` |
| `FormData(F)` / `(F, null)` | `note=x` |
| `FormData(F, #ref)` (`type=button`) | `TypeError` |
| `FormData(F, #c5)` (owned by `G`) | `NotFoundError` |
| `FormData(G, #c5)` (`aria-disabled`) | `note=y, intent=save` |
| `FormData(G, #c3)` (disabled submitter) | `note=y`: the disabled submitter is skipped |
| Pointer click on `#sp1` / `#sp2` | one submit, submitter `sp1` / `sp2`, with its name and value |
| `F.requestSubmit(#sp1)` / `F.requestSubmit()` | submitter `sp1` with `intent=save` / submitter `null` |
| Enter in `#field` (default `#sp1`) | `keydown` on `#field`, one trusted `click` on `#sp1` (`detail` 0), one submit, submitter `sp1`; `FormData(form, submitter)` has `intent=save`, `FormData(form)` lacks it; order `keydown` < `click` < `submit` |
| Enter in `#field-g` (default `#c3`, native `disabled`) | `keydown` on the field; no `click` on `#c3`, no submit: native suppression |
| Enter in `#field-h` (default `#c5h`, `aria-disabled`) | one `click` on `#c5h`, one submit, submitter `c5h` |
| Enter in `#field-h`, `click` cancelled | the `click` is delivered with `defaultPrevented` true; no submit |

## 5. Findings

1. **Unavailable-control traces are feasible natively.** Coordinate input reaches every control with a valid hit test, without locator actionability. In all four routes the native disabled button receives `pointerdown` and `pointerup` but no `mousedown`, `mouseup` or `click`, is never focused, and suppresses implicit submission. AD3's C3/C4 column ("may deliver or suppress") is consistent with this, and the delivered pointer events are uniform here.
2. **Native `aria-disabled` suppresses nothing.** Mouse, touch, Enter, Space and implicit submission all activate and submit through `#c5`/`#c5h`. Cancelling the `click` (or the `keydown`, or Space's `keyup`) suppresses activation and submission in every route. This confirms the mechanisms AD3 relies on.
3. **Harness constraint: enter events.** In Chromium and WebKit a window capture listener does not see a button's `pointerenter` or `mouseenter` unless the button itself has an enter listener; one on `body` does not help. Firefox always dispatches them. The diagnostic is `probe-coordinate-input.mjs` (`enter-listener.*`). D2's `onPointerEnter` evidence must therefore be collected by a listener on the element, not by window capture alone. The first harness version missed these events in Chromium and WebKit for this reason; it was corrected before the recorded runs.
4. **WebKit (Playwright build) does not focus buttons on mouse click or tap.** Focus stays on `BODY`, so `:focus-visible`, `:focus` and Space after a click differ from Chromium and Firefox. AD5 compares a candidate with the native reference in the same browser, so this is expected input for AD5, not a failure; R1 asserts no pointer-focus outcome.
5. **Space after pointer focus differs.** Chromium starts matching `:focus-visible` on the Space press, Firefox does not. Script `focus()` after a key event and after a pointer event matched `:focus-visible` in all routes.
6. **WebKit drops an author `box-shadow` on a native-appearance button.** With `appearance: auto` the computed `box-shadow` is `none`; with `appearance: none` or an author background it is kept. Chromium and Firefox keep it. On the native fixture buttons the R2 inner band therefore does not render in WebKit while the outline does. The probes assert the outline against `:focus-visible` and record the band separately. R2 and R3 must check the band on the component's own surface, which sets its own background, and the native reference oracle should use `:focus-visible` and the outline, not the band.
7. **Touch is emulated, and differs in detail.** `page.touchscreen.tap` works in a `hasTouch` context on every route. On the native disabled button Firefox delivers no touch events and WebKit no compatibility mouse events. WebKit reports the tap's `click` as `pointerType` `mouse`. Trace expectations for touch must not require these details to agree across browsers.
8. **Type omitted submits natively.** `#sp2` submits by click, Enter and Space. F1 ("SP2 never submits") must come from the component setting `type="button"`.
9. **Playwright WebKit on Windows tabs to buttons.** Real Safari does not by default; that check remains the deferred Phase 0C obligation.

## 6. Limitations

- Playwright-managed builds on Windows, headless, at one viewport. WebKit is Playwright's WebKit 27.2 build, not Safari. No real Safari, macOS, iOS, Android or touch hardware.
- Input is synthesized through the automation protocols; events are trusted, but no operating-system input path is exercised. Touch is emulation (`hasTouch`), with one touch point.
- One press per case: no key auto-repeat, held Enter, drag-off or `pointercancel`, multi-touch, long press, or keys other than Tab, Shift+Tab, Enter and Space.
- The centre point only; the native buttons have no descendants, so hit tests on descendants (icon children) are untested.
- Timestamps are recorded but not compared; order is the log order.
- Not run: `(hover: none)` behavior, forced colours, render clock, accessibility evidence, candidate engines and React. Every result is a native baseline, not an Audit 024 criterion result.
- Pointer-enter on `#c3` is uniform in these builds and may change with browser versions; it stays recorded, not asserted.

## 7. Corrections after the independent review

An independent Codex review returned PASS WITH FINDINGS. The five findings were corrected on December 3, 2026 in a bounded maintenance pass, with regression checks for each false-pass condition: [Audit 026](026-task-009b1-corrective-maintenance.md).

- Keyboard and implicit-submission order assertions now require every event to be present (§4.4, §4.5). The Space order is now `keydown` < `keyup` < `click`.
- R1's two click steps now store their hit-test proofs in the evidence (§4.3).
- An unmatched route filter, or a route that runs no case or no assertion, now fails the run (§3).
- The readiness check now enforces the approved Playwright and browser versions (§2).
- The `(any-hover: none)` row of §4.2 is corrected: it was measured by `matchMedia` only.

The corrective run reproduced every result of §4: 140/140 assertions on each route and the same 764 recorded results (assertions and observations, by kind, outcome, expected and actual value). The findings of §5 are unchanged.
