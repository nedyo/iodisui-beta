// Task 009B.2 probe (Audit 024 §9 item 2b, second half): actual (hover: none) behavior, measured apart from touch
// delivery. In a default context and in a hasTouch context, the media query is read from matchMedia and from the
// fixture's CSS probe, and a probe stylesheet gates a hover look inside @media (hover: hover), as Audit 024 Q5 and P1
// require. The pointer is a mouse (page.mouse at hit-tested coordinates); no touch input is sent in the mouse cases,
// and the trace must show no touch event. A separate tap case is a control, not the measurement.
//   node experiments/003-button-preflight/scripts/probe-touch-hover.mjs [route-or-engine ...]
import { NEUTRAL, attemptAt, log, openFixture, reset, runProbe, settle } from "./lib/engines.mjs";
import { classifyTouchHover, hoverMediaConsistent } from "./lib/classify.mjs";

// Probe stylesheet, injected per case (the 009B.1 fixture is unchanged). --hv-any follows :hover alone; --hv-gated and
// the underline are the hover look inside @media (hover: hover); --hv-none-rule applies only under (hover: none).
const HOVER_CSS = `
#ref, #sp2 { --hv-any: 0; --hv-gated: 0; --hv-none-rule: 0; }
#ref:hover, #sp2:hover { --hv-any: 1; }
@media (hover: hover) { #ref:hover, #sp2:hover { --hv-gated: 1; text-decoration-line: underline; } }
@media (hover: none) { #ref, #sp2 { --hv-none-rule: 1; } }
`;

const media = (page) => page.evaluate(() => {
  const mq = (q) => matchMedia(q).matches;
  return {
    mm: { hoverNone: mq("(hover: none)"), hoverHover: mq("(hover: hover)"), anyHoverNone: mq("(any-hover: none)"),
      anyHoverHover: mq("(any-hover: hover)"), pointerCoarse: mq("(pointer: coarse)"), pointerFine: mq("(pointer: fine)"),
      anyPointerCoarse: mq("(any-pointer: coarse)"), anyPointerFine: mq("(any-pointer: fine)"),
      invalidQuery: mq("(hover: maybe)") },
    css: { hoverNone: window.__preflight.media().css.hoverNone },
    maxTouchPoints: navigator.maxTouchPoints,
  };
});
const look = (page, id) => page.evaluate((i) => {
  const el = document.getElementById(i), cs = getComputedStyle(el), v = (n) => cs.getPropertyValue(n).trim();
  return { id: i, hover: el.matches(":hover"), any: v("--hv-any"), gated: v("--hv-gated"), noneRule: v("--hv-none-rule"),
    underline: cs.textDecorationLine };
}, id);

const TOUCH_TYPES = ["touchstart", "touchend", "touchcancel"];
const touchEvents = (events) => events.filter((e) => TOUCH_TYPES.includes(e.type) || e.pointerType === "touch").length;
const mouseOverRef = (events) => events.filter((e) => e.type === "pointerover" && e.target === "ref" && e.pointerType === "mouse").length;

// Mouse over #ref and away again; no touch input. Returns the media snapshot and the looks at each step.
async function mouseCase(browser, rec, id, contextOptions) {
  const { context, page } = await openFixture(browser, contextOptions);
  try {
    await page.addStyleTag({ content: HOVER_CSS });
    const m = await media(page);
    rec.assert(`${id}.media-consistent`, "matchMedia and the CSS probe agree; (hover: none) and (hover: hover) are exclusive", true, hoverMediaConsistent(m));
    rec.assert(`${id}.invalid-query`, "control: an invalid hover value never matches", false, m.mm.invalidQuery);
    await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    await settle(page);
    const before = await look(page, "ref");
    await reset(page);
    const attempt = await attemptAt(page, "ref");
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, "coordinates hit-test to #ref", attempt); return { id, attempt, media: m }; }
    await page.mouse.move(attempt.x, attempt.y);
    await settle(page);
    const hovered = await look(page, "ref");
    const other = await look(page, "sp2");
    await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    await settle(page);
    const left = await look(page, "ref");
    const { events } = await log(page);
    rec.assert(`${id}.no-touch`, "no touch event is delivered: the measurement is independent of touch delivery", 0, touchEvents(events));
    rec.assert(`${id}.mouse-delivered`, "the mouse reached #ref (pointerover with pointerType mouse)", true, mouseOverRef(events) >= 1);
    rec.assert(`${id}.at-rest`, "before the mouse arrives, #ref has no :hover and no hover look", { hover: false, any: "0", gated: "0" },
      { hover: before.hover, any: before.any, gated: before.gated });
    rec.assert(`${id}.unhovered-control`, "control: #sp2, not under the mouse, never shows the hover look", { hover: false, gated: "0", underline: "none" },
      { hover: other.hover, gated: other.gated, underline: other.underline });
    rec.assert(`${id}.after-leave`, "after the mouse leaves, #ref has no :hover and no hover look", { hover: false, gated: "0", underline: "none" },
      { hover: left.hover, gated: left.gated, underline: left.underline });
    return { id, contextOptions, attempt, media: m, before, hovered, other, left,
      trace: events.map(({ type, target, pointerType }) => ({ type, target, pointerType })) };
  } finally { await context.close(); }
}

// Control: one tap on #ref in the hasTouch context. Touch delivery itself was measured in 009B.1; here only the
// hover look after a tap is checked.
async function tapCase(browser, rec, hoverNone) {
  const { context, page } = await openFixture(browser, { hasTouch: true });
  try {
    await page.addStyleTag({ content: HOVER_CSS });
    const attempt = await attemptAt(page, "ref");
    if (!attempt.proof) { rec.invalid("tap.attempt", "coordinates hit-test to #ref", attempt); return { id: "tap", attempt }; }
    await reset(page);
    await page.touchscreen.tap(attempt.x, attempt.y);
    await settle(page);
    const after = await look(page, "ref");
    const { events } = await log(page);
    rec.observe("tap.after", ":hover and the hover look of #ref after one tap in the hasTouch context", after);
    if (hoverNone) {
      rec.assert("tap.no-hover-look", "after a tap under (hover: none), the (hover: hover) look stays off", { gated: "0", underline: "none" },
        { gated: after.gated, underline: after.underline });
    }
    return { id: "tap", attempt, after, trace: events.map(({ type, target, pointerType }) => ({ type, target, pointerType })) };
  } finally { await context.close(); }
}

await runProbe("touch-hover",
  "(hover: none) from matchMedia and CSS, and the (hover: hover)-gated hover look under mouse input, in a default and a hasTouch context; a tap control.",
  async (browser, rec) => {
    const def = await mouseCase(browser, rec, "default", {});
    if (def.hovered) {
      rec.assert("default.hover-capable", "positive control: the default context matches (hover: hover), not (hover: none)",
        { hoverHover: true, hoverNone: false, css: "0" }, { hoverHover: def.media.mm.hoverHover, hoverNone: def.media.mm.hoverNone, css: def.media.css.hoverNone });
      rec.assert("default.hover-look", "positive control: under (hover: hover) the mouse gives #ref :hover and the gated hover look",
        { hover: true, any: "1", gated: "1", noneRule: "0", underline: "underline" },
        { hover: def.hovered.hover, any: def.hovered.any, gated: def.hovered.gated, noneRule: def.hovered.noneRule, underline: def.hovered.underline });
    }
    const touch = await mouseCase(browser, rec, "touch-context", { hasTouch: true });
    rec.observe("touch-context.media", "media features in the hasTouch context", touch.media);
    let hoverNone = false;
    if (touch.hovered) {
      // 009B.2 correction: asserted, not observed, so a loss of :hover cannot pass as the media gate's work.
      rec.assert("touch-context.ungated-hover", "the mouse gives #ref :hover and the ungated --hv-any in the hasTouch context, so the gate alone keeps the look off",
        { hover: true, any: "1" }, { hover: touch.hovered.hover, any: touch.hovered.any });
      const v = classifyTouchHover({ media: touch.media, hoveredPseudo: touch.hovered.hover, hoveredAny: touch.hovered.any, hoveredGated: touch.hovered.gated, hoveredNoneRule: touch.hovered.noneRule,
        hoveredUnderline: touch.hovered.underline });
      hoverNone = touch.media.mm.hoverNone;
      if (v.status === "UNSUPPORTED") rec.unsupported("touch-context.hover-none", "(hover: none) emulation through hasTouch", v.reasons);
      else rec.assert("touch-context.hover-none-behavior", "under (hover: none) the mouse over #ref leaves the (hover: hover) look off and the (hover: none) rule on",
        "PASS", v.status, v.status === "PASS");
      if (v.status === "PASS") rec.assert("touch-context.gate-isolated", "with :hover active, the (hover: hover)-gated look stays off",
        { hover: true, any: "1", gated: "0", underline: "none" },
        { hover: touch.hovered.hover, any: touch.hovered.any, gated: touch.hovered.gated, underline: touch.hovered.underline });
      if (v.status === "FAIL") rec.observe("touch-context.reasons", "classification reasons", v.reasons);
    }
    const tap = await tapCase(browser, rec, hoverNone);
    return [def, touch, tap];
  });
