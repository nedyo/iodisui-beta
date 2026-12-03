// Task 009B.1 probe (Audit 024 §9 item 2e; F2, F3, F4 and the implicit-submission row of AD3, natively): the
// submitter-aware FormData constructor, SubmitEvent.submitter, explicit submission (pointer click and requestSubmit)
// and implicit submission (Enter in a text field) with an enabled default button (#sp1 in F), a natively disabled
// default button (#c3 in G) and an aria-disabled default button (#c5h in H). Keyboard activation of the submit
// buttons is in probe-keyboard-activation.mjs.
//   node experiments/003-button-preflight/scripts/probe-formdata-submitter.mjs [route-or-engine ...]
import { NEUTRAL, active, attemptAt, cancelNext, count, fd, log, openFixture, reset, runProbe } from "./lib/engines.mjs";

async function constructorCases(browser, rec) {
  const { context, page } = await openFixture(browser);
  try {
    const r = await page.evaluate(() => {
      const $ = (id) => document.getElementById(id);
      const run = (form, submitter) => {
        try {
          const f = submitter === undefined ? new FormData($(form)) : new FormData($(form), submitter === null ? null : $(submitter));
          return { entries: [...f.entries()].map(([k, v]) => [k, String(v)]) };
        } catch (e) { return { error: e.name }; }
      };
      return {
        support: window.__preflight.formDataSubmitterSupport(),
        submitEventType: typeof SubmitEvent === "function",
        "F,sp1": run("F", "sp1"), "F,sp2": run("F", "sp2"), "F": run("F"), "F,null": run("F", null),
        "F,ref": run("F", "ref"), "F,c5": run("F", "c5"), "G,c5": run("G", "c5"), "G,c3": run("G", "c3"),
      };
    });
    rec.assert("ctor.support", "new FormData(form, submitter) is supported", true, r.support.supported);
    rec.assert("ctor.submit-event", "SubmitEvent is exposed", true, r.submitEventType);
    rec.assert("ctor.F-sp1", "FormData(F, #sp1): the field, then the submitter's name/value", { entries: [["note", "x"], ["intent", "save"]] }, r["F,sp1"]);
    rec.assert("ctor.F-sp2", "FormData(F, #sp2): type omitted is a submit button; its name/value is added", { entries: [["note", "x"], ["plain", "cancel"]] }, r["F,sp2"]);
    rec.assert("ctor.F", "FormData(F) without submitter: no button entry", { entries: [["note", "x"]] }, r.F);
    rec.assert("ctor.F-null", "FormData(F, null): same as without submitter", { entries: [["note", "x"]] }, r["F,null"]);
    rec.assert("ctor.F-ref", "FormData(F, #ref): a type=button submitter throws TypeError", { error: "TypeError" }, r["F,ref"]);
    rec.assert("ctor.F-c5", "FormData(F, #c5): a submitter owned by another form throws NotFoundError", { error: "NotFoundError" }, r["F,c5"]);
    rec.assert("ctor.G-c5", "FormData(G, #c5): aria-disabled has no effect on the entry", { entries: [["note", "y"], ["intent", "save"]] }, r["G,c5"]);
    rec.assert("ctor.G-c3", "FormData(G, #c3): a disabled submitter is skipped like any disabled control (entry-list construction)",
      { entries: [["note", "y"]] }, r["G,c3"]);
    return { id: "constructor", result: r };
  } finally { await context.close(); }
}

function assertSubmit(rec, id, claim, tr, form, submitter, entry) {
  const s = tr.submits;
  rec.assert(`${id}.submit`, claim, [{ form, submitter, isSubmitEvent: true }],
    s.map((x) => ({ form: x.form, submitter: x.submitter, isSubmitEvent: x.submitEventIsSubmitEvent })));
  if (entry) {
    rec.assert(`${id}.formdata`, `FormData(form, submitter) carries ${entry.join("=")}; FormData(form) lacks ${entry[0]}`,
      { withSubmitter: true, withoutSubmitter: false },
      { withSubmitter: fd.has(s[0]?.withSubmitter, ...entry), withoutSubmitter: fd.hasKey(s[0]?.withoutSubmitter, entry[0]) });
  }
}

async function explicitClick(browser, rec, target, entry) {
  const id = `explicit.click.${target}`;
  const { context, page } = await openFixture(browser);
  try {
    await page.mouse.move(NEUTRAL.x, NEUTRAL.y);
    await reset(page);
    const attempt = await attemptAt(page, target);
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, `coordinates hit-test to #${target}`, attempt); return { id, attempt }; }
    await page.mouse.click(attempt.x, attempt.y);
    const tr = await log(page);
    assertSubmit(rec, id, `a pointer click on #${target} submits F once with submitter #${target}`, tr, "F", target, entry);
    return { id, attempt, trace: tr };
  } finally { await context.close(); }
}

async function requestSubmit(browser, rec, submitter) {
  const id = `explicit.requestSubmit.${submitter ?? "none"}`;
  const { context, page } = await openFixture(browser);
  try {
    await reset(page);
    await page.evaluate((s) => document.getElementById("F").requestSubmit(s ? document.getElementById(s) : undefined), submitter);
    const tr = await log(page);
    assertSubmit(rec, id, `F.requestSubmit(${submitter ? "#" + submitter : ""}) submits once with submitter ${submitter ? "#" + submitter : "null"}`,
      tr, "F", submitter, submitter ? ["intent", "save"] : null);
    return { id, trace: tr };
  } finally { await context.close(); }
}

// Implicit submission: Enter in the form's text field. The attempt proof is that the field is focused.
async function implicit(browser, rec, field, defaultButton, expect, cancelClick = false) {
  const id = `implicit.${field}${cancelClick ? ".click-cancelled" : ""}`;
  const { context, page } = await openFixture(browser);
  try {
    await page.evaluate((f) => document.getElementById(f).focus(), field);
    const attempt = { field, active: await active(page) };
    attempt.proof = attempt.active === field;
    if (!attempt.proof) { rec.invalid(`${id}.attempt`, `#${field} is focused before Enter`, attempt); return { id, attempt }; }
    await reset(page);
    if (cancelClick) await cancelNext(page, "click");
    await page.keyboard.press("Enter");
    const tr = await log(page);
    const ev = tr.events;
    rec.assert(`${id}.keydown`, `keydown Enter delivered to #${field}`, 1, ev.filter((e) => e.type === "keydown" && e.target === field && e.key === "Enter").length);
    const click = ev.find((e) => e.type === "click" && e.target === defaultButton);
    if (expect === "submit") {
      rec.assert(`${id}.click`, `one implicit-submission click on the default button #${defaultButton}`, 1, count(ev, "click", defaultButton));
      if (cancelClick) {
        rec.assert(`${id}.suppressed`, "the cancelled implicit-submission click submits nothing", { defaultPrevented: true, submits: 0 },
          { defaultPrevented: click?.defaultPrevented ?? null, submits: tr.submits.length });
      } else {
        const form = { field: "F", "field-h": "H" }[field];
        assertSubmit(rec, id, `Enter in #${field} submits ${form} once with submitter #${defaultButton}`, tr, form, defaultButton, ["intent", "save"]);
        const i = (t, tg) => ev.findIndex((e) => e.type === t && (tg === undefined || e.target === tg));
        rec.assert(`${id}.order`, "trace order keydown < click on the default button < submit", true,
          i("keydown", field) < i("click", defaultButton) && i("click", defaultButton) < i("submit"));
      }
      rec.observe(`${id}.click-trusted`, "isTrusted and detail of the implicit-submission click", click ? { trusted: click.trusted, detail: click.detail } : null);
    } else {
      rec.assert(`${id}.suppressed`, `natively disabled default button #${defaultButton}: no click on it and no submit`,
        { click: 0, submits: 0 }, { click: count(ev, "click", defaultButton), submits: tr.submits.length });
    }
    return { id, attempt, trace: tr };
  } finally { await context.close(); }
}

await runProbe("formdata-submitter",
  "FormData(form, submitter) cases; explicit submission by click and requestSubmit; implicit submission with enabled, native disabled and aria-disabled default buttons.",
  async (browser, rec) => [
    await constructorCases(browser, rec),
    await explicitClick(browser, rec, "sp1", ["intent", "save"]),
    await explicitClick(browser, rec, "sp2", ["plain", "cancel"]),
    await requestSubmit(browser, rec, "sp1"),
    await requestSubmit(browser, rec, null),
    await implicit(browser, rec, "field", "sp1", "submit"),
    await implicit(browser, rec, "field-g", "c3", "none"),
    await implicit(browser, rec, "field-h", "c5h", "submit"),
    await implicit(browser, rec, "field-h", "c5h", "submit", true),
  ]);
