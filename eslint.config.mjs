import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".vercel/**",
    "out/**",
    "build/**",
    "storybook-static/**",
    "next-env.d.ts",
    ".agent/**",
    ".agents/**",
  ]),
  {
    rules: {
      // Codebase uses @animateicons/react's useIconHover() which returns a ref
      // object that is passed to icon components during render; this rule flags
      // that pattern as a ref access. Disable to avoid false positives.
      "react-hooks/refs": "off",
    },
  },
]);

export default eslintConfig;
