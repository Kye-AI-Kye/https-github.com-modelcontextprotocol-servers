# Custom MCP Server Development Guide

Learn how to build your own Model Context Protocol servers from scratch.

## Table of Contents

- [Introduction](#introduction)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Server Architecture](#server-architecture)
- [SDK Reference](#sdk-reference)
- [Implementing Features](#implementing-features)
- [Testing](#testing)
- [Deployment](#deployment)
- [Advanced Topics](#advanced-topics)

## Introduction

Building a custom MCP server allows you to:
- Integrate proprietary systems with AI
- Create domain-specific tools and resources
- Extend AI capabilities to your unique workflows
- Share integrations with the community

### What You'll Build

This guide walks you through creating a complete MCP server, from basic setup to advanced features like:
- Custom tools (actions AI can perform)
- Resources (data AI can access)
- Prompts (templates for AI interactions)
- Sampling (AI-generated content)

## Prerequisites

### Required Knowledge

- Proficiency in TypeScript/JavaScript or Python
- Understanding of async/await programming
- Basic familiarity with MCP concepts
- Command-line experience

### Required Software

**For TypeScript:**
- Node.js 18+
- npm or yarn
- TypeScript 5+

**For Python:**
- Python 3.10+
- pip
- Virtual environment tools

## Quick Start

### TypeScript Server

**Step 1: Initialize Project**

```bash
# Create project directory
mkdir my-mcp-server
cd my-mcp-server

# Initialize npm project
npm init -y

# Install MCP SDK
npm install @modelcontextprotocol/sdk

# Install TypeScript dependencies
npm install -D typescript @types/node

# Initialize TypeScript
npx tsc --init
```

**Step 2: Create Server File**

Create `src/index.ts`:

```typescript
#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// Create server instance
const server = new Server(
  {
    name: 'my-custom-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'hello',
        description: 'Say hello to someone',
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Name to greet',
            },
          },
          required: ['name'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === 'hello') {
    const name = request.params.arguments?.name;
    return {
      content: [
        {
          type: 'text',
          text: `Hello, ${name}!`,
        },
      ],
    };
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('My Custom MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
```

**Step 3: Configure TypeScript**

Update `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

**Step 4: Update package.json**

```json
{
  "name": "my-mcp-server",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "my-mcp-server": "./dist/index.js"
  },
  "scripts": {
    "build": "tsc",
    "watch": "tsc --watch",
    "prepare": "npm run build"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^0.5.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0"
  }
}
```

**Step 5: Build and Test**

```bash
# Build
npm run build

# Test locally
node dist/index.js

# Install globally for testing
npm link

# Test with MCP inspector
npx @modelcontextprotocol/inspector my-mcp-server
```

### Python Server

**Step 1: Initialize Project**

```bash
# Create project directory
mkdir my-mcp-server
cd my-mcp-server

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install MCP SDK
pip install mcp
```

**Step 2: Create Server File**

Create `server.py`:

```python
#!/usr/bin/env python3

import asyncio
from mcp.server import Server, NotificationOptions
from mcp.server.models import InitializationOptions
import mcp.server.stdio
import mcp.types as types

# Create server instance
server = Server("my-custom-server")

@server.list_tools()
async def handle_list_tools() -> list[types.Tool]:
    """List available tools."""
    return [
        types.Tool(
            name="hello",
            description="Say hello to someone",
            inputSchema={
                "type": "object",
                "properties": {
                    "name": {
                        "type": "string",
                        "description": "Name to greet"
                    }
                },
                "required": ["name"]
            }
        )
    ]

@server.call_tool()
async def handle_call_tool(
    name: str, arguments: dict | None
) -> list[types.TextContent]:
    """Handle tool calls."""
    if name == "hello":
        person_name = arguments.get("name", "World")
        return [
            types.TextContent(
                type="text",
                text=f"Hello, {person_name}!"
            )
        ]
    else:
        raise ValueError(f"Unknown tool: {name}")

async def main():
    """Run the server."""
    async with mcp.server.stdio.stdio_server() as (read_stream, write_stream):
        await server.run(
            read_stream,
            write_stream,
            InitializationOptions(
                server_name="my-custom-server",
                server_version="1.0.0",
                capabilities=server.get_capabilities(
                    notification_options=NotificationOptions(),
                    experimental_capabilities={}
                )
            )
        )

if __name__ == "__main__":
    asyncio.run(main())
```

**Step 3: Make Executable**

```bash
chmod +x server.py
```

**Step 4: Test**

```bash
# Run directly
python server.py

# Test with MCP inspector
npx @modelcontextprotocol/inspector python server.py
```

## Server Architecture

### Component Overview

```
┌─────────────────────────────────────┐
│          MCP Server                 │
│                                     │
│  ┌──────────────────────────────┐  │
│  │     Request Handlers         │  │
│  │  - List Tools                │  │
│  │  - Call Tool                 │  │
│  │  - List Resources            │  │
│  │  - Read Resource             │  │
│  │  - List Prompts              │  │
│  │  - Get Prompt                │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │      Business Logic          │  │
│  │  - Data access               │  │
│  │  - API calls                 │  │
│  │  - Computations              │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │       Transport              │  │
│  │  - Stdio (standard)          │  │
│  │  - HTTP/SSE (optional)       │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
```

### Request/Response Flow

1. Client sends request over transport
2. Server routes to appropriate handler
3. Handler executes business logic
4. Response sent back to client
5. Client uses response data

## SDK Reference

### TypeScript SDK

**Key Imports:**

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
```

**Server Initialization:**

```typescript
const server = new Server(
  {
    name: 'server-name',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},        // Enable tools
      resources: {},    // Enable resources
      prompts: {},      // Enable prompts
    },
  }
);
```

### Python SDK

**Key Imports:**

```python
from mcp.server import Server, NotificationOptions
from mcp.server.models import InitializationOptions
import mcp.server.stdio
import mcp.types as types
```

**Server Initialization:**

```python
server = Server("server-name")
```

## Implementing Features

### Tools (Actions)

Tools are operations the AI can perform through your server.

**TypeScript Example:**

```typescript
// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'calculate',
        description: 'Perform a calculation',
        inputSchema: {
          type: 'object',
          properties: {
            operation: {
              type: 'string',
              enum: ['add', 'subtract', 'multiply', 'divide'],
              description: 'Operation to perform',
            },
            a: {
              type: 'number',
              description: 'First number',
            },
            b: {
              type: 'number',
              description: 'Second number',
            },
          },
          required: ['operation', 'a', 'b'],
        },
      },
    ],
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === 'calculate') {
    const { operation, a, b } = request.params.arguments as {
      operation: string;
      a: number;
      b: number;
    };

    let result: number;
    switch (operation) {
      case 'add':
        result = a + b;
        break;
      case 'subtract':
        result = a - b;
        break;
      case 'multiply':
        result = a * b;
        break;
      case 'divide':
        result = a / b;
        break;
      default:
        throw new Error(`Unknown operation: ${operation}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: `Result: ${result}`,
        },
      ],
    };
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});
```

**Python Example:**

```python
@server.list_tools()
async def handle_list_tools() -> list[types.Tool]:
    return [
        types.Tool(
            name="calculate",
            description="Perform a calculation",
            inputSchema={
                "type": "object",
                "properties": {
                    "operation": {
                        "type": "string",
                        "enum": ["add", "subtract", "multiply", "divide"],
                        "description": "Operation to perform"
                    },
                    "a": {"type": "number", "description": "First number"},
                    "b": {"type": "number", "description": "Second number"}
                },
                "required": ["operation", "a", "b"]
            }
        )
    ]

@server.call_tool()
async def handle_call_tool(
    name: str, arguments: dict | None
) -> list[types.TextContent]:
    if name == "calculate":
        operation = arguments["operation"]
        a = arguments["a"]
        b = arguments["b"]

        if operation == "add":
            result = a + b
        elif operation == "subtract":
            result = a - b
        elif operation == "multiply":
            result = a * b
        elif operation == "divide":
            result = a / b
        else:
            raise ValueError(f"Unknown operation: {operation}")

        return [types.TextContent(type="text", text=f"Result: {result}")]

    raise ValueError(f"Unknown tool: {name}")
```

### Resources (Data Access)

Resources expose data to the AI.

**TypeScript Example:**

```typescript
// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'file:///config.json',
        name: 'Configuration',
        description: 'Application configuration',
        mimeType: 'application/json',
      },
    ],
  };
});

// Read resource content
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;

  if (uri === 'file:///config.json') {
    const config = {
      version: '1.0.0',
      settings: {
        enabled: true,
      },
    };

    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(config, null, 2),
        },
      ],
    };
  }

  throw new Error(`Unknown resource: ${uri}`);
});
```

**Python Example:**

```python
@server.list_resources()
async def handle_list_resources() -> list[types.Resource]:
    return [
        types.Resource(
            uri="file:///config.json",
            name="Configuration",
            description="Application configuration",
            mimeType="application/json"
        )
    ]

@server.read_resource()
async def handle_read_resource(uri: str) -> str:
    if uri == "file:///config.json":
        config = {
            "version": "1.0.0",
            "settings": {"enabled": True}
        }
        return json.dumps(config, indent=2)

    raise ValueError(f"Unknown resource: {uri}")
```

### Prompts (Templates)

Prompts provide pre-defined templates for AI interactions.

**TypeScript Example:**

```typescript
server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [
      {
        name: 'code-review',
        description: 'Review code for issues',
        arguments: [
          {
            name: 'language',
            description: 'Programming language',
            required: true,
          },
        ],
      },
    ],
  };
});

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  if (request.params.name === 'code-review') {
    const language = request.params.arguments?.language;

    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Review this ${language} code for:
- Security issues
- Performance problems
- Best practice violations
- Code style issues

Provide specific suggestions for improvement.`,
          },
        },
      ],
    };
  }

  throw new Error(`Unknown prompt: ${request.params.name}`);
});
```

## Testing

### Unit Testing

**TypeScript (using Jest):**

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

describe('Calculator Tool', () => {
  let server: Server;

  beforeEach(() => {
    server = createServer(); // Your server factory
  });

  test('adds two numbers', async () => {
    const result = await server.request(
      {
        method: 'tools/call',
        params: {
          name: 'calculate',
          arguments: {
            operation: 'add',
            a: 5,
            b: 3,
          },
        },
      },
      CallToolRequestSchema
    );

    expect(result.content[0].text).toBe('Result: 8');
  });
});
```

### Integration Testing

```bash
# Use MCP inspector for manual testing
npx @modelcontextprotocol/inspector my-mcp-server

# Automated testing with client
npm install -D @modelcontextprotocol/sdk
```

### Testing with Claude Desktop

Add to config and test:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["/absolute/path/to/dist/index.js"]
    }
  }
}
```

## Deployment

### Publishing to npm

```bash
# Build
npm run build

# Update version
npm version patch

# Publish
npm publish
```

### Package.json for Publishing

```json
{
  "name": "@yourorg/mcp-server-name",
  "version": "1.0.0",
  "description": "MCP server for...",
  "type": "module",
  "bin": {
    "mcp-server-name": "./dist/index.js"
  },
  "files": [
    "dist"
  ],
  "scripts": {
    "build": "tsc && chmod +x dist/index.js",
    "prepublishOnly": "npm run build"
  },
  "keywords": ["mcp", "mcp-server"],
  "license": "MIT"
}
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY dist ./dist

CMD ["node", "dist/index.js"]
```

## Advanced Topics

### Error Handling

```typescript
try {
  // Your logic
} catch (error) {
  return {
    content: [
      {
        type: 'text',
        text: `Error: ${error.message}`,
        isError: true,
      },
    ],
  };
}
```

### Logging

```typescript
// Use stderr for logs (stdout is for protocol)
console.error('Server started');
console.error('Processing request:', request);
```

### State Management

```typescript
class ServerState {
  private cache: Map<string, any> = new Map();

  set(key: string, value: any): void {
    this.cache.set(key, value);
  }

  get(key: string): any {
    return this.cache.get(key);
  }
}

const state = new ServerState();
```

### Authentication

```typescript
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error('API_KEY environment variable required');
}

// Use in requests
const response = await fetch(url, {
  headers: {
    'Authorization': `Bearer ${API_KEY}`,
  },
});
```

## Best Practices

1. **Use clear, descriptive names** for tools and resources
2. **Provide detailed descriptions** in schemas
3. **Validate inputs** before processing
4. **Handle errors gracefully**
5. **Log to stderr, not stdout**
6. **Use environment variables** for configuration
7. **Follow security best practices**
8. **Write comprehensive tests**
9. **Document your server** thoroughly
10. **Version your server** semantically

## Next Steps

- [API Reference](api-reference.md) - Protocol details
- [Best Practices](best-practices.md) - Patterns and recommendations
- [Examples](examples/) - More complex examples
- [Security Guide](security.md) - Secure your server

## Resources

- [TypeScript SDK Documentation](https://github.com/modelcontextprotocol/typescript-sdk)
- [Python SDK Documentation](https://github.com/modelcontextprotocol/python-sdk)
- [MCP Specification](https://spec.modelcontextprotocol.io)
- [Example Servers](https://github.com/modelcontextprotocol/servers)
