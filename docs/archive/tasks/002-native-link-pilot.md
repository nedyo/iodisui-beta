# 002 — Disposable native HTML/CSS Link pilot

**Status** Approved by the Creative Director on December 2, 2026

**Implementation owner** Claude Code

## Objective

Validate whether native HTML and CSS can reproduce the approved same-tab inline Link in a PAGE paragraph using token-derived CSS Custom Properties. This is a local, disposable fixture. See the [Phase 0B audit](../audits/001-legacy-architecture-audit.md) and [architecture decision](../../adr/ADR-0001-native-css-and-framework-independent-core.md).

## Scope and evidence

- Use the iodis brand, Default density, and both Light and Dark. Use a native `<a href>` with a label span in a sentence and a same-document destination. Include regular and strong paragraph text, a wrapping link, and a document that can scroll.
- Resolve only the PAGE background, Body/M font family, size, line-height and weights, default and hover link colors (hover is also used for pressed), both focus colors and 2px band widths, inline radius, PAGE weight fallback, and fast color transition. Trace values from the audited legacy DTCG snapshots into the fixture's CSS Custom Properties.
- Use the approved legacy `specs/components/link.md` and ADR-0041 at revision `8ec83455c018ecb914affea4132c95381e7f85e0`. For visual comparison, use the read-only legacy Link set `188:119` and the PAGE specimens under `189:36`. See the [Figma access policies](../../REFERENCES.md#figma-references-and-migration-target).
- Keep the fixture local to the experiment. Router wrappers, other Link variants, status hosts, production packages, and Figma writes are outside scope.

## Acceptance criteria

Run the checks in Chromium, Firefox, and WebKit in Light and Dark.

- Compare default, hover, pressed, and keyboard focus with the approved PAGE specimens. Default and hover use the approved contextual colors, pressed matches hover without movement, and the label stays underlined in every state. Verify the approved fast color transition.
- Confirm that the inline label inherits both regular and strong surrounding weights through the ADR-0041 PAGE custom property set to `initial` and the `inherit` fallback.
- Confirm two 2px focus bands on wrapped link text at normal colors and a visible focus outline in forced colors. Check that keyboard focus is visible and unobscured.
- Verify that Tab and Shift+Tab reach the link, Enter follows its same-document destination, Space scrolls the page, and the accessible name is the visible label.
- Check text contrast of at least 4.5:1 for default and hover/pressed against the PAGE background. Check at least 3:1 for the outer focus band against both the background and the inner band. Verify non-color identification by underline and reflow at 320 CSS px without horizontal scrolling. Keep the link in a sentence for the inline target-size exception. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Handoff evidence

Record browser versions, results for each engine and theme, token sources and computed values, and screenshots covering the visual states, wrapped focus, forced colors, and reflow. Record any difference from the approved references or any blocked check.
