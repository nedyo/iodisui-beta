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
// apply, while the ungated :hover marker activates, so the gate alone is shown to keep the look off (009B.2 correction).
// Returns { status: "PASS" | "UNSUPPORTED" | "FAIL", reasons }.
// t: { media, hoveredPseudo, hoveredAny, hoveredGated, hoveredNoneRule, hoveredUnderline }
export function classifyTouchHover(t) {
  const reasons = [];
  if (!hoverMediaConsistent(t.media)) reasons.push("matchMedia and CSS disagree, or hover and none both or neither match");
  if (reasons.length) return { status: "FAIL", reasons };
  if (!t.media.mm.hoverNone) {
    // Without (hover: none) the gated look may apply; the capability is absent, not failed.
    return { status: "UNSUPPORTED", reasons: ["(hover: none) does not match in a hasTouch context"] };
  }
  if (t.hoveredPseudo !== true || t.hoveredAny !== "1") reasons.push("the ungated :hover marker did not activate, so the media gate is not isolated");
  if (t.hoveredGated !== "0") reasons.push("the (hover: hover) look applied under (hover: none)");
  if (t.hoveredUnderline !== "none") reasons.push("the (hover: hover) text decoration applied under (hover: none)");
  if (t.hoveredNoneRule !== "1") reasons.push("the (hover: none) rule did not apply");
  return { status: reasons.length ? "FAIL" : "PASS", reasons };
}

// Forced colours. author: the author values of the .fc element; s: one snapshot { media, fc, fcNone } where fc and
// fcNone are computed { color, backgroundColor, borderTopColor, boxShadow }. Media emulation and computed forcing are
// separate capabilities: each is PASS or UNSUPPORTED, and any inconsistency is FAIL.
// A colour's alpha from its serialization (009B.2 correction): "transparent" is 0; a functional colour takes the value
// after "/" (rgb(1 2 3 / 0), color(srgb 0 0 0 / 0%)) or its fourth comma-separated value (rgba(1, 2, 3, 0)), else 1.
// Returns null for a value it cannot read, so an unknown serialization is neither transparent nor visible.
export function alphaOf(c) {
  if (typeof c !== "string") return null;
  const v = c.trim().toLowerCase();
  if (v === "transparent") return 0;
  const m = /^[a-z][a-z0-9-]*\((.*)\)$/.exec(v);
  if (!m) return null;
  const slash = m[1].split("/"), comma = m[1].split(",");
  const raw = slash.length === 2 ? slash[1] : slash.length === 1 && comma.length === 4 ? comma[3] : slash.length === 1 ? "1" : null;
  if (raw === null || !/^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?\s*$/.test(raw)) return null;
  const n = parseFloat(raw);
  return raw.trim().endsWith("%") ? n / 100 : n;
}
export const isTransparent = (c) => alphaOf(c) === 0;
export const isVisible = (c) => { const a = alphaOf(c); return a !== null && a > 0; };
export function isForced(fc, author) {
  return fc.color !== author.color && fc.backgroundColor !== author.backgroundColor && fc.boxShadow === "none"
    && isVisible(fc.borderTopColor);
}
export function isAuthor(fc, author) {
  return fc.color === author.color && fc.backgroundColor === author.backgroundColor && fc.boxShadow === author.boxShadow
    && isTransparent(fc.borderTopColor);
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

// Clock (009B.2 correction): performance.now() advances with the emulated clock. checkpoints: [{ label, at, perfAt }];
// expected: [[label, ms], ...]. True only when the labels are exactly the expected ones, in order, and both Date.now()
// and performance.now() read the expected emulated time at each.
export function clockMatches(checkpoints, expected) {
  if (!Array.isArray(checkpoints) || !Array.isArray(expected) || checkpoints.length !== expected.length) return false;
  return checkpoints.every((c, i) => c.label === expected[i][0] && c.at === expected[i][1] && c.perfAt === expected[i][1]);
}
export const EXPECTED_CLOCK = [["mount", 0], ["paused-real-wait", 0], ["99", 99], ["100", 100], ["150", 150]];
export const EXPECTED_CLOCK_CANCELLED = [["mount", 0], ["paused-real-wait", 0], ["cancel-50", 50], ["200", 200]];
// MutationObserver callback batches: one callback per task. Returns [[emulated time, [action labels]], ...] in batch
// order, from records that match the actions one to one; null when they do not, or the batch numbers are not 1, 2, ...
export function callbackBatches(records, actions) {
  const made = actions?.filter((a) => a.type !== null) ?? [];
  if (!recordsMatchActions(records, made)) return null;
  const out = [];
  for (const [i, r] of records.entries()) {
    if (r.batch === out.length) { if (out.at(-1)[0] !== r.at) return null; out.at(-1)[1].push(made[i].label); }
    else if (r.batch === out.length + 1) out.push([r.at, [made[i].label]]);
    else return null;
  }
  return out;
}
// The expected batches of the ordering scenario: each timer task's mutations arrive in one callback, and A and B, due
// at the same 130 ms, arrive in separate callbacks.
export const EXPECTED_BATCHES = [[0, ["mount"]], [100, ["saving"]], [110, ["c.text", "c.attr"]],
  [130, ["a.attr", "a.append"]], [130, ["b.remove", "b.attr"]]];
