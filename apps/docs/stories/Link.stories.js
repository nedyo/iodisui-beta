import { expect, userEvent, within, waitFor } from "storybook/test";

const label = "условията за ползване";
const link = (id = "link") =>
  `<a class="io-link" id="${id}" href="#terms"><span class="io-link__label">${label}</span></a>`;
const para = (cls = "") =>
  `<p class="${cls}">Преди да изпратиш заявката, прочети ${link()} и виж какво се променя през 2027 г.</p>`;

export default {
  title: "Components/Link",
  parameters: { docs: { description: { component: "Inline link, same tab. Body/M, Figma component set 188:119." } } },
};

export const InlineRegular = { render: () => para() };
export const InlineStrong = { render: () => para("text-strong") };

export const WrapsOverTwoLines = {
  render: () =>
    `<p style="max-inline-size: 15rem">Преди да изпратиш заявката, прочети ${link()} и виж какво се променя.</p>`,
};

// States. Hover and pressed are driven by the pointer in the play function; focus by the keyboard.
export const Default = { render: () => para() };

export const Hover = {
  render: () => para(),
  play: async ({ canvasElement }) => {
    const a = within(canvasElement).getByRole("link");
    await userEvent.hover(a);
  },
};

export const Pressed = {
  render: () => para(),
  play: async ({ canvasElement }) => {
    const a = within(canvasElement).getByRole("link");
    await userEvent.hover(a);
    a.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  },
};

export const KeyboardFocus = {
  render: () => para(),
  play: async ({ canvasElement }) => {
    const a = within(canvasElement).getByRole("link");
    await userEvent.tab();
    await expect(a).toHaveFocus();
    await expect(a.matches(":focus-visible")).toBe(true);
    const cs = getComputedStyle(a);
    await expect(cs.outlineStyle).toBe("solid");
    await expect(parseFloat(cs.outlineWidth)).toBeGreaterThan(0);
    await expect(cs.boxShadow).not.toBe("none");
  },
};

export const KeyboardEnterNavigates = {
  render: () => `${para()}<p id="terms">Условия за ползване</p>`,
  play: async ({ canvasElement }) => {
    const a = within(canvasElement).getByRole("link");
    const before = location.hash;
    await userEvent.tab();
    await expect(a).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(location.hash).toBe("#terms"));
    history.replaceState(null, "", location.pathname + location.search + before);
  },
};
