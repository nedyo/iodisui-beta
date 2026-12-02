# iodisUI Decision Register

## Approved project constraints

- Preserve approved iodisUI design decisions and existing assets. Migrate incrementally and validate architectural choices in small working implementations before scaling.
- Keep the design system core independent of JavaScript and CSS frameworks. iodisUI owns its visual language and component anatomy. External libraries may supply behavior and accessibility.
- Prefer open standards and target WCAG 2.2 AA. Validate actual component behavior and preserve consistency across Figma, tokens, code, and AI documentation.
- Use Practical UI as the primary external design reference. The Creative Director retains final authority and must approve significant design and architecture changes.
- Keep Phase 0A to workspace setup, reference acquisition, documentation, and validation. Keep references isolated from production dependencies and prefer deterministic scripts and CI for repeatable operations.

## Proposed directions

- Use native CSS and CSS Custom Properties as the canonical styling foundation.
- Evaluate React Aria and Base UI as headless behavior candidates against iodisUI interaction and accessibility requirements.
- Use kickstartDS to study deterministic token automation and Google DESIGN.md to evaluate AI-readable design documentation.
- Consider the shadcn Universal Registry as optional distribution infrastructure.

## Unresolved technical decisions

- Behavior engine selection and integration boundaries.
- Token compiler, transformations, and generated outputs after reviewing the existing DTCG tokens and semantic naming.
- Production repository structure, package boundaries, and migration sequence.
- Figma-to-code mapping and documentation workflows after the legacy audit.
- Whether a registry is needed and what it would distribute.

## Rejected approaches

- A visual redesign or replacement of approved iodisUI decisions during bootstrap.
- Framework-specific styling or composition as the design authority for the core.
- Stock shadcn/ui components, styles, themes, and composition defaults.
