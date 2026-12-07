// Button Minimal Behavior Engine Experiment (December 7, 2026): native HTML within React 19.3.1 with the smallest
// unavailable-state guard iodisUI would own. Configuration keys as in the shared harness: pending = loading (L),
// disabled = D, focusableWhenDisabled = FWD. Every line that adds behavior beyond the Chunk 3 native control is marked
// "glue:" and counted by probe-button-engine.mjs.
//   C3, C4 (D without FWD, loading or not): native disabled. C1, C2, C5, C6: aria-disabled="true" and the native click
//   cancelled, which blocks a mouse click, a tap, Enter, Space and implicit submission (the browser fires its click at
//   the default button). In every unavailable row the guarded handlers are withheld (D2), including the onPointerDown
//   React invokes on a natively disabled button (Audit 030 finding 3).
import { mountHarness } from "./capability-harness.jsx";

const GUARDED = ["onClick", "onMouseDown", "onPointerDown", "onKeyDown", "onKeyUp"]; // glue: D2's guarded handlers
const cancel = (e) => e.preventDefault(); // glue: cancels the click, so no activation and no submission

function NativeGuardButton({ config, buttonRef, handlers, props, children }) {
  const unavailable = !!(config.disabled || config.pending); // glue: L or D
  const native = !!config.disabled && !config.focusableWhenDisabled; // glue: D wins over L; FWD keeps focus
  const passed = unavailable ? Object.fromEntries(Object.entries(handlers).filter(([k]) => !GUARDED.includes(k))) : handlers; // glue: withhold
  return (
    <button ref={buttonRef} {...props} {...passed} disabled={native || undefined}
      aria-disabled={unavailable && !native ? "true" : undefined} // glue: focusable unavailable rows
      onClick={unavailable ? (native ? undefined : cancel) : handlers.onClick}> {/* glue: blocking */}
      {children}
    </button>
  );
}

mountHarness({ candidate: "native-guard", Button: NativeGuardButton, supports: { disabled: true, focusableWhenDisabled: true, pending: true }, packages: [] });
