// Task 009B.4 Chunk 3: shared measuring harness for the candidate capability fixtures. Each candidate entry
// (candidate-native.jsx, candidate-rac.jsx, candidate-base.jsx) passes its own Button, rendered with that candidate's
// documented built-in props only. This harness is a measuring device: it adds no blocking, no event cancellation
// (except the submit canceller, so the page never navigates), no stopPropagation, no disabled or ARIA state, no data
// state attribute and no announcement source. probe-candidate-capabilities.mjs checks that statically. It is not a
// Button component, a wrapper or an adapter.
//
// Page: form F (#field text input, SP1-shaped #cand: type=submit name=intent value=save); form G (#plain, SP2-shaped:
// type omitted); #after (a text input after both forms); #ref, the native reference button of Audit 024 §4.5, outside
// every form, rendered by React with no handlers and attributes mirrored from #cand on request.
//
// window.__cap exposes the instrumentation:
// - Event log: capture listeners on window for pointer, mouse, key, click, focus and submit events, keeping the event
//   object so log() reports the final defaultPrevented. Handler log: every handler the fixture passes to the candidate
//   records its invocation, so "received" (passed) and "invoked" can be compared. A native click listener on the ref.
// - Submit log: event.submitter, new FormData(form, submitter) and new FormData(form).
// - Announcement source inventory: a document-wide MutationObserver from before the first render, recording every
//   inserted element and attribute change that is, or makes, an announcement source; and sources(), a full scan. An
//   entry says what was present in the document, not what made it (Audit 029 §6): no commit mark is used here.
import { useLayoutEffect, useRef, version as reactVersion } from "react";
import { flushSync, version as domVersion } from "react-dom";
import { createRoot } from "react-dom/client";

const EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "keydown", "keyup", "click", "submit", "focus", "blur"];
export const HANDLERS = ["onClick", "onMouseDown", "onPointerDown", "onKeyDown", "onKeyUp", "onFocus", "onBlur", "onPointerEnter"];
const SOURCE = "[role=status],[role=alert],[role=log],[role=marquee],[role=timer],output,[aria-live]:not([aria-live=off]),[aria-busy]"; // cap:allow inventory selector, read only

const t0 = performance.now();
const ms = () => Math.round(performance.now() - t0);
const idOf = (n) => (n && n.nodeType === 1 && (n.id || n.nodeName)) || (n && n.nodeName) || null;
const events = [], handlers = [], submits = [], inventory = [];
let nativeClicks = 0;

const record = (type) => (e) => {
  events.push({ e, type, target: idOf(e.target), trusted: e.isTrusted, key: e.key ?? null, pointerType: e.pointerType ?? null,
    submitter: type === "submit" ? idOf(e.submitter) : null });
};
for (const type of EVENTS) window.addEventListener(type, record(type), { capture: true });

const entries = (fd) => (fd ? [...fd.entries()].map(([k, v]) => [k, String(v)]) : null);
function recordSubmit(e) {
  const form = e.target;
  let withSubmitter = null, submitterError = null;
  try { withSubmitter = new FormData(form, e.submitter); } catch (err) { submitterError = String(err); }
  submits.push({ form: idOf(form), submitter: idOf(e.submitter), trusted: e.isTrusted,
    withSubmitter: entries(withSubmitter), withoutSubmitter: entries(new FormData(form)), submitterError });
}
// The only cancellation in the fixture: every submit, at window capture, so the page never navigates.
window.addEventListener("submit", (e) => { recordSubmit(e); e.preventDefault(); }, { capture: true }); // cap:allow the submit canceller

// Announcement sources present in the document. describe() keeps what makes an element a source.
const describeSource = (el) => ({ id: el.id || null, tag: el.nodeName, role: el.getAttribute("role"), ariaLive: el.getAttribute("aria-live"), // cap:allow inventory, read only
  ariaBusy: el.getAttribute("aria-busy"), ariaRelevant: el.getAttribute("aria-relevant"), dataLiveAnnouncer: el.getAttribute("data-live-announcer"), // cap:allow inventory, read only
  parent: idOf(el.parentElement), text: el.textContent, childCount: el.childElementCount,
  children: [...el.children].map((c) => ({ tag: c.nodeName, role: c.getAttribute("role"), ariaLabelledby: c.getAttribute("aria-labelledby"), text: c.textContent })) }); // cap:allow inventory, read only
const sources = () => [...document.querySelectorAll(SOURCE)].map(describeSource);
const mo = new MutationObserver((list) => {
  const at = ms();
  for (const r of list) {
    if (r.type === "attributes" && r.target.matches?.(SOURCE)) inventory.push({ at, kind: "attribute", attribute: r.attributeName, source: describeSource(r.target) });
    if (r.type === "childList") {
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue;
        for (const el of [n, ...n.querySelectorAll(SOURCE)]) if (el.matches(SOURCE)) inventory.push({ at, kind: "inserted", source: describeSource(el) });
      }
      if (r.target.nodeType === 1 && r.target.closest(SOURCE)) inventory.push({ at, kind: "content", source: describeSource(r.target.closest(SOURCE)) });
    }
  }
});
mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["role", "aria-live", "aria-busy", "aria-hidden", "hidden"] }); // cap:allow inventory, read only

// The SP1-shaped attributes, and the AD1 probe attributes when requested.
const AD1 = { className: "probe", "aria-label": "Save changes", "data-testid": "sp1", "data-probe": "1" }; // cap:allow AD1 probe attributes, forwarded unchanged

function Fixture({ Button, config, ad1, refAttrs, candidateRef, plainRef }) {
  const handlerProps = (target) => Object.fromEntries(HANDLERS.map((h) => [h, () => { handlers.push({ target, handler: h, at: ms() }); }]));
  const extra = (target) => ({ onPress: () => { handlers.push({ target, handler: "onPress", at: ms() }); } });
  useLayoutEffect(() => {
    const el = candidateRef.current;
    if (!el || el.__capClick) return;
    el.__capClick = true;
    el.addEventListener("click", () => { nativeClicks++; });
  });
  return (
    <>
      <form id="F">
        <input id="field" type="text" name="note" defaultValue="x" />
        <Button config={config} buttonRef={candidateRef} handlers={handlerProps("cand")} extra={extra("cand")}
          props={{ id: "cand", type: "submit", name: "intent", value: "save", ...(ad1 ? AD1 : {}) }}>Save changes</Button>
      </form>
      <form id="G">
        <Button config={{}} buttonRef={plainRef} handlers={handlerProps("plain")} extra={extra("plain")} props={{ id: "plain" }}>Cancel</Button>
      </form>
      <input id="after" type="text" defaultValue="" />
      <div style={{ marginTop: 16 }}>
        <button id="ref" type="button" {...refAttrs}>Reference</button>
      </div>
    </>
  );
}

// Registers one candidate. supports: the configuration keys the candidate can express with its built-in props.
export function mountHarness({ candidate, Button, supports, packages }) {
  const container = document.getElementById("root");
  const root = createRoot(container);
  const candidateRef = { current: null }, plainRef = { current: null };
  let state = { config: {}, ad1: false, refAttrs: {} };
  let held = null;
  const render = () => flushSync(() => root.render(<Fixture Button={Button} {...state} candidateRef={candidateRef} plainRef={plainRef} />));
  const check = (config) => {
    const bad = Object.keys(config).filter((k) => config[k] && !supports[k]);
    if (bad.length) throw new Error(`${candidate} has no built-in prop for: ${bad.join(", ")}`);
  };
  const attrs = (el) => (el ? Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) : null);

  window.__cap = {
    candidate, supports, packages,
    versions: { react: reactVersion, reactDom: domVersion },
    // Synchronous render: flushSync returns after the commit.
    mount(config = {}, opts = {}) { check(config); state = { config, ad1: !!opts.ad1, refAttrs: {} }; render(); return this.snapshot(); },
    set(partial) { const config = { ...state.config, ...partial }; check(config); state = { ...state, config }; render(); return this.snapshot(); },
    // The native reference takes the row's state attributes as the candidate rendered them (disabled, aria-disabled),
    // not attributes a candidate adds of its own, such as tabindex, so that their effect stays observable (AD5).
    mirrorRef() {
      const el = document.getElementById("cand"), a = {};
      if (el.hasAttribute("disabled")) a.disabled = true;
      if (el.hasAttribute("aria-disabled")) a["aria-disabled"] = el.getAttribute("aria-disabled"); // cap:allow copied to the native reference only
      state = { ...state, refAttrs: a }; render();
      return attrs(document.getElementById("ref"));
    },
    snapshot() {
      const cand = document.getElementById("cand"), plain = document.getElementById("plain");
      return {
        cand: { tag: cand?.nodeName ?? null, attrs: attrs(cand), type: cand?.type ?? null, disabled: cand?.disabled ?? null, tabIndex: cand?.tabIndex ?? null, // cap:allow read only
          childElements: cand ? [...cand.querySelectorAll("*")].map((c) => ({ tag: c.nodeName, attrs: attrs(c) })) : null },
        plain: { tag: plain?.nodeName ?? null, attrs: attrs(plain), type: plain?.type ?? null },
        ref: { attrs: attrs(document.getElementById("ref")) },
        refIsButton: candidateRef.current instanceof HTMLButtonElement, refIsCand: !!cand && candidateRef.current === cand,
        buttonsInF: document.querySelectorAll("#F button").length, controlsInF: [...document.getElementById("F").elements].map((e) => idOf(e)),
      };
    },
    // Where each AD1 attribute is found in the document: element ids or tags.
    forwarded() {
      const where = (sel) => [...document.querySelectorAll(sel)].map((e) => e.id || e.nodeName);
      return { id: where("#cand"), class: where(".probe"), ariaLabel: where("[aria-label='Save changes']"), testid: where("[data-testid='sp1']"), // cap:allow AD1 lookup, read only
        probe: where("[data-probe='1']"), name: where("[name='intent']"), value: where("[value='save']") }; // cap:allow AD1 lookup, read only
    },
    hold() { held = document.getElementById("cand"); return !!held; },
    same: () => !!held && held.isConnected && held === document.getElementById("cand"),
    active: () => idOf(document.activeElement),
    matches(id) {
      const el = document.getElementById(id);
      return { active: idOf(document.activeElement), focus: el.matches(":focus"), focusVisible: el.matches(":focus-visible"), hover: el.matches(":hover"), pressed: el.matches(":active") };
    },
    centre(id) {
      const r = document.getElementById(id).getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      return { x, y, hit: idOf(hit), within: !!hit && !!hit.closest(`#${id}`) };
    },
    sources,
    inventory: () => inventory.slice(),
    log() {
      return { events: events.map(({ e, ...rest }) => ({ ...rest, defaultPrevented: e.defaultPrevented })), handlers: handlers.slice(), submits: submits.slice(), nativeClicks };
    },
    reset() { events.length = 0; handlers.length = 0; submits.length = 0; nativeClicks = 0; },
  };
}
