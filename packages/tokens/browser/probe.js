// Phase 2D.2 in-page probe. Reads what the engine itself computes; it compares nothing and decides no expectation.
// The harness (regression.mjs) gets every expected value from the independent resolver and does the comparison.
// Typed probes: an element whose property is var(--name) is read next to one that holds the expected literal, so the
// engine's own serialization is compared with itself.
"use strict";
window.__io = (() => {
  const html = document.documentElement;
  const TYPED = { color: "color", shadow: "box-shadow", dimension: "margin-left", number: "flex-grow", fontWeight: "font-weight",
    duration: "transition-duration", cubicBezier: "transition-timing-function", fontFamily: "font-family" };
  const SURFACES = ["page", "info", "success", "warning", "danger", "unknown"];
  const cs = (el) => getComputedStyle(el);
  let E = null, names = [], probes = [], leaves = [];

  function sheet() {
    return [...document.styleSheets].find((s) => s.href && new URL(s.href).pathname.endsWith("/tokens.css"));
  }
  // Flattened style rules in source order, with the engine's own serialization of media, selector and values.
  function rules() {
    const out = [];
    const s = sheet();
    if (!s) return null;
    for (const top of s.cssRules) {
      const media = top instanceof CSSMediaRule ? top.media.mediaText : null;
      const inner = top instanceof CSSMediaRule ? [...top.cssRules] : [top];
      for (const r of inner) {
        if (!(r instanceof CSSStyleRule)) { out.push({ type: r.constructor.name, media }); continue; }
        const props = {};
        for (let i = 0; i < r.style.length; i++) props[r.style[i]] = r.style.getPropertyValue(r.style[i]);
        const detached = Object.fromEntries(SURFACES.map((v) => { const d = document.createElement("div"); d.setAttribute("data-surface", v); return [v, d.matches(r.selectorText)]; }));
        out.push({ type: "CSSStyleRule", media, selector: r.selectorText, props, cssText: r.cssText, surfaceMatches: detached });
      }
    }
    return out;
  }
  let flat = null;
  const matched = () => flat.map((r, i) => (r.type === "CSSStyleRule" && (!r.media || matchMedia(r.media).matches) && html.matches(r.selector) ? i : -1)).filter((i) => i >= 0);

  function typedProbe(parent, prop, value) {
    const el = document.createElement("div");
    el.style.setProperty(prop, value);
    parent.append(el);
    return el;
  }
  function setState(s) {
    for (const [attr, v] of [["data-brand", s.brand], ["data-mode", s.mode], ["data-density", s.density]]) {
      if (v === null) html.removeAttribute(attr); else html.setAttribute(attr, v);
    }
  }

  async function load() {
    E = await (await fetch("/expect.json", { cache: "no-store" })).json();
    names = Object.keys(E.owners).sort();
    const box = document.getElementById("probes");
    probes = names.map((n) => typedProbe(box, TYPED[E.types[n]], `var(${n})`));
    // Surface trees (ADR-0038): siblings under #trees, outermost first; each leaf holds typed probes for every role and
    // a weight probe that uses the ADR-0041 fallback inside a 500-weight parent. The empty tree comes last, after the
    // status trees, so it also shows that a sibling surface does not leak.
    const roles = Object.keys(E.surfaces.page).sort();
    const trees = document.getElementById("trees");
    const order = [...E.trees.filter((t) => t.chain.length), ...E.trees.filter((t) => !t.chain.length)];
    leaves = order.map((t) => {
      let el = trees;
      for (const v of t.chain) { const d = document.createElement("div"); d.setAttribute("data-surface", v); el.append(d); el = d; }
      if (!t.chain.length) { const d = document.createElement("div"); el.append(d); el = d; }
      const roleProbes = roles.map((n) => typedProbe(el, TYPED[E.types[n]], `var(${n})`));
      const p = document.createElement("p"); p.style.fontWeight = "500";
      const span = document.createElement("span"); span.style.setProperty("font-weight", "var(--io-context-link-inline-weight, inherit)");
      p.append(span); el.append(p);
      return { chain: t.chain, nearest: t.nearest, el, roleProbes, weight: span, parent: p };
    });
    flat = rules();
    return { names, roles, rules: flat, sheetHref: sheet()?.href ?? null };
  }

  // The engine's environment, read back after two frames: width (as matchMedia and as computed 100vw, which shows that
  // style has caught up with the resize), the em of media queries (the initial font size, which the default font size
  // emulation must change), `medium` on an element, the root font size and the colour-scheme preference.
  async function env(width, font) {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const probe = document.createElement("div");
    probe.style.fontSize = "medium";
    probe.style.width = "100vw";
    document.body.append(probe);
    const medium = cs(probe).fontSize, vw = cs(probe).width;
    probe.remove();
    const mediaEm = matchMedia(`(min-width: ${(width - 0.5) / font}em) and (max-width: ${(width + 0.5) / font}em)`).matches;
    return { innerWidth, widthMatches: matchMedia(`(width: ${width}px)`).matches, vw, mediaEm, rootFont: cs(html).fontSize, medium,
      dark: matchMedia("(prefers-color-scheme: dark)").matches, light: matchMedia("(prefers-color-scheme: light)").matches };
  }

  // Computed values of expected literals, typed by the token they stand for: [[name, literal], ...] -> [{ accepted, computed }].
  function literals(list) {
    const box = document.getElementById("probes");
    const props = list.map(([n]) => TYPED[E.types[n]]);
    const els = list.map(([, lit], i) => typedProbe(box, props[i], lit));
    const out = els.map((el, i) => ({ accepted: el.style.getPropertyValue(props[i]) !== "", computed: cs(el).getPropertyValue(props[i]) }));
    els.forEach((el) => el.remove());
    return out;
  }

  // Root contexts: for each state, the rules that match, every raw custom property, every typed probe and color-scheme.
  function root(states) {
    return states.map((s) => {
      setState(s);
      const c = cs(html);
      return { matched: matched(), raw: names.map((n) => c.getPropertyValue(n)), typed: names.map((n, i) => cs(probes[i]).getPropertyValue(TYPED[E.types[n]])),
        scheme: c.colorScheme };
    });
  }

  // Surface trees in each state: the raw role values on every leaf, the typed role probes and the weight probe.
  function surfaces(states) {
    const roles = Object.keys(E.surfaces.page).sort();
    return states.map((s) => {
      setState(s);
      const c = cs(html);
      return { htmlRaw: roles.map((n) => c.getPropertyValue(n)),
        leaves: leaves.map((l) => { const lc = cs(l.el); return { raw: roles.map((n) => lc.getPropertyValue(n)),
          typed: roles.map((n, i) => cs(l.roleProbes[i]).getPropertyValue(TYPED[E.types[n]])),
          weight: cs(l.weight).fontWeight, parentWeight: cs(l.parent).fontWeight }; }) };
    });
  }

  // An author font size on <html>: media queries use the initial font size, so the matching viewport rule must not move.
  function authorFont(px, viewportNames) {
    html.style.fontSize = `${px}px`;
    const c = cs(html);
    const out = { rootFont: c.fontSize, matched: matched(), raw: viewportNames.map((n) => c.getPropertyValue(n)) };
    html.style.removeProperty("font-size");
    return out;
  }

  // The plain :root fallback rule on its own, in a separate document: what it computes when no colour rule applies.
  async function fallback(index) {
    const frame = document.createElement("iframe");
    const loaded = new Promise((r) => frame.addEventListener("load", r, { once: true }));
    frame.srcdoc = `<!doctype html><html><head><style>${flat[index].cssText}</style></head><body></body></html>`;
    document.body.append(frame);
    await loaded;
    const c = frame.contentWindow.getComputedStyle(frame.contentDocument.documentElement);
    const props = Object.keys(flat[index].props);
    const out = { raw: Object.fromEntries(props.map((p) => [p, c.getPropertyValue(p)])), scheme: c.colorScheme };
    frame.remove();
    return out;
  }

  return { load, env, literals, root, surfaces, authorFont, fallback, setState, TYPED };
})();
