// Task 009B.4 Chunk 3: Base UI 1.9.0 Button with its documented built-in props only: disabled and
// focusableWhenDisabled, with the DOM and handler props passed through unchanged. No loading prop exists.
import { Button } from "@base-ui/react/button";
import { mountHarness } from "./capability-harness.jsx";

function BaseButton({ config, buttonRef, handlers, props, children }) {
  return (
    <Button ref={buttonRef} {...props} {...handlers} disabled={!!config.disabled} focusableWhenDisabled={!!config.focusableWhenDisabled}>
      {children}
    </Button>
  );
}

mountHarness({ candidate: "base", Button: BaseButton, supports: { disabled: true, focusableWhenDisabled: true, pending: false }, packages: ["@base-ui/react"] });
