export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['**/__tests__/**/*.test.js'],
  moduleDirectories: ['node_modules', '../netlify/functions/node_modules'],
  collectCoverageFrom: [
    '../netlify/functions/**/*.js',
    '!../netlify/functions/node_modules/**'
  ],
  moduleNameMapper: {
    '^@netlify/blobs$': '<rootDir>/__mocks__/@netlify/blobs.js'
  }
};
