# Building Custom MCP Servers

This example demonstrates how to create custom MCP servers that integrate with GitHub Copilot.

## Overview

Learn how to:
- Implement an MCP server from scratch
- Register tools and resources
- Handle MCP protocol messages
- Integrate with the Copilot bridge

## Example Server

The example includes a custom MCP server for project management:

### Features

- **Resources**: Project files, issues, documentation
- **Tools**: Create issue, update status, search projects
- **Prompts**: Code review templates, issue templates

### Implementation

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const server = new Server({
  name: 'project-management',
  version: '1.0.0',
});

// Register resources
server.setRequestHandler('resources/list', async () => ({
  resources: [
    {
      uri: 'project://issues',
      name: 'Project Issues',
      mimeType: 'application/json',
      description: 'List of project issues',
    },
  ],
}));

// Register tools
server.setRequestHandler('tools/list', async () => ({
  tools: [
    {
      name: 'create_issue',
      description: 'Create a new project issue',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['title'],
      },
    },
  ],
}));

// Handle tool calls
server.setRequestHandler('tools/call', async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'create_issue') {
    // Create issue logic
    return {
      content: [
        {
          type: 'text',
          text: `Created issue: ${args.title}`,
        },
      ],
    };
  }
});

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);
```

## Files

- `server.ts` - MCP server implementation
- `types.ts` - Type definitions
- `handlers/` - Request handlers
- `resources/` - Resource providers
- `tools/` - Tool implementations
- `config.json` - Server configuration

## Setup

1. Install dependencies:
```bash
npm install
```

2. Build the server:
```bash
npm run build
```

3. Test the server:
```bash
npm test
```

4. Add to VS Code settings:
```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "project-management": {
        "command": "node",
        "args": ["./dist/server.js"]
      }
    }
  }
}
```

## Protocol

### Initialize

Request:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2024-11-05",
    "capabilities": {},
    "clientInfo": {
      "name": "copilot-bridge",
      "version": "1.0.0"
    }
  }
}
```

Response:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2024-11-05",
    "capabilities": {
      "resources": {},
      "tools": {},
      "prompts": {}
    },
    "serverInfo": {
      "name": "project-management",
      "version": "1.0.0"
    }
  }
}
```

### List Resources

Request:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/list",
  "params": {}
}
```

Response:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resources": [...]
  }
}
```

### Call Tool

Request:
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "create_issue",
    "arguments": {
      "title": "Bug in login",
      "priority": "high"
    }
  }
}
```

Response:
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "Created issue #123"
      }
    ]
  }
}
```

## Best Practices

### Error Handling

Always handle errors properly:

```typescript
server.setRequestHandler('tools/call', async (request) => {
  try {
    // Tool logic
    return { content: [...] };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
    };
  }
});
```

### Validation

Validate inputs using JSON Schema:

```typescript
import Ajv from 'ajv';

const ajv = new Ajv();
const validate = ajv.compile(schema);

if (!validate(args)) {
  throw new Error(`Validation failed: ${JSON.stringify(validate.errors)}`);
}
```

### Logging

Use structured logging:

```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'server.log' }),
  ],
});

logger.info('Tool called', { tool: name, args });
```

### Testing

Test your server thoroughly:

```typescript
describe('MCP Server', () => {
  it('should handle tool calls', async () => {
    const response = await server.request({
      method: 'tools/call',
      params: {
        name: 'create_issue',
        arguments: { title: 'Test' },
      },
    });

    expect(response.content).toBeDefined();
  });
});
```

## Integration

Once built, your custom server can be used with Copilot:

```typescript
// Copilot Chat: "Create a high-priority issue for the login bug"
// The bridge routes this to your custom MCP server
// Your server's create_issue tool is called
// Result is returned to Copilot
```

## Resources

- [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- [MCP Specification](https://spec.modelcontextprotocol.io/)
- [JSON-RPC 2.0](https://www.jsonrpc.org/specification)
