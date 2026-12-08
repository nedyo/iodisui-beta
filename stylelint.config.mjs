// packages/css must take every value from an --io-* custom property: no literal colours or lengths (Stage 0.5).
const LENGTH = "/(^|[\\s(,/+-])-?(\\d+|\\d*\\.\\d+)(px|rem|em|ex|ch|lh|rlh|vw|vh|vmin|vmax|svw|svh|dvw|dvh|cm|mm|in|pt|pc|%)(?![a-z])/i";
export default {
  rules: {
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": ["rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color", "color-mix", "light-dark"],
    // `0` is a unitless zero and allowed; any number with a length unit is rejected, in every property.
    "declaration-property-value-disallowed-list": { "/.*/": [LENGTH] },
  },
};
