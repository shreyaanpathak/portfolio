// Lint for a static site of plain browser ES modules (three.js from the import map). Layout rules start as
// warnings; see docs/code-quality-report.md, section 6, for the plan to tighten them folder by folder.
import js from "@eslint/js";
import globals from "globals";

// A line comment that holds code after a statement, e.g. a note after `a();` that runs on into `b = 1; c();`:
// that code never runs.
const local = {
  rules: {
    "no-code-in-line-comment": {
      meta: {
        type: "problem",
        messages: {
          code: "This comment contains what looks like code; it is commented out.",
        },
      },
      create(context) {
        const looksLikeCode =
          /[;)}]\s*[A-Za-z_$][\w$.]*\s*(=[^=>]|\+\+|--|\.\w+\()/;
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              if (
                comment.type === "Line" &&
                !/https?:/.test(comment.value) &&
                looksLikeCode.test(comment.value)
              ) {
                context.report({ loc: comment.loc, messageId: "code" });
              }
            }
          },
        };
      },
    },
  },
};

// the site's own globals, written by one script and read by others
const SITE_GLOBALS = Object.fromEntries(
  [
    "STATE",
    "THEMES",
    "SKIN",
    "MATRIX",
    "SMITH",
    "SITE",
    "FIGHT",
    "POD",
    "SIEGE",
    "SENTINEL",
    "TERMINAL",
    "CHART",
    "THEME_ID",
    "INTRO_CONFIG",
    "PORTFOLIO",
    "LASTCITY",
    "MOBIL",
    "MOBIL_RAIL",
    "SOURCE",
  ].map((name) => [name, "readonly"]),
);

export default [
  {
    ignores: [
      "dist/**",
      "**/node_modules/**",
      "main/vendor/**",
      "main/models/**",
      "tests/**",
      "tools/**",
      ".superpowers/**",
      ".claude/**",
      "intro/tools/**",
      "machine-city/**",
      "simulation/**",
      "Matrix Fight Scenes/**",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: { ...globals.browser, ...SITE_GLOBALS },
    },
    plugins: { local },
    rules: {
      // real errors
      "local/no-code-in-line-comment": "error",
      "no-unused-vars": [
        "error",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          caughtErrors: "none",
          ignoreRestSiblings: true,
        },
      ],
      "no-shadow": ["error", { hoist: "functions", builtinGlobals: false }],
      "no-use-before-define": [
        "error",
        { functions: false, classes: true, variables: true },
      ],
      "no-restricted-globals": ["error", "name", "status", "event"], // an undeclared `name` is window.name
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-unused-expressions": [
        "error",
        { allowShortCircuit: false, allowTernary: false },
      ],
      "no-sequences": "error",
      "no-empty": ["warn", { allowEmptyCatch: false }],
      "prefer-const": ["error", { destructuring: "all" }],
      // one statement, one line; one function, one job
      "max-statements-per-line": ["warn", { max: 2 }],
      "max-len": [
        "warn",
        {
          code: 120,
          ignoreUrls: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreRegExpLiterals: true,
        },
      ],
      "max-lines-per-function": [
        "warn",
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
      complexity: ["warn", 15],
      "max-depth": ["warn", 4],
      "max-params": ["warn", 6],
      "no-nested-ternary": "warn",
      // names
      "id-denylist": [
        "warn",
        "V",
        "Q",
        "B",
        "D",
        "S",
        "T",
        "U",
        "P",
        "G",
        "H",
        "W",
        "M",
        "N",
        "A",
        "K",
        "F",
        "Z",
      ],
      "id-length": [
        "warn",
        {
          min: 2,
          max: 32,
          properties: "never",
          exceptions: [
            "i",
            "j",
            "k",
            "n",
            "t",
            "u",
            "x",
            "y",
            "z",
            "a",
            "b",
            "e",
            "f",
            "g",
            "h",
            "p",
            "q",
            "r",
            "s",
            "v",
            "w",
            "_",
            "$",
          ],
        },
      ],
      camelcase: ["warn", { properties: "never", ignoreDestructuring: true }],
    },
  },
  // classic scripts (loaded with <script>, not as modules)
  {
    files: [
      "shared/state.js",
      "shared/data.js",
      "main/themes/themes.js",
      "main/themes/chart.js",
      "main/themes/{city,depth,fields,lastcity,mobil,room303,smith,source,white}.js",
    ],
    languageOptions: { sourceType: "script" },
  },
  // the hand-keyed move table is data: long lines there are rows, not statements
  {
    files: ["main/events/fight/moves.js"],
    rules: { "max-len": ["warn", { code: 200 }] },
  },
];
