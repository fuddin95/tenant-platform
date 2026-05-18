/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  globals: { 'ts-jest': { isolatedModules: true } },
  testMatch: ['**/__e2e__/**/*.e2e.ts'],
  moduleNameMapper: {
    '^@rental-trust/types$': '<rootDir>/../../packages/types/src/index.ts',
    '^@rental-trust/database$': '<rootDir>/../../packages/database/src/index.ts',
  },
  testTimeout: 60000,
  globalSetup: '<rootDir>/src/__e2e__/setup/global-setup.ts',
  globalTeardown: '<rootDir>/src/__e2e__/setup/global-teardown.ts',
};
