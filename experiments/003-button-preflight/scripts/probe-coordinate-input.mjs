// Task 009B.1 probe (Audit 024 §9 item 2a, and touch delivery of 2b): coordinate mouse and touch input to enabled,
// native disabled (#c3) and aria-disabled (#c5) controls, with #ref and #sp1 as positive references. page.mouse and
// page.touchscreen act at raw coordinates, so locator actionability cannot refuse or retarget the attempt. The attempt
// proof (elementFromPoint at the coordinates) is taken before each step and kept apart from the delivered events.
// Also: pointer-enter on each control, recorded and not assumed uniform for the native disabled control.
//   node experiments/003-button-preflight/scripts/probe-coordinate-input.mjs [route-or-engine ...]
import { NEUTRAL, active, attemptAt, count, fd, log, openFixture, reset, runProbe, state } from "./lib/engines.mjs";

const TARGETS = ["ref", "sp1", "c3", "c5"];
const FORM = { sp1: "F", c5: "G", c3: "G" };

// Expected native results per target. c5 has no canceller: native aria-disabled blocks nothing, so the submit that
// follows is the positive reference for what an adapter must cancel (AD3). c3: the browser must not activate.
function assertActivation(rec, id, input, target, tr) {
  const clicks = count(tr.events, "click", target);
  const subs = tr.submits;
  if (target === "c3") {
    rec.assert(`${id}.no-click`, `${input} on native disabled #c3 delivers no click to it`, 0, clicks);
    rec.assert(`${id}.no-submit`, `${input} on native disabled #c3 submits nothing`, 0, subs.length);
    return;
  }
  rec.assert(`${id}.one-click`, `${input} on #${target} delivers exactly one click to it`, 1, clicks);
  const click = tr.events.find((e) => e.type === "click" && e.target === target);
  rec.assert(`${id}.click-trusted`, `the click on #${target} is trusted and not cancelled`, { trusted: true, defaultPrevented: false },
    click ? { trusted: click.trusted, defaultPrevented: click.defaultPrevented } : null);
  if (target === "ref") {
    rec.assert(`${id}.no-submit`, `${input} on type=button #ref submits nothing`, 0, subs.length);
    return;
  }
  rec.assert(`${id}.one-submit`, `${input} on #${target} submits form ${FORM[target]} once, submitter #${target}`,
    [{ form: FORM[target], submitter: target }], subs.map((s) => ({ form: s.form, submitter: s.submitter })));
  const s = subs[0];
  rec.assert(`${id}.formdata`, `new FormData(form, submitter) has intent=save; new FormData(form) lacks intent`,
    { withIntent: true, withoutIntent: false },
    { withIntent: fd.has(s?.withSubmitter, "intent", "save"), withoutIntent: fd.hasKey(s?.withoutSubmitter, "intent") });
}

async function mouseClick(browser, rec, target) {
  const id = `mouse.${target}`;
  const { context, page } = await openFixture(browser);
  try {
    await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    await reset(page);
    const attempt = await attemptAt(page, target);
    attempt.activeBefore = await active(page);
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, `coordinates hit-test to #${target}`, attempt); return { id, attempt }; }
    await page.mouse.move(attempt.x, attempt.y);
    await page.mouse.down();
    const activeAfterDown = await active(page);
    await page.mouse.up();
    const tr = await log(page);
    const activeAfterUp = await active(page);
    assertActivation(rec, id, "a mouse click", target, tr);
    if (target === "c3") rec.assert(`${id}.not-focused`, "native disabled #c3 does not take focus from the click", false, activeAfterUp === "c3");
    rec.observe(`${id}.focus`, "activeElement before, after mousedown, after mouseup (focus precondition for keyboard steps)",
      { before: attempt.activeBefore, afterDown: activeAfterDown, afterUp: activeAfterUp });
    rec.observe(`${id}.delivered`, `pointer and mouse events delivered to #${target}`,
      { pointerdown: count(tr.events, "pointerdown", target), mousedown: count(tr.events, "mousedown", target),
        pointerup: count(tr.events, "pointerup", target), mouseup: count(tr.events, "mouseup", target),
        click: count(tr.events, "click", target) });
    return { id, attempt, trace: tr, activeAfterDown, activeAfterUp };
  } finally { await context.close(); }
}

async function touchTap(browser, rec, target) {
  const id = `touch.${target}`;
  let context, page;
  try {
    ({ context, page } = await openFixture(browser, { hasTouch: true }));
  } catch (e) {
    rec.invalid(`${id}.context`, "a hasTouch context opens", String(e.message).split("\n")[0]);
    return { id };
  }
  try {
    const media = await page.evaluate(() => window.__preflight.media());
    await reset(page);
    const attempt = await attemptAt(page, target);
    attempt.activeBefore = await active(page);
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, `coordinates hit-test to #${target}`, attempt); return { id, attempt }; }
    try {
      await page.touchscreen.tap(attempt.x, attempt.y);
    } catch (e) {
      rec.invalid(`${id}.tap`, "page.touchscreen.tap runs", String(e.message).split("\n")[0]);
      return { id, attempt };
    }
    const tr = await log(page);
    const activeAfter = await active(page);
    const pd = tr.events.filter((e) => e.type === "pointerdown" && e.target === target);
    if (target !== "c3") {
      rec.assert(`${id}.pointer-touch`, `one pointerdown on #${target} with pointerType touch`, ["touch"], pd.map((e) => e.pointerType));
    }
    assertActivation(rec, id, "a touch tap", target, tr);
    rec.observe(`${id}.delivered`, `touch, pointer and compatibility mouse events delivered to #${target}, in order`, tr.events
      .filter((e) => e.target === target && !e.type.startsWith("focus") && e.type !== "blur")
      .map((e) => `${e.type}${e.pointerType ? `(${e.pointerType})` : ""}`));
    rec.observe(`${id}.focus`, "activeElement before and after the tap", { before: attempt.activeBefore, after: activeAfter });
    rec.observe(`${id}.context-media`, "hasTouch context media (metadata only; (hover: none) is not assessed here)", media);
    return { id, attempt, trace: tr, activeAfter };
  } finally { await context.close(); }
}

async function pointerEnter(browser, rec, target) {
  const id = `enter.${target}`;
  const { context, page } = await openFixture(browser);
  try {
    await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    await reset(page);
    const attempt = await attemptAt(page, target);
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, `coordinates hit-test to #${target}`, attempt); return { id, attempt }; }
    // Probe-side counter: do window capture listeners see enter events for the button? (Harness listens on elements.)
    await page.evaluate((t) => {
      window.__windowCaptureEnter = { pointerenter: 0, mouseenter: 0 };
      for (const type of ["pointerenter", "mouseenter"]) {
        window.addEventListener(type, (e) => { if (e.target.id === t) window.__windowCaptureEnter[type]++; }, true);
      }
    }, target);
    await page.mouse.move(attempt.x, attempt.y, { steps: 4 });
    const tr = await log(page);
    const st = await state(page);
    rec.observe(`${id}.window-capture`, `enter events for #${target} seen by a window capture listener`,
      await page.evaluate(() => window.__windowCaptureEnter));
    const seen = Object.fromEntries(["pointerover", "pointerenter", "mouseover", "mouseenter"].map((t) => [t, count(tr.events, t, target)]));
    if (target === "c3") {
      // Audit 024 §9: pointer-enter on a natively disabled button is recorded, not asserted.
      rec.observe(`${id}.native-disabled`, "boundary events delivered to native disabled #c3, and :hover", { ...seen, hover: st.buttons.c3.hover });
    } else {
      rec.assert(`${id}.delivered`, `pointerover, pointerenter, mouseover and mouseenter reach #${target} once each`,
        { pointerover: 1, pointerenter: 1, mouseover: 1, mouseenter: 1 }, seen);
      rec.observe(`${id}.hover`, `:hover on #${target} after the move`, st.buttons[target].hover);
    }
    return { id, attempt, trace: tr };
  } finally { await context.close(); }
}

// Harness diagnostic, outside the fixture: does a window capture listener alone see pointerenter and mouseenter for a
// button with no enter listener of its own, with one on an ancestor, and with one on the button itself? (Decides how
// the harness must record enter events.) mode: "window-only" | "body-listener" | "button-listener".
const EXTRA = { "window-only": "", "body-listener": "document.body", "button-listener": "document.getElementById('b')" };
async function windowOnlyEnter(browser, rec, mode) {
  const id = `enter-listener.${mode}`;
  const context = await browser.newContext({ viewport: { width: 400, height: 200 } });
  try {
    const page = await context.newPage();
    await page.setContent(`<button id="b" style="margin:60px">b</button><script>
      window.__seen = { pointerenter: 0, mouseenter: 0 };
      for (const t of ["pointerenter", "mouseenter"]) addEventListener(t, (e) => { if (e.target.id === "b") __seen[t]++; }, true);
      ${EXTRA[mode] ? `${EXTRA[mode]}.addEventListener("pointerenter", () => {}); ${EXTRA[mode]}.addEventListener("mouseenter", () => {});` : ""}
    </script>`);
    await page.mouse.move(2, 2);
    const c = await page.evaluate(() => { const r = document.getElementById("b").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(c.x, c.y, { steps: 4 });
    const seen = await page.evaluate(() => window.__seen);
    rec.observe(id, `enter events for a button seen by a window capture listener (${mode})`, seen);
    return { id, seen };
  } finally { await context.close(); }
}

await runProbe("coordinate-input",
  "Coordinate mouse and touch on #ref, #sp1, #c3 (native disabled), #c5 (aria-disabled), hit test first; pointer-enter on each.",
  async (browser, rec) => {
    const cases = [];
    for (const t of TARGETS) cases.push(await mouseClick(browser, rec, t));
    for (const t of TARGETS) cases.push(await touchTap(browser, rec, t));
    for (const t of TARGETS) cases.push(await pointerEnter(browser, rec, t));
    for (const mode of Object.keys(EXTRA)) cases.push(await windowOnlyEnter(browser, rec, mode));
    return cases;
  });
