# iodisUI Reference Index

## Public reference acquisitions

Acquired on December 2, 2026. Each Git repository was cloned with depth 1. These snapshots are for local, read-only research. They are excluded from Git, and updates require a deliberate acquisition. No reference has been adopted as a production dependency.

| Reference and purpose | Official source | Local path | Checked-out commit or version | License | Acquisition and adoption | Relevant entry points |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Figma Simple Design System — architecture, variables, React components, and Code Connect | [Git source](https://github.com/figma/sds.git) | `.references/figma-sds/` | `05525f75192a3aa5d5690c5e41277ebd19d2efe1` | MIT (`LICENSE`) | Cloned. Architecture reference. | `README.md`, `src/figma/`, `src/ui/`, `figma.config.json` |
| React Aria Vanilla CSS Storybook Starter Kit — isolated component and styling examples | [Adobe getting started](https://react-aria.adobe.com/getting-started.html#storybook-starter-kits), [resolved ZIP](https://react-aria.adobe.com/react-aria-starter.4f6e53b15.zip) | `.references/react-aria-starter/` | `react-aria-starter-docs@0.0.1` | Apache-2.0 (`LICENSE` in ZIP) | Extracted. Static build verified in an isolated validation copy. | `README.md`, `package.json`, `yarn.lock`, `.storybook/`, `src/`, `stories/` |
| React Spectrum / React Aria — source, interaction patterns, accessibility behavior, and component APIs | [Git source](https://github.com/adobe/react-spectrum.git) | `.references/react-spectrum/` | `0621b6dddc9b9151ebbd809b3eb09b73cf26fb7c` | Apache-2.0 (`LICENSE`, `NOTICE.txt`) | Cloned. React Aria is a behavior candidate. | `packages/@react-aria/`, `packages/react-aria-components/`, `starters/` |
| Base UI — candidate headless behavior engine | [Git source](https://github.com/mui/base-ui.git) | `.references/base-ui/` | `ecd391a1e65ed44f4dc837ae8d5ddba03fb08601` | MIT (`LICENSE`) | Cloned. Behavior candidate. | `README.md`, `packages/react/`, `docs/` |
| kickstartDS — token architecture, starter kit patterns, and deterministic automation | [Git source](https://github.com/kickstartDS/kickstartDS.git), [design application guide](https://www.kickstartds.com/docs/guides/create/design/) | `.references/kickstartDS/` | `3d7c59fcdb23fd65f9d09b856eb3cd3b47633341` | MIT OR Apache-2.0 (`COPYRIGHT.md`, `LICENSE-MIT`, `LICENSE-APACHE`) | Cloned. Token automation reference. | `README.md`, `packages/tools/style-dictionary/`, design application guide |
| Figma MCP Server Guide — official Figma automation skills and MCP workflows | [Git source](https://github.com/figma/mcp-server-guide.git) | `.references/figma-mcp-server-guide/` | `b87e166152958ad0cac17c709db63c7cf0e40e56` | The README refers to the [Figma Developer Terms](https://www.figma.com/legal/developer-terms/). The checkout has no root LICENSE file. | Cloned. Workflow reference. | `README.md`, `skills/`, `workflow-skills/` |
| Google DESIGN.md — AI-readable design specification and interoperability research | [Git source](https://github.com/google-labs-code/design.md.git), [Google Labs announcement](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) | `.references/design-md/` | `db977b3c1d1f309269f43d5d17ae828d54bd6ae3` | Apache-2.0 (`LICENSE`) | Cloned. Interoperability reference. | `README.md`, `docs/spec.md`, `examples/`, `packages/cli/` |

Adobe's **Vanilla CSS Download ZIP** link resolved to the ZIP recorded above. The archive was saved as `.references/react-aria-starter.4f6e53b15.zip` and extracted into the starter directory. Its SHA-256 is `64e51f8bebeca6589b63426842d383ab592d9185a8db315f786ac8a3d768a705`.

Google Labs' announcement links directly to the `google-labs-code/design.md` repository and confirms it as the official source.

### React Aria starter validation

Validation ran on December 2, 2026 with Node.js 24.13.0 and the bundled Yarn 4.2.2. The README documents `yarn storybook` for starting Storybook and the manifest defines `build-storybook` for the static build. The starter manifest has no install hooks. Dependency lifecycle scripts were skipped during installation.

The original lockfile failed `--immutable` with `YN0028` because Yarn would remove the unused `typescript-classic@npm:typescript@^6.0.3` block. In `.references/react-aria-starter/.validation/`, the lockfile differs from the original only by that block and its trailing blank line. The official manifest and lockfile hashes were rechecked after the build.

- Original lockfile SHA-256 `cd1c841209eb9b9973c42669c3df224ab6ed9a0e089f46898ac1ba6746d3d203`
- Validation lockfile SHA-256 `f05e4be29e7f43ee3bb6fb4094873881d684cb4d607d595513272a1887db95b8`

From the validation copy, the following commands use Yarn's project cache and skip dependency build scripts. Package downloads from the npm registry required network approval. The static build then ran inside the sandbox.

```powershell
$env:YARN_ENABLE_GLOBAL_CACHE = 'false'
$env:YARN_ENABLE_MIRROR = 'false'
$env:YARN_ENABLE_TELEMETRY = 'false'
$env:YARN_GLOBAL_FOLDER = Join-Path (Get-Location).Path '.yarn/global'
$env:YARN_CACHE_FOLDER = Join-Path (Get-Location).Path '.yarn/cache'
$env:YARN_NPM_REGISTRY_SERVER = 'https://registry.npmjs.org'
node '.yarn/releases/yarn-4.2.2.cjs' install --immutable --mode=skip-build

$env:YARN_ENABLE_NETWORK = 'false'
$env:STORYBOOK_DISABLE_TELEMETRY = '1'
node '.yarn/releases/yarn-4.2.2.cjs' run build-storybook --quiet
```

Storybook 9.1.20 built successfully. The output in `.validation/storybook-static/` contains `index.html`, `iframe.html`, and an `index.json` with 56 stories and 50 docs entries. Both the install and build output are inside the Git-ignored reference directory.

Yarn reported missing direct peer declarations for `@babel/core` and `webpack`, and an optional TypeScript compatibility patch hunk that did not apply. The build reported outdated browser data, Webpack asset-size warnings, and a Node.js deprecation warning. The sandbox blocked Storybook's optional write to its user-level settings directory. The install and build both exited successfully.

### Figma skill entry points

These are paths relative to `.references/figma-mcp-server-guide/`. They were identified from the checkout and can be retrieved individually when a task calls for them.

| Workflow | Skill path |
| --- | --- |
| Library generation, components, and tokens | `skills/figma-generate-library/SKILL.md` |
| Figma Plugin API and file operations | `skills/figma-use/SKILL.md` |
| Design-to-code | `skills/figma-design-to-code/SKILL.md` |
| Code Connect component mappings | `skills/figma-code-connect/SKILL.md` |
| Design system composition in Figma | `skills/figma-generate-design/SKILL.md` |
| Bringing existing code into Figma | `skills/figma-code-workflows/SKILL.md` |

## Figma references and migration target

The read-only Figma MCP check on December 2, 2026 returned metadata for the Practical UI and existing iodisUI nodes. The file keys and entry nodes come from the supplied links. File revisions remain unverified, because the Plugin API does not expose them. Task 007 verified Beta read access within the Link scope ([Audit 020](archive/audits/020-task-007-figma-link-mapping-pilot.md), independently reviewed in [Audit 021](archive/audits/021-task-007-independent-review.md)).

| Reference and purpose | Source | File key | Entry point | License | Access policy |
| --- | --- | --- | --- | --- | --- |
| Existing iodisUI — legacy reference for approved design decisions and assets | [Figma file](https://www.figma.com/design/O4Zl7Rog77r6MCzweL6z03/iodisUI?node-id=6-11) | `O4Zl7Rog77r6MCzweL6z03` | Node `6:11` | Internal project asset. Distribution terms unverified. | Read-only. Read access verified for the entry node. |
| Practical UI — primary external design reference | [Figma file](https://www.figma.com/design/D1F7NrNW6RbcVEFlZkRuCD/Practical-UI-design-system?node-id=3831-37803) | `D1F7NrNW6RbcVEFlZkRuCD` | Node `3831:37803` | Practical UI commercial license. The specific license held by the project is unverified. | Read-only. Read access verified for the entry node. |
| iodisUI Beta — duplicated library and designated future migration target | [Figma file](https://www.figma.com/design/VJL5k5tsvOXUysEA3pgVNC/iodisUI-Beta?node-id=0-1&p=f&t=1BwKblCPyghBUDod-0) | `VJL5k5tsvOXUysEA3pgVNC` | Node `0:1` | Internal project asset. Distribution terms unverified. | Read-only. Read access verified, and Link-scope node IDs, variable IDs and selected records compared with Legacy, in [Audits 020 and 021](archive/audits/021-task-007-independent-review.md). They match Legacy, but every tested key differs. The Link set, its variants and the six collections are unpublished; file-wide publication and downstream use of Legacy keys are unverified. Code Connect returned no mapping; plan, seat and inactive mappings are unresolved. Modifications require an approved implementation task that explicitly targets this file key. |

Before any future Figma write, confirm the destination file key against the approved implementation task. Verify component IDs, variable IDs, aliases and what they resolve to, library dependencies, and existing mappings, including Figma-to-code mappings. Treat legacy IDs and mappings as reference evidence until checked against Beta. Phase 0B authorizes registration only. Modification, publication, and synchronization are outside this phase.

### Practical UI public documentation

| Reference and purpose | Source and entry point | Local path and version | License | Access and adoption status |
| --- | --- | --- | --- | --- |
| Practical UI public documentation — product, design system, and licensing information | [Design system](https://www.practical-ui.com/design-system/), [FAQ](https://www.practical-ui.com/faq/) | Remote, unpinned web pages | Publicly accessible documentation. Reuse license unverified. | Available. External design reference alongside the Figma Library. |

Retrieve only the Practical UI Figma nodes relevant to the task. iodisUI will maintain its own independent `DESIGN.md` from approved design decisions, canonical tokens, and validated component contracts.

## Legacy iodisUI checkout

The [Phase 0B audit](archive/audits/001-legacy-architecture-audit.md) verified the local Git root at `E:\Dev Vibe\iodisUI`. Approved read-only Git inspection recorded commit `8ec83455c018ecb914affea4132c95381e7f85e0` and a clean `main` two commits ahead of `origin/main`. The audit used this local revision. The official remote and license remain unverified.
