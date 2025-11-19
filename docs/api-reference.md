# MCP API Reference

Complete reference for the Model Context Protocol specification.

## Table of Contents

- [Protocol Overview](#protocol-overview)
- [Core Concepts](#core-concepts)
- [Message Types](#message-types)
- [Server Capabilities](#server-capabilities)
- [Tools](#tools)
- [Resources](#resources)
- [Prompts](#prompts)
- [Sampling](#sampling)
- [Error Handling](#error-handling)
- [Transport](#transport)

## Protocol Overview

### Version

Current MCP Protocol Version: **1.0**

### Communication Pattern

MCP uses a JSON-RPC 2.0 based protocol with bidirectional communication:

```
Client ←→ Server
  │       │
  │  ┌────▼────┐
  │  │ Request │
  │  └────┬────┘
  │       │
  │  ┌────▼────────┐
  │  │  Processing │
  │  └────┬────────┘
  │       │
  │  ┌────▼────┐
  └─►│Response │
     └─────────┘
```

### Message Format

All messages follow JSON-RPC 2.0:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list",
  "params": {}
}
```

## Core Concepts

### Server

An MCP server exposes:
- **Tools**: Actions that can be performed
- **Resources**: Data that can be accessed
- **Prompts**: Templates for AI interactions
- **Sampling**: AI-generated content

### Client

An MCP client:
- Connects to servers
- Discovers capabilities
- Sends requests
- Handles responses

### Transport

Communication layer between client and server:
- **stdio**: Standard input/output (most common)
- **HTTP**: RESTful HTTP with Server-Sent Events
- **WebSocket**: Bidirectional websocket connection

## Message Types

### Initialization

**Client → Server: Initialize**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "1.0",
    "capabilities": {
      "roots": {
        "listChanged": true
      },
      "sampling": {}
    },
    "clientInfo": {
      "name": "example-client",
      "version": "1.0.0"
    }
  }
}
```

**Server → Client: Initialize Response**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "1.0",
    "capabilities": {
      "tools": {},
      "resources": {
        "subscribe": true
      },
      "prompts": {}
    },
    "serverInfo": {
      "name": "example-server",
      "version": "1.0.0"
    }
  }
}
```

### Notification

**Client → Server: Initialized Notification**

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/initialized"
}
```

## Server Capabilities

Servers declare capabilities during initialization:

```typescript
interface ServerCapabilities {
  tools?: ToolsCapability;
  resources?: ResourcesCapability;
  prompts?: PromptsCapability;
  logging?: LoggingCapability;
  sampling?: SamplingCapability;
}
```

### Tools Capability

```json
{
  "capabilities": {
    "tools": {}
  }
}
```

### Resources Capability

```json
{
  "capabilities": {
    "resources": {
      "subscribe": true,
      "listChanged": true
    }
  }
}
```

### Prompts Capability

```json
{
  "capabilities": {
    "prompts": {
      "listChanged": true
    }
  }
}
```

## Tools

### List Tools

**Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list"
}
```

**Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "get_weather",
        "description": "Get current weather for a location",
        "inputSchema": {
          "type": "object",
          "properties": {
            "location": {
              "type": "string",
              "description": "City name or coordinates"
            },
            "units": {
              "type": "string",
              "enum": ["celsius", "fahrenheit"],
              "default": "celsius"
            }
          },
          "required": ["location"]
        }
      }
    ]
  }
}
```

### Call Tool

**Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "get_weather",
    "arguments": {
      "location": "San Francisco",
      "units": "celsius"
    }
  }
}
```

**Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "The current temperature in San Francisco is 18°C with partly cloudy skies."
      }
    ],
    "isError": false
  }
}
```

### Tool Schema

```typescript
interface Tool {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, JSONSchema>;
    required?: string[];
  };
}
```

## Resources

### List Resources

**Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "resources/list"
}
```

**Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "result": {
    "resources": [
      {
        "uri": "file:///project/README.md",
        "name": "README",
        "description": "Project documentation",
        "mimeType": "text/markdown"
      }
    ]
  }
}
```

### Read Resource

**Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "resources/read",
  "params": {
    "uri": "file:///project/README.md"
  }
}
```

**Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "result": {
    "contents": [
      {
        "uri": "file:///project/README.md",
        "mimeType": "text/markdown",
        "text": "# My Project\n\nThis is a sample project..."
      }
    ]
  }
}
```

### Resource Schema

```typescript
interface Resource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

interface ResourceContents {
  uri: string;
  mimeType?: string;
  text?: string;
  blob?: string; // Base64 encoded
}
```

### Resource Templates

Resources can be templates with URI parameters:

```json
{
  "uri": "file:///{path}",
  "name": "File contents",
  "description": "Read any file by path",
  "mimeType": "text/plain"
}
```

**Usage:**

```json
{
  "method": "resources/read",
  "params": {
    "uri": "file:///home/user/document.txt"
  }
}
```

## Prompts

### List Prompts

**Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "method": "prompts/list"
}
```

**Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "result": {
    "prompts": [
      {
        "name": "code_review",
        "description": "Review code for issues and improvements",
        "arguments": [
          {
            "name": "language",
            "description": "Programming language",
            "required": true
          },
          {
            "name": "focus",
            "description": "Specific area to focus on",
            "required": false
          }
        ]
      }
    ]
  }
}
```

### Get Prompt

**Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "method": "prompts/get",
  "params": {
    "name": "code_review",
    "arguments": {
      "language": "TypeScript",
      "focus": "security"
    }
  }
}
```

**Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "result": {
    "description": "Code review focused on security",
    "messages": [
      {
        "role": "user",
        "content": {
          "type": "text",
          "text": "Review this TypeScript code with focus on security:\n- Check for SQL injection\n- Verify input validation\n- Look for XSS vulnerabilities..."
        }
      }
    ]
  }
}
```

### Prompt Schema

```typescript
interface Prompt {
  name: string;
  description?: string;
  arguments?: PromptArgument[];
}

interface PromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

interface PromptMessage {
  role: "user" | "assistant";
  content: TextContent | ImageContent;
}
```

## Sampling

Allows servers to request LLM completions from clients.

### Create Message

**Server → Client Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "method": "sampling/createMessage",
  "params": {
    "messages": [
      {
        "role": "user",
        "content": {
          "type": "text",
          "text": "What is the capital of France?"
        }
      }
    ],
    "maxTokens": 100,
    "temperature": 0.7,
    "stopSequences": ["\n"],
    "metadata": {
      "purpose": "knowledge_query"
    }
  }
}
```

**Client → Server Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "result": {
    "role": "assistant",
    "content": {
      "type": "text",
      "text": "The capital of France is Paris."
    },
    "model": "claude-3-5-sonnet-20241022",
    "stopReason": "end_turn"
  }
}
```

## Error Handling

### Error Response

```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "error": {
    "code": -32602,
    "message": "Invalid params",
    "data": {
      "details": "Missing required parameter: location"
    }
  }
}
```

### Standard Error Codes

```typescript
enum ErrorCode {
  // JSON-RPC standard errors
  ParseError = -32700,
  InvalidRequest = -32600,
  MethodNotFound = -32601,
  InvalidParams = -32602,
  InternalError = -32603,

  // MCP-specific errors
  ToolNotFound = -32001,
  ResourceNotFound = -32002,
  PromptNotFound = -32003,
  Unauthorized = -32004,
  Forbidden = -32005,
}
```

### Error Schema

```typescript
interface MCPError {
  code: number;
  message: string;
  data?: {
    details?: string;
    [key: string]: any;
  };
}
```

## Transport

### Stdio Transport

Standard input/output transport:

**Server Implementation:**

```typescript
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const transport = new StdioServerTransport();
await server.connect(transport);
```

**Client Implementation:**

```typescript
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const transport = new StdioClientTransport({
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-name']
});
await client.connect(transport);
```

### HTTP + SSE Transport

HTTP with Server-Sent Events:

**Endpoints:**
- POST `/message` - Send messages
- GET `/sse` - Receive server messages

**Client sends:**
```http
POST /message HTTP/1.1
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list"
}
```

**Server streams:**
```http
GET /sse HTTP/1.1

event: message
data: {"jsonrpc":"2.0","id":1,"result":{"tools":[]}}
```

## Content Types

### Text Content

```typescript
interface TextContent {
  type: "text";
  text: string;
}
```

### Image Content

```typescript
interface ImageContent {
  type: "image";
  data: string; // Base64 encoded
  mimeType: string; // e.g., "image/png"
}
```

### Resource Content

```typescript
interface ResourceContent {
  type: "resource";
  resource: {
    uri: string;
    text?: string;
    blob?: string;
  };
}
```

## Pagination

For large result sets:

**Request with pagination:**

```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "method": "resources/list",
  "params": {
    "cursor": "eyJvZmZzZXQiOjEwMH0="
  }
}
```

**Response with pagination:**

```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "result": {
    "resources": [ /* ... */ ],
    "nextCursor": "eyJvZmZzZXQiOjIwMH0="
  }
}
```

## Progress Notifications

For long-running operations:

**Server → Client:**

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/progress",
  "params": {
    "progressToken": "abc123",
    "progress": 50,
    "total": 100
  }
}
```

## Logging

**Server → Client Log Message:**

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/message",
  "params": {
    "level": "info",
    "logger": "server",
    "data": {
      "message": "Processing request..."
    }
  }
}
```

**Log Levels:**
- `debug`
- `info`
- `warning`
- `error`

## Roots (Client Capabilities)

Clients can expose filesystem roots:

**Client → Server:**

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/roots/list_changed"
}
```

**Server → Client Request:**

```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "method": "roots/list"
}
```

**Client → Server Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "result": {
    "roots": [
      {
        "uri": "file:///workspace",
        "name": "Project Workspace"
      }
    ]
  }
}
```

## Request Cancellation

**Client → Server:**

```json
{
  "jsonrpc": "2.0",
  "method": "$/cancelRequest",
  "params": {
    "id": 5
  }
}
```

## Complete TypeScript Type Definitions

```typescript
// Request/Response base
interface JSONRPCRequest {
  jsonrpc: "2.0";
  id: number | string;
  method: string;
  params?: any;
}

interface JSONRPCResponse {
  jsonrpc: "2.0";
  id: number | string;
  result?: any;
  error?: JSONRPCError;
}

interface JSONRPCNotification {
  jsonrpc: "2.0";
  method: string;
  params?: any;
}

// Tools
interface ListToolsRequest extends JSONRPCRequest {
  method: "tools/list";
}

interface CallToolRequest extends JSONRPCRequest {
  method: "tools/call";
  params: {
    name: string;
    arguments?: Record<string, any>;
  };
}

// Resources
interface ListResourcesRequest extends JSONRPCRequest {
  method: "resources/list";
  params?: {
    cursor?: string;
  };
}

interface ReadResourceRequest extends JSONRPCRequest {
  method: "resources/read";
  params: {
    uri: string;
  };
}

// Prompts
interface ListPromptsRequest extends JSONRPCRequest {
  method: "prompts/list";
}

interface GetPromptRequest extends JSONRPCRequest {
  method: "prompts/get";
  params: {
    name: string;
    arguments?: Record<string, string>;
  };
}
```

## Version Negotiation

Client and server negotiate protocol version during initialization:

```json
{
  "method": "initialize",
  "params": {
    "protocolVersion": "1.0",
    // ...
  }
}
```

If incompatible:

```json
{
  "error": {
    "code": -32600,
    "message": "Unsupported protocol version",
    "data": {
      "supportedVersions": ["1.0"]
    }
  }
}
```

## Best Practices

1. **Always validate inputs** using inputSchema
2. **Use descriptive names** for tools, resources, and prompts
3. **Include helpful descriptions** in all schemas
4. **Handle errors gracefully** with clear messages
5. **Use appropriate content types** for responses
6. **Implement pagination** for large datasets
7. **Send progress notifications** for long operations
8. **Log appropriately** using standard levels
9. **Version your APIs** explicitly
10. **Document your schemas** thoroughly

## Additional Resources

- [MCP Specification](https://spec.modelcontextprotocol.io)
- [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Python SDK](https://github.com/modelcontextprotocol/python-sdk)
- [Example Servers](https://github.com/modelcontextprotocol/servers)
