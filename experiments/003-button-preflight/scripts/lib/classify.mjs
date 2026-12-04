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

// Task 009B.3, T4 feasibility (Audit 024 T4): classification of a real-render-clock sample run. run: { before, commitAt,
// samples: [{ frame, ts, now, color, background }] } where before is the pair read just before the commit point, commitAt
// is performance.now() at the synchronous attribute write, ts is the requestAnimationFrame timestamp and now is
// performance.now() inside the callback. origin and destination: { color, background }.
// valid: the run is usable evidence: every colour reading (origin, destination, the pre-commit read and each sample's
// foreground and background) is a non-blank string, origin and destination differ in both components, the origin pair was rendered
// before the commit, there are at least two samples, every sample was taken after the commit, frame timestamps strictly
// increase (one sample per frame), sample times never decrease, and the samples span at least minSpanMs after the
// commit. Sample times may repeat: Firefox reports performance.now() in whole milliseconds, and two catch-up frames
// after a long one can fall in the same millisecond (009B.3 run evidence). The first sample must also come within
// maxFirstLatencyMs of the commit, below the 120 ms of the shortest negative control, so that a delayed switch (NC5)
// cannot pass behind a late first frame. A run that is not valid is never classified compliant.
// compliant: the first sample and every later one equal the destination pair exactly (T4).
export const pairEquals = (a, b) => !!a && !!b && a.color === b.color && a.background === b.background;
// A colour reading counts only as a non-blank string: a missing, empty or whitespace-only value is no measurement, so a
// blank sample can never stand in for an off-destination component (Codex review of 009B.3 at 76ae9f5).
const readable = (v) => typeof v === "string" && v.trim() !== "";
export const pairReadable = (p) => !!p && readable(p.color) && readable(p.background);
export function classifyRenderRun(run, origin, destination, minSpanMs = 300, maxFirstLatencyMs = 100) {
  const reasons = [];
  const s = Array.isArray(run?.samples) ? run.samples : [];
  if (!pairReadable(origin) || !pairReadable(destination)) reasons.push("the origin or destination pair has a missing or blank colour");
  if (!pairReadable(run?.before)) reasons.push("the pre-commit read has a missing or blank colour");
  if (s.some((x) => !pairReadable(x))) reasons.push("a sample has a missing or blank colour reading");
  if (!origin || !destination || origin.color === destination.color || origin.background === destination.background)
    reasons.push("origin and destination do not differ in both components");
  if (!pairEquals(run?.before, origin)) reasons.push("the origin pair was not rendered before the commit");
  if (s.length < 2) reasons.push("fewer than two samples");
  if (!Number.isFinite(run?.commitAt)) reasons.push("no commit time");
  if (s.some((x) => !(Number.isFinite(x?.now) && x.now > run?.commitAt))) reasons.push("a sample was not taken after the commit");
  if (s.some((x, i) => !Number.isFinite(x?.ts) || (i > 0 && !(x.ts > s[i - 1]?.ts)))) reasons.push("frame timestamps do not strictly increase");
  if (s.some((x, i) => i > 0 && !(x?.now >= s[i - 1]?.now))) reasons.push("sample times decrease");
  if (!(s.length && s.at(-1)?.now - run.commitAt >= minSpanMs)) reasons.push(`the samples span less than ${minSpanMs} ms after the commit`);
  if (!(s.length && s[0]?.now - run.commitAt < maxFirstLatencyMs)) reasons.push(`the first sample came ${maxFirstLatencyMs} ms or more after the commit`);
  const valid = reasons.length === 0;
  const stale = s.map((x) => ({ color: x?.color !== destination?.color, background: x?.background !== destination?.background }));
  const firstOff = stale.findIndex((x) => x.color || x.background);
  return {
    valid, reasons,
    compliant: valid && firstOff === -1,
    firstIsDestination: s.length > 0 && pairEquals(s[0], destination),
    // Which components were ever off the destination, and whether the first sample still held the whole old pair.
    offComponents: { color: stale.some((x) => x.color), background: stale.some((x) => x.background) },
    oldPairIntactFirst: s.length > 0 && pairEquals(s[0], origin),
    firstOffIndex: firstOff,
    settled: s.length > 0 && pairEquals(s.at(-1), destination),
    lastOffIndex: stale.findLastIndex((x) => x.color || x.background),
  };
}

// Task 009B.3, N1 feasibility: one accessible-name sample is evidence of a name only when its source produced a string.
// nameVerdict(sample, expected) is "match", "mismatch" or "invalid" (no name read), so a sampler that returns nothing
// or throws can never confirm, and a wrong expected name is a mismatch.
export function nameVerdict(sample, expected) {
  if (!sample || typeof sample.name !== "string" || sample.error) return "invalid";
  return sample.name === expected ? "match" : "mismatch";
}

// Task 009B.4 Chunk 2 (Audit 024 §9 item 3): classification of a React L2-shaped run under the emulated clock. run:
// { checkpoints: [{ label, at, region, commits, flush: { verified, timeUnchanged } }], log: { commits: [{ n, at, records,
// marks, merged? }], outside: [...] }, buttonSame? }. Checkpoints "origin", "+99" and "+100" are taken after a verified
// flush at the commit that inserts the region and at 99 and 100 emulated ms after it.
// valid: every flush verified with the emulated time unchanged, a commit inserts the region, the three checkpoints exist
// at exactly the mount commit's time + 0, 99 and 100 ms, and no two commits merged in one task. A run that is not valid
// never passes. failures (only for a valid run): region-mount-empty (the inserting mutation carries role="status" and no
// text, and the region is empty at origin), empty-99 (empty at +99, no text commit up to then), saving-100 (exactly one
// text commit up to +100, at exactly +100, and the region holds the label), no-outside (no mutation outside a commit's
// mutation phase), button-identity (when measured: the same connected button, never removed or reinserted).
// Inserted nodes with their described descendants (the fixture describes every inserted element's descendants with an id).
export const insertedNodes = (records) => (records ?? []).flatMap((r) => r.type === "childList" ? (r.added ?? []).flatMap((a) => [a, ...(a.contains ?? [])]) : []);
const REGION_TEXT = (r) => (r.target === "region" && r.type === "childList") || (r.target === "region/#text" && r.type === "characterData");
export function classifyReactL2(run, label = "Saving") {
  const reasons = [], failures = [];
  const cps = Array.isArray(run?.checkpoints) ? run.checkpoints : [];
  const commits = run?.log?.commits, outside = run?.log?.outside;
  for (const c of cps) {
    if (c?.flush?.verified !== true) reasons.push(`${c?.label}: pending React work not verified flushed`);
    if (c?.flush?.timeUnchanged !== true) reasons.push(`${c?.label}: the emulated clock moved during the flush`);
  }
  if (!Array.isArray(commits) || !Array.isArray(outside)) return { valid: false, pass: false, reasons: [...reasons, "no commit or outside log"], failures, originAt: null };
  const mount = commits.find((c) => insertedNodes(c.records).some((a) => a.id === "region"));
  if (!mount) reasons.push("no commit inserts the region");
  const cp = (l) => cps.find((c) => c?.label === l);
  const at = { origin: 0, "+99": 99, "+100": 100 };
  for (const [l, d] of Object.entries(at)) {
    if (!cp(l)) reasons.push(`checkpoint ${l} missing`);
    else if (mount && cp(l).at !== mount.at + d) reasons.push(`checkpoint ${l} at ${cp(l).at}, not ${mount.at + d}`);
  }
  if (commits.some((c) => c.merged)) reasons.push("two commits merged in one task");
  const valid = reasons.length === 0;
  if (valid) {
    const inserted = insertedNodes(mount.records).find((a) => a.id === "region");
    if (!(inserted.role === "status" && inserted.text === "" && cp("origin").region === "")) failures.push("region-mount-empty");
    const text = commits.filter((c) => c.n !== mount.n && c.n <= cp("+100").commits && c.records.some(REGION_TEXT));
    if (!(cp("+99").region === "" && text.every((c) => c.at > mount.at + 99))) failures.push("empty-99");
    if (!(cp("+100").region === label && text.length === 1 && text[0].at === mount.at + 100)) failures.push("saving-100");
    if (outside.length !== 0) failures.push("no-outside");
    if (run.buttonSame !== undefined) {
      const touched = commits.some((c) => c.n > 1 && c.records.some((r) => r.removed?.some((x) => x === "sp1" || x === "F") || insertedNodes([r]).some((a) => a.id === "sp1" || a.id === "F")));
      if (!(run.buttonSame === true && !touched)) failures.push("button-identity");
    }
  }
  return { valid, pass: valid && failures.length === 0, reasons, failures, originAt: mount?.at ?? null };
}

// Task 009B.4 Chunk 3: a candidate configuration's measured behavior classified against the Audit 024 row it
// approximates (§4.3, AD2–AD4, K1, D1, D2, F2–F4). Pure, so the self-test can feed it failing records. The result is a
// capability classification, not a probe verdict: "meets" or "departs" per criterion, or "n/a". A run is invalid, and
// classifies nothing, when an attempted input lacks its attempt proof, or a focusable configuration skipped a key input.
// m: { row, attrs, tab: { forward, reverse }, inputs: { click, tap, enter, space, implicit } }; each input:
// { attempted, proof, onClick, onPress, guarded: { onMouseDown, onPointerDown, onKeyDown, onKeyUp }, clicks: [{ defaultPrevented }],
//   submits: [{ submitter, intent }], clicksAfterDown }
export const ROW_EXPECTATIONS = {
  C0: { available: true, attr: null }, C7: { available: true, attr: null },
  C1: { available: false, attr: "aria-disabled" }, C2: { available: false, attr: "aria-disabled" },
  C5: { available: false, attr: "aria-disabled" }, C6: { available: false, attr: "aria-disabled" },
  C3: { available: false, attr: "disabled" }, C4: { available: false, attr: "disabled" },
};
const has = (o, k) => !!o && Object.hasOwn(o, k);
const submitOk = (i) => i.submits?.length === 1 && i.submits[0].submitter === "cand" && i.submits[0].intent === true;
export function classifyCandidateRow(m) {
  const exp = ROW_EXPECTATIONS[m?.row];
  if (!exp) return { valid: false, reasons: [`unknown row ${m?.row}`], criteria: {} };
  const reasons = [];
  const inputs = m.inputs ?? {};
  const focusable = exp.attr !== "disabled";
  for (const k of ["click", "tap", "implicit"]) {
    if (!inputs[k]?.attempted) reasons.push(`${k}: not attempted`);
    else if (inputs[k].proof !== true) reasons.push(`${k}: attempt proof missing`);
  }
  for (const k of ["enter", "space"]) {
    const i = inputs[k];
    if (i?.attempted && i.proof !== true) reasons.push(`${k}: attempt proof missing`);
    if (m.tab?.forward === true && !i?.attempted) reasons.push(`${k}: the button is reachable by Tab but the key was not attempted`);
  }
  if (typeof m.tab?.forward !== "boolean" || typeof m.tab?.reverse !== "boolean") reasons.push("tab: no result");
  if (reasons.length) return { valid: false, reasons, criteria: {} };
  const status = (f) => ({ status: f.length ? "departs" : "meets", failures: f });
  const attempted = Object.entries(inputs).filter(([, i]) => i.attempted);
  // AD2 / N4: the row's state attribute, and data-disabled exactly in the unavailable rows.
  const a = m.attrs ?? {}, ad2 = [];
  if (exp.attr === null && (has(a, "disabled") || has(a, "aria-disabled"))) ad2.push("state-attribute");
  if (exp.attr === "aria-disabled" && !(a["aria-disabled"] === "true" && !has(a, "disabled"))) ad2.push("state-attribute");
  if (exp.attr === "disabled" && !(has(a, "disabled") && !has(a, "aria-disabled"))) ad2.push("state-attribute");
  if (has(a, "data-disabled") === exp.available) ad2.push("data-disabled");
  // K1: Tab and Shift+Tab reach the button exactly in the focusable rows.
  const k1 = [];
  if (m.tab.forward !== focusable) k1.push("tab");
  if (m.tab.reverse !== focusable) k1.push("shift-tab");
  const criteria = { AD2: status(ad2), K1: status(k1) };
  if (exp.available) {
    // AD4 / K2 / F2 / F3: one activation per input, Enter on key down, Space on key up, one submit with SP1 as submitter.
    const f = [];
    for (const [k, i] of attempted) {
      if (k === "implicit") { if (!submitOk(i)) f.push(k); continue; }
      let ok = i.onClick === 1 && i.clicks.length === 1 && submitOk(i);
      if (k === "enter") ok &&= i.clicksAfterDown === 1;
      if (k === "space") ok &&= i.clicksAfterDown === 0;
      if (!ok) f.push(k);
    }
    criteria.activation = status(f);
    criteria.D2 = { status: "n/a", failures: [] };
    criteria.AD3trace = { status: "n/a", failures: [] };
  } else {
    // D1 / F4: no product activation and no submit for any input. D2: no guarded handler. AD3: a click delivered in an
    // aria-disabled row is cancelled; none is delivered in a natively disabled row.
    const d1 = [], d2 = [], tr = [];
    for (const [k, i] of attempted) {
      if (i.onClick !== 0 || i.onPress !== 0 || i.submits.length !== 0) d1.push(k);
      if (i.onClick !== 0 || Object.values(i.guarded ?? {}).some((n) => n !== 0)) d2.push(k);
      if (k === "implicit") continue;
      if (exp.attr === "aria-disabled" ? i.clicks.some((c) => c.defaultPrevented !== true) : i.clicks.length !== 0) tr.push(k);
    }
    criteria.activation = status(d1);
    criteria.D2 = status(d2);
    criteria.AD3trace = status(tr);
  }
  return { valid: true, reasons, criteria };
}

// AD5: a candidate's focus and pseudo-class states against the native reference at the same steps of the same sequence.
// Each step: [label, { active, focus, focusVisible, hover, pressed }], with active already mapped to "target" when it is
// the measured element. Returns the labels and fields that differ; a step missing on either side is a difference.
export function compareToReference(cand, ref) {
  const diffs = [];
  const labels = [...new Set([...(cand ?? []).map(([l]) => l), ...(ref ?? []).map(([l]) => l)])];
  for (const l of labels) {
    const c = cand?.find(([x]) => x === l)?.[1], r = ref?.find(([x]) => x === l)?.[1];
    if (!c || !r) { diffs.push({ step: l, field: "missing" }); continue; }
    for (const f of ["active", "focus", "focusVisible", "hover", "pressed"]) if (c[f] !== r[f]) diffs.push({ step: l, field: f, candidate: c[f], reference: r[f] });
  }
  return diffs;
}
