// Task 009B.1 preflight harness. Observation only: it records what the browser delivers and changes no behavior,
// except that every form submit is cancelled so the page never navigates. Exposed as window.__preflight.
(() => {
  "use strict";

  const BUTTONS = ["sp1", "sp2", "c3", "c5", "c5h", "ref"];
  const EVENTS = ["pointerover", "pointerout", "pointerdown", "pointerup", "pointercancel", "mouseover",
    "mousedown", "mouseup", "click", "touchstart", "touchend", "touchcancel", "keydown", "keyup", "focus", "blur",
    "focusin", "focusout", "submit"];
  // Enter and leave events are recorded by a listener on each button, not on window: in Chromium and WebKit a window
  // capture listener sees a button's enter events only when the button itself has an enter listener; Firefox always
  // dispatches them (Task 009B.1, probe-coordinate-input.mjs, enter-listener cases).
  const ENTER_LEAVE = ["pointerenter", "pointerleave", "mouseenter", "mouseleave"];
  const events = [];
  const submits = [];
  const t0 = performance.now();

  const idOf = (node) => (node && node.id) || (node && node.nodeName) || null;

  // Capture listeners on window: they also see non-bubbling events (focus, blur, pointerenter) on the way down.
  // The event object is kept so that log() reports its final defaultPrevented, after every listener has run.
  const record = (type, listener) => (e) => {
    events.push({
      e, type, target: idOf(e.target), t: Math.round(performance.now() - t0), listener,
      trusted: e.isTrusted, pointerType: e.pointerType ?? null, key: e.key ?? null,
      detail: type === "click" ? e.detail : null, submitter: type === "submit" ? idOf(e.submitter) : null,
    });
  };
  for (const type of EVENTS) window.addEventListener(type, record(type, "window-capture"), { capture: true });
  for (const id of BUTTONS) {
    for (const type of ENTER_LEAVE) document.getElementById(id).addEventListener(type, record(type, "element"));
  }

  const entries = (fd) => (fd ? [...fd.entries()].map(([k, v]) => [k, String(v)]) : null);

  for (const form of document.querySelectorAll("form[data-probe='submit']")) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let withSubmitter = null, submitterError = null;
      try { withSubmitter = new FormData(form, e.submitter); } catch (err) { submitterError = String(err); }
      submits.push({
        form: form.id, submitter: idOf(e.submitter), trusted: e.isTrusted,
        submitEventIsSubmitEvent: typeof SubmitEvent === "function" && e instanceof SubmitEvent,
        withSubmitter: entries(withSubmitter), withoutSubmitter: entries(new FormData(form)), submitterError,
      });
    });
  }

  const probeValue = (name) => getComputedStyle(document.getElementById("media-probe")).getPropertyValue(name).trim();

  window.__preflight = {
    buttons: BUTTONS,

    // Media conditions from matchMedia and from CSS, for touch, (hover: none) and forced colours.
    media() {
      const mq = (q) => matchMedia(q).matches;
      return {
        matchMedia: {
          hoverNone: mq("(hover: none)"), anyHoverNone: mq("(any-hover: none)"),
          pointerCoarse: mq("(pointer: coarse)"), forcedColors: mq("(forced-colors: active)"),
          reducedMotion: mq("(prefers-reduced-motion: reduce)"), dark: mq("(prefers-color-scheme: dark)"),
        },
        css: {
          hoverNone: probeValue("--probe-hover-none"), pointerCoarse: probeValue("--probe-pointer-coarse"),
          forcedColors: probeValue("--probe-forced-colors"), reducedMotion: probeValue("--probe-reduced-motion"),
        },
        maxTouchPoints: navigator.maxTouchPoints,
        touchEventSupported: "ontouchstart" in window,
      };
    },

    // Focus and pseudo-class state of every button, with the computed ring, for R1 and AD5-style comparison.
    // ring: the R2 outline of preflight.css is in effect. innerBand: its inner box-shadow band computes. They are kept
    // apart because Playwright WebKit drops an author box-shadow on a native-appearance button (Task 009B.1).
    state() {
      const out = { active: idOf(document.activeElement), buttons: {} };
      for (const id of BUTTONS) {
        const el = document.getElementById(id);
        const cs = getComputedStyle(el);
        out.buttons[id] = {
          focusVisible: el.matches(":focus-visible"), focus: el.matches(":focus"),
          hover: el.matches(":hover"), active: el.matches(":active"),
          ring: cs.outlineStyle === "solid" && cs.outlineWidth !== "0px", innerBand: cs.boxShadow !== "none",
          outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor,
          outlineOffset: cs.outlineOffset, boxShadow: cs.boxShadow, forcedColorAdjust: cs.forcedColorAdjust ?? null,
          tabIndex: el.tabIndex, disabled: el.disabled, ariaDisabled: el.getAttribute("aria-disabled"),
        };
      }
      return out;
    },

    // Page-coordinate centre of an element, and what that point hit-tests to.
    centre(id) {
      const r = document.getElementById(id).getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      return { x, y, hit: idOf(document.elementFromPoint(x, y)) };
    },

    // Feature check for the submitter-aware FormData constructor, independent of any submit.
    formDataSubmitterSupport() {
      const form = document.getElementById("F");
      try {
        return { supported: true, entries: entries(new FormData(form, document.getElementById("sp1"))) };
      } catch (err) {
        return { supported: false, error: String(err) };
      }
    },

    log() {
      return {
        events: events.map(({ e, ...rest }) => ({ ...rest, defaultPrevented: e.defaultPrevented })),
        submits: submits.slice(),
      };
    },
    reset() { events.length = 0; submits.length = 0; },
  };
})();
