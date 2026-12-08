"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The action, in a few words ("Save changes"). The name stays the same in every state. */
  children: ReactNode;
  /** Figma `variant`. Default `primary`. */
  variant?: "primary" | "secondary" | "ghost";
  /** Figma `size`. Default `md`. */
  size?: "sm" | "md" | "lg";
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Native `<button class="io-button">` with `data-variant` and `data-size` (DESIGN.md). `type` defaults to
 * "button". Unavailable: `disabled` (native, leaves the tab order) or `aria-disabled` (stays focusable; the guard
 * below blocks the click handler and form submission, implicit submission included). Load the CSS once:
 * `@import "@iodisui/css/components/button.css"`.
 */
export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  onClick,
  children,
  ref,
  ...props
}: ButtonProps) {
  const unavailable = props["aria-disabled"] === true || props["aria-disabled"] === "true";
  // Minimal unavailable-state guard: Enter, Space, pointer and implicit submission all arrive as a click.
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (unavailable) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      className={className ? `io-button ${className}` : "io-button"}
      data-variant={variant}
      data-size={size}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}
