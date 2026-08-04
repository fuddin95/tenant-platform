// .eslintrc.js (not .json) so tsconfigRootDir can be pinned to __dirname.
// parserOptions.project resolves relative to CWD, so running eslint from the repo
// root loaded the wrong tsconfig, stripped type information, and produced ~20
// phantom no-unsafe-* errors. Pinning the root makes results cwd-independent.
module.exports = {
  "root": true,
  "ignorePatterns": [
    "dist/",
    "node_modules/",
    "coverage/"
  ],
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "project": "./tsconfig.json",
    "tsconfigRootDir": __dirname
  },
  "extends": [
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking"
  ],
  "plugins": [
    "@typescript-eslint"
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
    "no-console": [
      "warn",
      {
        "allow": [
          "warn",
          "error"
        ]
      }
    ]
  },
  "overrides": [
    {
      "files": [
        "src/__tests__/**/*.test.ts",
        "src/__e2e__/**/*.ts"
      ],
      "rules": {
        "@typescript-eslint/unbound-method": "off",
        "@typescript-eslint/no-unsafe-assignment": "off",
        "@typescript-eslint/no-unsafe-member-access": "off",
        "@typescript-eslint/no-unsafe-call": "off",
        "@typescript-eslint/no-unsafe-argument": "off",
        "@typescript-eslint/no-explicit-any": "off",
        "@typescript-eslint/require-await": "off"
      }
    }
  ]
};
