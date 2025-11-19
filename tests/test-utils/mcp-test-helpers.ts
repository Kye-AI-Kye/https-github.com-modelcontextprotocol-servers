/**
 * Helper utilities for MCP testing
 */

import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';

/**
 * Create a mock MCP server response
 */
export function createMCPResponse(result: any, id: number | string = 1) {
  return {
    jsonrpc: '2.0' as const,
    id,
    result,
  };
}

/**
 * Create a mock MCP error response
 */
export function createMCPError(code: number, message: string, id: number | string = 1, data?: any) {
  return {
    jsonrpc: '2.0' as const,
    id,
    error: {
      code,
      message,
      data,
    },
  };
}

/**
 * Create a mock MCP notification
 */
export function createMCPNotification(method: string, params?: any) {
  return {
    jsonrpc: '2.0' as const,
    method,
    params,
  };
}

/**
 * Wait for a condition to be true
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return;
    }
    await sleep(interval);
  }

  throw new Error(`Timeout waiting for condition after ${timeout}ms`);
}

/**
 * Sleep for a specified duration
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Create a test MCP client with default configuration
 */
export function createTestClient(url?: string): MCPTestClient {
  return new MCPTestClient({
    url: url || 'ws://localhost:8080',
    timeout: 5000,
  });
}

/**
 * Generate random test data
 */
export function generateTestData(type: 'string' | 'number' | 'object' | 'array'): any {
  switch (type) {
    case 'string':
      return `test-${Math.random().toString(36).substring(7)}`;
    case 'number':
      return Math.floor(Math.random() * 1000);
    case 'object':
      return {
        id: Math.random().toString(36).substring(7),
        value: Math.random(),
        timestamp: Date.now(),
      };
    case 'array':
      return Array.from({ length: 5 }, (_, i) => i);
    default:
      return null;
  }
}

/**
 * Retry a function until it succeeds or max attempts reached
 */
export async function retry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxAttempts) {
        await sleep(delay);
      }
    }
  }

  throw lastError;
}
