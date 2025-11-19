# Getting Started with MCP

This quick start guide will have you up and running with Model Context Protocol (MCP) servers in just a few minutes.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** or **Python 3.10+** (depending on your preferred SDK)
- An **MCP-compatible client** (e.g., Claude Desktop, Cline, or any application supporting MCP)
- Basic command-line knowledge
- (Optional) Git for cloning repositories

## 5-Minute Quick Start

### Step 1: Install an MCP Client

The easiest way to get started is with **Claude Desktop**, which has built-in MCP support.

**Download Claude Desktop:**
- [macOS](https://claude.ai/download)
- [Windows](https://claude.ai/download)

Alternatively, you can use:
- **Cline** (VS Code extension)
- **Continue** (VS Code extension)
- Any custom MCP client implementation

### Step 2: Install Your First MCP Server

Let's install the **Filesystem** server to give Claude access to local files.

**Using npm (Node.js):**
```bash
npm install -g @modelcontextprotocol/server-filesystem
```

**Using pip (Python):**
```bash
pip install mcp-server-filesystem
```

**Using npx (no installation):**
```bash
npx @modelcontextprotocol/server-filesystem
```

### Step 3: Configure the Client

Configure Claude Desktop to use your MCP server by editing the configuration file.

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

Add the following configuration:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/yourusername/Documents"
      ]
    }
  }
}
```

Replace `/Users/yourusername/Documents` with the directory you want to give Claude access to.

### Step 4: Restart and Test

1. **Restart Claude Desktop** completely (quit and reopen)
2. **Verify the connection**: Look for the MCP icon or indicator in Claude Desktop
3. **Test it out**: Ask Claude to list files or read a document from your configured directory

Example prompts:
- "What files are in my Documents folder?"
- "Can you read the contents of README.md?"
- "Create a new file called test.txt with 'Hello MCP' in it"

## Next Steps

### Explore More Servers

Now that you have one server running, try adding more capabilities:

**Popular servers for beginners:**

1. **Git Server** - Repository operations
```json
{
  "mcpServers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

2. **Fetch Server** - Web content retrieval
```json
{
  "mcpServers": {
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

3. **Memory Server** - Persistent knowledge graph
```json
{
  "mcpServers": {
    "memory": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-memory"]
    }
  }
}
```

### Multiple Servers Configuration

You can run multiple MCP servers simultaneously:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/yourusername/Documents"
      ]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

## Common Use Cases

### For Developers

**Setup for code development:**
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/yourusername/projects"
      ]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "your-github-token"
      }
    }
  }
}
```

### For Data Analysis

**Setup for working with databases:**
```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://user:pass@localhost:5432/mydb"
      }
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/yourusername/data"
      ]
    }
  }
}
```

### For Content Management

**Setup for document and web operations:**
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/yourusername/Documents"
      ]
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    },
    "puppeteer": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-puppeteer"]
    }
  }
}
```

## Understanding MCP Concepts

### Resources

Resources are data entities that MCP servers expose. Examples:
- Files in a filesystem
- Commits in a git repository
- Rows in a database
- Messages in a chat system

### Tools

Tools are actions the AI can perform through MCP servers:
- Reading files
- Writing content
- Executing searches
- Making API calls

### Prompts

Pre-defined templates that help guide AI interactions:
- Code review templates
- Data analysis workflows
- Documentation generation patterns

## Verifying Your Setup

### Check Server Status

After configuration, verify servers are running:

1. **Look for MCP indicators** in your client UI
2. **Check logs**: Most clients show MCP server connection status
3. **Test functionality**: Ask the AI to perform server-specific tasks

### Debug Connection Issues

If servers aren't connecting:

1. **Check the configuration file syntax** (must be valid JSON)
2. **Verify paths and commands** are correct for your system
3. **Check permissions** for file/directory access
4. **Review client logs** for error messages
5. **Restart the client** after configuration changes

See [Troubleshooting](troubleshooting.md) for detailed debugging steps.

## Tips for Success

### Start Simple

- Begin with one or two servers
- Test each server individually before adding more
- Use reference servers (filesystem, fetch, git) to learn the basics

### Security First

- Only grant access to directories/data that the AI should access
- Use environment variables for sensitive credentials
- Review [Security Guide](security.md) before production use

### Experiment and Learn

- Try different prompts to understand server capabilities
- Review server documentation for available tools and resources
- Explore community servers for advanced use cases

## Learning Resources

### Documentation
- [Installation Guide](installation.md) - Detailed installation for all platforms
- [Configuration Guide](configuration.md) - Advanced configuration options
- [Server Reference](server-reference.md) - Complete server catalog

### Examples
- [Basic Examples](examples/basic-usage.md) - Simple use cases
- [Advanced Examples](examples/advanced-integration.md) - Complex integrations
- [Real-World Use Cases](examples/real-world-use-cases.md) - Production scenarios

### Development
- [Custom Server Development](custom-server-development.md) - Build your own
- [Best Practices](best-practices.md) - Patterns and recommendations
- [API Reference](api-reference.md) - Protocol specification

## Getting Help

- **Questions**: [GitHub Discussions](https://github.com/orgs/modelcontextprotocol/discussions)
- **Issues**: Report in relevant repository
- **Security**: See [Security Policy](security.md#reporting-vulnerabilities)

## What's Next?

Now that you have MCP running:

1. **Explore available servers** in the [Server Reference](server-reference.md)
2. **Learn advanced configuration** in the [Configuration Guide](configuration.md)
3. **Build custom servers** with the [Development Guide](custom-server-development.md)
4. **Join the community** and share your experiences

Happy building with MCP!
