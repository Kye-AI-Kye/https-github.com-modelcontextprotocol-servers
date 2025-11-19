# MCP Test Framework

A comprehensive testing framework specifically designed for testing Model Context Protocol (MCP) servers.

## Features

- **Custom Test Runner**: Purpose-built for MCP server testing
- **MCP Test Client**: Easy-to-use client for testing MCP servers
- **Rich Assertions**: Specialized assertions for MCP responses
- **Multiple Reporters**: Console, JUnit, and HTML reporting
- **TypeScript Support**: Full TypeScript support with type definitions
- **Async/Await**: Modern async/await syntax
- **Timeout Handling**: Built-in timeout support for long-running tests
- **Event-Based**: Event-driven architecture for extensibility

## Installation

```bash
npm install @mcp-servers/test-framework --save-dev
```

## Quick Start

```typescript
import { MCPTestRunner, describe, MCPTestClient, assertEqual } from '@mcp-servers/test-framework';

// Create a test suite
const suite = describe('My MCP Server', () => {
  beforeAll(async () => {
    console.log('Setting up test suite');
  });

  afterAll(async () => {
    console.log('Tearing down test suite');
  });

  it('should list available tools', async (client: MCPTestClient) => {
    await client.connect('ws://localhost:8080');

    const tools = await client.listTools();

    assertEqual(tools.length > 0, true, 'Should have at least one tool');
  });

  it('should call a tool successfully', async (client: MCPTestClient) => {
    await client.connect('ws://localhost:8080');

    const result = await client.callTool('test-tool', { param: 'value' });

    assertEqual(result.success, true);
  });
});

// Run the tests
const runner = new MCPTestRunner({
  reporters: ['console', 'junit', 'html'],
  outputDir: './test-results',
  timeout: 30000,
});

runner.addSuite(suite);

runner.run().then(success => {
  process.exit(success ? 0 : 1);
});
```

## API Reference

### MCPTestRunner

```typescript
const runner = new MCPTestRunner({
  timeout: 30000,          // Default timeout for tests
  bail: false,             // Stop on first failure
  parallel: false,         // Run tests in parallel
  maxWorkers: 1,           // Number of parallel workers
  reporters: ['console'],  // Array of reporters
  outputDir: './results',  // Output directory for reports
});
```

### MCPTestClient

```typescript
const client = new MCPTestClient({
  url: 'ws://localhost:8080',
  timeout: 30000,
  retries: 3,
  headers: {},
});

// Connect to server
await client.connect();

// Send requests
const result = await client.request('method', { params });

// Send notifications
await client.notify('method', { params });

// Helper methods
const tools = await client.listTools();
const resources = await client.listResources();
const prompts = await client.listPrompts();

// Disconnect
await client.disconnect();
```

### Assertions

```typescript
import {
  assertEqual,
  assertDeepEqual,
  assertDefined,
  assertThrows,
  assertMCPResponse,
  assertMCPError,
  assertMCPSuccess,
} from '@mcp-servers/test-framework';

// Basic assertions
assertEqual(actual, expected);
assertDeepEqual(obj1, obj2);
assertDefined(value);

// Async assertions
await assertThrows(async () => {
  await client.request('invalid-method');
});

// MCP-specific assertions
assertMCPResponse(response);
assertMCPSuccess(response);
assertMCPError(response, expectedErrorCode);
```

### Test Lifecycle

```typescript
const suite = describe('Test Suite', () => {
  beforeAll(async () => {
    // Runs once before all tests
  });

  afterAll(async () => {
    // Runs once after all tests
  });

  beforeEach(async () => {
    // Runs before each test
  });

  afterEach(async () => {
    // Runs after each test
  });

  it('test case', async (client) => {
    // Test implementation
  });
});
```

## Advanced Usage

### Property-Based Testing

```typescript
import * as fc from 'fast-check';

it('should handle random inputs', async (client) => {
  await client.connect();

  await fc.assert(
    fc.asyncProperty(fc.string(), async (randomString) => {
      const result = await client.callTool('process', { input: randomString });
      assertEqual(typeof result, 'object');
    })
  );
});
```

### Custom Reporters

```typescript
import { MCPTestRunner } from '@mcp-servers/test-framework';

class CustomReporter {
  constructor(runner, outputDir) {
    runner.on('testEnd', (result) => {
      console.log(`Test ${result.name}: ${result.status}`);
    });
  }
}

const runner = new MCPTestRunner();
// Add custom reporter manually
```

### Waiting for Notifications

```typescript
it('should receive notifications', async (client) => {
  await client.connect();

  // Trigger something that sends a notification
  await client.notify('trigger-event');

  // Wait for the notification
  const params = await client.waitForNotification('event-happened', 5000);

  assertEqual(params.status, 'success');
});
```

## Best Practices

1. **Always disconnect**: Ensure clients are disconnected in `afterEach` or use the framework's automatic cleanup
2. **Use timeouts**: Set appropriate timeouts for long-running operations
3. **Isolate tests**: Each test should be independent and not rely on state from other tests
4. **Use meaningful assertions**: Choose the right assertion for better error messages
5. **Tag tests**: Use tags to organize and filter tests

## License

MIT
