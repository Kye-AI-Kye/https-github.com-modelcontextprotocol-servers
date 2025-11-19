# MCP Best Practices

Proven patterns and recommendations for building and using MCP servers effectively.

## Table of Contents

- [Server Development](#server-development)
- [Configuration Management](#configuration-management)
- [Security](#security)
- [Performance](#performance)
- [Error Handling](#error-handling)
- [Testing](#testing)
- [Documentation](#documentation)
- [Deployment](#deployment)

## Server Development

### Use Descriptive Names

**Good:**
```typescript
{
  name: "get_customer_by_email",
  description: "Retrieve customer details using their email address"
}
```

**Poor:**
```typescript
{
  name: "get_cust",
  description: "Gets customer"
}
```

### Provide Comprehensive Schemas

**Good:**
```typescript
inputSchema: {
  type: "object",
  properties: {
    email: {
      type: "string",
      format: "email",
      description: "Customer's email address (e.g., user@example.com)",
      pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
    },
    includeOrders: {
      type: "boolean",
      description: "Include customer's order history",
      default: false
    }
  },
  required: ["email"]
}
```

**Poor:**
```typescript
inputSchema: {
  type: "object",
  properties: {
    email: { type: "string" }
  }
}
```

### Validate All Inputs

```typescript
async function handleCallTool(request) {
  const { email } = request.params.arguments;

  // Validate email format
  if (!email || typeof email !== 'string') {
    throw new Error('Email is required and must be a string');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Invalid email format');
  }

  // Sanitize input
  const sanitizedEmail = email.trim().toLowerCase();

  // Proceed with business logic
  // ...
}
```

### Use Meaningful Return Values

**Good:**
```typescript
return {
  content: [
    {
      type: "text",
      text: JSON.stringify({
        customer: {
          id: "123",
          name: "John Doe",
          email: "john@example.com",
          status: "active"
        },
        ordersCount: 5,
        totalSpent: 1234.56
      }, null, 2)
    }
  ]
};
```

**Poor:**
```typescript
return {
  content: [{ type: "text", text: "Success" }]
};
```

### Handle Async Operations Properly

```typescript
// Good: Use async/await
async function getData() {
  try {
    const data = await fetchFromAPI();
    const processed = await processData(data);
    return processed;
  } catch (error) {
    console.error('Error fetching data:', error);
    throw error;
  }
}

// Poor: Unhandled promises
function getData() {
  fetchFromAPI().then(processData); // Missing error handling
}
```

### Structure Your Code

```
my-mcp-server/
├── src/
│   ├── index.ts          # Entry point
│   ├── server.ts         # Server setup
│   ├── tools/            # Tool implementations
│   │   ├── index.ts
│   │   ├── customer.ts
│   │   └── orders.ts
│   ├── resources/        # Resource handlers
│   │   └── index.ts
│   ├── utils/            # Utilities
│   │   ├── validation.ts
│   │   └── logger.ts
│   └── types/            # Type definitions
│       └── index.ts
├── tests/
├── package.json
└── tsconfig.json
```

## Configuration Management

### Use Environment Variables

```typescript
// Good: Environment variables for config
const config = {
  apiKey: process.env.API_KEY,
  apiUrl: process.env.API_URL || 'https://api.example.com',
  timeout: parseInt(process.env.TIMEOUT || '30000', 10),
};

// Validate required variables
if (!config.apiKey) {
  throw new Error('API_KEY environment variable is required');
}
```

### Provide Sensible Defaults

```typescript
const DEFAULT_CONFIG = {
  maxRetries: 3,
  timeout: 30000,
  cacheEnabled: true,
  logLevel: 'info',
};

const config = {
  maxRetries: process.env.MAX_RETRIES
    ? parseInt(process.env.MAX_RETRIES, 10)
    : DEFAULT_CONFIG.maxRetries,
  // ... other config
};
```

### Document Configuration Options

```markdown
## Configuration

Set these environment variables:

- `API_KEY` (required): Your API key
- `API_URL` (optional): API endpoint (default: https://api.example.com)
- `TIMEOUT` (optional): Request timeout in ms (default: 30000)
- `LOG_LEVEL` (optional): Logging level (default: info)
```

### Support Multiple Environments

```typescript
// config/development.ts
export default {
  apiUrl: 'http://localhost:3000',
  debug: true,
};

// config/production.ts
export default {
  apiUrl: 'https://api.production.com',
  debug: false,
};

// Load config based on environment
const env = process.env.NODE_ENV || 'development';
const config = await import(`./config/${env}.js`);
```

## Security

### Never Hardcode Secrets

```typescript
// Bad
const apiKey = "sk_live_abc123...";

// Good
const apiKey = process.env.API_KEY;
```

### Sanitize File Paths

```typescript
import path from 'path';

function readFile(requestedPath: string, allowedDir: string) {
  // Resolve to absolute path
  const absolutePath = path.resolve(allowedDir, requestedPath);

  // Ensure path is within allowed directory
  if (!absolutePath.startsWith(path.resolve(allowedDir))) {
    throw new Error('Access denied: Path outside allowed directory');
  }

  return fs.readFile(absolutePath, 'utf-8');
}
```

### Implement Rate Limiting

```typescript
class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  async checkLimit(key: string, maxRequests: number, windowMs: number): Promise<boolean> {
    const now = Date.now();
    const timestamps = this.requests.get(key) || [];

    // Remove old timestamps
    const validTimestamps = timestamps.filter(t => now - t < windowMs);

    if (validTimestamps.length >= maxRequests) {
      return false; // Rate limit exceeded
    }

    validTimestamps.push(now);
    this.requests.set(key, validTimestamps);
    return true;
  }
}
```

### Validate and Sanitize Inputs

```typescript
import validator from 'validator';

function sanitizeInput(input: any): string {
  // Ensure input is string
  if (typeof input !== 'string') {
    throw new Error('Input must be a string');
  }

  // Trim whitespace
  let sanitized = input.trim();

  // Escape HTML to prevent XSS
  sanitized = validator.escape(sanitized);

  // Remove potentially dangerous characters
  sanitized = sanitized.replace(/[<>]/g, '');

  return sanitized;
}
```

## Performance

### Implement Caching

```typescript
class CacheManager {
  private cache: Map<string, { data: any; expires: number }> = new Map();

  set(key: string, data: any, ttlMs: number): void {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttlMs
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);

    if (!entry) return null;

    if (Date.now() > entry.expires) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }
}

// Usage
const cache = new CacheManager();

async function getWeather(location: string) {
  const cacheKey = `weather:${location}`;
  const cached = cache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const data = await fetchWeatherAPI(location);
  cache.set(cacheKey, data, 5 * 60 * 1000); // 5 minutes
  return data;
}
```

### Use Connection Pooling

```typescript
import { Pool } from 'pg';

// Good: Single pool instance
const pool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

async function query(text: string, params: any[]) {
  return pool.query(text, params);
}

// Bad: New connection every time
async function query(text: string, params: any[]) {
  const client = new Client();
  await client.connect();
  const result = await client.query(text, params);
  await client.end();
  return result;
}
```

### Stream Large Responses

```typescript
import { Readable } from 'stream';

// Good: Stream large data
async function* streamLargeDataset() {
  const batchSize = 100;
  let offset = 0;

  while (true) {
    const batch = await fetchDataBatch(offset, batchSize);

    if (batch.length === 0) break;

    for (const item of batch) {
      yield item;
    }

    offset += batchSize;
  }
}

// Usage
for await (const item of streamLargeDataset()) {
  // Process item
}
```

### Optimize Queries

```typescript
// Good: Single optimized query
const result = await db.query(`
  SELECT u.*, COUNT(o.id) as order_count
  FROM users u
  LEFT JOIN orders o ON u.id = o.user_id
  WHERE u.status = $1
  GROUP BY u.id
`, ['active']);

// Poor: Multiple queries (N+1 problem)
const users = await db.query('SELECT * FROM users WHERE status = $1', ['active']);
for (const user of users) {
  user.orderCount = await db.query(
    'SELECT COUNT(*) FROM orders WHERE user_id = $1',
    [user.id]
  );
}
```

## Error Handling

### Use Specific Error Types

```typescript
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

class NotFoundError extends Error {
  constructor(resource: string) {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
  }
}

// Usage
if (!isValidEmail(email)) {
  throw new ValidationError('Invalid email format');
}

if (!customer) {
  throw new NotFoundError('Customer');
}
```

### Provide Helpful Error Messages

```typescript
// Good
throw new Error(
  `Failed to fetch customer with email "${email}": ` +
  `${error.message}. Please check the email address and try again.`
);

// Poor
throw new Error('Error');
```

### Log Errors Appropriately

```typescript
try {
  await processRequest(request);
} catch (error) {
  // Log to stderr (not stdout - that's for protocol messages)
  console.error('Error processing request:', {
    error: error.message,
    stack: error.stack,
    request: sanitizeForLogging(request)
  });

  // Return user-friendly error
  return {
    content: [{
      type: 'text',
      text: `Error: ${error.message}`,
      isError: true
    }]
  };
}
```

### Handle Timeouts

```typescript
async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), timeoutMs)
    )
  ]);
}

// Usage
const result = await withTimeout(
  fetchFromSlowAPI(),
  5000 // 5 second timeout
);
```

## Testing

### Write Unit Tests

```typescript
import { describe, it, expect } from 'vitest';

describe('Calculator Tool', () => {
  it('adds two numbers correctly', async () => {
    const result = await callTool('calculate', {
      operation: 'add',
      a: 5,
      b: 3
    });

    expect(result.content[0].text).toContain('8');
  });

  it('handles division by zero', async () => {
    await expect(
      callTool('calculate', { operation: 'divide', a: 5, b: 0 })
    ).rejects.toThrow('Cannot divide by zero');
  });
});
```

### Test with MCP Inspector

```bash
# Run server with inspector
npx @modelcontextprotocol/inspector node dist/index.js

# Interactively test:
# - List available tools
# - Call tools with various inputs
# - Verify error handling
# - Check response formats
```

### Integration Testing

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

describe('Server Integration', () => {
  let client: Client;

  beforeAll(async () => {
    client = await startTestServer();
  });

  afterAll(async () => {
    await client.close();
  });

  it('lists all tools', async () => {
    const response = await client.request({
      method: 'tools/list'
    });

    expect(response.tools).toHaveLength(3);
  });
});
```

## Documentation

### Document All Public APIs

```typescript
/**
 * Retrieves customer information by email address.
 *
 * @param email - Customer's email address
 * @param includeOrders - Whether to include order history
 * @returns Customer object with optional order history
 * @throws {ValidationError} If email format is invalid
 * @throws {NotFoundError} If customer doesn't exist
 *
 * @example
 * ```typescript
 * const customer = await getCustomer('john@example.com', true);
 * console.log(customer.name); // "John Doe"
 * ```
 */
async function getCustomer(
  email: string,
  includeOrders: boolean = false
): Promise<Customer> {
  // Implementation
}
```

### Provide Usage Examples

```markdown
## Examples

### Basic Usage

\`\`\`bash
npx @yourorg/mcp-server-name
\`\`\`

### With Configuration

\`\`\`json
{
  "mcpServers": {
    "myserver": {
      "command": "npx",
      "args": ["-y", "@yourorg/mcp-server-name"],
      "env": {
        "API_KEY": "your-key-here"
      }
    }
  }
}
\`\`\`

### Example Tool Calls

Ask the AI:
- "Get customer with email john@example.com"
- "List all orders for customer ID 123"
```

### Maintain a Changelog

```markdown
# Changelog

## [1.2.0] - 2025-01-15
### Added
- New `bulk_import` tool for importing multiple customers
- Support for customer tags

### Changed
- Improved error messages for validation failures
- Optimized database queries (50% faster)

### Fixed
- Fixed timezone handling in order dates
- Corrected pagination in customer list

## [1.1.0] - 2024-12-01
...
```

## Deployment

### Version Semantically

```json
{
  "version": "1.2.3"
}
```

- Major (1.x.x): Breaking changes
- Minor (x.2.x): New features, backward compatible
- Patch (x.x.3): Bug fixes

### Build Before Publishing

```json
{
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "prepublishOnly": "npm run test && npm run build"
  }
}
```

### Include Only Necessary Files

```json
{
  "files": [
    "dist",
    "README.md",
    "LICENSE"
  ]
}
```

### Tag Releases

```bash
git tag -a v1.2.0 -m "Release version 1.2.0"
git push origin v1.2.0
```

## Code Quality

### Use TypeScript

```typescript
// Good: Type safety
interface Customer {
  id: string;
  email: string;
  name: string;
  orders?: Order[];
}

function getCustomer(email: string): Promise<Customer> {
  // TypeScript catches errors at compile time
}

// Poor: No types
function getCustomer(email) {
  // Errors only caught at runtime
}
```

### Use Linters and Formatters

```json
{
  "scripts": {
    "lint": "eslint src/**/*.ts",
    "format": "prettier --write src/**/*.ts"
  }
}
```

### Follow Consistent Style

```typescript
// Use consistent naming
// - camelCase for variables and functions
// - PascalCase for classes and types
// - UPPER_CASE for constants

const maxRetries = 3;
const API_ENDPOINT = 'https://api.example.com';

class CustomerService {
  async getCustomer(id: string): Promise<Customer> {
    // ...
  }
}
```

## Monitoring

### Add Health Checks

```typescript
server.setRequestHandler('health', async () => {
  return {
    status: 'healthy',
    version: '1.2.0',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  };
});
```

### Log Important Events

```typescript
console.error('[INFO] Server started');
console.error('[INFO] Connected to database');
console.error('[WARN] API rate limit approaching');
console.error('[ERROR] Failed to process request:', error);
```

### Track Metrics

```typescript
class Metrics {
  private counters: Map<string, number> = new Map();

  increment(metric: string): void {
    this.counters.set(metric, (this.counters.get(metric) || 0) + 1);
  }

  getMetrics() {
    return Object.fromEntries(this.counters);
  }
}

// Usage
metrics.increment('requests.total');
metrics.increment('requests.success');
```

## Summary Checklist

- [ ] Use descriptive names for all tools, resources, and prompts
- [ ] Provide comprehensive input schemas with validation
- [ ] Handle all errors gracefully with helpful messages
- [ ] Use environment variables for configuration
- [ ] Never hardcode secrets or credentials
- [ ] Implement proper security measures
- [ ] Add caching for expensive operations
- [ ] Write comprehensive tests
- [ ] Document all public APIs and usage
- [ ] Use TypeScript for type safety
- [ ] Follow semantic versioning
- [ ] Log appropriately to stderr
- [ ] Monitor server health and metrics

## Additional Resources

- [Security Guide](security.md)
- [API Reference](api-reference.md)
- [Custom Development](custom-server-development.md)
- [Examples](examples/)
