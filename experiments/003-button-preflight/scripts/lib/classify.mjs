// Task 009B.2: pure classification of the hover, forced-colours and clock measurements. No Playwright import, so the
// self-test can feed each function synthetic records, including the failing ones.

// Media consistency: matchMedia and the CSS probe agree, and a feature's two values are mutually exclusive.
// m: { mm: { hoverNone, hoverHover, forcedActive, forcedNone }, css: { hoverNone, forcedColors } } (CSS values "0"/"1").
export function hoverMediaConsistent(m) {
  return m.mm.hoverNone !== m.mm.hoverHover && (m.css.hoverNone === "1") === m.mm.hoverNone;
}
export function forcedMediaConsistent(m) {
  return m.mm.forcedActive !== m.mm.forcedNone && (m.css.forcedColors === "1") === m.mm.forcedActive;
}

// Hover in a hasTouch context, mouse input only. Emulation is supported when (hover: none) matches. Then the hover look
// gated by @media (hover: hover) must stay off while the mouse is over the element, and the (hover: none) rule must
// apply. Returns { status: "PASS" | "UNSUPPORTED" | "FAIL", reasons }.
// t: { media, hoveredGated, hoveredNoneRule, hoveredUnderline }
export function classifyTouchHover(t) {
  const reasons = [];
  if (!hoverMediaConsistent(t.media)) reasons.push("matchMedia and CSS disagree, or hover and none both or neither match");
  if (reasons.length) return { status: "FAIL", reasons };
  if (!t.media.mm.hoverNone) {
    // Without (hover: none) the gated look may apply; the capability is absent, not failed.
    return { status: "UNSUPPORTED", reasons: ["(hover: none) does not match in a hasTouch context"] };
  }
  if (t.hoveredGated !== "0") reasons.push("the (hover: hover) look applied under (hover: none)");
  if (t.hoveredUnderline !== "none") reasons.push("the (hover: hover) text decoration applied under (hover: none)");
  if (t.hoveredNoneRule !== "1") reasons.push("the (hover: none) rule did not apply");
  return { status: reasons.length ? "FAIL" : "PASS", reasons };
}

// Forced colours. author: the author values of the .fc element; s: one snapshot { media, fc, fcNone } where fc and
// fcNone are computed { color, backgroundColor, borderTopColor, boxShadow }. Media emulation and computed forcing are
// separate capabilities: each is PASS or UNSUPPORTED, and any inconsistency is FAIL.
export const TRANSPARENT = ["rgba(0, 0, 0, 0)", "transparent"];
export function isForced(fc, author) {
  return fc.color !== author.color && fc.backgroundColor !== author.backgroundColor && fc.boxShadow === "none"
    && !TRANSPARENT.includes(fc.borderTopColor);
}
export function isAuthor(fc, author) {
  return fc.color === author.color && fc.backgroundColor === author.backgroundColor && fc.boxShadow === author.boxShadow
    && TRANSPARENT.includes(fc.borderTopColor);
}
export function classifyForced(s, author) {
  const reasons = [];
  if (!forcedMediaConsistent(s.media)) reasons.push("matchMedia and CSS disagree, or active and none both or neither match");
  if (!isAuthor(s.fcNone, author)) reasons.push("forced-color-adjust: none did not keep the author values");
  const forced = isForced(s.fc, author), authored = isAuthor(s.fc, author);
  if (!forced && !authored) reasons.push("the .fc element is partly forced");
  if (forced && !s.media.mm.forcedActive) reasons.push("colours are forced although (forced-colors: active) does not match");
  if (reasons.length) return { media: "FAIL", computed: "FAIL", reasons };
  return { media: s.media.mm.forcedActive ? "PASS" : "UNSUPPORTED", computed: forced ? "PASS" : "UNSUPPORTED", reasons };
}

// Clock: records were delivered in the order the mutations were made. Each action names the record it must produce
// (type, target, attributeName); a missing, extra or reordered record fails.
export function recordsMatchActions(records, actions) {
  if (!Array.isArray(records) || !Array.isArray(actions) || records.length !== actions.length) return false;
  return actions.every((a, i) => records[i].type === a.type && records[i].target === a.target
    && (a.attributeName ?? null) === (records[i].attributeName ?? null));
}
