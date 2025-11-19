/**
 * Global test setup for Jest
 */

// Increase timeout for all tests
jest.setTimeout(30000);

// Mock console methods in tests to reduce noise
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  // Keep error for debugging
};

// Setup global test utilities
beforeAll(() => {
  // Global setup
});

afterAll(() => {
  // Global cleanup
});
