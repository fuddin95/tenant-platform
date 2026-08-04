const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@rental-trust/types$': '<rootDir>/../../packages/types/src/index.ts',

    /*
     * Run tests against the same React the app runs against.
     *
     * Next 14 aliases react and react-dom to the canary build it bundles
     * (next/dist/compiled/react*) for App Router client components. Jest
     * resolves the public react-dom 18.3.1 from node_modules instead, which
     * has no useFormState/useFormStatus and no function-valued <form action>.
     * The gap meant SubmitForm, ProfileForm, GrantManager and SignOutButton
     * could not be covered by a component test at all, and every render of
     * them logged `Invalid value for prop 'action' on <form> tag` — a warning
     * that has already been misread as those components being broken in
     * production. They are not; only the test environment was wrong.
     *
     * react and react-dom must move together: mixing two React builds in one
     * process breaks the shared internals they dispatch through. Ordering
     * matters here — jest applies the first matching pattern, so the
     * subpath entries precede the bare ones.
     */
    '^react/jsx-runtime$': 'next/dist/compiled/react/jsx-runtime',
    '^react/jsx-dev-runtime$': 'next/dist/compiled/react/jsx-dev-runtime',
    '^react-dom/client$': 'next/dist/compiled/react-dom/client',
    '^react-dom/test-utils$': '<rootDir>/test/reactDomTestUtilsShim.js',
    '^react-dom$': 'next/dist/compiled/react-dom',
    '^react$': 'next/dist/compiled/react',
  },
  testMatch: ['**/__tests__/**/*.test.ts', '**/__tests__/**/*.test.tsx'],
};

module.exports = createJestConfig(config);
