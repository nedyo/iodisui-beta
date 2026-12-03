// Task 009B.1 probe (Audit 024 K2, AD4 and the keyboard rows of AD3, natively): Enter activates on key down and Space
// on key up, exactly once per press, on #sp1 (submit), #sp2 (type omitted), #c5 (aria-disabled, no canceller) and
// #ref (type=button). Key down and key up are separate steps with the log read between them. The focus precondition
// (document.activeElement is the button, reached by Tab) is the attempt proof. Cancellation controls on #sp1 record
// which cancelled event suppresses the native activation.
//   node experiments/003-button-preflight/scripts/probe-keyboard-activation.mjs [route-or-engine ...]
import { active, cancelNext, count, fd, log, openFixture, ordered, reset, runProbe } from "./lib/engines.mjs";

const TARGETS = ["sp1", "sp2", "c5", "ref"];
// Native submit expected per target. #sp2: an omitted type is submit natively (F1's "never submits" is the component's
// job). #c5: native aria-disabled suppresses nothing, so the submit is the reference an adapter must cancel.
const SUBMIT = { sp1: { form: "F", submitter: "sp1" }, sp2: { form: "F", submitter: "sp2" }, c5: { form: "G", submitter: "c5" }, ref: null };
const KEY = { Enter: "Enter", Space: " " };

async function focusByTab(page, target) {
  for (let i = 0; i < 12 && (await active(page)) !== target; i++) await page.keyboard.press("Tab");
  return { method: "Tab", active: await active(page), proof: (await active(page)) === target };
}

async function press(browser, rec, target, keyName, cancel = null) {
  const id = `${cancel ? `cancel-${cancel.type}${cancel.key ? "-" + keyName : ""}` : "press"}.${keyName}.${target}`;
  const { context, page } = await openFixture(browser);
  try {
    const attempt = await focusByTab(page, target);
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, `#${target} is focused before the key`, attempt); return { id, attempt }; }
    await reset(page);
    if (cancel) await cancelNext(page, cancel.type, cancel.key ? KEY[keyName] : null);
    await page.keyboard.down(KEY[keyName]);
    const afterDown = await log(page);
    await page.keyboard.up(KEY[keyName]);
    const afterUp = await log(page);
    const ev = afterUp.events;
    const result = {
      clicksAfterDown: count(afterDown.events, "click", target), clicksTotal: count(ev, "click", target),
      submitsAfterDown: afterDown.submits.length, submitsTotal: afterUp.submits.length,
      clickDefaultPrevented: ev.find((e) => e.type === "click" && e.target === target)?.defaultPrevented ?? null,
    };
    if (!cancel) {
      const expected = keyName === "Enter"
        ? { clicksAfterDown: 1, clicksTotal: 1, submitsAfterDown: SUBMIT[target] ? 1 : 0, submitsTotal: SUBMIT[target] ? 1 : 0 }
        : { clicksAfterDown: 0, clicksTotal: 1, submitsAfterDown: 0, submitsTotal: SUBMIT[target] ? 1 : 0 };
      const { clickDefaultPrevented, ...counts } = result;
      rec.assert(`${id}.timing`, keyName === "Enter"
        ? `Enter on #${target}: one click after keydown and before keyup, none after keyup`
        : `Space on #${target}: no click after keydown, one click after keyup`, expected, counts);
      // ordered() requires every event to be present: a missing keydown or keyup fails instead of passing.
      const order = keyName === "Enter"
        ? ordered(ev, ["keydown", target], ["click", target], ["keyup", target])
        : ordered(ev, ["keydown", target], ["keyup", target], ["click", target]);
      rec.assert(`${id}.order`, keyName === "Enter"
        ? "keydown, click and keyup on the button are all present, in the order keydown < click < keyup"
        : "keydown, keyup and click on the button are all present, in the order keydown < keyup < click", true, order);
      const click = ev.find((e) => e.type === "click" && e.target === target);
      rec.assert(`${id}.click-trusted`, "the activation click is trusted", true, click?.trusted ?? null);
      rec.observe(`${id}.click-detail`, "click.detail of the keyboard activation", click?.detail ?? null);
      if (SUBMIT[target]) {
        const s = afterUp.submits[0];
        rec.assert(`${id}.submitter`, `the submit has submitter #${target} and FormData(form, submitter) carries its name/value`,
          { ...SUBMIT[target], submitterEntry: true },
          { form: s?.form, submitter: s?.submitter, submitterEntry: fd.has(s?.withSubmitter, ...(target === "sp2" ? ["plain", "cancel"] : ["intent", "save"])) });
      }
    } else if (cancel.type === "click") {
      rec.assert(`${id}.suppressed`, `a cancelled activation click on #${target} is delivered and submits nothing`,
        { clicksTotal: 1, clickDefaultPrevented: true, submitsTotal: 0 },
        { clicksTotal: result.clicksTotal, clickDefaultPrevented: result.clickDefaultPrevented, submitsTotal: result.submitsTotal });
    } else {
      rec.observe(`${id}.result`, `${keyName} on #${target} with the ${cancel.type} cancelled: clicks and submits`, result);
    }
    return { id, attempt, afterDown, afterUp };
  } finally { await context.close(); }
}

await runProbe("keyboard-activation",
  "Enter (key down) and Space (key up) activation on #sp1, #sp2, #c5, #ref: timing, single activation, submitter; cancellation controls on #sp1.",
  async (browser, rec) => {
    const cases = [];
    for (const t of TARGETS) for (const k of ["Enter", "Space"]) cases.push(await press(browser, rec, t, k));
    cases.push(await press(browser, rec, "sp1", "Enter", { type: "keydown", key: true }));
    cases.push(await press(browser, rec, "sp1", "Space", { type: "keydown", key: true }));
    cases.push(await press(browser, rec, "sp1", "Space", { type: "keyup", key: true }));
    cases.push(await press(browser, rec, "sp1", "Enter", { type: "click" }));
    cases.push(await press(browser, rec, "sp1", "Space", { type: "click" }));
    return cases;
  });
