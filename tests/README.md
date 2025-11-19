# MCP Servers Testing Suite

Comprehensive testing infrastructure for Model Context Protocol (MCP) servers.

## Table of Contents

- [Overview](#overview)
- [Test Structure](#test-structure)
- [Getting Started](#getting-started)
- [Running Tests](#running-tests)
- [Test Types](#test-types)
- [Coverage Requirements](#coverage-requirements)
- [Writing Tests](#writing-tests)
- [Best Practices](#best-practices)
- [CI/CD Integration](#cicd-integration)
- [Troubleshooting](#troubleshooting)

## Overview

This testing suite provides comprehensive coverage for MCP servers including:

- ✅ **Unit Tests** - Test individual components in isolation
- ✅ **Integration Tests** - Test server interactions and workflows
- ✅ **E2E Tests** - Test complete user scenarios with Playwright
- ✅ **Performance Tests** - Benchmark and load testing
- ✅ **Security Tests** - Vulnerability and security scanning
- ✅ **Property-Based Tests** - Generative testing with fast-check
- ✅ **Mutation Testing** - Code quality verification
- ✅ **Visual Regression** - UI component testing

## Test Structure

```
tests/
├── unit/                      # Unit tests for each server
│   ├── ai-assistant.test.ts
│   ├── code-analyzer.test.ts
│   ├── project-manager.test.ts
│   └── deployment.test.ts
├── integration/               # Integration tests
│   ├── multi-server.test.ts
│   └── end-to-end-workflow.test.ts
├── e2e/                       # End-to-end tests
│   └── mcp-client-server.test.ts
├── performance/               # Performance benchmarks
│   ├── mcp-benchmarks.bench.ts
│   └── load-test.ts
├── security/                  # Security tests
│   └── security-tests.test.ts
├── test-utils/                # Shared testing utilities
│   ├── setup.ts
│   ├── vitest-setup.ts
│   ├── mcp-test-helpers.ts
│   ├── snapshot-serializer.ts
│   ├── playwright-global-setup.ts
│   └── playwright-global-teardown.ts
├── mocks/                     # Mock data and services
│   └── mcp-server-mock.ts
├── fixtures/                  # Test fixtures
│   └── test-data.ts
└── mcp-test-framework/        # Custom MCP test framework
    ├── src/
    │   ├── test-runner.ts
    │   ├── assertions.ts
    │   ├── mcp-test-client.ts
    │   └── reporters/
    └── README.md
```

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn
- Docker (optional, for integration tests)

### Installation

```bash
# Install dependencies
npm install

# Install test dependencies
npm install --save-dev jest vitest playwright @playwright/test

# Install Playwright browsers
npx playwright install
```

### Configuration

The testing suite uses multiple test runners:

- **Jest** - Primary test runner for unit and integration tests
- **Vitest** - Fast test runner for benchmarks
- **Playwright** - E2E testing framework

Configuration files:
- `jest.config.js` - Jest configuration
- `vitest.config.ts` - Vitest configuration
- `playwright.config.ts` - Playwright configuration

## Running Tests

### Run All Tests

```bash
# Run complete test suite
npm test

# Or use the test script
bash scripts/test/run-all-tests.sh
```

### Run Specific Test Types

```bash
# Unit tests only
npm run test:unit
# or
bash scripts/test/run-unit-tests.sh

# Integration tests
npm run test:integration
# or
bash scripts/test/run-integration-tests.sh

# E2E tests
npm run test:e2e
# or
bash scripts/test/run-e2e-tests.sh

# Performance benchmarks
npm run test:performance
# or
bash scripts/test/performance-benchmark.sh

# Security tests
npm run test:security
```

### Watch Mode

```bash
# Jest watch mode
npm run test:watch

# Vitest watch mode
npx vitest watch
```

### Coverage Report

```bash
# Generate coverage report
npm run test:coverage

# Or use the script
bash scripts/test/coverage-report.sh

# Open coverage report
OPEN_COVERAGE=true npm run test:coverage
```

## Test Types

### Unit Tests

Unit tests verify individual components in isolation.

**Location**: `tests/unit/`

**Example**:

```typescript
import { describe, it, expect } from '@jest/globals';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';

describe('AI Assistant', () => {
  it('should list available tools', async () => {
    const client = new MCPTestClient({ url: 'ws://localhost:8080' });
    await client.connect();

    const tools = await client.listTools();

    expect(tools).toBeDefined();
    expect(tools.tools).toBeInstanceOf(Array);

    await client.disconnect();
  });
});
```

### Integration Tests

Integration tests verify interactions between multiple servers.

**Location**: `tests/integration/`

**Example**:

```typescript
describe('Multi-Server Integration', () => {
  it('should coordinate between AI and Code Analyzer', async () => {
    const aiClient = new MCPTestClient({ url: 'ws://localhost:8081' });
    const codeClient = new MCPTestClient({ url: 'ws://localhost:8082' });

    await Promise.all([aiClient.connect(), codeClient.connect()]);

    // AI generates code
    const code = await aiClient.callTool('generate-code', { prompt: 'Add function' });

    // Code analyzer validates it
    const analysis = await codeClient.callTool('analyze-code', { code: code.result });

    expect(analysis.issues).toHaveLength(0);

    await Promise.all([aiClient.disconnect(), codeClient.disconnect()]);
  });
});
```

### E2E Tests

End-to-end tests verify complete user scenarios.

**Location**: `tests/e2e/`

**Example**:

```typescript
import { test, expect } from '@playwright/test';

test('should complete full workflow', async ({ page }) => {
  await page.goto('http://localhost:3000');

  // Trigger MCP operation through UI
  await page.click('[data-testid="generate-code"]');

  // Wait for response
  await expect(page.locator('[data-testid="result"]')).toBeVisible();
});
```

### Performance Tests

Benchmark and load testing.

**Location**: `tests/performance/`

**Example**:

```typescript
import { describe, bench } from 'vitest';

describe('Performance Benchmarks', () => {
  bench('JSON serialization', () => {
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'test' });
  });
});
```

### Security Tests

Security vulnerability testing.

**Location**: `tests/security/`

**Example**:

```typescript
describe('Security Tests', () => {
  it('should prevent SQL injection', async () => {
    const result = await client.callTool('search', {
      query: "1' OR '1'='1"
    });

    expect(result.error).toBeDefined();
  });
});
```

## Coverage Requirements

The project enforces **90%+ code coverage** across all metrics:

- **Lines**: 90%
- **Statements**: 90%
- **Functions**: 90%
- **Branches**: 90%

### Viewing Coverage

```bash
# Generate and view coverage
npm run test:coverage

# Coverage reports are available in:
# - coverage/html/index.html (HTML report)
# - coverage/lcov.info (LCOV format)
# - coverage/coverage-summary.json (JSON summary)
```

### Coverage Exclusions

The following are excluded from coverage requirements:

- Test files (`*.test.ts`, `*.spec.ts`)
- Mock files (`tests/mocks/**`)
- Fixture files (`tests/fixtures/**`)
- Configuration files (`*.config.ts`, `*.config.js`)

## Writing Tests

### Using the MCP Test Framework

```typescript
import { MCPTestRunner, describe } from '../mcp-test-framework';
import { assertEqual } from '../mcp-test-framework/src/assertions';

const suite = describe('My Test Suite', () => {
  beforeAll(async () => {
    // Setup
  });

  afterAll(async () => {
    // Cleanup
  });

  it('should work', async (client) => {
    await client.connect('ws://localhost:8080');
    const result = await client.request('test', {});
    assertEqual(result.success, true);
  });
});

const runner = new MCPTestRunner();
runner.addSuite(suite);
runner.run();
```

### Using Test Helpers

```typescript
import { createTestClient, waitFor, retry } from '../test-utils/mcp-test-helpers';

// Create a test client
const client = createTestClient('ws://localhost:8080');

// Wait for a condition
await waitFor(() => client.isConnected(), 5000);

// Retry on failure
const result = await retry(() => client.request('test', {}), 3, 1000);
```

### Using Mocks

```typescript
import { MockMCPServer } from '../mocks/mcp-server-mock';

const server = new MockMCPServer({ port: 8080 });
await server.start();

// Configure mock responses
server.setResponse('tools/list', {
  tools: [{ name: 'test-tool' }]
});

// Use the mock server in tests
const client = createTestClient('ws://localhost:8080');
await client.connect();
const tools = await client.listTools();

await server.stop();
```

### Property-Based Testing

```typescript
import * as fc from 'fast-check';

it('should handle random inputs', async () => {
  await fc.assert(
    fc.asyncProperty(fc.string(), async (randomString) => {
      const result = await client.callTool('process', { input: randomString });
      expect(typeof result).toBe('object');
    })
  );
});
```

### Snapshot Testing

```typescript
it('should match snapshot', () => {
  const response = {
    jsonrpc: '2.0',
    id: 1,
    result: { data: 'test' },
  };

  expect(response).toMatchSnapshot({
    id: expect.any(Number),
  });
});
```

## Best Practices

### 1. Test Isolation

Each test should be independent and not rely on state from other tests.

```typescript
// ✅ Good - Each test is isolated
beforeEach(async () => {
  client = createTestClient();
  await client.connect();
});

afterEach(async () => {
  await client.disconnect();
});

// ❌ Bad - Tests share state
let sharedClient;
beforeAll(async () => {
  sharedClient = createTestClient();
  await sharedClient.connect();
});
```

### 2. Descriptive Test Names

Use clear, descriptive test names that explain what is being tested.

```typescript
// ✅ Good
it('should return error when tool name is missing', async () => {});

// ❌ Bad
it('test 1', async () => {});
```

### 3. Arrange-Act-Assert Pattern

Structure tests with clear setup, execution, and verification phases.

```typescript
it('should create a project', async () => {
  // Arrange
  const projectData = { name: 'Test Project' };

  // Act
  const result = await client.callTool('create-project', projectData);

  // Assert
  expect(result.project).toBeDefined();
  expect(result.project.name).toBe('Test Project');
});
```

### 4. Use Meaningful Assertions

Choose assertions that clearly express the expected behavior.

```typescript
// ✅ Good
expect(result.tools).toHaveLength(3);
expect(result.status).toBe('completed');

// ❌ Bad
expect(result.tools.length).toBe(3);
expect(result.status === 'completed').toBe(true);
```

### 5. Test Error Cases

Always test error scenarios and edge cases.

```typescript
it('should handle connection errors', async () => {
  const invalidClient = createTestClient('ws://localhost:9999');
  await expect(invalidClient.connect()).rejects.toThrow();
});

it('should validate required parameters', async () => {
  const result = await client.callTool('create-project', {});
  expect(result.error).toBeDefined();
});
```

### 6. Clean Up Resources

Always clean up resources like connections, files, and mocks.

```typescript
afterEach(async () => {
  if (client?.isConnected()) {
    await client.disconnect();
  }
  if (server) {
    await server.stop();
  }
});
```

## CI/CD Integration

### GitHub Actions

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Upload coverage
        uses: codecov/codecov-action@v2
        with:
          files: ./coverage/lcov.info
```

### SonarQube Integration

```bash
# Run SonarQube analysis
sonar-scanner \
  -Dsonar.projectKey=mcp-servers \
  -Dsonar.sources=. \
  -Dsonar.host.url=http://localhost:9000 \
  -Dsonar.login=$SONAR_TOKEN
```

## Troubleshooting

### Tests Timing Out

Increase timeout in configuration:

```typescript
// jest.config.js
module.exports = {
  testTimeout: 60000, // 60 seconds
};

// Or per test
it('slow test', async () => {}, 60000);
```

### Mock Server Connection Issues

Ensure unique ports for each test:

```typescript
let port = 8000;
beforeEach(async () => {
  server = new MockMCPServer({ port: ++port });
  await server.start();
});
```

### Coverage Not Meeting Thresholds

Check uncovered code:

```bash
# View coverage report
open coverage/html/index.html

# Check specific file
npx jest --coverage --collectCoverageFrom="src/specific-file.ts"
```

### Flaky Tests

Use retry logic for unstable tests:

```typescript
import { retry } from '../test-utils/mcp-test-helpers';

it('potentially flaky test', async () => {
  await retry(async () => {
    const result = await unstableOperation();
    expect(result).toBe('success');
  }, 3, 1000);
});
```

## Additional Resources

- [Jest Documentation](https://jestjs.io/)
- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [MCP Test Framework README](./mcp-test-framework/README.md)
- [Testing Best Practices](https://testingjavascript.com/)

## Contributing

When contributing tests:

1. Follow the existing test structure
2. Maintain 90%+ coverage
3. Add tests for new features
4. Update this documentation as needed
5. Run all tests before submitting PR

---

**Questions or Issues?** Please open an issue or contact the development team.
