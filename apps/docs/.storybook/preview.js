import "../../../packages/tokens/generated/tokens.css";
import "../../../packages/css/src/components/link.css";
import "../../../packages/css/src/components/button.css";
import "./fonts.css";
import "./preview.css";

const toolbar = (title, icon, items) => ({
  description: title,
  toolbar: { title, icon, items, dynamicTitle: true },
});

/** @type {import('@storybook/html-vite').Preview} */
export default {
  initialGlobals: { mode: "light", density: "default", surface: "page" },
  globalTypes: {
    mode: toolbar("Mode", "sun", ["light", "dark"]),
    density: toolbar("Density", "grow", ["default", "compact"]),
    surface: toolbar("Surface", "photo", ["page", "info", "success", "warning", "danger"]),
  },
  decorators: [
    (story, { globals }) => {
      // Same contract as examples/page-terms: mode, brand and density on <html>, surface on an ancestor.
      const root = document.documentElement;
      root.setAttribute("data-brand", "iodis");
      root.setAttribute("data-mode", globals.mode);
      root.setAttribute("data-density", globals.density);
      const wrap = document.createElement("div");
      wrap.className = "sb-surface";
      wrap.setAttribute("data-surface", globals.surface);
      const out = story();
      if (typeof out === "string") wrap.innerHTML = out;
      else wrap.append(out);
      return wrap;
    },
  ],
  parameters: {
    layout: "fullscreen",
    a11y: { test: "error" },
  },
};
