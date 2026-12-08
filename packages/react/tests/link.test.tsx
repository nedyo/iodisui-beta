import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link } from "../src";

describe("Link", () => {
  it("renders a.io-link > span.io-link__label", () => {
    render(<Link href="/terms">условията за ползване</Link>);
    const a = screen.getByRole("link", { name: "условията за ползване" });
    expect(a.tagName).toBe("A");
    expect(a).toHaveClass("io-link");
    expect(a.children).toHaveLength(1);
    expect(a.firstElementChild?.tagName).toBe("SPAN");
    expect(a.firstElementChild).toHaveClass("io-link__label");
    expect(a.firstElementChild).toHaveTextContent("условията за ползване");
  });

  it("passes native anchor props through", () => {
    render(
      <Link href="/terms" id="x" title="t" rel="noreferrer" data-testid="d" aria-describedby="y" hrefLang="bg">
        text
      </Link>,
    );
    const a = screen.getByTestId("d");
    expect(a).toHaveAttribute("href", "/terms");
    expect(a).toHaveAttribute("id", "x");
    expect(a).toHaveAttribute("title", "t");
    expect(a).toHaveAttribute("rel", "noreferrer");
    expect(a).toHaveAttribute("aria-describedby", "y");
    expect(a).toHaveAttribute("hreflang", "bg");
  });

  it("keeps io-link and appends a consumer class", () => {
    render(<Link href="#" className="extra">text</Link>);
    expect(screen.getByRole("link")).toHaveClass("io-link", "extra");
  });

  it("forwards the ref to the anchor", () => {
    const ref = createRef<HTMLAnchorElement>();
    render(<Link href="#" ref={ref}>text</Link>);
    expect(ref.current).toBe(screen.getByRole("link"));
  });

  it("calls onClick for a pointer click and is activated by Enter", async () => {
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const user = userEvent.setup();
    render(<Link href="#t" onClick={onClick}>text</Link>);
    await user.click(screen.getByRole("link"));
    expect(onClick).toHaveBeenCalledTimes(1);
    (document.activeElement as HTMLElement).blur();
    await user.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("is not a link without href (native semantics, no added role)", () => {
    render(<Link>text</Link>);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
