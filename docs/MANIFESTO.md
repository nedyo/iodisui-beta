# iodisUI — Architecture Manifesto

## Vision

iodisUI is an independent, design-led, AI-native design system connecting design intent, Figma libraries, accessible component implementations, and functional digital products.

## Non-negotiable principles

1. **Design sovereignty.** iodisUI owns its visual language, design decisions, component anatomy, and composition patterns.

2. **Framework independence.** The design system core must remain independent of JavaScript and CSS frameworks.

3. **Open standards.** Prefer DTCG, standard CSS, semantic HTML, and established accessibility standards.

4. **Native CSS first.** Native CSS and CSS Custom Properties are the canonical styling foundation.

5. **Headless engineering.** External libraries may provide behavior and accessibility but must not define visual identity.

6. **Optional integrations.** Tailwind, Bootstrap, React, Vue, and other technologies are consumers or implementations of the system, not its design authority.

7. **Accessibility by design.** Target WCAG 2.2 AA and validate actual component behavior.

8. **Design-to-code consistency.** Figma components, tokens, code implementations, and AI documentation must represent the same approved design decisions.

9. **Reuse before invention.** Adopt mature engineering solutions rather than rebuilding solved problems.

10. **Deterministic automation.** Prefer scripts, validation, and CI over repeated LLM reasoning.

11. **AI interoperability.** Use shared specifications, DESIGN.md, component contracts, and reusable agent skills.

12. **Human design authority.** Significant design and architecture decisions require Creative Director approval.

13. **Delegated interaction mechanics.** iodisUI owns its design and functional requirements. Standard interaction mechanisms are delegated to the browser or to mature libraries wherever they are sufficient. iodisUI implements custom behavior only where they are not, and keeps it minimal and verified. Approved by the Creative Director on December 7, 2026 ([decision](archive/DECISIONS.md#button-minimal-behavior-engine-strategy)).

## External ecosystem policy

- Practical UI: primary external design reference.
- Figma SDS: architecture reference.
- React Aria / Base UI: candidate behavior engines.
- kickstartDS: token automation reference.
- shadcn Universal Registry: optional distribution infrastructure.
- Stock shadcn/ui components, styles, themes, and composition defaults: excluded.

## Migration policy

Preserve approved iodisUI decisions and existing assets.

Refactor incrementally.

Validate architectural choices through small working implementations before scaling.

Architecture must serve the design system, not dictate its visual language.
