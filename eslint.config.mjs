// apps/ may import UI components only from @iodisui/* and @base-ui/react (AGENTS.md). Stage 0.5.
import tseslint from "typescript-eslint";

const UI_LIBRARIES = [
  "@radix-ui/*", "radix-ui", "@mui/*", "@chakra-ui/*", "@mantine/*", "@headlessui/*", "@heroui/*", "@nextui-org/*",
  "@ark-ui/*", "@react-aria/*", "@react-spectrum/*", "react-aria", "react-aria-components", "antd", "@ant-design/*",
  "react-bootstrap", "bootstrap", "@blueprintjs/*", "@fluentui/*", "primereact", "semantic-ui-react", "@nextui/*",
  "@shadcn/*", "shadcn", "shadcn/*", "lucide-react", "@heroicons/*", "@tabler/*", "framer-motion", "motion",
];

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/.next/**", "**/storybook-static/**", "**/dist/**", "**/test-results/**", "apps/smoke/next-env.d.ts"] },
  {
    files: ["apps/**/*.{js,mjs,jsx,ts,tsx}"],
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{ group: UI_LIBRARIES, message: "apps/ may import UI libraries only from @iodisui/* and @base-ui/react." }],
      }],
    },
  },
);
