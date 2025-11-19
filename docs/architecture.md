# MCP Architecture

Understanding the Model Context Protocol system architecture and design patterns.

## Table of Contents

- [High-Level Overview](#high-level-overview)
- [Component Architecture](#component-architecture)
- [Protocol Layer](#protocol-layer)
- [Transport Layer](#transport-layer)
- [Data Flow](#data-flow)
- [Server Architecture](#server-architecture)
- [Client Architecture](#client-architecture)
- [Design Patterns](#design-patterns)
- [Scaling Considerations](#scaling-considerations)

## High-Level Overview

MCP follows a client-server architecture with a well-defined protocol layer:

```
┌─────────────────────────────────────────────────┐
│              Application Layer                   │
│  (AI Applications: Claude, Copilot, Custom)     │
└──────────────────────┬──────────────────────────┘
                       │
                       │ Uses
                       ▼
┌─────────────────────────────────────────────────┐
│              MCP Client Layer                    │
│  - Protocol handling                             │
│  - Connection management                         │
│  - Request/response processing                   │
└──────────────────────┬──────────────────────────┘
                       │
                       │ MCP Protocol (JSON-RPC 2.0)
                       │
┌──────────────────────▼──────────────────────────┐
│             Transport Layer                      │
│  - stdio (Standard I/O)                          │
│  - HTTP + SSE (Server-Sent Events)              │
│  - WebSocket                                     │
└──────────────────────┬──────────────────────────┘
                       │
                       │
┌──────────────────────▼──────────────────────────┐
│              MCP Server Layer                    │
│  - Capability declaration                        │
│  - Request handling                              │
│  - Resource management                           │
└──────────────────────┬──────────────────────────┘
                       │
                       │ Native APIs/SDKs
                       ▼
┌─────────────────────────────────────────────────┐
│              Data Layer                          │
│  (Files, Databases, APIs, Services)             │
└─────────────────────────────────────────────────┘
```

## Component Architecture

### Core Components

#### 1. MCP Client

```
┌────────────────────────────────┐
│        MCP Client              │
│                                │
│  ┌──────────────────────────┐ │
│  │  Session Manager         │ │
│  │  - Initialize            │ │
│  │  - Maintain connection   │ │
│  │  - Handle reconnection   │ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │  Request Manager         │ │
│  │  - Queue requests        │ │
│  │  - Handle responses      │ │
│  │  - Manage timeouts       │ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │  Capability Tracker      │ │
│  │  - Track server features │ │
│  │  - Validate requests     │ │
│  └──────────────────────────┘ │
└────────────────────────────────┘
```

#### 2. MCP Server

```
┌────────────────────────────────┐
│        MCP Server              │
│                                │
│  ┌──────────────────────────┐ │
│  │  Request Router          │ │
│  │  - Route requests        │ │
│  │  - Validate inputs       │ │
│  │  - Return responses      │ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │  Tool Manager            │ │
│  │  - Register tools        │ │
│  │  - Execute tools         │ │
│  │  - Validate parameters   │ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │  Resource Manager        │ │
│  │  - List resources        │ │
│  │  - Read resources        │ │
│  │  - Stream content        │ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │  Prompt Manager          │ │
│  │  - Register prompts      │ │
│  │  - Render templates      │ │
│  │  - Handle arguments      │ │
│  └──────────────────────────┘ │
└────────────────────────────────┘
```

## Protocol Layer

### Message Structure

All MCP messages follow JSON-RPC 2.0:

```typescript
// Request
{
  jsonrpc: "2.0",
  id: number | string,
  method: string,
  params?: object
}

// Response
{
  jsonrpc: "2.0",
  id: number | string,
  result?: any,
  error?: {
    code: number,
    message: string,
    data?: any
  }
}

// Notification
{
  jsonrpc: "2.0",
  method: string,
  params?: object
}
```

### Protocol Flow

```
Client                                    Server
  │                                         │
  │  ─────── initialize ──────────────────> │
  │                                         │
  │  <────── initialize result ─────────── │
  │                                         │
  │  ─────── initialized notification ───> │
  │                                         │
  │  ─────── tools/list ──────────────────> │
  │  <────── tools list ────────────────── │
  │                                         │
  │  ─────── tools/call ──────────────────> │
  │  <────── tool result ──────────────── │
  │                                         │
  │  ─────── resources/read ─────────────> │
  │  <────── resource content ───────────  │
  │                                         │
```

### Initialization Sequence

```
1. Client ──> Server: initialize
   {
     protocolVersion: "1.0",
     capabilities: { ... },
     clientInfo: { name, version }
   }

2. Client <── Server: initialize result
   {
     protocolVersion: "1.0",
     capabilities: { ... },
     serverInfo: { name, version }
   }

3. Client ──> Server: initialized notification
   {
     method: "notifications/initialized"
   }

4. Ready for operations
```

## Transport Layer

### Stdio Transport

**Architecture:**

```
┌──────────────┐          ┌──────────────┐
│  MCP Client  │          │  MCP Server  │
│              │          │              │
│   stdout ────┼─────────>│─── stdin     │
│   stdin  <───┼──────────│─── stdout    │
│   stderr <───┼──────────│─── stderr    │
└──────────────┘          └──────────────┘
```

**Message Framing:**
- Newline-delimited JSON
- One message per line
- stderr for logging (not protocol)

### HTTP + SSE Transport

**Architecture:**

```
Client                          Server
  │                               │
  │ ─── POST /message ────────>  │
  │     (Request)                 │
  │                               │
  │ <── HTTP Response ────────   │
  │     (Acknowledgment)          │
  │                               │
  │ <── SSE Stream ──────────────  │
  │     (Responses, notifications) │
  │                               │
```

**Endpoints:**
- `POST /message` - Send requests
- `GET /sse` - Receive server messages
- `GET /health` - Health check

### WebSocket Transport

**Architecture:**

```
Client                          Server
  │                               │
  │ ─── WebSocket Handshake ───> │
  │ <── Accept ─────────────────  │
  │                               │
  │ <────── Bidirectional ────── │
  │         Communication         │
  │                               │
```

**Benefits:**
- Full duplex communication
- Lower latency
- Better for long-lived connections

## Data Flow

### Tool Execution Flow

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       │ 1. Call tool
       │ { name: "search", args: {...} }
       │
       ▼
┌─────────────────┐
│  MCP Protocol   │
│  Validation     │
└──────┬──────────┘
       │
       │ 2. Route request
       │
       ▼
┌─────────────────┐
│  Tool Handler   │
│  - Validate     │
│  - Execute      │
└──────┬──────────┘
       │
       │ 3. Business logic
       │
       ▼
┌─────────────────┐
│   Data Source   │
│   (DB, API)     │
└──────┬──────────┘
       │
       │ 4. Return data
       │
       ▼
┌─────────────────┐
│  Format         │
│  Response       │
└──────┬──────────┘
       │
       │ 5. Send result
       │ { content: [...] }
       │
       ▼
┌─────────────┐
│   Client    │
└─────────────┘
```

### Resource Access Flow

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       │ 1. List resources
       │
       ▼
┌─────────────────┐
│  Resource       │
│  Manager        │
│  - Enumerate    │
└──────┬──────────┘
       │
       │ 2. Return URIs
       │
       ▼
┌─────────────┐
│   Client    │
│ (selects)   │
└──────┬──────┘
       │
       │ 3. Read resource
       │ { uri: "file://..." }
       │
       ▼
┌─────────────────┐
│  Resource       │
│  Manager        │
│  - Resolve URI  │
│  - Read content │
└──────┬──────────┘
       │
       │ 4. Return content
       │ { text: "...", mimeType: "..." }
       │
       ▼
┌─────────────┐
│   Client    │
└─────────────┘
```

## Server Architecture

### Modular Design

```
MCP Server
│
├── Core
│   ├── Server instance
│   ├── Transport handler
│   └── Protocol handler
│
├── Capabilities
│   ├── Tools module
│   ├── Resources module
│   ├── Prompts module
│   └── Sampling module
│
├── Business Logic
│   ├── Domain services
│   ├── Data access layer
│   └── External integrations
│
└── Infrastructure
    ├── Logging
    ├── Monitoring
    ├── Caching
    └── Error handling
```

### Server Implementation Pattern

```typescript
// 1. Initialize server
const server = new Server({
  name: 'my-server',
  version: '1.0.0'
}, {
  capabilities: {
    tools: {},
    resources: {},
    prompts: {}
  }
});

// 2. Register handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: [...] };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  return await executeTool(request.params);
});

// 3. Connect transport
const transport = new StdioServerTransport();
await server.connect(transport);
```

## Client Architecture

### Client Lifecycle

```
┌──────────────────────┐
│   Client Created     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   Connect Transport  │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   Initialize         │
│   (Handshake)        │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   Active Session     │
│   (Send requests)    │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   Disconnect         │
│   (Cleanup)          │
└──────────────────────┘
```

### Client Implementation Pattern

```typescript
// 1. Create client
const client = new Client({
  name: 'my-client',
  version: '1.0.0'
}, {
  capabilities: {
    sampling: {}
  }
});

// 2. Create transport
const transport = new StdioClientTransport({
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-name']
});

// 3. Connect
await client.connect(transport);

// 4. Use server
const tools = await client.request({
  method: 'tools/list'
}, ListToolsRequestSchema);

// 5. Cleanup
await client.close();
```

## Design Patterns

### Factory Pattern

```typescript
class ServerFactory {
  static create(config: ServerConfig): Server {
    const server = new Server(config.info, config.capabilities);

    // Register handlers based on config
    if (config.capabilities.tools) {
      this.registerToolHandlers(server, config.tools);
    }

    if (config.capabilities.resources) {
      this.registerResourceHandlers(server, config.resources);
    }

    return server;
  }
}
```

### Strategy Pattern

```typescript
interface TransportStrategy {
  connect(): Promise<void>;
  send(message: JSONRPCMessage): Promise<void>;
  receive(): AsyncIterable<JSONRPCMessage>;
}

class StdioTransport implements TransportStrategy {
  // stdio implementation
}

class HTTPTransport implements TransportStrategy {
  // HTTP implementation
}

class Server {
  constructor(private transport: TransportStrategy) {}
}
```

### Observer Pattern

```typescript
class ResourceManager {
  private observers: Set<ResourceObserver> = new Set();

  subscribe(observer: ResourceObserver): void {
    this.observers.add(observer);
  }

  notifyChange(uri: string): void {
    for (const observer of this.observers) {
      observer.onResourceChanged(uri);
    }
  }
}
```

### Middleware Pattern

```typescript
type Middleware = (
  request: Request,
  next: () => Promise<Response>
) => Promise<Response>;

class Server {
  private middlewares: Middleware[] = [];

  use(middleware: Middleware): void {
    this.middlewares.push(middleware);
  }

  async handle(request: Request): Promise<Response> {
    let index = 0;

    const next = async (): Promise<Response> => {
      if (index >= this.middlewares.length) {
        return this.executeHandler(request);
      }

      const middleware = this.middlewares[index++];
      return middleware(request, next);
    };

    return next();
  }
}

// Usage
server.use(authMiddleware);
server.use(loggingMiddleware);
server.use(validationMiddleware);
```

## Scaling Considerations

### Horizontal Scaling

```
Load Balancer
     │
     ├────> MCP Server 1 ──> Database
     ├────> MCP Server 2 ──> Database
     ├────> MCP Server 3 ──> Database
     └────> MCP Server N ──> Database
```

**Considerations:**
- Stateless servers
- Shared data layer
- Session affinity (if needed)
- Health checks

### Caching Strategy

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  Cache Layer    │
│  (Redis)        │
└──────┬──────────┘
       │ Cache miss
       ▼
┌─────────────────┐
│  MCP Server     │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  Data Source    │
└─────────────────┘
```

**Cache keys:**
```typescript
const cacheKey = `mcp:${serverName}:${method}:${hash(params)}`;
```

### Connection Pooling

```typescript
class ServerPool {
  private pool: Server[] = [];
  private maxSize: number;

  async acquire(): Promise<Server> {
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }

    if (this.pool.length < this.maxSize) {
      return await this.createServer();
    }

    // Wait for available server
    return this.waitForServer();
  }

  release(server: Server): void {
    this.pool.push(server);
  }
}
```

### Async Processing

```
Client ──> Server ──> Queue ──> Worker
                                  │
                                  ▼
                              Data Source
```

**For long-running operations:**
1. Accept request
2. Return job ID immediately
3. Process asynchronously
4. Notify on completion (webhook/polling)

## Performance Optimization

### Request Batching

```typescript
class BatchProcessor {
  private batch: Request[] = [];
  private timer: NodeJS.Timeout | null = null;

  add(request: Request): Promise<Response> {
    return new Promise((resolve) => {
      this.batch.push({ request, resolve });

      if (!this.timer) {
        this.timer = setTimeout(() => this.flush(), 10);
      }
    });
  }

  async flush(): Promise<void> {
    const requests = this.batch.splice(0);
    const responses = await this.processBatch(requests);

    requests.forEach((item, i) => {
      item.resolve(responses[i]);
    });

    this.timer = null;
  }
}
```

### Lazy Loading

```typescript
class ResourceManager {
  private resources: Map<string, Promise<Resource>> = new Map();

  async getResource(uri: string): Promise<Resource> {
    if (!this.resources.has(uri)) {
      this.resources.set(uri, this.loadResource(uri));
    }

    return this.resources.get(uri)!;
  }

  private async loadResource(uri: string): Promise<Resource> {
    // Expensive operation - only happens once per resource
    return await fetchResource(uri);
  }
}
```

## Next Steps

- [API Reference](api-reference.md) - Protocol details
- [Custom Development](custom-server-development.md) - Build servers
- [Best Practices](best-practices.md) - Implementation patterns
- [Security Guide](security.md) - Security architecture

## Additional Resources

- [MCP Specification](https://spec.modelcontextprotocol.io)
- [Reference Implementation](https://github.com/modelcontextprotocol/servers)
- [TypeScript SDK Architecture](https://github.com/modelcontextprotocol/typescript-sdk)
