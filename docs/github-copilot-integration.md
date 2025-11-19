# GitHub Copilot + MCP Integration Guide

## Overview

This guide explains how to integrate GitHub Copilot with Model Context Protocol (MCP) servers, enabling Copilot to leverage external tools, databases, APIs, and services through the standardized MCP protocol.

## What is MCP?

The Model Context Protocol (MCP) is an open protocol that standardizes how applications provide context to LLMs. MCP servers expose:

- **Resources**: File contents, database records, API responses
- **Tools**: Functions the LLM can invoke (file operations, API calls, etc.)
- **Prompts**: Reusable prompt templates
- **Context**: Rich contextual information for better AI responses

## Architecture

```
┌─────────────────┐
│  GitHub Copilot │
│   (VS Code)     │
└────────┬────────┘
         │
         ├─ MCP Bridge Service ─┐
         │                      │
         ├──────────────────────┼─── MCP Server 1 (filesystem)
         │                      │
         ├──────────────────────┼─── MCP Server 2 (database)
         │                      │
         └──────────────────────┴─── MCP Server 3 (custom API)
```

The MCP Bridge acts as a middleware layer that:
1. Intercepts Copilot requests
2. Routes them to appropriate MCP servers
3. Aggregates responses
4. Returns enriched context to Copilot

## Installation

### Prerequisites

- VS Code with GitHub Copilot extension
- Node.js 18+ and npm
- Git

### Step 1: Install the MCP Bridge

```bash
cd copilot-mcp-bridge
npm install
npm run build
```

### Step 2: Configure VS Code

Copy the provided `.vscode/settings.json` to your workspace or update your existing settings:

```json
{
  "github.copilot.advanced": {
    "mcp.enabled": true,
    "mcp.bridgePort": 3000,
    "mcp.servers": {
      "filesystem": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/workspace"]
      },
      "sqlite": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-sqlite", "--db-path", "./data.db"]
      }
    }
  }
}
```

### Step 3: Start the Bridge

```bash
# As a standalone service
npm start

# Or install as VS Code extension (recommended)
npm run install-extension
```

### Step 4: Verify Connection

1. Open VS Code Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
2. Run: `MCP Bridge: Show Status`
3. You should see connected MCP servers listed

## Configuration

### MCP Server Configuration

Configure MCP servers in `.vscode/settings.json`:

```json
{
  "mcp.servers": {
    "server-name": {
      "command": "node",
      "args": ["path/to/server.js"],
      "env": {
        "API_KEY": "your-key-here"
      },
      "disabled": false
    }
  }
}
```

### Bridge Configuration

Configure the bridge service in `copilot-mcp-bridge/config.json`:

```json
{
  "port": 3000,
  "logLevel": "info",
  "authentication": {
    "enabled": true,
    "method": "oauth"
  },
  "routing": {
    "strategy": "round-robin",
    "timeout": 30000
  },
  "cache": {
    "enabled": true,
    "ttl": 300
  }
}
```

## Usage

### Basic Usage

Once configured, Copilot automatically uses MCP context:

1. **Code Completion**: Copilot considers files, database schemas, and API docs from MCP servers
2. **Chat**: Ask questions about your codebase, databases, or external services
3. **Inline Suggestions**: Get context-aware suggestions based on MCP resources

### Example Workflows

#### 1. Database-Aware Development

```typescript
// Copilot can see your database schema via MCP
// Just start typing and it suggests correct table/column names

async function getUser(id: number) {
  // Copilot suggests: SELECT * FROM users WHERE user_id = ?
  // Based on actual database schema from MCP
}
```

#### 2. API Integration

```typescript
// With API MCP server, Copilot knows your API structure
async function fetchWeather(city: string) {
  // Copilot suggests correct endpoint and parameters
  // Based on OpenAPI spec from MCP server
}
```

#### 3. File System Navigation

Ask Copilot in chat:
```
"Find all TypeScript files that use the UserService class"
"Show me the configuration files in this project"
"What's in the README?"
```

The filesystem MCP server provides this context automatically.

### Advanced Usage

#### Custom Prompts

Use MCP prompt templates with Copilot:

```typescript
// In Copilot Chat, reference MCP prompts:
// @mcp use prompt "review-code" with file="src/index.ts"
```

#### Tool Invocation

Copilot can invoke MCP tools:

```typescript
// Ask in Copilot Chat:
// "Run the linter on this file"
// "Execute database migration"
// "Deploy to staging"

// The bridge routes these to appropriate MCP tool calls
```

#### Multi-Server Queries

```typescript
// Copilot Chat example:
// "Compare the User model in the codebase with the users table in the database"

// This query uses:
// - Filesystem MCP server (to read model files)
// - Database MCP server (to get schema)
// - Bridge aggregates both contexts
```

## Supported MCP Servers

### Official Servers

- **@modelcontextprotocol/server-filesystem**: File system access
- **@modelcontextprotocol/server-sqlite**: SQLite database access
- **@modelcontextprotocol/server-postgres**: PostgreSQL access
- **@modelcontextprotocol/server-github**: GitHub API integration
- **@modelcontextprotocol/server-git**: Git operations
- **@modelcontextprotocol/server-slack**: Slack integration
- **@modelcontextprotocol/server-google-drive**: Google Drive access

### Community Servers

Check the [MCP Server Registry](https://github.com/modelcontextprotocol/servers) for more servers.

### Custom Servers

Create your own MCP server:

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const server = new Server({
  name: 'my-custom-server',
  version: '1.0.0',
});

// Register tools
server.setRequestHandler('tools/list', async () => ({
  tools: [
    {
      name: 'my_tool',
      description: 'Does something useful',
      inputSchema: {
        type: 'object',
        properties: {
          param: { type: 'string' }
        }
      }
    }
  ]
}));

// Register resources
server.setRequestHandler('resources/list', async () => ({
  resources: [
    {
      uri: 'custom://resource/1',
      name: 'My Resource',
      mimeType: 'application/json'
    }
  ]
}));

const transport = new StdioServerTransport();
await server.connect(transport);
```

## Troubleshooting

### Bridge Not Connecting

1. Check bridge service is running: `npm run status`
2. Verify port is not in use: `lsof -i :3000`
3. Check VS Code output panel: "MCP Bridge"
4. Review logs: `tail -f ~/.mcp-bridge/logs/bridge.log`

### MCP Server Not Responding

1. Test server directly:
   ```bash
   echo '{"jsonrpc": "2.0", "id": 1, "method": "initialize"}' | npx @modelcontextprotocol/server-filesystem /tmp
   ```

2. Check server configuration in settings.json
3. Verify environment variables are set
4. Check server logs

### Copilot Not Using MCP Context

1. Ensure `mcp.enabled` is `true` in settings
2. Restart VS Code
3. Check that bridge shows "Connected" status
4. Verify MCP servers are returning data: `MCP Bridge: Test Connection`

### Performance Issues

1. Enable caching in bridge config
2. Reduce number of concurrent MCP servers
3. Increase timeout values
4. Check network latency to remote MCP servers

## Security Considerations

### Authentication

The bridge supports multiple authentication methods:

- **OAuth 2.0**: For production use
- **API Keys**: For development
- **mTLS**: For enterprise deployments

Configure in `config.json`:

```json
{
  "authentication": {
    "enabled": true,
    "method": "oauth",
    "oauth": {
      "clientId": "your-client-id",
      "clientSecret": "env:OAUTH_SECRET",
      "tokenUrl": "https://auth.example.com/token"
    }
  }
}
```

### Access Control

Limit which MCP servers Copilot can access:

```json
{
  "mcp.accessControl": {
    "allowedServers": ["filesystem", "sqlite"],
    "deniedOperations": ["filesystem:delete", "sqlite:drop"],
    "requireApproval": ["database:write", "api:post"]
  }
}
```

### Data Privacy

- MCP servers run locally by default
- No data is sent to external services unless explicitly configured
- Enable audit logging: `"logLevel": "audit"`
- Review access logs regularly: `~/.mcp-bridge/logs/audit.log`

## Performance Optimization

### Caching Strategy

```json
{
  "cache": {
    "enabled": true,
    "strategy": "lru",
    "maxSize": "100MB",
    "ttl": 300,
    "warmupOnStart": true,
    "persistToDisk": false
  }
}
```

### Connection Pooling

```json
{
  "connectionPool": {
    "maxConnections": 10,
    "minConnections": 2,
    "idleTimeout": 30000,
    "acquireTimeout": 5000
  }
}
```

### Request Batching

```json
{
  "batching": {
    "enabled": true,
    "maxBatchSize": 10,
    "maxWaitTime": 100
  }
}
```

## API Reference

### Bridge API Endpoints

#### GET /health
Health check endpoint

**Response:**
```json
{
  "status": "healthy",
  "uptime": 12345,
  "servers": {
    "filesystem": "connected",
    "database": "connected"
  }
}
```

#### GET /servers
List configured MCP servers

**Response:**
```json
{
  "servers": [
    {
      "name": "filesystem",
      "status": "connected",
      "capabilities": ["resources", "tools"]
    }
  ]
}
```

#### POST /query
Execute a query across MCP servers

**Request:**
```json
{
  "query": "Find all TypeScript files",
  "servers": ["filesystem"],
  "options": {
    "timeout": 5000
  }
}
```

**Response:**
```json
{
  "results": [...],
  "executionTime": 245,
  "serversQueried": ["filesystem"]
}
```

## VS Code Extension Commands

- `MCP Bridge: Start` - Start the bridge service
- `MCP Bridge: Stop` - Stop the bridge service
- `MCP Bridge: Restart` - Restart the bridge service
- `MCP Bridge: Show Status` - Display connection status
- `MCP Bridge: Test Connection` - Test MCP server connections
- `MCP Bridge: Show Logs` - Open log viewer
- `MCP Bridge: Configure Servers` - Open server configuration UI
- `MCP Bridge: Clear Cache` - Clear the request cache

## Examples

See the [examples](../examples/) directory for complete working examples:

- `examples/database-development/` - Database-aware development workflow
- `examples/api-integration/` - API development with MCP
- `examples/monorepo/` - Multi-project monorepo setup
- `examples/custom-server/` - Building custom MCP servers

## Best Practices

### 1. Start Small
Begin with one or two MCP servers (e.g., filesystem + database) before adding more.

### 2. Use Specific Prompts
Be explicit in your Copilot prompts about what context you need:
- ❌ "Create a user function"
- ✅ "Create a user function using the users table from the database"

### 3. Monitor Performance
Enable metrics and monitor bridge performance:
```json
{
  "metrics": {
    "enabled": true,
    "prometheus": {
      "port": 9090
    }
  }
}
```

### 4. Version Control Your Config
Commit `.vscode/settings.json` (without secrets) to share MCP setup with your team.

### 5. Use Environment Variables
Never hardcode secrets:
```json
{
  "env": {
    "API_KEY": "env:MY_API_KEY",
    "DB_PASSWORD": "env:DB_PASSWORD"
  }
}
```

### 6. Regular Updates
Keep MCP servers and the bridge updated:
```bash
npm update -g @modelcontextprotocol/server-*
cd copilot-mcp-bridge && npm update
```

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines.

### Reporting Issues

When reporting issues, include:
- Bridge version: `npm list @modelcontextprotocol/bridge`
- VS Code version
- Copilot extension version
- Relevant logs from `~/.mcp-bridge/logs/`
- Configuration (sanitized)

## Resources

- [MCP Specification](https://spec.modelcontextprotocol.io/)
- [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- [GitHub Copilot Documentation](https://docs.github.com/copilot)
- [VS Code Extension API](https://code.visualstudio.com/api)
- [Community Discord](https://discord.gg/mcp)

## License

MIT License - see [LICENSE](../LICENSE) for details.

## Changelog

### v1.0.0 (2025-01-19)
- Initial release
- Support for filesystem, database, and API MCP servers
- VS Code extension
- Authentication and access control
- Caching and performance optimization
- Comprehensive logging and debugging

### Roadmap

- [ ] Support for streaming responses
- [ ] Built-in MCP server marketplace
- [ ] Visual server configuration UI
- [ ] Multi-user support for team settings
- [ ] Integration with GitHub Copilot Enterprise
- [ ] Support for custom authentication providers
- [ ] Performance analytics dashboard
- [ ] Auto-discovery of MCP servers in workspace
