import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", ".wrangler", "worker-configuration.d.ts"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    // Reviewability budget: every source file must be readable in about five minutes.
    files: ["src/**/*.{ts,tsx}", "server/**/*.ts", "netlify/**/*.ts"],
    rules: {
      "max-lines": ["error", { max: 150, skipComments: true, skipBlankLines: true }],
      "max-lines-per-function": [
        "error",
        { max: 40, skipComments: true, skipBlankLines: true, IIFEs: true },
      ],
      complexity: ["error", 8],
      "max-depth": ["error", 3],
      "max-params": ["error", 4],
    },
  },
  {
    // Imports point one way: UI, then state and hooks, then domain and storage.
    files: ["src/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/storage/**", "**/features/**", "**/shell/**", "**/shared/**"],
              message: "The domain layer must not import from higher layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/storage/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/features/**", "**/shell/**"],
              message: "Storage must not import from UI layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["server/**/*.ts", "netlify/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/src/**"],
              message: "The Worker and the Netlify function must not import app code.",
            },
          ],
        },
      ],
    },
  },
);
