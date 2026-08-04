// .eslintrc.js (not .json) so tsconfigRootDir can be pinned to __dirname.
// parserOptions.project resolves relative to CWD, so running eslint from the repo
// root loaded the wrong tsconfig, stripped type information, and produced ~20
// phantom no-unsafe-* errors. Pinning the root makes results cwd-independent.
module.exports = {
  "root": true,
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "project": "./tsconfig.json",
    "tsconfigRootDir": __dirname
  },
  "extends": [
    "next/core-web-vitals",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking",
    "prettier"
  ],
  "plugins": [
    "@typescript-eslint",
    "functional"
  ],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-unused-vars": [
      "error",
      {
        "argsIgnorePattern": "^_",
        "varsIgnorePattern": "^_"
      }
    ],
    "functional/immutable-data": [
      "error",
      {
        "ignoreIdentifierPattern": "^_",
        "ignoreAccessorPattern": "^_"
      }
    ],
    "functional/no-let": "warn",
    "functional/prefer-readonly-type": "warn",
    "no-console": [
      "warn",
      {
        "allow": [
          "warn",
          "error"
        ]
      }
    ]
  }
};
