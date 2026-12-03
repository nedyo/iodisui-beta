// Task 009B.2 probe (Audit 024 §9 item 2c): forced-colours emulation per engine, through media-query matching
// (matchMedia and the fixture's CSS probe) and computed styles. Media emulation and computed colour forcing are
// reported as separate capabilities. Cases: no emulation (baseline), page.emulateMedia({ forcedColors: "active" }),
// a context created with forcedColors "active", and emulation set back to "none" (reversibility control).
//   node experiments/003-button-preflight/scripts/probe-forced-colors.mjs [route-or-engine ...]
import { openFixture, runProbe, state } from "./lib/engines.mjs";
import { classifyForced, isAuthor } from "./lib/classify.mjs";

// Probe elements, injected per case (the 009B.1 fixture is unchanged). .fc carries author colours, a transparent
// border and a box-shadow; .fc-none is the same with forced-color-adjust: none (control: never forced). The system
// colour swatches resolve each system colour in the current mode, so forced values can be named.
const AUTHOR = { color: "rgb(1, 2, 3)", backgroundColor: "rgb(4, 5, 6)", boxShadow: "rgb(7, 8, 9) 0px 0px 0px 2px" };
const FC_CSS = `
.fc, .fc-none { color: rgb(1, 2, 3); background-color: rgb(4, 5, 6); border: 2px solid transparent;
  box-shadow: 0 0 0 2px rgb(7, 8, 9); padding: 4px; }
.fc-none { forced-color-adjust: none; }
.swatch { forced-color-adjust: none; }
`;
const SYSTEM = ["Canvas", "CanvasText", "ButtonFace", "ButtonText", "ButtonBorder", "GrayText", "Highlight", "HighlightText", "LinkText", "Field", "FieldText"];

async function prepare(page) {
  await page.addStyleTag({ content: FC_CSS });
  await page.evaluate((system) => {
    const main = document.querySelector("main");
    for (const [id, cls] of [["fc", "fc"], ["fc-none", "fc-none"]]) {
      const d = document.createElement("div"); d.id = id; d.className = cls; d.textContent = id; main.append(d);
    }
    for (const name of system) {
      const s = document.createElement("span"); s.className = "swatch"; s.dataset.system = name; s.style.color = name; main.append(s);
    }
  }, SYSTEM);
}

const snapshot = (page) => page.evaluate((system) => {
  const mq = (q) => matchMedia(q).matches;
  const read = (id) => { const cs = getComputedStyle(document.getElementById(id));
    return { color: cs.color, backgroundColor: cs.backgroundColor, borderTopColor: cs.borderTopColor, boxShadow: cs.boxShadow,
      forcedColorAdjust: cs.forcedColorAdjust ?? null }; };
  const swatches = Object.fromEntries(system.map((n) => [n, getComputedStyle(document.querySelector(`[data-system="${n}"]`)).color]));
  const c3 = getComputedStyle(document.getElementById("c3"));
  return {
    media: { mm: { forcedActive: mq("(forced-colors: active)"), forcedNone: mq("(forced-colors: none)"), invalidQuery: mq("(forced-colors: maybe)") },
      css: { forcedColors: window.__preflight.media().css.forcedColors } },
    fc: read("fc"), fcNone: read("fc-none"), swatches,
    c3: { color: c3.color, backgroundColor: c3.backgroundColor, borderTopColor: c3.borderTopColor },
    bodyBackground: getComputedStyle(document.body).backgroundColor,
  };
}, SYSTEM);

// The R2 ring on #sp1 reached by Tab (#field, then #sp1).
async function ring(page) {
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const st = await state(page);
  const b = st.buttons.sp1;
  return { active: st.active, focusVisible: b.focusVisible, ring: b.ring, outlineStyle: b.outlineStyle, outlineWidth: b.outlineWidth,
    outlineColor: b.outlineColor, outlineOffset: b.outlineOffset, boxShadow: b.boxShadow, forcedColorAdjust: b.forcedColorAdjust };
}

const nameOf = (value, swatches) => Object.entries(swatches).filter(([, v]) => v === value).map(([k]) => k);

async function runCase(browser, id, setup) {
  const { context, page } = await openFixture(browser, setup.context ?? {});
  try {
    await prepare(page);
    for (const m of setup.emulate ?? []) await page.emulateMedia(m);
    const s = await snapshot(page);
    s.ring = await ring(page);
    s.names = { fcColor: nameOf(s.fc.color, s.swatches), fcBackground: nameOf(s.fc.backgroundColor, s.swatches),
      fcBorder: nameOf(s.fc.borderTopColor, s.swatches), ringOutline: nameOf(s.ring.outlineColor, s.swatches),
      c3Color: nameOf(s.c3.color, s.swatches) };
    return { id, setup, ...s };
  } finally { await context.close(); }
}

await runProbe("forced-colors",
  "forced-colors emulation by emulateMedia and by context option: matchMedia, the CSS probe, computed colours of author and forced-color-adjust: none elements, the R2 ring and native disabled text.",
  async (browser, rec) => {
    const cases = [
      await runCase(browser, "baseline", {}),
      await runCase(browser, "emulate-active", { emulate: [{ forcedColors: "active" }] }),
      await runCase(browser, "context-active", { context: { forcedColors: "active" } }),
      await runCase(browser, "emulate-reset", { emulate: [{ forcedColors: "active" }, { forcedColors: "none" }] }),
    ];
    const [base, emu, ctx, reset] = cases;
    const verdicts = {};
    for (const c of cases) {
      const v = classifyForced(c, AUTHOR);
      verdicts[c.id] = v;
      rec.assert(`${c.id}.consistent`, "matchMedia and CSS agree, forced-color-adjust: none keeps author values, and colours are forced only with the media match",
        [], v.reasons);
      rec.assert(`${c.id}.invalid-query`, "control: an invalid forced-colors value never matches", false, c.media.mm.invalidQuery);
      rec.assert(`${c.id}.ring-present`, "the R2 outline is present on #sp1 reached by Tab, with :focus-visible",
        { active: "sp1", focusVisible: true, ring: true, outlineWidth: "2px" },
        { active: c.ring.active, focusVisible: c.ring.focusVisible, ring: c.ring.ring, outlineWidth: c.ring.outlineWidth });
      rec.observe(`${c.id}.computed`, "computed values and the system colours they equal", { media: c.media, fc: c.fc, names: c.names, ring: c.ring, c3: c.c3 });
    }
    // Negative controls: without emulation, and after emulation is set back to none, nothing matches and nothing is forced.
    rec.assert("baseline.not-active", "negative control: without emulation (forced-colors: active) does not match", false, base.media.mm.forcedActive);
    rec.assert("baseline.author", "negative control: without emulation the author colours, border and box-shadow are kept", true, isAuthor(base.fc, AUTHOR));
    rec.assert("reset.equals-baseline", "control: emulation set back to none restores the baseline media and computed values",
      { media: base.media, fc: base.fc, ring: base.ring, c3: base.c3 }, { media: reset.media, fc: reset.fc, ring: reset.ring, c3: reset.c3 });
    rec.assert("routes-agree", "emulateMedia and the context option give the same media and computed values",
      { media: emu.media, fc: emu.fc, ring: emu.ring, c3: emu.c3 }, { media: ctx.media, fc: ctx.fc, ring: ctx.ring, c3: ctx.c3 });
    for (const c of [emu, ctx]) {
      const v = verdicts[c.id];
      if (v.media === "UNSUPPORTED") rec.unsupported(`${c.id}.media`, "(forced-colors: active) emulation", "matchMedia and CSS do not match after emulation");
      else if (v.media === "PASS") rec.assert(`${c.id}.media`, "(forced-colors: active) matches in matchMedia and CSS", true, true);
      if (v.computed === "UNSUPPORTED") rec.unsupported(`${c.id}.computed-forcing`, "computed colour forcing under emulation", "author colours, border and box-shadow are kept");
      else if (v.computed === "PASS") {
        rec.assert(`${c.id}.computed-forcing`, "colours are forced: author colour and background replaced, box-shadow none, transparent border made visible", true, true);
        rec.assert(`${c.id}.ring-not-author`, "the ring's outline colour is replaced by a system colour",
          true, c.ring.outlineColor !== base.ring.outlineColor && c.names.ringOutline.length > 0);
      }
    }
    return cases;
  });
