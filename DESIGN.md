# iodisUI — DESIGN.md

Guidance for people and AI agents building UI with iodisUI. It lists the components that are delivered in code, how to use them and where each one lives in Figma. Use what is documented here before writing any new styles.

**Status (2026-12-08).** One delivered component: **Link (inline)**, in CSS and in React (`@iodisui/react`, `@iodis/link`). It is a working, reusable deliverable, not a production release. No full accessibility conformance is claimed; WCAG 2.2 AA is the target. Anything not listed here is not delivered in code yet.

## Setup

Load the canonical tokens first, then the component CSS. Set brand, density and mode on `<html>`; leave `data-mode` out to follow the user's `prefers-color-scheme`.

```html
<html lang="bg" data-brand="iodis" data-density="default" data-mode="light">
  <link rel="stylesheet" href="packages/tokens/generated/tokens.css">
  <link rel="stylesheet" href="packages/css/src/components/link.css">
```

- `packages/tokens/generated/tokens.css` is generated from the canonical DTCG tokens. Never edit it and never hard-code its values.
- **Load Sofia Sans.** `--io-font-family-text` only names the face; iodisUI does not ship it. Every interface must load the official [Sofia Sans from Google Fonts](https://fonts.google.com/specimen/Sofia+Sans) (the Google Fonts service, or a pinned copy of the official [google/fonts asset](https://github.com/google/fonts/tree/main/ofl/sofiasans) with its licence, as in `examples/page-terms/fonts/`), with Cyrillic and every weight the page uses (at least 400 and 600). Confirm that it renders, not only that it is declared: otherwise a fallback face is shown.
- Contextual colours come from the surface: the page is the default; `data-surface="info|success|warning|…"` on an ancestor switches link and focus colours and the inline link weight.
- Page layout CSS (spacing, background, body typography from `--io-font-*` and `--io-color-*` properties) belongs to the page, not to components.

## Install and use Link

The delivery path is proven by `apps/smoke` (Stage 0.5, installs through the `@iodis` namespace). The registry is private: it is hosted on Cloudflare Pages under `/r/` and every request needs a bearer token.

### React with shadcn (`@iodis` registry)

One-time setup in the consuming app. Get the token (`REGISTRY_TOKEN`) and the registry host from the Creative Director; keep the token in `.env.local`, never in git.

```json
// components.json
"registries": {
  "@iodis": {
    "url": "https://iodisui-beta.pages.dev/r/{name}.json",
    "headers": { "Authorization": "Bearer ${REGISTRY_TOKEN}" }
  }
}
```

```sh
export REGISTRY_TOKEN=...            # or put REGISTRY_TOKEN=... in .env.local
npx shadcn add @iodis/link           # also installs @iodis/theme (registryDependencies)
```

The shadcn MCP server reads the same `components.json`, so `@iodis/*` items are available to the AI tools without extra setup. A pull request also publishes its own registry under its preview host (`https://pr-<number>.iodisui-beta.pages.dev/r/{name}.json`) with the same token. A `401` means the token is missing or wrong.

- `@iodis/theme` writes `styles/iodis/theme.css` (canonical tokens and the Tailwind v4 bridge) and `components/iodis-fonts.tsx` (Sofia Sans from Google Fonts).
- `@iodis/link` writes `components/ui/link.tsx` and depends on `@iodisui/css`, which provides the CSS.

```css
/* app/globals.css */
@import "tailwindcss";
@import "../styles/iodis/theme.css";
@import "@iodisui/css/index.css";
```

```tsx
// app/layout.tsx: render <IodisFonts /> once inside <head>; set brand, density and mode on <html>
<html lang="bg" data-brand="iodis" data-density="default" data-mode="light">
  <head><IodisFonts /></head>
```

```tsx
import { Link } from "@/components/ui/link";

<p>Прочети <Link href="/terms">условията за ползване</Link>.</p>
```

`Link` renders `a.io-link > span.io-link__label` and passes native anchor props (`href`, `rel`, `ref`, event handlers) through. It is for navigation; do not add `onClick` to make it an action.

### Plain HTML

Load `tokens.css`, then `@iodisui/css` (`index.css`, or `components/link.css` alone), and write the markup from the section below. See [Setup](#setup).

### Tailwind v4

`packages/tokens/generated/tailwind.css` is an `@theme inline` block. It clears the default `--color-*`, `--spacing-*` and `--radius-*` namespaces, so `bg-blue-500`, `p-4` and `rounded-lg` do not exist, and maps every `--io-color-*`, `--io-context-*`, `--io-space-*` and `--io-radius-*` property: `bg-bg-default`, `text-text-muted`, `p-layout-md`, `rounded-control-md`, `text-link-default` (colour names follow the property name after `--io-color-`; context ones are `context-…`). Font families: `font-text`, `font-code`. Never edit it; regenerate with `pnpm --filter @iodisui/tokens build`.

### Bootstrap 5.3

Load `bootstrap.css` first, then `packages/tokens/generated/tokens.css`, then `packages/tokens/generated/bootstrap.css`. The bridge sets the Bootstrap `--bs-*` custom properties on `:root` (body colour, background, font, link, border colour, theme colours, border radius, focus ring) to `--io-*` properties. The `--bs-*-rgb` companions and Sass-computed values (tints, shades, `rgba()` shadows) are not mapped, so Bootstrap utilities that use them keep their defaults.

## Rules for agents

1. Reuse the documented component markup and classes. Do not copy, restyle or re-implement its CSS, and do not add inline styles or local overrides to its classes.
2. Take every value from an `--io-*` custom property. Do not introduce literal colours, sizes or weights.
3. If a needed component or variant is not documented here, do not invent it: report the gap.
4. Keep native semantics: a link navigates (`<a href>`); an action that does not navigate is a button.

## Link (inline)

Stories live in `apps/docs/stories/Link.stories.js` (Storybook, `pnpm --filter @iodisui/docs storybook`).

An underlined text link inside running text that navigates in the same tab. It takes its font, size and line height from the surrounding text; on the page surface it also inherits the surrounding weight.

**Code:** [`packages/css/src/components/link.css`](packages/css/src/components/link.css) · [`packages/react/src/link.tsx`](packages/react/src/link.tsx) · **Example:** [`examples/page-terms/`](examples/page-terms/)

```html
<p>Преди да изпратиш заявката, прочети <a class="io-link" href="terms.html"><span class="io-link__label">условията за ползване</span></a> и виж какво се променя през 2027 г.</p>
```

- **Anatomy.** `a.io-link` is the container; the text sits in `span.io-link__label`, which carries the underline. Both are required.
- **Label.** Says where the link goes. Do not use “here” or “click here”.
- **States.** Default; hover (pointer devices only) and pressed use the hover colour; keyboard focus shows the two-band focus ring (inner band in the page colour, outer band in the focus colour), also around each line of a wrapped link. Colour changes animate; focus does not.
- **Forced colours.** The link uses the system `LinkText` colour and keeps the outer focus band.
- **Not delivered.** Standalone links, links with icons (forward, back) and links that open a new tab (`target="_blank"`). Do not approximate them with this component.

**Figma (iodisUI Beta `VJL5k5tsvOXUysEA3pgVNC`).** Component set `188:119` “Link”, variant `appearance=inline, direction=none, newTab=false`. Verified instances on the `doc/Link` PAGE Default panels:

| Panel | Default | Hover | Pressed | Focus |
|---|---|---|---|---|
| Light `189:44` | `189:61` | `189:64` | `189:67` | `189:70` |
| Dark `189:190` | `189:207` | `189:210` | `189:213` | `189:216` |

| Figma variable | CSS custom property |
|---|---|
| `context/link/default` | `--io-context-link-default` |
| `context/link/hover` | `--io-context-link-hover` |
| `context/link/inline-weight` | `--io-context-link-inline-weight` (PAGE: `initial` → inherit in CSS; 400 in Figma, ADR-0041) |
| `context/focus/outer`, `stroke/focus/total` | `--io-context-focus-outer`, `--io-stroke-focus-outer` + `--io-stroke-focus-inner` |
| `color/focus/inner`, `stroke/focus/inner` | `--io-color-focus-inner`, `--io-stroke-focus-inner` |
| `radius/inline` | `--io-radius-inline` |
| Body/M Link text style | inherited from the surrounding Body/M text |

Bindings and values were verified in [Audit 020](docs/archive/audits/020-task-007-figma-link-mapping-pilot.md); delivery evidence is in [Audit 032](docs/archive/audits/032-reusable-link-delivery.md). The Figma Body/M Strong specimen (`189:677`) is a styled text range, not a Link instance; an instance always renders weight 400.
