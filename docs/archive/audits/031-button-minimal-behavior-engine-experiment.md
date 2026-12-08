# Audit 031 — Button Minimal Behavior Engine Experiment

- **Date** December 7, 2026
- **Owner** Claude Code. Implementation evidence. This is not an independent review.
- **Mandate** The Creative Director approved the [strategic decision](../DECISIONS.md#button-minimal-behavior-engine-strategy) after a joint assessment by Codex, Claude Code and ChatGPT, and authorized this experiment to close two evidence gaps. Its brief is the *Active task* in the [project state](../PROJECT_STATE.md#active-task).
- **Base** `fe974f6a88e3578a046702be16e14445c7688b84` on `master`, in sync with `origin/master`.
- **Status** Completed and accepted by the Creative Director on December 7, 2026 at `ffd089b`, after an independent Codex PASS WITH FINDINGS with no material blockers (§10).
- **Reused** The Task 009B.4 runtime and its exact pins, the build, the four managed Playwright `1.65.1` routes with the readiness gate, the shared measuring harness `capability-harness.jsx` (byte-identical to Chunk 3, asserted), and the Chunk 3 row classifier `classifyCandidateRow`. No new harness, dependency, pin or preflight.

## 1. Verdict

Both gaps are closed on all four routes, and both configurations meet every gate.

- **Native HTML within React with a minimal guard.** Seven marked glue lines express loading and focusable-disabled. They supply exactly-once activation when the button is enabled, and complete blocking when it is unavailable, implicit submission included. Keyboard focusability, focus retention, a stable name and recovery hold, with no added announcement source.
- **Base UI with loading mapped through `disabled` and `focusableWhenDisabled`.** Two marked glue lines give the same outcomes, which confirms the loading mapping inferred in Audit 030.

Neither configuration needed conflict code in this scope. Base UI saves about five lines of guard. It costs one runtime dependency with eight transitive packages, 2.8 KB minified and gzipped, and the existing `tabindex="0"` and event-mechanism differences.

**Recommendation for Button:** confirm native HTML as the implementation choice, and keep Base UI as the comparative candidate for components where native HTML is not sufficient (§7).

This audit claims no WCAG 2.2 AA conformance (§8).

## 2. Scope

| | |
|---|---|
| Configurations | `native-guard`: [`candidate-native-guard.jsx`](../../../experiments/003-button-preflight/runtime/src/candidate-native-guard.jsx), a native `<button>`. `base-loading`: [`candidate-base-loading.jsx`](../../../experiments/003-button-preflight/runtime/src/candidate-base-loading.jsx), Base UI 1.9.0 `Button` with public props only |
| Specimen | One submit button `#cand` (`type=submit name=intent value=save`, "Save changes") and one text field `#field` (`note=x`) in form `F` |
| States (Audit 024 §4.3) | C0 enabled; C1 loading; C4 disabled over loading; C5 focusable-disabled; C7 `focusableWhenDisabled` alone, as the recovery target of C5; recovery by Audit 024 D5's updates |
| Routes | Chrome Headless Shell and Chrome for Testing 159.0.8154.6, Firefox 159.0, WebKit 27.2 |
| Out of scope | Production component, styling and root hooks (`data-loading`, `data-variant`, `data-size`), spinner, status sibling and its L2 lifecycle, SP2 and SP3, the 41-criterion suite, AD5 sequences, React Aria, the Dialog pilot and engine selection |

**Mappings.** The harness key `pending` is Audit 024's L.

- **`native-guard`.**
  - D without FWD, with or without L, renders native `disabled` (C3, C4).
  - Any other unavailable row renders `aria-disabled="true"` and cancels the button's `click` with `preventDefault()` (C1, C2, C5, C6).
  - In every unavailable row the guarded handlers `onClick`, `onMouseDown`, `onPointerDown`, `onKeyDown` and `onKeyUp` are withheld. This includes the `onPointerDown` that React invokes on a natively disabled button (Audit 030 finding 3).
- **`base-loading`.**
  - Base UI receives `disabled={D || L}` and `focusableWhenDisabled={FWD || (L && !D)}`. D wins over L.
  - DOM and handler props pass through unchanged.

## 3. Method

[`probe-button-engine.mjs`](../../../experiments/003-button-preflight/scripts/probe-button-engine.mjs) builds both bundles and asserts the pins, production React, the bundled packages and byte-identical rebuilds. It then runs two complete runs per route.

**Rows.** Each case runs in a fresh context:

- Tab and Shift+Tab, with `:focus-visible` read where Tab reaches the button.
- A mouse click and a touch tap at hit-tested coordinates.
- Enter and Space on the button, as separate key-down and key-up steps, where Tab reaches it.
- Enter in `#field`, which is implicit submission.
- In C4, a click and a tap on the native reference, which the shared classifier requires.

Each row is classified by `classifyCandidateRow` (Chunk 3, unchanged).

**State changes.** Each runs in one page, focused by Tab first:

| Change | Updates |
|---|---|
| Loading on and off | C0 → C1 → C0 |
| Focusable-disabled and recovery | C0 → C5 → C7 |
| Disabled over loading, recovery in one update | C0 → C1 → C4 → C0 |
| Audit 024 D5's partial update, from a fresh C4 | C4 → C1 by `disabled: false` alone → C0 |

At every step the probe records node identity, `document.activeElement`, `:focus-visible`, attributes, Playwright's computed name and role, and the announcement-source scan. The document-wide inventory runs from before the first render.

- **Unavailable steps.** Enter and Space on the focused button, a click, and Enter in `#field`.
- **After recovery.** Enter, Space, a click and Enter in `#field`, each exactly once.

**Gates (asserted).** The task's six verification points:

- exactly-once activation, with `submitter` SP1 and `intent=save` and `note=x` in `FormData(form, submitter)`, and no `intent` in `FormData(form)`, with Enter's `onClick` on key down and Space's on key up;
- zero activation, submission and guarded-handler calls when unavailable, implicit submission included, with `onFocus` unguarded;
- Tab and Shift+Tab reaching the button exactly in C0, C1, C5 and C7, with `:focus-visible` matching;
- focus kept on the same node across loading on and off and across focusable-disabled and its recovery;
- the computed name "Save changes" with role `button` at every step;
- no announcement source at any step and none inserted;
- recovery to enabled behavior.

A missing attempt proof makes the run invalid, never a pass. Every input on a page is attempted with its proof.

**Recorded, not asserted.** These follow Audit 024 Amendment 1 §11.3 and §11.4 and this task's brief:

- the delivered event traces and the shared classifier's written-AD3-trace and `data-disabled` results;
- Base UI's C7 `aria-disabled="false"`;
- the focus result of disabling a focused loading button.

## 4. Results

| Route | `button-engine` |
|---|---|
| Chrome Headless Shell 159.0.8154.6 | PASS 85/85 |
| Chrome for Testing 159.0.8154.6 | PASS 85/85 |
| Firefox 159.0 | PASS 85/85 |
| WebKit 27.2 | PASS 85/85 |

- **Runs.** Two complete runs per route gave identical canonical results, and the outcome matrix is identical on all four routes.
- **Cross-route differences.** The diagnostic traces differ only in WebKit, which reports a tap's `click` with `pointerType` `"mouse"`. This is a raw event detail and no gate.
- **Self-test.** Rerun unchanged: 381/381.
- **Chunk 3 bundles.** `node runtime/build.mjs --candidates` still produces them at the Audit 030 sizes: native 714,165, React Aria 833,351 and Base UI 739,845 bytes.

| Outcome (both configurations, every route) | `native-guard` | `base-loading` |
|---|---|---|
| C0, C7: click, tap, Enter (key down), Space (key up), implicit submission each activate once with SP1 as submitter and the payload | meets | meets |
| C1, C4, C5: zero activation, zero submission, zero guarded handlers, implicit submission included (D1, D2, F4) | meets | meets |
| K1: Tab and Shift+Tab reach C0, C1, C5, C7 with `:focus-visible`, skip C4; `onFocus` runs where focusable | meets | meets |
| State attribute: `aria-disabled="true"` in C1, C5; native `disabled` in C4 | meets | meets |
| Focus and `:focus-visible` kept on the same node: loading on and off, C0 → C5 → C7 | meets | meets |
| Name "Save changes", role `button`, at every step of every change | meets | meets |
| Announcement sources in the document, at any step | 0 | 0 |
| Recovery: C1 → C0, C5 → C7, C4 → C0 in one update, C4 → C1 → C0 (partial update stays blocked) | exactly once per input | exactly once per input |
| *Recorded:* disabling the focused loading button (C1 → C4) | focus to `<body>` | focus to `<body>` |
| *Recorded:* written AD3 trace (diagnostic under §11.3) | meets in C1, C4, C5 | departs: C1 and C5 mouse click (cancelled `pointerdown`, so no `mousedown`); C4 click and tap (`pointerdown` cancelled where the native reference delivers it) |
| *Recorded:* attributes beyond the state attribute | none | `tabindex="0"` in every row; `data-disabled` in C1, C4, C5 (also in loading); `aria-disabled="false"` in C7 |

How each configuration blocks:

- **`native-guard`**, when unavailable and focusable: the browser delivers `pointerdown`, `mousedown` and the trusted `click`, and the guard cancels the `click`. The browser fires implicit submission's `click` at the default button, and the guard cancels it too, so the form is not submitted.
- **`base-loading`**: Base UI cancels `pointerdown` and `keydown` itself, and also the `click`.

Each in-page recovery check registers exactly one activation through the same counters that read zero while the button is unavailable, so a broken counter cannot pass the blocked checks.

## 5. Comparison

Classes follow Audit 024 §11.2: *supplied*, additive *glue*, *conflict*. Sizes are descriptive, not thresholds.

| | Native HTML within React + guard | Base UI 1.9.0 + loading mapping |
|---|---|---|
| Behavior owned by iodisUI | The unavailable state: `aria-disabled` in the focusable unavailable rows, the `click` cancel, withholding the five guarded handlers, D over L. 7 marked lines of 16 code lines | Mapping L onto `disabled` and `focusableWhenDisabled`, D over L. 2 marked lines of 12 code lines |
| Supplied | By the browser: activation, Enter and Space timing, form submission, submitter and payload, focus, `:focus-visible`, native `disabled` | By Base UI: blocking of every tested input, guarded-handler suppression (including `onPointerDown`), `aria-disabled`, `data-disabled`, `type="button"` default. By the browser: as for native |
| Additive glue still needed in a production Button (not measured) | `type="button"` default for an omitted `type` (Audit 030 finding 2); root hooks `data-loading`, `data-disabled` | Root hooks `data-loading` (Base UI's `data-disabled` cannot tell loading from disabled) |
| Library conflicts | None: no library | None in this scope. Standing from Audit 030 finding 7: the added `tabindex="0"` changes WebKit pointer focus in the enabled rows; correcting it would be conflict under PD-4, and its feasibility is unverified |
| Event-mechanism differences from the native reference (diagnostic) | None | Cancelled `pointerdown`: no `mousedown` on a mouse click in focusable unavailable rows; C4's `pointerdown` differs from the native reference (Audit 030 finding 4, now also in the loading rows) |
| Bundle (unminified as tested / minified / minified + gzip) | 714,820 / 228,477 / 71,441 bytes; 12 modules; React, ReactDOM, scheduler only | 740,039 / 235,941 / 74,243 bytes; 40 modules; adds `@base-ui/react`, `@base-ui/utils`, `@floating-ui/utils`. Delta +7,464 minified, +2,802 minified + gzip |
| Dependency cost | None | One runtime dependency, `@base-ui/react` 1.9.0, installing 8 transitive packages (`@babel/runtime`, `@base-ui/utils`, `@floating-ui/core`, `/dom`, `/react-dom`, `/utils`, `reselect`, `use-sync-external-store`); about 18 MB on disk for `@base-ui`; its release cadence and peer ranges to track |

Both bundles contain the same shared harness, so the delta is Base UI's Button path.

Raw event sequences, pointer-focus parity and semantically equivalent attributes, such as `aria-disabled="false"` and `data-disabled`, are recorded here but are not selection gates, as the brief requires.

## 6. Findings

1. **A minimal native guard is sufficient for Button's unavailable states.** `aria-disabled="true"`, a `click` cancel and handler withholding block the mouse click, the tap, Enter, Space and implicit submission, and keep the button focusable, on all four routes. The guard needs no `keydown` handling. Implicit submission is blocked because the browser routes it through the default button's cancellable `click`.
2. **Base UI's loading mapping works as Audit 030 inferred.** `disabled` with `focusableWhenDisabled` gives C1 the specified attribute, blocking, focusability and focus retention. D wins over L by withholding `focusableWhenDisabled`. Base UI's mechanism (cancelled `pointerdown` and `keydown`) differs from the native reference's events, but not in outcome.
3. **Shared outcomes are identical.** Focus and `:focus-visible` survive loading on and off and the focusable-disabled change and its recovery. The node is kept, the computed name is stable, and neither configuration adds an announcement source. Disabling a focused loading button sends focus to `<body>` in both, as a natively disabled button does. The recovery update does not move focus.
4. **Base UI's main contribution is about five lines.** Base UI supplies the guard that native HTML needs, about 5 lines. It cannot express loading by itself, still needs the `data-loading` hook, and keeps its `tabindex="0"` side effect and event-mechanism differences.

## 7. Recommendation for Button

- **Native HTML.** Confirm it as the Button implementation choice. The browser supplies activation, keyboard timing, form submission and focus. iodisUI owns a small, auditable guard for the unavailable states, consistent with the manifesto's delegation principle.
- **Base UI.** Keep it as the comparative candidate, not as Button's engine. For Button it removes about five lines of guard, at the cost of a runtime dependency, the `tabindex="0"` WebKit pointer-focus consequence in the enabled rows, and its event-mechanism differences.
- **Before production.** Re-verify the guard inside the real Button against the relevant Audit 024 regression inventory items, after their relevance review. These include the `type` default, root hooks, status sibling and L2 lifecycle, styling, and the deferred accessibility obligations.
- **Not decided here.** System-wide behavior engine selection waits for the Dialog pilot.

## 8. Limitations

- **Accessibility.** No WCAG 2.2 AA conformance is claimed.
  - Names come from Playwright's DOM computation per round trip only (Audit 028).
  - Announcement sources are inventoried in the DOM. Nothing shows platform accessibility API exposure or assistive-technology delivery.
  - The authored status sibling of Q3 is not present, so "no competing source" means only that neither configuration adds one.
- **Not exercised.**
  - Styling, the ring's computed look, the spinner, L2, AD5 sequences and pointer-focus parity.
  - SP2 and SP3, and rows C2, C3 and C6. Audit 030 measured C3 for Base UI and for the unguarded native control.
  - Long presses, repeated activation while a submit is pending, and Suspense or transitions.
- **Environment.** Headless Windows; Playwright WebKit is not Safari; touch is emulated; React 19.3.1 production build only.
- **Glue count.** Lines marked `glue:` in a disposable fixture are descriptive, not a production size. The harness's handler set stands in for a consumer's handlers.
- **No new negative control.** The new outcome predicates rest on the same counters that the recovery checks show registering activations in the same page. The row classifier keeps its self-tested Chunk 3 controls.

## 9. Validation

From the workspace root, after the existing runtime install (`npm ci --ignore-scripts --prefix experiments/003-button-preflight/runtime`) and a readiness record:

```powershell
node experiments/003-button-preflight/scripts/probe-button-engine.mjs
```

```powershell
node experiments/003-button-preflight/scripts/selftest.mjs
```

| Check | Result |
|---|---|
| `probe-button-engine.mjs` | PASS 85/85 on each of four routes; cross-route matrix identical |
| `selftest.mjs` | PASS 381/381, unchanged |
| `build.mjs --candidates` | Chunk 3 bundles unchanged in size |
| `git diff --check` | clean |

Evidence: [`button-engine.summary.json`](../../../experiments/003-button-preflight/evidence/button-engine.summary.json) and `evidence/<route>/button-engine.json`.

## 10. Independent review and acceptance

**Verdict.** The targeted independent Codex review of this audit and the experiment at `ffd089b2cada962eae00af2cde3d809f673856ab` returned **PASS WITH FINDINGS**, with no material blockers. Codex confirmed that the experiment can close on Creative Director acceptance, with no correction or rerun needed.

**Non-blocking finding.** The transition probe checks that the inputs it generates were attempted, and records the state attributes without asserting them ([`probe-button-engine.mjs`](../../../experiments/003-button-preflight/scripts/probe-button-engine.mjs), line 191). During the partial recovery (C4 → C1 by `disabled: false` alone), it exercises the click and implicit submission while the button is unfocused. The saved evidence confirms that both configurations enter the expected focusable loading state and stay blocked. Keyboard focus and blocking in loading are verified by the separate loading cases (C0 → C1 → C0 and the C1 rows). Recorded, not corrected.

**Acceptance.** On December 7, 2026 the Creative Director formally accepted this audit and the experiment at `ffd089b` ([decision](../DECISIONS.md#button-minimal-behavior-engine-experiment-acceptance)):

- Native HTML with a minimal unavailable-state guard is the implementation foundation for Button.
- Base UI and React Aria remain candidates for complex components.
- System-wide behavior engine selection remains unresolved, pending the Dialog pilot.
- WCAG 2.2 AA remains the accessibility target.
- Production Button implementation and accessibility validation remain separate, unauthorized work.

**Closure.** Documentation only. Nothing was rerun; the code, the probe evidence and the results of §4 are those at `ffd089b`.

**Preserved, not resolved.** The limitations of §8; the pre-production re-verification of §7 against the relevant Audit 024 regression inventory items, after their relevance review; production accessibility validation; the Phase 0C obligations. No WCAG 2.2 AA conformance is claimed.
