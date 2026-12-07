// Button Minimal Behavior Engine Experiment (December 7, 2026): Base UI 1.9.0 Button with loading (L) mapped through
// its public disabled and focusableWhenDisabled props only. Configuration keys as in the shared harness: pending = L,
// disabled = D, focusableWhenDisabled = FWD. D wins over L (C4 is natively disabled); L alone is focusable (C1). The DOM
// and handler props pass through unchanged: Base UI blocks activation and withholds the guarded handlers itself. Every
// line that adds behavior beyond the Chunk 3 Base UI entry is marked "glue:" and counted by probe-button-engine.mjs.
import { Button } from "@base-ui/react/button";
import { mountHarness } from "./capability-harness.jsx";

function BaseLoadingButton({ config, buttonRef, handlers, props, children }) {
  const focusable = !!config.focusableWhenDisabled || (!!config.pending && !config.disabled); // glue: L focusable unless D
  return (
    <Button ref={buttonRef} {...props} {...handlers} disabled={!!(config.disabled || config.pending)} // glue: L maps to disabled
      focusableWhenDisabled={focusable}>
      {children}
    </Button>
  );
}

mountHarness({ candidate: "base-loading", Button: BaseLoadingButton, supports: { disabled: true, focusableWhenDisabled: true, pending: true }, packages: ["@base-ui/react"] });
