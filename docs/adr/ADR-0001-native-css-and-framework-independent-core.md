# ADR-0001 — Native CSS and a framework-independent core

**Status** Approved by the Creative Director on December 2, 2026

**Scope** iodisUI Beta, Phase 0B closure

## Decision

- Preserve all approved visual, token, component, and accessibility contracts, including the WCAG 2.2 AA target.
- Use native CSS and CSS Custom Properties as the canonical styling foundation. The design system core remains framework-independent.
- React and TypeScript remain candidates for a reference implementation. CSS Modules are optional for an implementation.
- Style Dictionary remains a candidate for token generation. Base UI and React Aria remain candidates for headless behavior. Each dependency choice remains open.
- Preserve the global theme axes for mode, brand, and density using `data-mode`, `data-brand`, and `data-density` on `<html>`. Preserve the inherited surface contexts for PAGE, Info, Success, Warning, and Danger. The nearest host setting `data-surface` supplies the contextual roles, with PAGE as the default. Keep the approved `--io-` token naming and surface aliases.

## Partial supersession of legacy ADR-0005

This beta ADR partially supersedes legacy `decisions/ADR-0005-front-end-stack-and-token-pipeline.md` at revision `8ec83455c018ecb914affea4132c95381e7f85e0`. The table records the scope of the supersession in Beta. The legacy ADR remains intact in the legacy repository.

| Legacy provision | Disposition in Beta |
| --- | --- |
| React and TypeScript as the required component stack | Superseded. The core is framework-independent. React and TypeScript are eligible for a reference implementation. |
| Mandatory CSS Modules and module-specific file conventions | Superseded. Native CSS and CSS Custom Properties are canonical. An implementation may use CSS Modules. |
| Style Dictionary as the required compiler and Base UI as the required behavior layer, with Radix fallbacks | Superseded as stack requirements. Style Dictionary, Base UI, and React Aria remain candidates. Compiler, behavior layer, and production tooling selections are unresolved. |
| Global theme, token-backed styling, `--io-` naming, deterministic token validation, and component accessibility contracts | Carried forward. Preserve the surface context established by legacy ADR-0038 and the PAGE inline Link weight behavior established by legacy ADR-0041. |

## Validation and scope

The Creative Director approved one disposable native HTML/CSS Link experiment. Claude Code owns its implementation. Production components and architecture migration require separate approval. See the [Phase 0B audit](../archive/audits/001-legacy-architecture-audit.md) and [pilot brief](../archive/tasks/002-native-link-pilot.md).

## Subsequent decisions

- December 3, 2026: [ADR-0002](ADR-0002-style-dictionary-canonical-token-compiler.md) adopts Style Dictionary `5.8.0` as the canonical build-time token compiler and resolves this ADR's open compiler choice. The behavior layer and the other production tooling selections remain open.
