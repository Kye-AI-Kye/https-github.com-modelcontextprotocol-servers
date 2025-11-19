/**
 * Global test setup for Vitest
 */

import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';

// Setup global hooks
beforeAll(() => {
  // Global setup
});

afterAll(() => {
  // Global cleanup
});

beforeEach(() => {
  // Reset before each test
});

afterEach(() => {
  // Cleanup after each test
});

// Extend matchers
expect.extend({
  toBeValidMCPResponse(received) {
    const pass =
      received !== null &&
      typeof received === 'object' &&
      received.jsonrpc === '2.0' &&
      (received.result !== undefined || received.error !== undefined);

    return {
      pass,
      message: () =>
        pass
          ? `Expected ${JSON.stringify(received)} not to be a valid MCP response`
          : `Expected ${JSON.stringify(received)} to be a valid MCP response`,
    };
  },
});
