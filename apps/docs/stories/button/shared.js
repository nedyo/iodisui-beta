// Shared markup for the Button stories. Not a story file (no .stories.js suffix).
export const label = "Запази промените";

export const button = ({ variant = "primary", size = "md", text = label, state = "" } = {}) =>
  `<button type="button" class="io-button" data-variant="${variant}" data-size="${size}"${
    state === "disabled" ? " disabled" : state === "aria-disabled" ? ' aria-disabled="true"' : ""
  }>${text}</button>`;

// Hover, Pressed and KeyboardFocus: the story id ends in --hover, --pressed or --keyboard-focus, so the visual
// test (visual/visual.spec.js) drives the real pointer or Tab key on the first .io-button.
export const stateStories = (variant, surface) => {
  const story = { render: () => `<div class="sb-row">${button({ variant })}</div>` };
  if (surface) story.globals = { surface };
  return { Hover: { ...story }, Pressed: { ...story }, KeyboardFocus: { ...story } };
};

const variants = ["primary", "secondary", "ghost"];

// Every variant × size at rest, then the two unavailable forms: disabled (not focusable) and aria-disabled.
export const matrix = () =>
  variants
    .map(
      (variant) =>
        `<div class="sb-row">${["sm", "md", "lg"].map((size) => button({ variant, size, text: "Запази" })).join("")}${button({
          variant,
          text: "Запази",
          state: "disabled",
        })}${button({ variant, text: "Запази", state: "aria-disabled" })}</div>`,
    )
    .join("");
