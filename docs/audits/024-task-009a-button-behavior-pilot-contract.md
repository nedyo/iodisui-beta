# Audit 024 — Task 009A Button behavior-engine pilot contract

- **Date** December 3, 2026
- **Owner** Claude Code. This is a contract assessment, not a review and not a test run.
- **Mandate** [Task 009A](../tasks/009a-button-behavior-pilot-contract.md), authorized by the Creative Director as a read-only assessment, then as a corrective assessment with documentation changes only.
- **Base** `4b727dddafce80ef4914e710031c2d9f56acfd43` on `master`, in sync with `origin/master`.
- **Method** Targeted reads of the approved legacy Button specification and the directly relevant ADRs and reviews, and a targeted search of `src/tokens/tokens.css` for the properties Button consumes. No component, runtime experiment, dependency, token, Figma or legacy change. No test in this audit has been run: every verification method below is a design.
- **Revisions** The first assessment was reported to the Creative Director in chat. Codex reassessed it as **FAIL**: three blockers and several verification clarifications (§2). The Creative Director accepted the Codex findings, the Q1–Q8 resolutions (§3) and the reduction to three parameterized specimens. A Codex corrective verification of this audit at `2508fd7` found four remaining blockers and four clarifications (§2.1); the Creative Director authorized documentation-only corrections, applied here. Four targeted assertion corrections at `2fa90b9` follow (§2.2). This audit is the complete corrected assessment.
- **Acceptance** **Accepted** by the Creative Director on December 3, 2026 at `f370111ee40e76f1a5f3b36a27d1b38c6195853d`, after the final independent Codex PASS with no remaining material blockers ([decision](../DECISIONS.md#task-009a-acceptance)). The acceptance covers the contract as written; it runs no criterion and establishes no runtime feasibility.
- **Legacy references** Citations refer to the read-only legacy checkout `E:\Dev Vibe\iodisUI` at `8ec83455c018ecb914affea4132c95381e7f85e0`. Line numbers are at that revision.

## Verdict

Button is suitable for a small, standalone behavior-engine experiment. This audit defines one fixture of three parameterized specimens, the same for the three candidates: native HTML within React, React Aria Components and Base UI. It defines 41 testable criteria, five negative controls for colour transitions, and seven adapter responsibilities, AD1–AD7, each with its own mandatory assertion. The fixture compares standalone activation, form behavior, focus, loading and the adapter work each candidate needs. It does not select an engine, commit to a public API, or change any approved legacy contract: the pilot-specific resolutions in §3 decide only how this pilot reads the contract.

## 1. Sources

| Source | Used for |
|---|---|
| `specs/components/button.md` (approved 2026-12-01) | Decisions 1–11 (line 38), Anatomy (89), API (102), States and tokens (158), Combined states (180), Allowed surfaces (211), Sizing (222), Accessibility (291), Behavior and motion (361), Tests (387) |
| `specs/components/_shared/interactive-control.md` | S1 structure, S2 focus, S3 disabled, S4 interaction and motion, S5 surfaces, S6 forced colours and target, S8 Base UI, S9 standard tests |
| ADR-0007 | Disabled exemption; `aria-disabled` must block click, Enter, Space and form submission; full ring on a focusable disabled control (Rules, line 34) |
| ADR-0008 | Label/M = Sofia Sans Medium, 16/24 Default, 14/20 Compact (line 89) |
| ADR-0010 | Focus ring as `outline` + `box-shadow` on `:focus-visible` only, never animated (line 90); ring and hit area on the unscaled element (line 109); forced colours |
| ADR-0020 | Label/M code properties: shared `font/family/text`, `font/weight/medium`, `font/letter-spacing/default`, per-style size and line height |
| ADR-0031 | Spinner motion tokens and rules; the four paths are absent from Beta |
| ADR-0038 | Surface context, `context/focus/outer` (line 80), hosts (87), rendered host-background test (120) |
| ADR-0043 | No transition on `color`, `background-color` or `border-color`; the frame test (Rules, line 27) |
| `reviews/verifier/button.md` | Figma-side verification only; no code contract added |
| Beta [ADR-0001](../adr/ADR-0001-native-css-and-framework-independent-core.md) | Base UI is no longer a required stack choice; Base UI and React Aria remain candidates |
| Beta [decision register](../DECISIONS.md) | Behavior engine unresolved; the opaque inner focus band is an unresolved design question |
| Beta `src/tokens/tokens.css` | Presence of every `--io-*` property the fixture consumes (§9) |
| Beta `tooling/tokens/browser/package-lock.json` | The existing validation-only Playwright `1.65.1` pin (Q8) |

ADR-0039 and ADR-0042 are used only through the specification's summary of them. The Codex reassessment also cites Selectors Level 4 (`:focus-visible`), CSS Transitions and the WHATWG FormData standard (the submitter-aware constructor); they were not re-read for this audit.

## 2. Review corrections applied

| Codex finding | Status after reassessment | Correction | Where |
|---|---|---|---|
| Disabled-state matrix incomplete; D2 counted `onClick` for pointer-down and mouse-down | Blocker | SP1 is the default submitter in all eight prop rows C0–C7; real mouse, touch and keyboard input and Enter from the field in every unavailable row; counters on each guarded handler; focus, blur and pointer-enter checked where applicable; submitter-aware `FormData` in the enabled rows | §4.3, D1–D4, F2–F4 |
| Loading lifecycle cases not executable; no check for a second announcement source | Blocker | Aged, initially loading and late first-mount regions; early end; disabled wins first; persistence until unmount; a document-wide single-source check. Hydration and real screen readers deferred to the code gate | L2a–L2g, §8 |
| R1 overstated the rule; colour-transition check could miss the ADR-0043 failure | Blocker | R1 compares the ring with the browser's native `:focus-visible` result in a fixed input sequence. T3 checks effective transitions, `all` included. T4 samples the fill and foreground pair every frame during the mounted Dark `info` ↔ `warning` swap. Negative control: a 120 ms colour transition must fail both | R1, T3, T4 |
| Shared CSS and adapter evidence | Still valid | Shared layer and adapter responsibilities separated, with a per-candidate record; actual host background checked | §5, T7 |
| A2, P2: boxes and motion conflated | Clarification | Resting boxes compared separately; press transform checked separately from its duration and easing | A2, P2 |
| N1: name compared once | Clarification | Name compared with the original label text at every sample throughout loading | N1 |
| T1, T5: one target dimension | Clarification | Both target dimensions at a 12 px root during press, and the 28 px Compact `sm` resting height at the default root | T5 |
| R4 | Valid | Kept as forced-colours emulation evidence | R4 |
| Fixture size | Recommendation | Eight specimens reduced to three parameterized specimens, with a coverage map | §4.2, §4.4 |
| Q1–Q8 | Rulings | Applied as approved pilot resolutions | §3 |

The first assessment also said that no code-side contract defines Label/M. That was wrong: ADR-0008 and ADR-0020 define it, and §5 uses that composition.

### 2.1 Corrective verification at `2508fd7`

Codex found the three-specimen design sufficient and Q1–Q8 recorded accurately, and found these remaining gaps. Each is corrected without new specimens:

| Codex finding | Severity | Correction | Where |
|---|---|---|---|
| T3 and T4 can pass a delayed colour change | Blocker | T3 resolves the effective transition per longhand: last matching entry, longhand, shorthand or `all`, combined duration `max(duration, 0) + delay`. T4 requires the destination pair from the first rendered sample after the commit point, using the label's foreground and the fill composited over the host, on the real render clock. Five independent negative controls: combined, `all`, foreground only, fill only (longhand and shorthand), delay only | T3, T4, negative-control table |
| L2g proves exclusivity, not that the required source exists | Blocker | `role="status"` asserted on the sibling from its first, empty insertion to its removal; a full inventory of competing sources at mount and at every mutation | L2g, AD6 |
| C7 and recovery not executable | Blocker | P1, D2, F2 and F3 run in C7 as well as C0. D5 names the exact recovery update for each unavailable row and the partial updates that must stay unavailable | P1, D2, D5, F2, F3 |
| AD1–AD7 leave candidate differences unobservable | Blocker | One mandatory assertion per responsibility: attribute probes, `data-disabled` per row, per-candidate event traces, comparison with a native reference, the corrected L2g, node identity across disabled changes | §5, §4.5 |
| Measurement details | Clarification | A3: name from content, no separate node required. L2b and L2c: empty at 99 ms, text at the first observation at exactly 100 ms. R2: ring invariance only while `:focus-visible` matches | A3, L2a–L2c, R2 |
| Test-tool feasibility | Prerequisite | Recorded as prerequisites for a separately authorized implementation preflight, not executed here | §9 |

### 2.2 Targeted assertion correction at `2fa90b9`

The Creative Director authorized four assertion corrections, applied without new specimens. All other criteria, the specimens and Q1–Q8 are unchanged.

| Correction | Where |
|---|---|
| The status sibling keeps effective polite live-region semantics throughout its lifecycle; `aria-live="off"`, other non-`polite` values, a changed or removed `role`, and exclusion from the accessibility tree fail | L2g, AD6 |
| Expected event traces by input and combined-state row; attempted input separated from delivered events; correct native suppression accepted, including implicit submission through a natively disabled default submitter | AD3 and its trace table |
| Ring invariance during the press applies while `:focus-visible` continues to match, as in R2 | P2 |
| `onPointerEnter` is asserted in C7 as well as C0 | D2 |

## 3. Pilot resolutions (approved by the Creative Director)

These apply to this pilot only. They are not permanent API commitments, they select no engine, and the legacy specification text is unchanged.

| Question | Ruling | Resolution for the pilot |
|---|---|---|
| Q1 Contract split | Amend | The split in §6–§7 applies, with A4's root hooks, K2's key timing, R1's native `:focus-visible` mechanism and L2's sibling lifecycle mandatory. Internal event names, CSS Modules and Base UI trigger vocabulary are conventions. The Base UI-specific clauses of the specification (Decision 1's "on Base UI `Button`", S8, the blocking mechanism, trigger `data-disabled`) are read as conventions, consistent with Beta ADR-0001 |
| Q2 `focusableWhenDisabled` | Accept | The fixture API keeps this name and its Combined-states semantics for all three candidates |
| Q3 Announcement source | Amend | The specification's sibling `role="status"` is the sole authored announcement source. An adapter contributes no second source, including an engine's own pending announcement |
| Q4 Key timing | Accept | Enter activates on key down and Space on key up, as natively, each exactly once |
| Q5 Focus and hover mechanism | Amend | The ring is present exactly when the browser's native `:focus-visible` matches. No fixed outcome is asserted for pointer focus. Hover looks stay inside `@media (hover: hover)` in the shared stylesheet |
| Q6 Root hooks | Accept | `data-variant`, `data-size` and `data-loading` on the native button are mandatory |
| Q7 Spinner and Label/M | Accept | A static, decorative spinner placeholder; Label/M composed from the canonical tokens (§5) |
| Q8 Browsers | Accept | Chromium, Firefox and WebKit through the existing validation-only Playwright `1.65.1` pin. No new pin |

## 4. Fixture

### 4.1 Contexts and browsers

- **Theme contexts.** `data-mode` Light or Dark × `data-density` Default or Compact on `<html>`, four contexts. `data-brand` is not set (one brand exists).
- **Where each check runs.** The token and surface checks (T1, T6) run in all four contexts. The behavior checks run in Light + Default. T4 runs in Dark, as ADR-0043 requires, and switches Light ↔ Dark.
- **Browsers.** Every criterion runs in Chromium, Firefox and WebKit, except where a criterion says that a browser cannot emulate the condition. Real Safari is out of scope.
- **Native control.** The native-HTML candidate is also the control for behavior. A failure that the native candidate shows identically in the same browser, and that comes from the browser's own behavior, is recorded as a browser finding for the Creative Director, not as an engine failure. For focus and pseudo-class states, the oracle is the native reference button (§4.5, AD5).

### 4.2 Specimens

```
<html data-mode data-density>   body: --io-color-bg-default  ← PAGE, no data-surface
  SP1  form#F (onSubmit: preventDefault; record submitter and new FormData(form, submitter))
         input#field  type=text name=note value="x"
         Button  type=submit name=intent value=save loadingLabel="Saving"  iconStart=<static svg stub>
                 "Save changes"
         [SP2 placement "form": here, after SP1]
  [SP2 placement "wrap": div style="inline-size:160px"]
  SP3  div#W data-surface=<warning|info>  background: --io-color-status-<s>-surface
         Button  variant=<param> size=md "Retry"
         div data-surface="page"  background: --io-color-bg-raised
           [SP2 placement "nested"]
```

| Specimen | Fixed | Parameters |
|---|---|---|
| **SP1 Submitter** | `type=submit`, `name=intent`, `value=save`, `loadingLabel="Saving"`, the form's default button | `variant` (default `primary`), `size` (default `md`), `iconStart` on or off, prop row C0–C7 (§4.3), mount mode (aged, initially loading, late first mount; L2) |
| **SP2 Plain** | `type` omitted | `variant` (default `secondary`), `size` (default `sm`), label (short "Cancel" or long "Send the request for approval"), placement (`form`, `wrap`, `nested`) |
| **SP3 Status host** | One mounted host and one Button | host `data-surface` (`warning` or `info`, switchable while mounted), Button `variant` (one per run) |

### 4.3 Prop rows for SP1

`L` = `loading`, `D` = `disabled`, `FWD` = `focusableWhenDisabled`. Expected values follow the specification's Combined states table (line 180).

| Row | Props | Attribute | Activation | Tab order and ring | Look | Spinner, `data-loading`, status text |
|---|---|---|---|---|---|---|
| C0 | none | — | yes | yes | by interaction state | no |
| C1 | L | `aria-disabled="true"` | blocked | yes, full ring | variant default | yes |
| C2 | L + FWD | `aria-disabled="true"` | blocked | yes, full ring | variant default | yes |
| C3 | D | native `disabled` | blocked | no | disabled | no |
| C4 | D + L | native `disabled` | blocked | no | disabled | no |
| C5 | D + FWD | `aria-disabled="true"` | blocked | yes, full ring | disabled | no |
| C6 | D + L + FWD | `aria-disabled="true"` | blocked | yes, full ring | disabled | no |
| C7 | FWD | — | yes | yes | by interaction state (FWD without D has no effect) | no |

C1–C6 are the unavailable rows. The rows are named C0–C7 so that R1–R4 stay the focus criteria.

### 4.4 Run plan and coverage of the first assessment's specimens

| First assessment | Now |
|---|---|
| S1 primary md submit with icon | SP1, C0 |
| S2 secondary sm, `type` omitted | SP2, placement `form` |
| S3 ghost lg disabled | SP1, C3 with `variant=ghost size=lg` |
| S4 danger md disabled + focusable | SP1, C5 and C6 with `variant=danger size=md` |
| S5 secondary md long label in 160 px | SP2, placement `wrap`, `size=md`, long label |
| S6 primary md, S7 ghost md on warning | SP3, `variant=primary`, then `variant=ghost`, separate runs |
| S8 secondary md in a nested PAGE card | SP2, placement `nested`, `size=md` |
| — (gap in the first assessment) | SP1, C3 with `variant=secondary`, for `color/border/disabled` |

Token sweep (T1): SP1 at C0 over 4 variants × 3 sizes × 4 contexts at rest, and over 4 variants × hover, pressed, focus, C1 and C3 at `md` in 4 contexts.

### 4.5 Harness

- Counters on each Button for `onClick`, `onMouseDown`, `onPointerDown`, `onKeyDown`, `onKeyUp`, `onFocus`, `onBlur` and `onPointerEnter`, and a native `click` listener added through `ref`.
- The form's submit counter records `event.submitter` and both `new FormData(form, event.submitter)` and `new FormData(form)`.
- `window.__fixture` sets SP1's props, the SP3 host's `data-surface`, the `<html>` mode and density, and mounts or unmounts a specimen, without moving focus.
- A document-wide `MutationObserver` logs, with timestamps, every element that carries `role="status"`, `role="alert"`, `role="log"`, an `aria-live` other than `off`, or `aria-busy`, and every text change inside one.
- Capture listeners on `window` for the AD3 and AD4 event traces, and an adapter-boundary log of the handlers received and invoked.
- **Native reference.** A plain `<button>` rendered directly by the harness with the row's attributes and the shared stylesheet, with no engine and no handlers. It is the oracle for AD5's focus and pseudo-class states. It is a reference element, not a fourth candidate.
- Real input only: Playwright mouse, keyboard and touchscreen (a touch context without hover). Input to unavailable rows uses page coordinates, not locator actions, so that actionability checks cannot skip the attempted input.
- The emulated clock for L2 only. T4 runs on the real render clock, because clock emulation replaces `requestAnimationFrame`.
- Media emulation for reduced motion and forced colours, a per-frame sampler for T4, and a static scan of the built component CSS and of the shared wrapper source.

## 5. Shared layer and adapter responsibilities

Everything in the shared layer is identical for the three candidates and is fixture code for this pilot, not a public API.

**Shared layer**

- **Harness and specimens** (§4).
- **Wrapper.** The pilot API: `variant`, `size`, `type`, `disabled`, `focusableWhenDisabled`, `loading`, `loadingLabel`, `iconStart`, `children`, `onClick`, the other guarded and unguarded handlers, `name`, `value`, `ref`. It computes effective D and L and the root hooks (`data-variant`, `data-size`, `data-loading`), and passes them to the adapter.
- **Children of the root.** `surface` (fill, border, radius, padding, gap), `label`, the `iconStart` stub (`aria-hidden` SVG, `currentColor`) and the static spinner placeholder (`aria-hidden`, `currentColor`, centred on `surface`, no animation).
- **Status sibling** and its lifecycle (L2): the next sibling of the button, visually hidden and out of flow.
- **One stylesheet** that consumes `--io-*` properties only:
  - Looks per variant and state from States and tokens (line 158). The disabled look selects `[data-disabled]:not([data-loading])`, as the specification requires (line 191).
  - Hover inside `@media (hover: hover)`. Pressed on `:active`, outside that media query.
  - The ring on `:focus-visible` of the root (ADR-0010).
  - Press scale on `surface` inside `@media (prefers-reduced-motion: no-preference)`.
  - Sizing from Sizing (line 222).
  - Forced colours.
  - No transition on `color`, `background-color` or `border-color`.
  - **Label/M:** `font-family: var(--io-font-family-text)`, `font-weight: var(--io-font-weight-medium)`, `font-size: var(--io-font-label-md-size)`, `line-height: var(--io-font-label-md-line-height)`, `letter-spacing: var(--io-font-letter-spacing-default)` (ADR-0008, ADR-0020).

**Adapter responsibilities** (candidate-specific). Each is recorded per candidate as *supplied by the engine*, *adapter glue*, or *not achievable*, with the glue's size and any conflict. Each also has a mandatory assertion, so that the shared layer cannot absorb the work and a candidate difference stays observable:

| ID | Responsibility | Assertion | Criteria |
|---|---|---|---|
| AD1 | Render exactly one native `<button>` as the root. `ref` is that button. Forward `type`, `name`, `value`, `id`, `className`, `aria-label`, `data-*` and the root hooks to it | **Probe run:** SP1 with `id="sp1"`, `className="probe"`, `aria-label="Save changes"`, `data-testid="sp1"` and `data-probe="1"`, besides its fixed `type`, `name` and `value`. Each attribute is present on the native button with exactly the passed value (`class` contains `probe`), together with `data-variant`, `data-size` and, in C1 and C2, `data-loading`, and none of them is on `surface` or any other element | A1, A4, N2 |
| AD2 | Map effective D, L and FWD to the attributes of §4.3. Set `data-disabled` on the root exactly when D or L is effective: Base UI does this itself; the others need glue | In every row C0–C7, directly on the native button: `data-disabled` is present in C1–C6 and absent in C0 and C7, together with the `disabled` or `aria-disabled` attribute of §4.3 | N4, D4 |
| AD3 | Block activation in C1–C6: pointer, touch, Enter, Space, implicit submission. Withhold the guarded handlers (`onClick`, `onMouseDown`, `onPointerDown`, `onKeyDown`, `onKeyUp`) while D or L is effective. Pass focus, blur and pointer-enter through | **Event trace** per candidate, browser, row and input, in two separate parts. **Attempted input:** the input step and its attempt proof, taken before the step (table below). **Delivered events:** the native events (`pointerdown`, `mousedown`, `keydown`, `keyup`, `click`, `submit`) seen by capture listeners on `window`, with target, `isTrusted` and their final `defaultPrevented`; the handlers the adapter received from the wrapper, and the handlers it invoked. A result counts only when the attempt proof holds; a missing proof makes the run invalid, not a pass. The delivered events must then match the expected trace for that input and row. An absent event passes only where the table expects or allows its absence, so correct native suppression by the browser passes. The shared wrapper passes every handler to the adapter unchanged and contains no blocking, `preventDefault` or `stopPropagation` (static check of the shared source) | D1, D2, F4 |
| AD4 | Activate natively: Enter on key down, Space on key up, pointer click, exactly once, delivered to `onClick` | The same event trace in C0 and C7: one trusted native `click` on the button per activation, the key event that caused it (`keydown` for Enter, `keyup` for Space), and one `onClick` invoked by the adapter | K2, P1, F2, F3 |
| AD5 | Leave the native `:focus-visible`, `:hover` and `:active` states intact, because the shared stylesheet depends on them. Any change the engine makes to focus or press handling is recorded | At every step of R1's sequence and of P1, `document.activeElement` and the matches of `:focus-visible`, `:hover` and `:active` equal those of the **native reference** (§4.5) at the same step in the same browser. A candidate that moves or drops focus fails here even when its ring agrees with its own `:focus-visible` (R1) | R1, P1, P2 |
| AD6 | Add no announcement source: no live region, `aria-live`, `role="status"`, `role="alert"` or `aria-busy`, including an engine's own pending announcement | L2g per candidate: `role="status"` with effective polite semantics on the sibling throughout its lifecycle, and no competing source in the document inventory | L2g, N3 |
| AD7 | Keep the same DOM node across loading and disabled changes (no remount) | A handle to the native button, and one to the status sibling once it exists, taken before each change, still refer to the connected elements after it: across L1 and L2c (loading), and across every D5 recovery and partial update and the row changes C0 ↔ C3, C0 ↔ C5, C3 ↔ C4 and C5 ↔ C6 (disabled) | L1, L2c, D5 |

**AD3 expected event traces.** Delivered events by input and combined-state row. In every unavailable row the adapter invokes no guarded handler, whether or not the browser delivers the native event. "Cancelled" means the event ends with `defaultPrevented` true.

| Input | Attempt proof | C0, C7 | C1, C2, C5, C6 (`aria-disabled`) | C3, C4 (native `disabled`) |
|---|---|---|---|---|
| Mouse click on the button | The step's page coordinates hit-test to the button or a descendant (`document.elementFromPoint`) | `pointerdown`, `mousedown` and one `click` on the button, then one `submit` with `submitter` = SP1; `onPointerDown`, `onMouseDown` and `onClick` invoked once each | `pointerdown`, `mousedown` and `click` delivered to the button; the `click` is cancelled; no `submit` | No `click` and no `submit`. `pointerdown` and `mousedown` equal those of the native reference in the same browser: a browser may deliver or suppress them |
| Touch tap on the button | As for the mouse click | `pointerdown` (`pointerType` `touch`) and one `click` on the button, then one `submit` with `submitter` = SP1; compatibility mouse events recorded | `pointerdown` and `click` delivered to the button; the `click` is cancelled; no `submit` | As for the mouse click |
| Enter on the button | `document.activeElement` is the button | As in AD4 and K2: `keydown`, one `click` before `keyup`, one `submit` with `submitter` = SP1 | `keydown` and `keyup` delivered to the button. Either the `keydown` is cancelled and no `click` follows, or the `click` that follows is cancelled. No `submit` | Not attempted: the button cannot take focus (K1), so the attempt proof cannot hold. Recorded as not applicable |
| Space on the button | As for Enter | As in AD4 and K2: `keydown`, `keyup`, one `click` after `keyup`, one `submit` with `submitter` = SP1 | As for Enter | As for Enter |
| Enter in `#field` (implicit submission) | `document.activeElement` is `#field` | `keydown` on `#field`, the implicit-submission `click` on SP1, one `submit` with `submitter` = SP1 | `keydown` on `#field`; the implicit-submission `click` on SP1 is delivered and cancelled; no `submit` | `keydown` on `#field`; no `click` on SP1 and no `submit`. The browser does not submit through a natively disabled default button: this native suppression is the correct result |

## 6. Acceptance criteria

All are mandatory contracts for the pilot. Sources cite the legacy specification (`spec`) by section, or an ADR.

### Anatomy and semantics

| ID | Expected | Source | Verification |
|---|---|---|---|
| A1 | The root is one native `<button>` with no `role`, never `<a>`; `ref` is that button | spec Decision 1, Accessibility | DOM; `ref instanceof HTMLButtonElement` |
| A2 | The root (`container`) has no fill, border or padding. `surface` carries fill, border, radius, padding and gap, and holds the content. At rest, the border boxes of `container` and `surface` are equal (±0) in all four contexts | spec Anatomy, Decision 4; ADR-0010; S1 | Computed styles; resting bounding boxes |
| A3 | The text of `label` contributes to the button's accessible name (name from content); `label` is never `aria-hidden`, `display: none` or `visibility: hidden`. A separate accessibility-tree node for `label` is not required. The icon SVG and the spinner are `aria-hidden`. The spinner exists only in C1 and C2 | spec Anatomy, Accessibility | Accessible name (N1); computed styles and attributes of `label`; DOM per row |
| A4 | `data-variant` and `data-size` are on the native button with the effective values, also when the props are omitted (`primary`, `md`). `data-loading` is present only in C1 and C2 | spec Attribute owner, Tests; Q6 | DOM per row and parameter |
| N1 | The accessible name equals the original label text, "Save changes", at every sample before, during and after loading, including the sample immediately after each toggle | spec Accessibility | Accessible name from the accessibility tree, sampled each frame across C0 → C1 → C0 |
| N2 | Without `type`, the type is `"button"`. `name` and `value` reach the native button | spec Decision 1, API | DOM |
| N3 | No `aria-busy`, `aria-pressed` or `role` on the button | spec API, Accessibility | DOM per row |
| N4 | Attributes per §4.3 in every row | spec Combined states | DOM per row |
| W1 | SP2 `wrap`: the long label wraps inside 160 px, stays centred, nothing is clipped, and A2 holds | spec Decision 3, Content rules | Line count > 1; scroll width ≤ client width; boxes |

### Keyboard, pointer and the disabled matrix

| ID | Expected | Source | Verification |
|---|---|---|---|
| K1 | Tab reaches SP1 in C0, C1, C2, C5, C6 and C7, and skips it in C3 and C4 | spec Combined states, Keyboard | Real Tab and Shift+Tab |
| K2 | In C0 and C7, and on SP2: Enter activates on key down (one `onClick` after key down, before key up); Space activates on key up (none after key down, one after key up). Exactly one activation per press | spec Keyboard; Q4 | Separate key-down and key-up steps; counters |
| P1 | In C0 and in C7, one click gives one `onClick`. The hover look appears only when `(hover: hover)` matches; a tap in a touch context without hover shows no hover look. The pressed look shows while the pointer or Space is held | spec Behavior; S4 | Real mouse and touch; computed fill and text per step |
| P2 | While pressed, `surface` has `transform: scale(var(--io-motion-scale-press))` under `prefers-reduced-motion: no-preference`, and no transform under `reduce`. Separately, the `surface` transition for `transform` uses `--io-motion-duration-fast` and `--io-motion-easing-standard`. The border box of `container` is unchanged during the press. While `:focus-visible` continues to match, the ring is also unchanged during the press; if the native match ends, R1 governs (R2's condition). No scale in C1–C6 | spec Behavior; ADR-0010 line 109 | Computed `transform` during mouse-down, both motion settings; computed duration and timing function; boxes at rest and pressed; ring compared with its resting value only at samples where `:focus-visible` still matches |
| D1 | In every unavailable row, C1–C6: a real mouse click, a touch tap, Enter and Space on the button (rows where it can take focus), and Enter in `#field` give zero product activations and zero submit events | spec Accessibility, Tests; ADR-0007 Rules | Counters and the submit log per row and input |
| D2 | In C1–C6, `onClick`, `onMouseDown`, `onPointerDown`, `onKeyDown` and `onKeyUp` each run zero times for each input. In C0 and in C7 each runs as the input implies. `onFocus` and `onBlur` run in every row that can take focus (C0–C2, C5–C7). `onPointerEnter` runs in C0, C1, C2, C5, C6 and C7; in C3 and C4 it is recorded, not asserted, because the approved sources do not define it | spec API, Accessibility, Tests | Per-handler counters |
| D3 | C4 and C6: native or ARIA disabled as in §4.3, the disabled look, no spinner, no `data-loading`, an empty status | spec Combined states | DOM, computed styles, status log |
| D4 | C1 and C2 compute the variant's default fill and text although `data-disabled` is set. C3–C6 compute the disabled look: `color/surface/disabled` and `color/text/disabled` in every variant, and `color/border/disabled` only on `secondary`. C5 and C6 show the full ring when focused | spec States and tokens, Decisions 6–7, Combined states; ADR-0007 | Computed styles compared with resolved tokens; SP1 C3 runs with `ghost lg` and `secondary` |
| D5 | Each unavailable row recovers by the exact prop update in the recovery table below, made in one `window.__fixture` call (one React update). After the update the button is in the target row, and a click then gives exactly one `onClick` and one submit with `submitter` = SP1, and Enter in `#field` gives one submit. Each partial update listed there leaves the button unavailable: zero activations and zero submits for the same inputs | spec Tests, Combined states | Counters and the submit log after each update; attributes per §4.3 |

**D5 recovery updates.** One `window.__fixture` call per line.

| From | Recovery update | Target | Partial updates that must stay unavailable |
|---|---|---|---|
| C1 (L) | `loading: false` | C0 | — |
| C2 (L + FWD) | `loading: false` | C7 | — |
| C3 (D) | `disabled: false` | C0 | — |
| C4 (D + L) | `disabled: false, loading: false` | C0 | `disabled: false` alone → C1; `loading: false` alone → C3 |
| C5 (D + FWD) | `disabled: false` | C7 | — |
| C6 (D + L + FWD) | `disabled: false, loading: false` | C7 | `disabled: false` alone → C2; `loading: false` alone → C5 |

### Form submission

| ID | Expected | Source | Verification |
|---|---|---|---|
| F1 | SP2 (`type` omitted, placement `form`) never submits by click, Enter or Space | spec Decision 1, Tests | Submit log |
| F2 | C0 and C7, explicit: a click, Enter or Space on SP1 submits once each. `event.submitter` is SP1, and `new FormData(form, submitter)` contains `intent=save` and `note=x` | spec Tests; FormData standard | Submit log |
| F3 | C0 and C7, implicit: Enter in `#field` submits once with `event.submitter` = SP1, and `new FormData(form, submitter)` contains `intent=save`. Control: `new FormData(form)` lacks `intent`, which proves that the submitter is what adds it | spec Accessibility, Tests | Submit log, both form-data captures |
| F4 | C1–C6: Enter in `#field` submits nothing (part of D1, listed for traceability) | spec Accessibility; ADR-0007 | Submit log |

### Loading lifecycle

| ID | Expected | Source | Verification |
|---|---|---|---|
| L1 | Turning L on and off while SP1 has focus (C0 ↔ C1): the same DOM node keeps focus. Width and height are unchanged (±0). Label and icon have `opacity: 0` and keep their space. The spinner is centred on `surface` and its colour is the variant's default text role. The fill and text stay the variant's default | spec Accessibility, States and tokens, Tests | Node handle identity; `document.activeElement`; boxes; computed styles |
| L2a | Aged region: SP1 mounted with `loading={false}` and `loadingLabel`, more than 100 ms earlier. When L starts, "Saving" is observable after the commit that sets L, with no advance of the emulated clock; when L ends, the region is emptied | spec Accessibility (lines 320–326) | Emulated clock; mutation log |
| L2b | Initially loading: SP1 mounted with L and `loadingLabel` → the region exists and is empty at mount. With the emulated clock advanced to 99 ms after the mount commit, it is still empty. With the clock advanced to exactly 100 ms and pending React work flushed, without advancing the clock further, it holds "Saving" at the first observation | spec Accessibility, Tests | Emulated clock; mutation log |
| L2c | Late first mount: SP1 mounted with neither `loading` nor `loadingLabel`, so there is no region; then one update passes both. The region mounts empty. Measured from the commit that mounts it, it is still empty at 99 ms and holds "Saving" at the first observation once the clock reaches exactly 100 ms and pending React work is flushed, without a further clock advance. Mounting it does not remount the button | spec Accessibility, Tests | Emulated clock; mutation log; node identity |
| L2d | Early end: in a fresh region (L2b, L2c), L ends at 50 ms → no text ever appears (observed to 200 ms) | spec Accessibility, Tests | Emulated clock; mutation log |
| L2e | Disabled wins first: in a fresh region, D is set at 50 ms (C4) → no text ever appears. Mounted directly in C4 → the region is empty throughout | spec Accessibility, Combined states | Emulated clock; mutation log |
| L2f | The region is the button's next sibling, stays mounted and empty after L ends while the button is mounted, and is removed with the button. It is visually hidden and out of flow: the sibling layout is the same with and without it | spec Accessibility; Q1 | DOM; boxes with and without the region |
| L2g | **The required source exists and is effectively polite:** SP1's next sibling carries `role="status"` from the mutation that first inserts it, empty, through every text update, until it is removed with the button, and keeps effective polite live-region semantics for that whole lifecycle. `aria-live` on the sibling is either absent (the implicit `polite` of `status`) or `polite`. The criterion fails if, at any point in the lifecycle, the sibling has `aria-live="off"`, `aria-live="assertive"` or any other value, if its `role` is removed or changed, or if it is excluded from the accessibility tree by `aria-hidden="true"`, `hidden`, `inert`, `display: none` or `visibility: hidden` on it or an ancestor. **No competing source:** an inventory of the whole document at initial mount, and again at every mutation during L1–L2f, finds no other authored announcement source: no other element with a live-region role (`status`, `alert`, `log`, `marquee`, `timer`), no `<output>` element, no `aria-live` other than `off`, and no `aria-busy`; and text changes only inside the sibling. Sources added by attribute changes and nodes inserted anywhere in the document, including at `<body>` level, count | spec Accessibility; Q3 | Document-wide mutation log with attribute and subtree observation; the sibling's `role`, `aria-live`, `aria-hidden`, `hidden` and `inert`, and the computed `display` and `visibility` of the sibling and its ancestors, at insertion and after every mutation; full inventory at mount and per mutation |

### Focus

| ID | Expected | Source | Verification |
|---|---|---|---|
| R1 | At every step of a fixed sequence, the ring is present exactly when `button.matches(':focus-visible')` is true in that browser. Sequence: Tab to SP1; click SP2; Tab from SP2; click SP1, then press Space; script `focus()` on SP1 after a key event, and again after a pointer event; turn L on while SP1 has focus. Repeated in C5 and C6. No fixed outcome is asserted for pointer focus | ADR-0010 line 90; spec Accessibility; S2; Selectors Level 4; Q5 | Native match versus computed `outline` and `box-shadow` at each step |
| R2 | The ring is on the root only: `outline: var(--io-stroke-focus-outer) solid var(--io-context-focus-outer)`, `outline-offset: var(--io-stroke-focus-inner)`, `box-shadow: 0 0 0 var(--io-stroke-focus-inner) var(--io-color-focus-inner)`; `surface` has no outline or shadow. The ring appears without a transition (effective, `all` included). While `:focus-visible` continues to match, the ring is unchanged when the button is also hovered or pressed; if the native match ends, R1 governs. The ring is complete in C1, C2, C5 and C6 | ADR-0010; ADR-0007; ADR-0038; S2 | Computed styles compared with resolved tokens; boxes while hovered and pressed |
| R3 | In SP3 the outer band is that host's `--io-context-focus-outer` (`warning` and `info`); in SP2 `nested` it is the PAGE value; the inner band is `--io-color-focus-inner` everywhere | ADR-0038 | Computed outline colour compared with a reference element in the same context |
| R4 | With forced colours on, the outline stays, the transparent border becomes visible, and disabled text and border (C3) use `GrayText` | ADR-0010; S6; spec Combined states | Forced-colours emulation, in each browser that supports it; real Windows Contrast Themes deferred |

### Tokens and surfaces

| ID | Expected | Source | Verification |
|---|---|---|---|
| T1 | Across the sweep in §4.4, every fill, text colour, border, radius, padding, gap, icon size, minimum size and Label/M property equals its resolved `--io-*` token. Padding is `calc(<token> - var(--io-stroke-default))`. `min-block-size` is `max(var(--io-size-control-<size>), var(--io-size-target-min))`. `surface` has `min-inline-size: var(--io-size-target-min)` | spec States and tokens, Sizing; ADR-0008; ADR-0020; S1 | Computed styles compared with a reference element that resolves the same `var()` in the same context |
| T2 | The component CSS contains no `--io-color-action-*`, `--io-color-status-*` or `--io-color-focus-outer`, no `data-surface` selector, and no raw colour or border width; `transparent` is allowed | spec Tests; ADR-0038; ADR-0010 | Static scan of the built component CSS |
| T3 | No element of the Button (root, `surface`, label, icon, spinner) has an effective transition on `color`, `background-color` or any of the four `border-*-color` longhands. Effective transition per longhand: from the computed `transition-property`, `transition-duration` and `transition-delay` lists, with the duration and delay lists repeated to the length of the property list, take the **last** entry whose name is the longhand itself, `all`, or a shorthand that contains it (`background`, `border`, `border-color`, `border-<side>`). The longhand passes only when there is no such entry, or when that entry's combined duration, `max(duration, 0) + delay`, is not above 0. A zero duration with a positive delay therefore fails | ADR-0043; spec Behavior; CSS Transitions | Computed transition lists resolved per longhand; the negative controls below |
| T4 | Runs on the real render clock, never the emulated one. On a mounted Dark SP3 Button (`primary`, then `secondary`, then `ghost`), switch the host `info` ↔ `warning` at rest, while hovered, while pressed, and in the frame after a press ends; also switch Light ↔ Dark, and go from C3 to C0 on SP1. **Commit point:** the synchronous attribute write for a host or `<html>` switch; for C3 → C0, the removal of `disabled` from the native button, seen by a `MutationObserver`. **Samples:** in every animation frame from the first one after the commit point, for at least 300 ms. Each sample takes the computed `color` of the label element, and the rendered fill: the computed `surface` fill composited over the current host fill (T7), so that a transparent `secondary` or `ghost` fill counts as the host. **Assertion:** the first sample and every later one equal the **destination** pair, the resolved fill and label foreground of the new state on the new surface and mode, exactly, and meet that pair's contrast minimum. An old pair that is still intact after the switch fails | ADR-0043 Rules; spec Tests, Accessibility contrast table | Per-frame sampler; destination pairs from resolved tokens; compositing; contrast from the samples |
| T5 | At the default 16 px root, Compact `sm` (SP2 default) is 28 px high at rest. At a 12 px root, Compact `sm` measures at least 24 px in both width and height while pressed | spec Sizing, Accessibility (target size), Tests; S6 | Boxes at rest and during mouse-down |
| T6 | SP1 and SP2 at the root take the PAGE roles; the SP3 Button takes its host's roles; SP2 `nested` takes the PAGE roles; switching the host while mounted changes the roles (T4) | ADR-0038; spec Decision 10, Allowed surfaces | Computed styles compared with resolved roles per context |
| T7 | From each Button, walking up its ancestors (the Button excluded) to the first opaque background reaches a host fill that matches the nearest `data-surface` (none = PAGE): `--io-color-bg-default` at the root, the status surface in SP3, `--io-color-bg-raised` in the nested card. **Negative control:** a raw `danger`-surface wrapper with no `data-surface` around an SP2 inside SP3 must fail | ADR-0038 line 120; spec Allowed surfaces, Tests | Ancestor walk with computed backgrounds; negative-control run |

**T3 and T4 negative controls.** Each is added on its own to a copy of the shared stylesheet, on the elements that carry the property, and each must fail both T3 and T4, independently of the others:

| Control | Added rule | Shows that |
|---|---|---|
| NC1 | `transition: color 120ms, background-color 120ms, border-color 120ms` | the combined colour transition fails |
| NC2 | `transition: all 120ms` | an `all` match fails |
| NC3 | `transition: color 120ms` only | the foreground alone fails (T4 through the label foreground) |
| NC4 | `transition: background-color 120ms` only, then, as a separate run, `transition: background 120ms` | the fill alone fails, by longhand and by shorthand |
| NC5 | `transition: color 0s 120ms, background-color 0s 120ms` | a delay with zero duration fails (T4: the old pair is still intact in the first sample) |

## 7. Implementation conventions

Recorded per candidate and compared, not passed or failed:

- Internal event names and press handling, such as an engine's press callback, as long as AD4 holds.
- Engine data attributes for hover, press or focus, as long as AD5 holds and the shared stylesheet is unchanged.
- How `data-disabled` and `aria-disabled` are produced (AD2), and how activation is blocked (AD3).
- CSS Modules or any other way of loading the shared stylesheet.
- Base UI trigger vocabulary: `render`, trigger `data-disabled`, `data-popup-open`.
- Type-level rejection of handlers and props.
- Whether the wrapper returns a fragment.

## 8. Exclusions and deferred evidence

| Excluded or deferred | Reason |
|---|---|
| Base UI trigger composition (`Menu`, `Popover`, `Dialog`, `AlertDialog` as `render`), `data-popup-open`, ADR-0042, the modal announcement rules | Depends on one engine's popup primitives; not a like-for-like comparison |
| Decision 11 (`continuous` spinner) and spinner rotation | Depends on React commit timing; ADR-0031 tokens absent; the specification says it is untried in React, Firefox and WebKit |
| Hydration of the status region | No server rendering in the pilot; code-gate evidence |
| NVDA and VoiceOver announcements | Real assistive technology; code-gate evidence |
| Type-level API tests | Wrapper API, not runtime behavior |
| The 320 px reflow, 200 % text, WCAG 1.4.12 and the 40-character word | Engine-independent layout; W1 keeps one wrapping case |
| axe, a second brand, real Safari, real Windows Contrast Themes | Deferred, as in the Phase 0C obligations; only one brand exists |
| Code Connect, Figma, IconButton, ButtonLink | Out of scope |

## 9. Blockers, missing inputs and open questions

**Token coverage.** Every `--io-*` property the fixture consumes exists in `src/tokens/tokens.css`: the 17 `context-action-*` roles and `context-focus-outer` in all five surface rules, the disabled colours, `color-focus-inner`, the status surfaces, the control sizes, radii and spacing, `size-target-min`, the icon sizes, the stroke and focus widths, `motion-scale-press`, `motion-duration-fast`, `motion-easing-standard`, and the Label/M properties. Missing: the four ADR-0031 Spinner paths. With Q7, this does not block the pilot.

**Inputs the implementation step needs (not blockers for this assessment):**

1. Exact candidate versions of React, React Aria Components and Base UI. The specification's Base UI claims are marked "source only" and need a test against a pinned version. Installing and pinning them needs separate authorization.
2. Icon and `Glyph` (ADR-0028) do not exist in Beta. The fixture uses a static SVG stub, as a fixture convention.

**Prerequisites for a separately authorized implementation preflight.** These are to be established before the pilot runs. They are not executed in this task.

1. Separate authorization, exact pinned versions of React, React Aria Components and Base UI, and confirmation against those versions of the behavior each candidate is expected to supply.
2. A preflight of the native control and the native reference on the pinned Playwright `1.65.1` build in Chromium, Firefox and WebKit, covering:
   - coordinate input to unavailable controls, so that locator actionability cannot prevent the attempted input;
   - touch delivery, and `(hover: none)`, verified separately;
   - forced-colours emulation support in each browser;
   - keyboard focus setup for R1's sequence;
   - the submitter-aware `FormData` constructor.
3. React commits and mutation logging under the emulated clock for L2, including the "pending React work flushed" step of L2b and L2c.
4. A real render clock for T4, because Playwright clock emulation replaces `requestAnimationFrame`.
5. How N1 captures the accessible name at every required sample, and what accessibility evidence the tool provides in each of the three browser engines.

**Still open (not resolved here):**

- The opaque inner focus band on coloured surfaces remains an unresolved design-review question. R2 and R3 check the current approved recipe.
- Behavior engine selection, integration boundaries and the public Button API remain unresolved technical decisions.
- Pointer-enter on a natively disabled button (D2, C3 and C4) is recorded, not asserted.

## 10. Limitations

- No criterion has been run, and no part of the tooling was checked. Feasibility is a prerequisite of the implementation preflight (§9).
- The legacy specification was written with Base UI behavior in mind. §3 reads it for this pilot without changing it; a future engine decision may need its own specification revision.
- Contrast minima in T4 come from the specification's pair table; the ratios themselves come from the token contrast report and are not recomputed here.
