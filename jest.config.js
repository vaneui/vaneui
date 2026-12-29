// A folder with another React in its node_modules, to test on that one (scripts/check-push.mjs).
const react = process.env.REACT_FOLDER;
const otherReact = react ? { '^(react|react-dom)($|/.*)': `${react}/node_modules/$1$2` } : {};

/** @type {import('ts-jest').JestConfigWithTsJest} */
export default {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      useESM: true,
    }],
  },
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    ...otherReact,
  },
  testMatch: [
    '**/src/**/tests/**/*.ts?(x)',
    '**/src/**/?(*.)+(spec|test).ts?(x)'
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    'tests/utils/',
    '\\.d\\.ts$'
  ],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  // The whole library, so that a new module without tests lowers the numbers. Barrels and data are out.
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/tests/**',
    '!src/**/index.ts',
    '!src/setupTests.ts',
    '!src/components/ui/props/propDescriptions.ts',
  ],
  // Only when coverage is collected. A few points below what is measured, to catch a drop.
  coverageThreshold: {
    global: {
      lines: 95,
      statements: 95,
      functions: 85,
      branches: 80,
    },
  },
  silent: false,
  verbose: false,
};
