// Task 009B.4 Chunk 3: native HTML within React 19.3.1, the control. A plain <button>; its only built-in state prop is
// the native disabled attribute. No focusable-disabled or loading prop exists natively.
import { mountHarness } from "./capability-harness.jsx";

function NativeButton({ config, buttonRef, handlers, props, children }) {
  return <button ref={buttonRef} {...props} {...handlers} disabled={config.disabled || undefined}>{children}</button>;
}

mountHarness({ candidate: "native", Button: NativeButton, supports: { disabled: true, focusableWhenDisabled: false, pending: false }, packages: [] });
