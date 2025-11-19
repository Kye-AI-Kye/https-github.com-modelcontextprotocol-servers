# GitHub Copilot Instructions

## Context

This repository contains an MCP (Model Context Protocol) bridge that connects GitHub Copilot to various MCP servers, enabling enhanced context-aware development.

## Coding Guidelines

### TypeScript Style

- Use TypeScript strict mode
- Prefer `const` over `let`
- Use async/await over promises
- Add JSDoc comments for public APIs
- Use interfaces for data structures
- Enable all strict compiler options

### Error Handling

- Always catch and log errors
- Use try/catch blocks for async operations
- Return meaningful error messages
- Include error context (server name, operation, etc.)

```typescript
try {
  const result = await mcpClient.query(query);
  return result;
} catch (error) {
  logger.error('Query failed:', { query, error });
  throw new Error(`Query failed: ${error.message}`);
}
```

### Logging

- Use winston logger
- Include context in log messages
- Use appropriate log levels (debug, info, warn, error)
- Never log sensitive data (passwords, tokens)

```typescript
logger.info('Server connected', { server: serverName });
logger.error('Connection failed', { server: serverName, error: error.message });
```

### MCP Protocol

When working with MCP servers:

- Always handle initialization properly
- Set appropriate timeouts
- Cache responses when possible
- Handle disconnections gracefully
- Validate server responses

```typescript
const response = await client.request(
  {
    method: 'resources/list',
    params: {},
  },
  { timeout: 10000 }
);
```

## MCP Server Integration

### Adding a New MCP Server

1. Add configuration to `.vscode/settings.json`:

```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "new-server": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-name"],
        "env": {},
        "enabled": true
      }
    }
  }
}
```

2. The bridge will automatically connect on startup

3. Access the server via the MCP client:

```typescript
const resources = await mcpClient.getResources('new-server');
const tools = await mcpClient.getTools('new-server');
```

### Best Practices for MCP Servers

- Keep server processes lightweight
- Implement proper cleanup on shutdown
- Use streaming for large responses
- Cache static data
- Handle errors gracefully

## Copilot Usage

### When to Use MCP Context

Copilot will automatically enhance prompts with MCP context when:

- Writing database queries (uses database MCP server)
- Importing files (uses filesystem MCP server)
- Making API calls (uses API spec MCP server)
- Working with git (uses git MCP server)

### Explicit MCP Commands

Use `@mcp` prefix in Copilot Chat for explicit commands:

```
@mcp filesystem list files matching "*.ts"
@mcp database show schema for users table
@mcp git show recent commits
```

### Context-Aware Prompts

Be specific about context needs:

- ❌ "Create a user function"
- ✅ "Create a user function using the users table from the database"

- ❌ "Add error handling"
- ✅ "Add error handling following the patterns in src/errors.ts"

## Common Patterns

### Database Operations

When working with databases, Copilot will:

1. Query the database MCP server for schema
2. Suggest type-safe queries
3. Include proper error handling
4. Use appropriate connection pooling

```typescript
// Copilot knows the schema via MCP
async function getUser(id: number): Promise<User> {
  // Suggestions will match actual database columns
  const result = await db.query(
    'SELECT user_id, name, email, created_at FROM users WHERE user_id = $1',
    [id]
  );
  return result.rows[0];
}
```

### File Operations

When working with files, Copilot will:

1. Check filesystem MCP server for existing files
2. Suggest imports based on actual file structure
3. Maintain consistent patterns across files

```typescript
// Copilot sees actual file structure via MCP
import { UserService } from './services/UserService';
import { Database } from './database/Database';
```

### API Integration

When working with APIs, Copilot will:

1. Reference OpenAPI specs from API MCP server
2. Suggest correct endpoints and parameters
3. Include proper types and error handling

```typescript
// Copilot knows the API spec via MCP
async function fetchWeather(city: string): Promise<Weather> {
  // Suggestion matches actual API spec
  const response = await fetch(
    `https://api.weather.com/v1/current?city=${city}&apiKey=${API_KEY}`
  );
  return response.json();
}
```

## Testing

### Test File Naming

- Unit tests: `*.test.ts`
- Integration tests: `*.integration.test.ts`
- E2E tests: `*.e2e.test.ts`

### Test Structure

```typescript
describe('MCPClient', () => {
  let client: MCPClient;
  let logger: Logger;
  let cache: NodeCache;

  beforeEach(() => {
    logger = createMockLogger();
    cache = new NodeCache();
    client = new MCPClient(logger, cache);
  });

  afterEach(async () => {
    await client.disconnect();
  });

  it('should connect to MCP servers', async () => {
    await client.initialize();
    const servers = client.getActiveServers();
    expect(servers.length).toBeGreaterThan(0);
  });
});
```

### Mocking MCP Servers

```typescript
const mockServer = {
  name: 'test-server',
  status: 'connected',
  client: {
    request: jest.fn().mockResolvedValue({ resources: [] }),
  },
};
```

## Documentation

### Code Comments

- Use JSDoc for public APIs
- Include examples for complex functions
- Document assumptions and constraints
- Explain "why" not "what"

```typescript
/**
 * Query MCP servers for context.
 *
 * This method queries one or more MCP servers and aggregates the results.
 * Results are cached for performance.
 *
 * @param query - The search query string
 * @param serverNames - Optional list of specific servers to query
 * @param options - Query options (limit, timeout, etc.)
 * @returns Array of results from MCP servers
 *
 * @example
 * const results = await mcpClient.query('user authentication', ['filesystem', 'database']);
 */
async query(query: string, serverNames?: string[], options?: QueryOptions): Promise<any[]>
```

### README Updates

When adding features:

1. Update the main README.md
2. Add examples to the examples/ directory
3. Update the API documentation
4. Add migration notes if breaking changes

## Security

### Never Commit Secrets

- Use environment variables for secrets
- Add `.env` to `.gitignore`
- Use `${env:VAR_NAME}` syntax in configs

### Validate Input

```typescript
// Always validate user input
function validateQuery(query: string): void {
  if (!query || query.trim().length === 0) {
    throw new Error('Query cannot be empty');
  }
  if (query.length > 1000) {
    throw new Error('Query too long');
  }
}
```

### Sanitize Paths

```typescript
import path from 'path';

// Prevent path traversal
function sanitizePath(userPath: string, basePath: string): string {
  const resolved = path.resolve(basePath, userPath);
  if (!resolved.startsWith(basePath)) {
    throw new Error('Invalid path');
  }
  return resolved;
}
```

## Performance

### Caching

- Cache MCP server responses
- Use appropriate TTL values
- Invalidate cache on updates
- Monitor cache hit rates

### Connection Pooling

- Reuse MCP server connections
- Limit concurrent requests
- Implement request queuing
- Handle backpressure

### Monitoring

Log performance metrics:

```typescript
const startTime = Date.now();
const result = await operation();
const duration = Date.now() - startTime;
logger.info('Operation completed', { duration, operation: 'query' });
```

## Debugging

### Enable Debug Logging

```bash
LOG_LEVEL=debug npm start
```

### Check Server Status

```bash
curl http://localhost:3000/health
curl http://localhost:3000/servers
```

### View Logs

```bash
tail -f .mcp-bridge/logs/combined.log
```

### Test MCP Servers Directly

```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "initialize"}' | npx @modelcontextprotocol/server-filesystem /tmp
```

## Common Tasks

### Add a New API Endpoint

1. Add route in `src/index.ts`:

```typescript
this.app.get('/new-endpoint', async (req: Request, res: Response) => {
  try {
    const result = await this.handleNewEndpoint(req.query);
    res.json(result);
  } catch (error) {
    logger.error('Error in new endpoint:', error);
    res.status(500).json({ error: error.message });
  }
});
```

2. Add handler method
3. Add tests
4. Update API documentation

### Add a New MCP Client Method

1. Add method to `MCPClient` class:

```typescript
async newMethod(param: string): Promise<any> {
  const server = this.servers.get('server-name');
  if (!server || server.status !== 'connected') {
    throw new Error('Server not connected');
  }

  const response = await server.client.request({
    method: 'method-name',
    params: { param },
  });

  return response.result;
}
```

2. Add tests
3. Update documentation

### Add Copilot Adapter Features

1. Add method to `CopilotAdapter` class
2. Enhance context building logic
3. Add tests
4. Update examples

## Version Control

### Commit Messages

Follow conventional commits:

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation
- `refactor:` Code refactoring
- `test:` Tests
- `chore:` Maintenance

Example:
```
feat: add database schema caching

- Cache database schemas for 5 minutes
- Add cache invalidation on schema changes
- Improve query performance by 50%
```

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation
- `refactor/description` - Refactoring

## Resources

- [MCP Specification](https://spec.modelcontextprotocol.io/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Winston Logging](https://github.com/winstonjs/winston)
- [Jest Testing](https://jestjs.io/docs/getting-started)
