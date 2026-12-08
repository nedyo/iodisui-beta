import { button, matrix } from "./shared.js";

export default {
  title: "Components/Button",
  parameters: {
    docs: {
      description: {
        component:
          "Native button. Rows: primary, secondary, ghost. Columns: sm, md, lg, disabled, aria-disabled. Figma component set 146:909.",
      },
    },
  },
};

export const Page = { render: matrix };
export const PageCompact = { render: matrix, globals: { density: "compact" } };
export const Info = { render: matrix, globals: { surface: "info" } };
export const InfoCompact = { render: matrix, globals: { surface: "info", density: "compact" } };

// A long label wraps inside a narrow container and the button grows in height.
export const WrapsOverLines = {
  render: () => `<div class="sb-narrow-control">${button({ text: "Изпрати заявката за одобрение" })}</div>`,
};
