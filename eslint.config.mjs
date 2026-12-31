import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import ts from "typescript-eslint";

export default [
  {
    ignores: [
      ".astro/**",
      "dist/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ["**/*.astro"],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
];
