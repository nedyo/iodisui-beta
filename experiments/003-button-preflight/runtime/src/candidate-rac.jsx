// Task 009B.4 Chunk 3: React Aria Components 1.23.0 Button with its documented built-in props only: isDisabled,
// isPending, onPress, and the DOM and handler props passed through unchanged. No focusable-disabled prop is documented.
import { Button } from "react-aria-components";
import { mountHarness } from "./capability-harness.jsx";

function RacButton({ config, buttonRef, handlers, extra, props, children }) {
  return (
    <Button ref={buttonRef} {...props} {...handlers} {...extra} isDisabled={!!config.disabled} isPending={!!config.pending}>
      {children}
    </Button>
  );
}

mountHarness({ candidate: "rac", Button: RacButton, supports: { disabled: true, focusableWhenDisabled: false, pending: true }, packages: ["react-aria-components"] });
