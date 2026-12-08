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
    `<p class="sb-narrow">Преди да изпратиш заявката, прочети ${link()} и виж какво се променя.</p>`,
};

// States. Hover and pressed are driven by the pointer in the play function; focus by the keyboard.
export const Default = { render: () => para() };

// Hover and pressed come from the native :hover and :active pseudo-classes, which a synthetic event cannot
// trigger. The test runner (.storybook/test-runner.js) drives the real browser pointer for these two stories
// and asserts the resolved colour.
export const Hover = { render: () => para(), parameters: { pointerState: "hover" } };
export const Pressed = { render: () => para(), parameters: { pointerState: "pressed" } };

// Keyboard stories use real key presses from the test runner (.storybook/test-runner.js): synthetic events
// do not set :focus-visible in every engine.
export const KeyboardFocus = { render: () => para(), parameters: { keyboard: "focus" } };

export const KeyboardEnterNavigates = {
  render: () => `${para()}<p id="terms">Условия за ползване</p>`,
  parameters: { keyboard: "enter" },
};
