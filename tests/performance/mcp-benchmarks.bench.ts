/**
 * Performance benchmarks for MCP servers
 */

import { describe, bench } from 'vitest';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';

describe('MCP Performance Benchmarks', () => {
  let server: MockMCPServer;
  let client: MCPTestClient;

  beforeAll(async () => {
    server = new MockMCPServer({ port: 8201 });
    await server.start();
    client = new MCPTestClient({ url: 'ws://localhost:8201' });
    await client.connect();
  });

  afterAll(async () => {
    await client.disconnect();
    await server.stop();
  });

  bench('JSON-RPC request serialization', () => {
    JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'test',
      params: { data: 'value' },
    });
  });

  bench('JSON-RPC response parsing', () => {
    JSON.parse('{"jsonrpc":"2.0","id":1,"result":{"success":true}}');
  });

  bench('Simple MCP request', async () => {
    await client.request('test-method', { param: 'value' });
  });

  bench('List tools operation', async () => {
    await client.listTools();
  });

  bench('Concurrent requests (10)', async () => {
    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        client.request('test', { index: i })
      )
    );
  });

  bench('Large payload serialization', () => {
    const largeData = Array.from({ length: 1000 }, (_, i) => ({
      id: i,
      data: `item-${i}`,
      nested: { value: i * 2 },
    }));

    JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      result: largeData,
    });
  });
});

describe('Code Analysis Performance', () => {
  bench('Analyze small code snippet', () => {
    const code = 'function add(a, b) { return a + b; }';
    // Simulate analysis
    code.split('\n').length;
    code.length;
  });

  bench('Analyze medium code file', () => {
    const code = `
      class Calculator {
        add(a, b) { return a + b; }
        subtract(a, b) { return a - b; }
        multiply(a, b) { return a * b; }
        divide(a, b) { return a / b; }
      }
    `.repeat(10);

    code.split('\n').length;
    code.match(/function|class/g)?.length;
  });

  bench('Analyze large code file', () => {
    const code = `
      export class LargeClass {
        method1() { return 1; }
        method2() { return 2; }
      }
    `.repeat(100);

    code.split('\n').length;
    code.match(/method/g)?.length;
  });
});

describe('Memory Performance', () => {
  bench('Create 1000 MCP requests', () => {
    const requests = Array.from({ length: 1000 }, (_, i) => ({
      jsonrpc: '2.0' as const,
      id: i,
      method: 'test',
      params: { index: i },
    }));

    requests.length; // Use result
  });

  bench('Process 1000 responses', () => {
    const responses = Array.from({ length: 1000 }, (_, i) =>
      JSON.parse(`{"jsonrpc":"2.0","id":${i},"result":{"success":true}}`)
    );

    responses.length; // Use result
  });
});
