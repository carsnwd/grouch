import tsParser from "@typescript-eslint/parser";

const MODULE_INDEX_MESSAGE = "Import through the module index instead.";
const corePurityPatterns = [
  {
    regex: "^node:",
    message: "Core runs in the browser; node:* imports are not allowed.",
  },
  {
    regex: "^(?:react(?:-dom)?|@blueprintjs/[^/]+)(?:/|$)",
    message: "Core must not depend on React, React DOM, or Blueprint.",
  },
  {
    regex: "^@grouch/core/",
    message: MODULE_INDEX_MESSAGE,
  },
];

export default [
  {
    files: ["packages/core/src/*/**/*.ts"],
    languageOptions: { parser: tsParser },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...corePurityPatterns,
            {
              regex: "^\\.\\./(?:\\.\\./)*[^/]+/(?!index(?:\\.[cm]?[jt]s)?$).+",
              message: MODULE_INDEX_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/core/src/*.ts"],
    languageOptions: { parser: tsParser },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...corePurityPatterns,
            {
              regex: "^\\./[^/]+/(?!index(?:\\.[cm]?[jt]s)?$).+",
              message: MODULE_INDEX_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/core/test/**/*.ts"],
    ignores: ["packages/core/test/golden.test.ts"],
    languageOptions: { parser: tsParser },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(?:^|/)golden-harness(?:\\.[cm]?[jt]s)?$",
              message: "Only golden.test.ts may import the golden harness.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    languageOptions: { parser: tsParser },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^@grouch/core/|(?:^|/)packages/core(?:/|$)",
              message: "Import from @grouch/core instead.",
            },
          ],
        },
      ],
    },
  },
];
