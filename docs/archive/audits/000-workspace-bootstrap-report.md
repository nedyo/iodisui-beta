# iodisUI Phase 0A — Workspace Bootstrap Report

**Completed** December 2, 2026  
**Workspace** `E:\Dev Vibe\iodisUI-beta`

Phase 0A completed all nine bootstrap steps. The workspace contains the project documentation, six pinned Git references, the official React Aria Vanilla CSS Storybook Starter Kit, and a brief for the legacy architecture audit. The isolated Starter Kit produced a verified static Storybook build.

## Workspace structure and files created

```text
iodisUI-beta/
├── .git/
├── .gitignore
├── README.md
├── AGENTS.md
├── CLAUDE.md
├── docs/
│   ├── MANIFESTO.md
│   ├── PROJECT_STATE.md
│   ├── DECISIONS.md
│   ├── REFERENCES.md
│   ├── architecture/
│   ├── audits/
│   │   └── 000-workspace-bootstrap-report.md
│   └── tasks/
│       └── 001-legacy-architecture-audit.md
├── scripts/
└── .references/
```

Git was initialized locally in the empty workspace. The repository has an unborn `master` branch, zero commits, and no configured remotes. `.gitignore` excludes `.references/` and common dependency, cache, build, and credential paths. The `docs/architecture/` and `scripts/` directories are empty. `CLAUDE.md` imports the shared instructions via `@AGENTS.md`.

## Acquired references and exact versions

Acquired on December 2, 2026. All six Git clones have depth 1. Each local path below is relative to the workspace root. Source URLs, entry points, and adoption status are in the [reference index](../../REFERENCES.md).

| Reference | Local path | Commit or version | License |
| --- | --- | --- | --- |
| [Figma Simple Design System](https://github.com/figma/sds.git) | `.references/figma-sds/` | `05525f75192a3aa5d5690c5e41277ebd19d2efe1` | MIT |
| [React Aria Vanilla CSS Storybook Starter Kit](https://react-aria.adobe.com/react-aria-starter.4f6e53b15.zip) | `.references/react-aria-starter/` | `react-aria-starter-docs@0.0.1` | Apache-2.0 |
| [React Spectrum / React Aria](https://github.com/adobe/react-spectrum.git) | `.references/react-spectrum/` | `0621b6dddc9b9151ebbd809b3eb09b73cf26fb7c` | Apache-2.0 |
| [Base UI](https://github.com/mui/base-ui.git) | `.references/base-ui/` | `ecd391a1e65ed44f4dc837ae8d5ddba03fb08601` | MIT |
| [kickstartDS](https://github.com/kickstartDS/kickstartDS.git) | `.references/kickstartDS/` | `3d7c59fcdb23fd65f9d09b856eb3cd3b47633341` | MIT OR Apache-2.0 |
| [Figma MCP Server Guide](https://github.com/figma/mcp-server-guide.git) | `.references/figma-mcp-server-guide/` | `b87e166152958ad0cac17c709db63c7cf0e40e56` | The README points to the [Figma Developer Terms](https://www.figma.com/legal/developer-terms/). The repository has no root `LICENSE` file. |
| [Google DESIGN.md](https://github.com/google-labs-code/design.md.git) | `.references/design-md/` | `db977b3c1d1f309269f43d5d17ae828d54bd6ae3` | Apache-2.0 |

Adobe's **Vanilla CSS Download ZIP** link resolved to the archived file `.references/react-aria-starter.4f6e53b15.zip`. Its verified SHA-256 is `64e51f8bebeca6589b63426842d383ab592d9185a8db315f786ac8a3d768a705`. Google Labs links directly to the DESIGN.md repository from its [official announcement](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/). The reference index records six Figma skill entry points for targeted use.

### Practical UI and iodisUI Figma

| Reference | Figma file key | Checked node | Access |
| --- | --- | --- | --- |
| [Practical UI](https://www.figma.com/design/D1F7NrNW6RbcVEFlZkRuCD/Practical-UI-design-system?node-id=3831-37803) | `D1F7NrNW6RbcVEFlZkRuCD` | `3831:37803` | Read-only metadata returned |
| [iodisUI](https://www.figma.com/design/O4Zl7Rog77r6MCzweL6z03/iodisUI?node-id=6-11) | `O4Zl7Rog77r6MCzweL6z03` | `6:11` | Read-only metadata returned |

The public [Practical UI website](https://www.practical-ui.com/) and [FAQ](https://www.practical-ui.com/faq/) were available. The private intake directory `.references/practical-ui/` is empty and Git-ignored. Figma document revisions remain unverified.

## Environment and dependency validation

| Tool | Observed version or status |
| --- | --- |
| Git | `2.52.0.windows.1` |
| Node.js | `24.13.0` |
| npm | `11.6.2` |
| pnpm | `12.10.1` |
| Corepack | `0.34.5` |
| ripgrep | `15.2.0` |
| PowerShell | `7.6.9` |
| VS Code CLI | Reported `1.148.0` and an `EPERM` when changing into its installation directory |
| Claude Code CLI | Unavailable on `PATH`. The `@AGENTS.md` import was checked against Claude Code documentation. |
| Yarn and Storybook | Bundled Yarn `4.2.2` and locked Storybook `9.1.20` |

The Starter Kit README, manifest, lockfile, and Storybook configuration were reviewed. Yarn returned `YN0028` on the original lockfile because its immutable install would remove the unused `typescript-classic@npm:typescript@^6.0.3` entry. A validation copy under `.references/react-aria-starter/.validation/` removed only that entry. Hash checks confirmed the original manifest and lockfile, and the validation manifest, matched their recorded contents after the build.

With network approval for registry downloads, Yarn installed the validation copy with `install --immutable --mode=skip-build` and project-local cache settings. Dependency lifecycle scripts were skipped. The documented `build-storybook` script exited successfully inside the sandbox. Its output at `.references/react-aria-starter/.validation/storybook-static/` contained `index.html`, `iframe.html`, and an `index.json` with 56 stories and 50 docs entries. Both the install and build output are Git-ignored. The root workspace has no `node_modules/`.

Yarn reported missing direct peer declarations for `@babel/core` and `webpack`, and a failed hunk in an optional TypeScript patch. The build reported outdated browser data, Webpack asset-size warnings, and a Node.js deprecation warning. The sandbox blocked Storybook's optional write to its user-level settings directory. The [reference index](../../REFERENCES.md#react-aria-starter-validation) contains the reproduction commands and lockfile checksums.

## Established constraints and proposed decisions

- **Established.** Preserve approved iodisUI design decisions and assets. Keep the system core framework-independent, prefer open standards, and target WCAG 2.2 AA. Practical UI is the primary external design reference. The Creative Director approves significant design and architecture decisions.
- **Proposed.** Use native CSS and CSS Custom Properties as the canonical styling foundation. Evaluate React Aria and Base UI as headless behavior candidates. Study kickstartDS for token automation and DESIGN.md for AI interoperability. The shadcn Universal Registry is an optional distribution candidate.
- **Open.** Behavior engine, token compiler, production repository structure, and migration sequence. The [decision register](../DECISIONS.md) also records the exclusion of stock shadcn/ui components and visual defaults.

## Blockers and missing inputs

- The likely legacy checkout is `E:\Dev Vibe\iodisUI`. The first Git check was denied by the sandbox. Confirm the repository root, access, and revision when the audit starts.
- The licensed Practical UI `DESIGN.md` and additional private material are pending delivery by the Creative Director.
- The local Claude Code import remains untested in a running Claude Code session because the CLI was unavailable on `PATH`.

## Recommended immediate next action

After separate Creative Director approval, confirm read access to the legacy checkout and start the [bounded, read-only architecture audit](../tasks/001-legacy-architecture-audit.md). Its deliverables are a **Keep / Adopt / Adapt / Replace** matrix and one small migration experiment proposed for approval. Phase 0A ends with this report.
