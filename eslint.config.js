// ESLint's recommended rules, for the site's code in the browser. Formatting is Prettier's (its defaults).
import js from "@eslint/js";
import globals from "globals";

export default [
  // not the site's own code: third-party, built, generated, and the tools that run outside the browser
  {
    ignores: [
      "dist/",
      "main/vendor/",
      "main/models/",
      "tools/",
      "intro/tools/",
      "machine-city/",
      "Matrix Fight Scenes/",
      ".claude/",
      ".superpowers/",
    ],
  },
  js.configs.recommended,
  { languageOptions: { globals: globals.browser } },
];
