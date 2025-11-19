# MCP Bridge for GitHub Copilot

A bridge service that connects GitHub Copilot to Model Context Protocol (MCP) servers, enabling Copilot to access external context from files, databases, APIs, and more.

## Features

- **Seamless Integration**: Works with GitHub Copilot in VS Code
- **Multiple MCP Servers**: Connect to filesystem, database, API, and custom MCP servers
- **Intelligent Context**: Automatically enhances Copilot prompts with relevant context
- **Caching**: Built-in caching for faster responses
- **WebSocket Support**: Real-time updates and streaming
- **Extensible**: Easy to add new MCP servers
- **Secure**: Built-in authentication and access control

## Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/modelcontextprotocol/servers
cd copilot-mcp-bridge

# Install dependencies
npm install

# Build the bridge
npm run build
```

### Configuration

1. Copy the example VS Code settings to your workspace:

```bash
cp ../.vscode/settings.json .vscode/settings.json
```

2. Edit `.vscode/settings.json` to configure your MCP servers:

```json
{
  "github.copilot.advanced": {
    "mcp.enabled": true,
    "mcp.servers": {
      "filesystem": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
      }
    }
  }
}
```

3. Create a `.env` file for secrets:

```bash
cp .env.example .env
# Edit .env with your API keys and credentials
```

### Running

```bash
# Development mode with hot reload
npm run dev

# Production mode
npm run build
npm start

# As VS Code extension
npm run install-extension
```

## Usage

### As a Standalone Service

Start the bridge service:

```bash
npm start
```

The service will:
1. Read configuration from `.vscode/settings.json` or `mcp-config.json`
2. Connect to all configured MCP servers
3. Start HTTP API on port 3000
4. Start WebSocket server on the same port

### As a VS Code Extension

Install the extension:

```bash
npm run install-extension
```

The extension will:
1. Start automatically when VS Code opens
2. Show connection status in the status bar
3. Provide commands in the command palette
4. Enhance Copilot with MCP context automatically

### API Endpoints

#### GET /health

Health check endpoint.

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

List all configured MCP servers.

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

Query MCP servers for context.

**Request:**
```json
{
  "query": "user authentication",
  "servers": ["filesystem", "database"],
  "options": {
    "limit": 10,
    "timeout": 5000
  }
}
```

**Response:**
```json
{
  "results": [...],
  "executionTime": 245,
  "serversQueried": ["filesystem", "database"]
}
```

#### GET /resources/:server

Get resources from a specific MCP server.

**Response:**
```json
{
  "server": "filesystem",
  "resources": [
    {
      "uri": "file:///path/to/file.ts",
      "name": "file.ts",
      "mimeType": "text/typescript"
    }
  ]
}
```

#### GET /tools/:server

List tools available from an MCP server.

**Response:**
```json
{
  "server": "git",
  "tools": [
    {
      "name": "git_status",
      "description": "Get git repository status",
      "inputSchema": {...}
    }
  ]
}
```

#### POST /tools/:server/:tool

Execute a tool on an MCP server.

**Request:**
```json
{
  "arguments": {
    "path": "/path/to/repo"
  }
}
```

**Response:**
```json
{
  "server": "git",
  "tool": "git_status",
  "result": {...}
}
```

## Configuration

### Environment Variables

Create a `.env` file:

```bash
# Server Configuration
BRIDGE_PORT=3000
BRIDGE_HOST=localhost
LOG_LEVEL=info

# Cache Configuration
CACHE_ENABLED=true
CACHE_TTL=300

# Performance
MAX_CONCURRENT_REQUESTS=5
TIMEOUT=30000

# Security
AUTH_ENABLED=false
AUTH_METHOD=apikey
API_KEY=your-secret-key

# CORS
CORS_ORIGINS=*
```

### MCP Server Configuration

Configure MCP servers in `.vscode/settings.json`:

```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "server-name": {
        "command": "node",
        "args": ["path/to/server.js"],
        "env": {
          "API_KEY": "${env:MY_API_KEY}"
        },
        "enabled": true
      }
    }
  }
}
```

### Access Control

Configure access control in `.vscode/settings.json`:

```json
{
  "github.copilot.advanced": {
    "mcp.accessControl": {
      "enabled": true,
      "allowedServers": ["filesystem", "git"],
      "deniedOperations": [
        "filesystem:delete",
        "database:drop"
      ],
      "requireApproval": [
        "database:write",
        "api:post"
      ]
    }
  }
}
```

## Development

### Project Structure

```
copilot-mcp-bridge/
├── src/
│   ├── index.ts              # Main entry point
│   ├── copilot-adapter.ts    # Copilot integration
│   └── mcp-client.ts         # MCP client implementation
├── dist/                     # Compiled output
├── package.json
├── tsconfig.json
└── README.md
```

### Building

```bash
# Build once
npm run build

# Watch mode
npm run watch

# Clean build
npm run clean && npm run build
```

### Testing

```bash
# Run tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Linting

```bash
# Lint code
npm run lint

# Fix issues
npm run lint:fix

# Format code
npm run format
```

## VS Code Commands

When installed as a VS Code extension:

- **MCP Bridge: Start** - Start the bridge service
- **MCP Bridge: Stop** - Stop the bridge service
- **MCP Bridge: Restart** - Restart the bridge service
- **MCP Bridge: Show Status** - Display connection status
- **MCP Bridge: Test Connection** - Test MCP server connections
- **MCP Bridge: Show Logs** - Open log viewer
- **MCP Bridge: Configure Servers** - Open server configuration
- **MCP Bridge: Clear Cache** - Clear the request cache

## WebSocket API

Connect to `ws://localhost:3000`:

### Subscribe to Server Events

```json
{
  "type": "subscribe",
  "server": "filesystem"
}
```

### Query Servers

```json
{
  "type": "query",
  "query": "user model",
  "servers": ["filesystem", "database"]
}
```

### Event Messages

```json
{
  "type": "event",
  "data": {
    "server": "filesystem",
    "event": "file_changed",
    "file": "/path/to/file.ts"
  }
}
```

## Troubleshooting

### Bridge Won't Start

1. Check if port 3000 is available:
   ```bash
   lsof -i :3000
   ```

2. Check logs:
   ```bash
   tail -f .mcp-bridge/logs/combined.log
   ```

3. Verify Node.js version:
   ```bash
   node --version  # Should be 18+
   ```

### MCP Server Not Connecting

1. Test the server directly:
   ```bash
   echo '{"jsonrpc": "2.0", "id": 1, "method": "initialize"}' | npx @modelcontextprotocol/server-filesystem /tmp
   ```

2. Check server configuration in settings.json

3. Verify environment variables are set

4. Check server logs in `.mcp-bridge/logs/`

### Copilot Not Using Context

1. Ensure bridge is running: `GET http://localhost:3000/health`

2. Verify MCP servers are connected: `GET http://localhost:3000/servers`

3. Test query endpoint: `POST http://localhost:3000/query`

4. Restart VS Code

## Examples

### Query Database Schema

```typescript
// Copilot will automatically know your database schema
async function createUser(name: string, email: string) {
  // Copilot suggests: INSERT INTO users (name, email, created_at) VALUES (?, ?, NOW())
  // Because it can see the users table schema via MCP
}
```

### Use File Context

```typescript
// Copilot Chat:
// "Create a test for the UserService class"
//
// Copilot will:
// 1. Find UserService via filesystem MCP server
// 2. Read the class methods
// 3. Generate appropriate tests
```

### Execute Git Operations

```typescript
// Copilot Chat:
// "@mcp git status"
//
// The bridge will:
// 1. Parse the command
// 2. Call git MCP server
// 3. Return status to Copilot
```

## Performance

### Caching

The bridge caches MCP responses for better performance:

- Default TTL: 300 seconds (5 minutes)
- Configurable cache size
- LRU eviction policy
- Per-server cache keys

### Connection Pooling

- Maximum concurrent requests: 5 (configurable)
- Request queuing with p-queue
- Automatic retry on transient failures

### Optimization Tips

1. Enable caching in production
2. Set appropriate timeout values
3. Limit number of concurrent MCP servers
4. Use specific server queries instead of broadcasting
5. Monitor performance with `/health` endpoint

## Security

### Authentication

The bridge supports multiple authentication methods:

- **API Keys**: Simple token-based auth
- **OAuth 2.0**: For production deployments
- **mTLS**: For enterprise environments

### Environment Variables

Never commit secrets to git. Use environment variables:

```bash
POSTGRES_PASSWORD=${env:POSTGRES_PASSWORD}
GITHUB_TOKEN=${env:GITHUB_TOKEN}
```

### Access Control

Configure fine-grained access control:

```json
{
  "mcp.accessControl": {
    "deniedOperations": ["filesystem:delete"],
    "requireApproval": ["database:write"]
  }
}
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see [LICENSE](../LICENSE) for details.

## Support

- [Documentation](../docs/github-copilot-integration.md)
- [GitHub Issues](https://github.com/modelcontextprotocol/servers/issues)
- [Discord Community](https://discord.gg/mcp)

## Changelog

### v1.0.0 (2025-01-19)
- Initial release
- Support for filesystem, database, and API MCP servers
- VS Code extension
- HTTP and WebSocket APIs
- Caching and performance optimization
- Authentication and access control

## Roadmap

- [ ] Streaming responses
- [ ] Built-in MCP server marketplace
- [ ] Visual configuration UI
- [ ] Multi-user support
- [ ] GitHub Copilot Enterprise integration
- [ ] Performance analytics dashboard
- [ ] Auto-discovery of MCP servers
