import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "../src";

describe("Button", () => {
  it("renders a native button.io-button with the default variant, size and type", () => {
    render(<Button>Запази</Button>);
    const b = screen.getByRole("button", { name: "Запази" });
    expect(b.tagName).toBe("BUTTON");
    expect(b).toHaveClass("io-button");
    expect(b).toHaveAttribute("type", "button");
    expect(b).toHaveAttribute("data-variant", "primary");
    expect(b).toHaveAttribute("data-size", "md");
  });

  it("maps variant and size to data attributes, keeps type, class and native props", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button variant="ghost" size="lg" type="submit" className="extra" id="x" name="n" value="v" ref={ref}>
        text
      </Button>,
    );
    const b = screen.getByRole("button");
    expect(b).toHaveAttribute("data-variant", "ghost");
    expect(b).toHaveAttribute("data-size", "lg");
    expect(b).toHaveAttribute("type", "submit");
    expect(b).toHaveClass("io-button", "extra");
    expect(b).toHaveAttribute("id", "x");
    expect(b).toHaveAttribute("name", "n");
    expect(ref.current).toBe(b);
  });

  it("activates exactly once with Enter, Space and the pointer", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>text</Button>);
    await user.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it("aria-disabled stays focusable and calls no handler and submits no form", async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="field" />
        <Button type="submit" aria-disabled onClick={onClick}>Изпрати</Button>
      </form>,
    );
    const b = screen.getByRole("button", { name: "Изпрати" });
    expect(b).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByLabelText("field"));
    await user.keyboard("{Enter}"); // implicit submission
    await user.tab();
    expect(b).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    await user.click(b);
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("disabled is native: not focusable and not activated", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button disabled onClick={onClick}>text</Button>);
    const b = screen.getByRole("button");
    expect(b).toBeDisabled();
    await user.tab();
    expect(b).not.toHaveFocus();
    await user.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});
