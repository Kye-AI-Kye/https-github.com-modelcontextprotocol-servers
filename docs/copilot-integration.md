# GitHub Copilot Integration with MCP

Learn how to use Model Context Protocol servers with GitHub Copilot to enhance your development workflow.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Setup Instructions](#setup-instructions)
- [Available MCP Features](#available-mcp-features)
- [Use Cases](#use-cases)
- [Configuration Examples](#configuration-examples)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

## Overview

GitHub Copilot supports the Model Context Protocol, allowing you to extend Copilot's capabilities with custom data sources and tools through MCP servers. This integration enables Copilot to:

- Access your local filesystem and repositories
- Query databases and APIs
- Use custom tools and services
- Leverage domain-specific knowledge

### How It Works

```
┌──────────────────┐
│  GitHub Copilot  │
│   (VS Code)      │
└────────┬─────────┘
         │
         │ MCP Protocol
         │
┌────────▼─────────┐
│   MCP Servers    │
│ - Filesystem     │
│ - Git            │
│ - Custom tools   │
└────────┬─────────┘
         │
┌────────▼─────────┐
│  Data Sources    │
│  - Files         │
│  - Databases     │
│  - APIs          │
└──────────────────┘
```

## Prerequisites

### Required Software

- **VS Code** (latest version)
- **GitHub Copilot** subscription (Individual, Business, or Enterprise)
- **GitHub Copilot Chat** extension installed
- **Node.js** 18+ or Python 3.10+ (depending on servers you use)

### GitHub Copilot Setup

1. **Install VS Code** from [code.visualstudio.com](https://code.visualstudio.com)
2. **Install GitHub Copilot extension**
   - Open VS Code
   - Go to Extensions (Ctrl+Shift+X / Cmd+Shift+X)
   - Search for "GitHub Copilot"
   - Click Install
3. **Install GitHub Copilot Chat extension**
   - Search for "GitHub Copilot Chat"
   - Click Install
4. **Sign in to GitHub**
   - Click on the Copilot icon in the status bar
   - Authorize VS Code to access GitHub

## Setup Instructions

### Step 1: Configure MCP in VS Code Settings

**Open Settings (JSON):**
1. Press `Ctrl+Shift+P` (Cmd+Shift+P on Mac)
2. Type "Preferences: Open User Settings (JSON)"
3. Press Enter

**Add MCP Configuration:**

```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

### Step 2: Verify Installation

1. **Reload VS Code** (Ctrl+Shift+P → "Developer: Reload Window")
2. **Open Copilot Chat** (Ctrl+Shift+I / Cmd+Shift+I)
3. **Check for MCP indicators** - Look for server status in Copilot panel
4. **Test with a query**: "@workspace What files are in this project?"

### Step 3: Install MCP Servers

Install the MCP servers you want to use:

```bash
# Filesystem server
npm install -g @modelcontextprotocol/server-filesystem

# Git server
npm install -g @modelcontextprotocol/server-git

# GitHub server
npm install -g @modelcontextprotocol/server-github

# Or use npx (no installation required)
# Servers will be downloaded on first use
```

## Available MCP Features

### File Operations

Ask Copilot to:
- Read and analyze files
- Search across your codebase
- Create or modify files
- Navigate directory structures

**Example queries:**
```
"Read the contents of src/main.ts"
"Find all TypeScript files that import React"
"What are the dependencies in package.json?"
"Create a new component file in src/components/"
```

### Git Operations

Ask Copilot to:
- Check repository status
- View commit history
- Analyze code changes
- Search git history

**Example queries:**
```
"What's the current git status?"
"Show me the last 5 commits"
"Who changed the authentication code?"
"Find commits related to the login feature"
```

### Database Queries

With database MCP servers configured:

**Example queries:**
```
"Show me all users in the database"
"What's the schema for the orders table?"
"Find recent transactions over $1000"
"Query the database for customer statistics"
```

### Custom Tools

With custom MCP servers:

**Example queries:**
```
"Deploy the current branch to staging"
"Run the test suite"
"Analyze code complexity"
"Generate API documentation"
```

## Configuration Examples

### Basic Development Setup

```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

### Full-Stack Development Setup

```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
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
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "${env:DATABASE_URL}"
      }
    }
  }
}
```

### Multi-Repository Setup

```json
{
  "github.copilot.mcp.servers": {
    "frontend": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/path/to/frontend"
      ]
    },
    "backend": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/path/to/backend"
      ]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

### Data Science Setup

```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    },
    "sqlite": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-sqlite",
        "--db-path",
        "${workspaceFolder}/data/analysis.db"
      ]
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

## Use Cases

### Code Review

**Setup:**
```json
{
  "github.copilot.mcp.servers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    }
  }
}
```

**Example workflow:**
```
1. "Show me the diff for the latest commit"
2. "Review this code for security issues"
3. "What tests are affected by these changes?"
4. "Suggest improvements to the modified functions"
```

### Database Development

**Setup:**
```json
{
  "github.copilot.mcp.servers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://localhost/mydb"
      }
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}/migrations"
      ]
    }
  }
}
```

**Example workflow:**
```
1. "Show me the current database schema"
2. "What tables are related to user authentication?"
3. "Generate a migration to add an email column"
4. "Write a query to find inactive users"
```

### Documentation Generation

**Setup:**
```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

**Example workflow:**
```
1. "Analyze the API endpoints in src/api/"
2. "Generate OpenAPI documentation"
3. "Create a README for this project"
4. "Document the authentication flow"
```

### Testing

**Setup:**
```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    }
  }
}
```

**Example workflow:**
```
1. "Find all test files"
2. "Generate tests for the UserService class"
3. "What's the current test coverage?"
4. "Create integration tests for the API"
```

## Best Practices

### 1. Scope Server Access Appropriately

Only give servers access to necessary directories:

```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "${workspaceFolder}/src"  // Only src directory
    ]
  }
}
```

### 2. Use Environment Variables

Never hardcode credentials:

```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
    }
  }
}
```

### 3. Workspace-Specific Configuration

Use workspace settings for project-specific servers:

**.vscode/settings.json:**
```json
{
  "github.copilot.mcp.servers": {
    "project-specific": {
      "command": "node",
      "args": ["${workspaceFolder}/scripts/custom-mcp-server.js"]
    }
  }
}
```

### 4. Enable Only Needed Servers

Don't enable servers you're not using - it saves resources:

```json
{
  "github.copilot.mcp.servers": {
    // Only filesystem and git for this project
    "filesystem": { /* ... */ },
    "git": { /* ... */ }
    // Don't include unused servers
  }
}
```

### 5. Be Specific in Queries

More specific queries get better results:

- Good: "Find all React components that use the useState hook"
- Poor: "Show me React files"

### 6. Use Context Effectively

Reference specific files or patterns:

```
"In src/auth/login.ts, review the password validation logic"
"What's the purpose of the @deprecated functions in the codebase?"
```

## Troubleshooting

### Server Not Connecting

**Symptoms**: Copilot doesn't respond to MCP-related queries

**Solutions:**
1. Check VS Code settings JSON syntax
2. Verify server installation: `npx @modelcontextprotocol/server-filesystem --help`
3. Reload VS Code window
4. Check Output panel (View → Output → GitHub Copilot)

### Permission Errors

**Symptoms**: "Access denied" or permission errors

**Solutions:**
1. Verify file/directory paths exist
2. Check user has read/write permissions
3. On Windows, use forward slashes or escaped backslashes

### Environment Variables Not Working

**Symptoms**: Servers can't find credentials

**Solutions:**
1. Set environment variables in your shell profile
2. Restart VS Code after setting variables
3. Use absolute paths: `"${env:HOME}/.config/tokens"`
4. Check variable names match exactly

### Server Crashes

**Symptoms**: Server stops responding or crashes

**Solutions:**
1. Check server logs in Output panel
2. Update to latest server version
3. Verify Node.js/Python version compatibility
4. Try running server manually to see errors

### Slow Performance

**Symptoms**: Copilot responses are delayed

**Solutions:**
1. Reduce number of active servers
2. Limit filesystem server scope to specific directories
3. Use read-only mode for large databases
4. Clear VS Code cache

## Advanced Usage

### Custom Server Integration

Create project-specific MCP servers:

```json
{
  "github.copilot.mcp.servers": {
    "custom-tooling": {
      "command": "node",
      "args": ["${workspaceFolder}/tools/mcp-server.js"]
    }
  }
}
```

### Conditional Configuration

Use VS Code profiles for different development contexts:

1. Create profiles (View → Command Palette → "Preferences: Create Profile")
2. Configure different MCP servers per profile
3. Switch profiles based on project type

### Team Configuration

Share configuration via workspace settings:

**.vscode/settings.json** (committed to repo):
```json
{
  "github.copilot.mcp.servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "${workspaceFolder}"
      ]
    }
  }
}
```

**README.md** instructions:
```markdown
## GitHub Copilot Setup

1. Install GitHub Copilot and Copilot Chat extensions
2. Set environment variables:
   ```bash
   export GITHUB_TOKEN=your_token
   export DATABASE_URL=your_db_url
   ```
3. Reload VS Code
4. MCP servers will auto-configure from .vscode/settings.json
```

## Next Steps

- [Configuration Guide](configuration.md) - Advanced MCP configuration
- [Server Reference](server-reference.md) - All available servers
- [Custom Development](custom-server-development.md) - Build custom servers
- [Best Practices](best-practices.md) - Optimize your workflow

## Additional Resources

- [GitHub Copilot Documentation](https://docs.github.com/en/copilot)
- [MCP Specification](https://modelcontextprotocol.io)
- [VS Code Settings Reference](https://code.visualstudio.com/docs/getstarted/settings)
