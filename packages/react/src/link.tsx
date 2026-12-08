import type { AnchorHTMLAttributes, ReactNode, Ref } from "react";

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> {
  /** The link text. It says where the link goes; never "here". */
  children: ReactNode;
  ref?: Ref<HTMLAnchorElement>;
}

/**
 * Inline link, same tab. Renders `a.io-link > span.io-link__label` (DESIGN.md) and passes every native anchor
 * prop through. Load the CSS once: `@import "@iodisui/css/components/link.css"`.
 */
export function Link({ className, children, ref, ...props }: LinkProps) {
  return (
    <a {...props} ref={ref} className={className ? `io-link ${className}` : "io-link"}>
      <span className="io-link__label">{children}</span>
    </a>
  );
}
