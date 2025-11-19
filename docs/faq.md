# Frequently Asked Questions (FAQ)

Common questions and answers about the Model Context Protocol.

## General Questions

### What is MCP?

MCP (Model Context Protocol) is an open protocol that standardizes how AI applications connect to external data sources and tools. It acts as a universal adapter between AI assistants (like Claude, GitHub Copilot) and your systems (databases, file systems, APIs, etc.).

### Who created MCP?

MCP was created and announced by Anthropic in November 2024. It's now an open standard with implementations from major companies including OpenAI, Google DeepMind, Microsoft, and AWS.

### Is MCP open source?

Yes, MCP is an open protocol with:
- Open specification
- Open-source SDKs (TypeScript, Python, C#, Go, Java, etc.)
- Open-source reference servers
- Community contributions welcome

### What's the difference between MCP and an API?

MCP is a protocol for AI-to-system integration, not just a regular API:

- **APIs**: Direct programmatic interfaces to specific services
- **MCP**: Standardized protocol that lets AI discover and use various tools/resources dynamically

Think of MCP as a "universal adapter" that makes any service AI-accessible.

### Do I need to learn a new programming language?

No. MCP has SDKs for popular languages:
- TypeScript/JavaScript
- Python
- C#
- Go
- Java
- Kotlin
- Ruby
- Rust
- Swift
- PHP

Use whichever you're most comfortable with.

## Getting Started

### Which MCP client should I use?

Popular options:

**For beginners:**
- **Claude Desktop** - Easy to set up, great for learning

**For developers:**
- **GitHub Copilot** (VS Code) - Integrates with your IDE
- **Cline** (VS Code) - Alternative VS Code integration
- **Custom implementation** - Build your own with SDKs

### What's the fastest way to try MCP?

1. Install Claude Desktop
2. Add this to config:
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/dir"]
    }
  }
}
```
3. Restart Claude Desktop
4. Ask it to read files from your directory

### Do I need to install servers globally?

No. Using `npx` runs servers without installation:

```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-name"]
}
```

This downloads and runs the server on-demand.

### Where do I find MCP servers?

- **Official servers**: [GitHub modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers)
- **npm registry**: Search for `@modelcontextprotocol/server-*`
- **Community servers**: Listed in the official repository

## Configuration

### Where is the configuration file?

**Claude Desktop:**
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

**VS Code (GitHub Copilot):**
- Settings → Search "MCP" → Edit settings.json

### Can I use multiple servers simultaneously?

Yes! Configure multiple servers in the same config:

```json
{
  "mcpServers": {
    "filesystem": { /* ... */ },
    "git": { /* ... */ },
    "postgres": { /* ... */ }
  }
}
```

### How do I pass environment variables?

In the server configuration:

```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "your-token-here"
    }
  }
}
```

### Can I use relative paths?

Better to use absolute paths. For workspace-relative:

**VS Code:**
```json
"args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
```

**Other clients:**
Use full absolute paths like `/Users/name/project`

## Technical Questions

### What protocol does MCP use?

MCP is based on **JSON-RPC 2.0** with additional specifications for:
- Capabilities negotiation
- Tool/resource/prompt discovery
- Bidirectional communication
- Progress notifications

### What transport methods are supported?

1. **stdio** (Standard I/O) - Most common, works everywhere
2. **HTTP + SSE** (Server-Sent Events) - For web services
3. **WebSocket** - For persistent connections

### Can MCP servers communicate with each other?

Not directly. Architecture is client-server:
- Clients can connect to multiple servers
- Servers don't communicate with each other
- Clients coordinate between servers

### How does MCP handle authentication?

MCP itself doesn't specify authentication. Servers implement it based on their needs:
- Environment variables (API keys, tokens)
- OAuth flows
- Certificate-based auth
- Custom authentication schemes

### Is MCP secure?

MCP provides mechanisms for security, but implementation matters:
- Use environment variables for secrets
- Implement proper access controls
- Validate all inputs
- Follow security best practices

See [Security Guide](security.md) for details.

## Server Development

### How hard is it to build a custom server?

Basic servers are straightforward. Minimal example:

```typescript
const server = new Server({ name: 'my-server', version: '1.0.0' });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [{ name: 'hello', description: 'Say hello' }]
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => ({
  content: [{ type: 'text', text: 'Hello!' }]
}));

await server.connect(new StdioServerTransport());
```

More complex servers require more code, but the pattern is the same.

### What's the difference between tools, resources, and prompts?

**Tools** - Actions the AI can perform:
- Example: "search_database", "send_email"
- AI can call these to do things

**Resources** - Data the AI can read:
- Example: File contents, database records
- AI can read these for context

**Prompts** - Templates for AI interactions:
- Example: "code_review", "documentation_generator"
- Pre-defined workflows

### Can I use existing APIs in my MCP server?

Yes! That's the main use case:

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === 'get_weather') {
    const { location } = request.params.arguments;

    // Call existing API
    const response = await fetch(
      `https://api.weather.com/v1/current?location=${location}`,
      { headers: { 'Authorization': `Bearer ${API_KEY}` } }
    );

    const data = await response.json();

    return {
      content: [{ type: 'text', text: JSON.stringify(data) }]
    };
  }
});
```

### How do I test my server?

1. **MCP Inspector** - Interactive testing UI
```bash
npx @modelcontextprotocol/inspector node dist/server.js
```

2. **Unit tests** - Test your server code
```typescript
const result = await callTool('tool-name', { arg: 'value' });
expect(result).toBe(expected);
```

3. **Integration tests** - Test with real client
4. **Manual testing** - Use in Claude Desktop or VS Code

## Performance

### Why is my server slow to start?

Common causes:
- **npm package download** - First run with npx downloads the package
- **Large dependencies** - Some servers have heavy dependencies
- **Network latency** - Downloading from npm registry

**Solutions:**
- Install globally: `npm install -g @modelcontextprotocol/server-name`
- Use local installation
- Pre-cache dependencies

### Can I cache server responses?

Yes, implement caching in your server:

```typescript
const cache = new Map();

async function handleRequest(params) {
  const key = JSON.stringify(params);

  if (cache.has(key)) {
    return cache.get(key);
  }

  const result = await expensiveOperation(params);
  cache.set(key, result);

  return result;
}
```

### How many servers can I run simultaneously?

Technically unlimited, but practical limits:
- Each server is a separate process
- Memory and CPU constraints
- Network bandwidth

**Recommendations:**
- Start with 3-5 servers
- Monitor resource usage
- Only enable servers you actively use

## Troubleshooting

### My server isn't connecting

**Checklist:**
1. Is the configuration valid JSON?
2. Is the server command correct?
3. Are environment variables set?
4. Did you restart the client?
5. Check client logs for errors

See [Troubleshooting Guide](troubleshooting.md) for detailed help.

### I'm getting "command not found"

**Causes:**
- Node.js not installed
- npm/npx not in PATH
- Wrong command name

**Solutions:**
```bash
# Verify installations
node --version
npm --version

# Try with full path
which npx
```

### Environment variables aren't working

**Common issues:**
1. Variables not set in shell
2. Client not restarted after setting
3. Syntax errors in config

**Solution:**
```bash
# Set environment variable
export GITHUB_TOKEN=your_token

# Restart client
# Then it should work
```

### Server works but AI can't use it

**Possible causes:**
1. Server connected but no tools registered
2. Tool descriptions unclear
3. Client not recognizing server

**Debug:**
```bash
# Test server directly
npx @modelcontextprotocol/inspector npx @modelcontextprotocol/server-name

# Check:
# - Are tools listed?
# - Can you call them?
# - Are descriptions clear?
```

## Integration

### Can I use MCP with ChatGPT?

As of early 2025, OpenAI has announced MCP support but specific implementation details vary by product. Check OpenAI's documentation for current status.

### Does MCP work with local AI models?

Yes, if you build a client that supports MCP. The protocol is AI-agnostic - any application can implement an MCP client.

### Can I use MCP in my own application?

Absolutely! Use the MCP client SDK:

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

const client = new Client(/* config */);
await client.connect(transport);

const tools = await client.listTools();
// Use tools in your application
```

### Is there a REST API version of MCP?

MCP supports HTTP transport with Server-Sent Events, which is REST-like. However, stdio is the most common transport.

## Costs and Licensing

### Is MCP free?

Yes. MCP is:
- Open protocol (no licensing fees)
- Open-source SDKs (MIT/Apache licenses)
- Free official servers
- Free to implement and use

### Do I need to pay for Claude Desktop to use MCP?

Claude Desktop is available to Claude Pro subscribers and some Claude Free users. Check Anthropic's current pricing and availability.

### Can I use MCP commercially?

Yes. MCP is open for commercial use. Check individual server licenses, but most are permissively licensed (MIT, Apache 2.0).

### Are there usage limits?

MCP itself has no limits. Individual services might:
- API rate limits (GitHub, databases, etc.)
- Resource constraints (memory, CPU)
- Client-imposed limits

## Community and Support

### Where can I get help?

1. **Documentation**: Start here and linked guides
2. **GitHub Discussions**: [MCP Discussions](https://github.com/orgs/modelcontextprotocol/discussions)
3. **GitHub Issues**: For bugs and feature requests
4. **Community Discord/Slack**: Check official resources for links

### How can I contribute?

Ways to contribute:
1. **Report bugs** - Open GitHub issues
2. **Build servers** - Share with community
3. **Improve docs** - Submit PRs
4. **Answer questions** - Help others in discussions
5. **Write tutorials** - Blog posts, videos

### Where do I report security issues?

**Do not** open public issues for security vulnerabilities.

Email: security@modelcontextprotocol.io

See [Security Guide](security.md#reporting-vulnerabilities) for details.

### Is there a roadmap?

Check the official MCP website and GitHub repository for:
- Feature roadmap
- Upcoming releases
- Specification changes

## Advanced Topics

### Can MCP servers spawn other servers?

Yes, but not recommended. Better to:
- Have client connect to multiple servers
- Or build a single server that coordinates multiple services

### How do I handle long-running operations?

Use progress notifications:

```typescript
server.sendProgress({
  progressToken: 'operation-id',
  progress: 50,
  total: 100
});
```

Or implement async job pattern:
1. Accept request, return job ID
2. Process in background
3. Client polls for status

### Can I build a server in a language without an SDK?

Yes. Implement the JSON-RPC protocol yourself:
1. Read from stdin (or HTTP)
2. Parse JSON-RPC messages
3. Handle MCP methods
4. Write responses to stdout

See [API Reference](api-reference.md) for protocol details.

## Still Have Questions?

- Check other documentation: [README](README.md)
- Search [GitHub Discussions](https://github.com/orgs/modelcontextprotocol/discussions)
- Review [Examples](examples/)
- Ask the community

## Additional Resources

- [Getting Started](getting-started.md) - Quick start guide
- [Installation](installation.md) - Detailed setup
- [Configuration](configuration.md) - Configuration options
- [Server Reference](server-reference.md) - Available servers
- [Custom Development](custom-server-development.md) - Build servers
- [Troubleshooting](troubleshooting.md) - Common issues
- [Best Practices](best-practices.md) - Recommendations
- [Security](security.md) - Security guidance
- [Architecture](architecture.md) - Technical architecture
