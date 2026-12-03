// Task 009B.1 probe (Audit 024 §9 item 2d): real Tab and Shift+Tab order, native :focus-visible at every stop, and
// the keyboard focus setup of R1's sequence on the native buttons, with state() at every step. The invariant asserted
// at every step: the R2 ring of preflight.css is present on a button exactly when it matches :focus-visible. Keyboard
// focus outcomes are asserted; pointer and script focus outcomes are recorded (R1 asserts no fixed pointer outcome).
//   node experiments/003-button-preflight/scripts/probe-focus-sequence.mjs [route-or-engine ...]
import { NEUTRAL, attemptAt, openFixture, runProbe, state } from "./lib/engines.mjs";

// Tabbable controls in tree order: #c3 (native disabled) is skipped; #c5 and #c5h (aria-disabled) stay focusable.
const ORDER = ["field", "sp1", "sp2", "field-g", "c5", "field-h", "c5h", "ref"];

// The outline is asserted against :focus-visible. The inner band is recorded per step: on a native-appearance button
// Playwright WebKit drops the author box-shadow (see the native-appearance case), which is not a :focus-visible result.
function ringInvariant(rec, id, st) {
  const mismatched = Object.entries(st.buttons).filter(([, b]) => b.ring !== b.focusVisible).map(([k]) => k);
  rec.assert(`${id}.ring-iff-focus-visible`, "R2 outline present exactly when :focus-visible matches, on every button", [], mismatched);
}

const snap = (st) => ({ active: st.active, focusVisible: st.buttons[st.active]?.focusVisible ?? null,
  ring: st.buttons[st.active]?.ring ?? null, innerBand: st.buttons[st.active]?.innerBand ?? null,
  focus: st.buttons[st.active]?.focus ?? null });

// Diagnostic: does an author box-shadow compute on a native-appearance button, and with native appearance removed?
async function nativeAppearanceBand(browser, rec) {
  const { context, page } = await openFixture(browser);
  try {
    const r = await page.evaluate(() => {
      const mk = (css) => {
        const b = document.createElement("button"); b.type = "button"; b.textContent = "probe"; b.style.cssText = css;
        document.body.append(b); const v = getComputedStyle(b).boxShadow; b.remove(); return v;
      };
      return { fixtureButtonAppearance: getComputedStyle(document.getElementById("sp1")).appearance,
        appearanceAuto: mk("box-shadow: 0 0 0 2px #ffffff"),
        appearanceNone: mk("appearance: none; box-shadow: 0 0 0 2px #ffffff"),
        authorBackground: mk("background: #eeeeee; box-shadow: 0 0 0 2px #ffffff") };
    });
    rec.observe("inner-band.native-appearance", "computed box-shadow on a button: native appearance, appearance none, author background", r);
    return { id: "inner-band.native-appearance", result: r };
  } finally { await context.close(); }
}

async function clickAt(page, target) {
  const a = await attemptAt(page, target);
  if (!a.proof) return a;
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.up();
  return a;
}

async function tabOrder(browser, rec) {
  const { context, page } = await openFixture(browser);
  try {
    const forward = [], backward = [];
    for (let i = 0; i < ORDER.length; i++) {
      await page.keyboard.press("Tab");
      const st = await state(page);
      ringInvariant(rec, `tab.${i + 1}`, st);
      forward.push(snap(st));
    }
    for (let i = 0; i < ORDER.length - 1; i++) {
      await page.keyboard.press("Shift+Tab");
      const st = await state(page);
      ringInvariant(rec, `shift-tab.${i + 1}`, st);
      backward.push(snap(st));
    }
    rec.assert("tab.order", "Tab from the document start visits the tabbable controls in tree order, skipping #c3",
      ORDER, forward.map((s) => s.active));
    rec.assert("shift-tab.order", "Shift+Tab from #ref visits them in reverse", ORDER.slice(0, -1).reverse(), backward.map((s) => s.active));
    const buttonStops = [...forward, ...backward].filter((s) => s.focusVisible !== null);
    rec.assert("tab.focus-visible", "every button reached by Tab or Shift+Tab matches :focus-visible and shows the ring",
      buttonStops.map((s) => ({ active: s.active, focusVisible: true, ring: true })),
      buttonStops.map((s) => ({ active: s.active, focusVisible: s.focusVisible, ring: s.ring })));
    rec.assert("tab.c3-skipped", "native disabled #c3 is never focused", false, [...forward, ...backward].some((s) => s.active === "c3"));
    rec.observe("tab.inner-band", "inner box-shadow band computed at each button stop (R2 recipe; not a :focus-visible result)",
      buttonStops.map((s) => ({ active: s.active, innerBand: s.innerBand })));
    return { id: "tab-order", forward, backward };
  } finally { await context.close(); }
}

// R1's sequence for target T (SP1, then the C5-shaped #c5): Tab to T; click SP2; Tab from SP2; click T, then press
// Space; script focus() on T after a key event, and again after a pointer event. (Loading is not native: not run.)
async function r1Sequence(browser, rec, T) {
  const { context, page } = await openFixture(browser);
  const steps = [];
  const step = async (name, extra = {}) => {
    const st = await state(page);
    ringInvariant(rec, `r1.${T}.${name}`, st);
    steps.push({ step: name, ...snap(st), ...extra, all: st });
    return st;
  };
  try {
    let tabs = 0;
    while ((await state(page)).active !== T && tabs < 12) { await page.keyboard.press("Tab"); tabs++; }
    const s1 = await step("tab-to-target", { tabs });
    rec.assert(`r1.${T}.tab-to-target`, `Tab reaches #${T}, which matches :focus-visible`, { active: T, focusVisible: true },
      { active: s1.active, focusVisible: s1.buttons[T].focusVisible });

    const a2 = await clickAt(page, "sp2");
    // The hit-test proof is persisted with the step, pass or fail, and a failed proof makes the case invalid.
    if (!a2.proof) rec.invalid(`r1.${T}.click-sp2.attempt`, "coordinates hit-test to #sp2", a2);
    await step("click-sp2", { attempt: a2 });

    await page.keyboard.press("Tab");
    const s3 = await step("tab-from-sp2");
    rec.observe(`r1.${T}.tab-from-sp2`, "Tab after the pointer click on #sp2 (depends on whether the click focused #sp2)", snap(s3));

    const a4 = await clickAt(page, T);
    if (!a4.proof) rec.invalid(`r1.${T}.click-target.attempt`, `coordinates hit-test to #${T}`, a4);
    await step("click-target", { attempt: a4 });

    await page.keyboard.press(" ");
    await step("space");

    await page.keyboard.press("Tab");
    await step("key-event-before-script-focus");
    await page.evaluate((t) => document.getElementById(t).focus(), T);
    const s6 = await step("script-focus-after-key");
    rec.assert(`r1.${T}.script-focus-after-key.active`, `script focus() moves focus to #${T}`, T, s6.active);

    await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    await page.mouse.down();
    await page.mouse.up();
    await step("pointer-event-before-script-focus");
    await page.evaluate((t) => document.getElementById(t).focus(), T);
    const s7 = await step("script-focus-after-pointer");
    rec.assert(`r1.${T}.script-focus-after-pointer.active`, `script focus() moves focus to #${T}`, T, s7.active);

    rec.observe(`r1.${T}.sequence`, "active element, :focus-visible, outline and inner band of the active button at each step",
      steps.map(({ step: s, active, focusVisible, ring, innerBand, attempt }) => ({ step: s, active, focusVisible, ring, innerBand,
        ...(attempt ? { attempt: { target: attempt.target, hit: attempt.hit, proof: attempt.proof } } : {}) })));
    return { id: `r1.${T}`, steps };
  } finally { await context.close(); }
}

await runProbe("focus-sequence",
  "Tab and Shift+Tab order, native :focus-visible and the R2 ring at every stop, and R1's input sequence on #sp1 and #c5.",
  async (browser, rec) => [await tabOrder(browser, rec), await r1Sequence(browser, rec, "sp1"), await r1Sequence(browser, rec, "c5"),
    await nativeAppearanceBand(browser, rec)]);
