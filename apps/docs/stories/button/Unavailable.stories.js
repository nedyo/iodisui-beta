import { button } from "./shared.js";

// aria-disabled="true" stays in the tab order and shows the focus ring; hover leaves the unavailable look unchanged.
// A native disabled button is skipped by Tab (see Components/Button matrix and apps/smoke/tests/button.spec.ts).
export default { title: "Components/Button/Unavailable" };

const render = () => `<div class="sb-row">${button({ state: "disabled" })}${button({ variant: "secondary", state: "aria-disabled" })}</div>`;

export const Hover = { render: () => `<div class="sb-row">${button({ state: "aria-disabled" })}</div>` };
export const KeyboardFocus = { render };
