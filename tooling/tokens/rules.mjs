// Pinned build contracts of the iodisUI token compiler, taken from the legacy ADRs at 8ec83455 and the Phase 1B/2
// decisions. Data only. Changing a value here changes a contract and needs Creative Director approval.

export const DEFAULT_BRAND = "iodis"; // ADR-0006: a missing or unknown data-brand resolves to iodis
export const MODES = ["light", "dark"]; // ADR-0001, ADR-0006
export const DENSITIES = ["default", "compact"]; // ADR-0003, ADR-0009
export const SURFACES = ["page", "info", "success", "warning", "danger"]; // ADR-0038
export const STATUSES = SURFACES.filter((s) => s !== "page");

// ADR-0013 literal table: range, exclusive and exhaustive interval, @custom-media lower bound (none for base).
export const VIEWPORTS = [
  ["base", "(width < 40em)"],
  ["sm", "(40em <= width < 48em)", "40em"],
  ["md", "(48em <= width < 64em)", "48em"],
  ["lg", "(64em <= width < 80em)", "64em"],
  ["xl", "(80em <= width < 96em)", "80em"],
  ["2xl", "(width >= 96em)", "96em"],
].map(([name, interval, lower]) => ({ name, interval, lower }));

// DTCG 2025.10 types present in the legacy exporter (export-tokens.py TYPES).
export const TYPES = new Set(["color", "dimension", "duration", "cubicBezier", "fontFamily", "fontWeight", "number", "shadow"]);
export const SHADOW_FIELDS = { color: "color", offsetX: "dimension", offsetY: "dimension", blur: "dimension", spread: "dimension" };

// ADR-0016: lowercase segments, words joined by "-"; never camelCase, spaces, ".", "{", "}" or a leading "$".
export const SEGMENT = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// ADR-0005 / legacy css_name: --io- + the path with "." -> "-".
export const cssName = (path) => `io-${(Array.isArray(path) ? path : path.split(".")).join("-")}`;

// Unit rules for emitted dimensions. Inputs are px; everything else is rem = px / 16 (ADR-0008, ADR-0009, ADR-0013).
export const PX_PATHS = new Set(["size.target.min", "radius.full"]); // ADR-0009 (WCAG 2.5.8 CSS px), ADR-0010 (9999px)
export const PX_PREFIXES = ["stroke."]; // ADR-0010: px strokes
export const UNITLESS_PATHS = new Set(["font.letter-spacing.default"]); // ADR-0020: unitless 0
export const dimensionUnit = (path) =>
  PX_PATHS.has(path) || PX_PREFIXES.some((p) => path.startsWith(p)) ? "px" : UNITLESS_PATHS.has(path) ? "unitless" : "rem";
// Shadow geometry stays px (legacy ADR-0011 recipe, Phase 2 decision); it is serialized by shadow/css/shorthand.

// ADR-0041: only this role, only in the page surface, is emitted as the literal `initial`.
export const PAGE_INITIAL = "context.link.inline-weight";
// ADR-0013: build metadata and Figma-only targets, never emitted.
export const NOT_EMITTED = new Set(["breakpoint.min", "grid.offset"]);

// Allowed alias targets by collection. Primitives hold literals only; every other collection aliases.
// Legacy exporter: Brand -> colour primitives, Density and Viewport -> Primitives only (ADR-0013 for Viewport),
// Semantic -> Brand or colour primitives, shadow layers -> color.shadow.* and Primitives (ADR-0011).
export function aliasAllowed(collection, mode, field, target) {
  switch (collection) {
    case "brand": return target.startsWith("primitive.color.");
    case "semantic":
      if (field === "color") return target.startsWith("color.shadow.");
      if (field) return target.startsWith("primitive.");
      return target.startsWith("brand.") || target.startsWith("primitive.color.");
    case "density": case "viewport": return target.startsWith("primitive.");
    case "surface": return mode === "page" ? SURFACE_PAGE_TARGETS.has(target) : target.startsWith(`color.status.${mode}.`) || target === "font.weight.semibold";
    default: return false;
  }
}
export const ALIAS_RULE = {
  brand: "Brand aliases colour Primitives only",
  semantic: "Semantic aliases Brand or colour Primitives; shadow layers alias color.shadow.* and Primitives (ADR-0011)",
  density: "Density aliases Primitives only",
  viewport: "ADR-0013: Viewport aliases Primitives only",
  surface: "ADR-0038: page aliases the role-table tokens of ADR-0038 and ADR-0039; a status aliases its own color.status.<s>.* or font.weight.semibold",
};

// ADR-0038 and ADR-0039 role tables, page column.
export const SURFACE_PAGE_TARGETS = new Set([
  "color.text.link.default", "color.text.link.hover", "font.weight.regular", "color.focus.outer",
  ...["default", "hover", "pressed"].flatMap((s) => [`color.action.primary.bg.${s}`, `color.action.danger.bg.${s}`]),
  "color.action.primary.text", "color.action.danger.text",
  ...["secondary", "ghost"].flatMap((v) => [`color.action.${v}.bg.hover`, `color.action.${v}.bg.pressed`, `color.action.${v}.text`]),
  "color.action.secondary.border",
]);
