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
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Third-party agent skills (restored from skills-lock.json), not app code.
    ".claude/**",
    // The design kit the homepage loads as plain files (copied from design-taste-frontend), not app code.
    "public/assets/**",
    // The design skill's local history and browser profiles.
    ".taste-skill/**",
  ]),
]);

export default eslintConfig;
