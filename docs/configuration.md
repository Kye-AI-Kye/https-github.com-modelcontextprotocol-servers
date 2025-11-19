# Configuration Guide

This guide covers comprehensive configuration options for MCP servers and clients.

## Table of Contents

- [Configuration File Basics](#configuration-file-basics)
- [Server Configuration](#server-configuration)
- [Environment Variables](#environment-variables)
- [Advanced Configuration](#advanced-configuration)
- [Client-Specific Configuration](#client-specific-configuration)
- [Security Configuration](#security-configuration)
- [Performance Tuning](#performance-tuning)

## Configuration File Basics

### File Locations

**Claude Desktop:**
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

**Cline (VS Code):**
- Settings → Extensions → Cline → MCP Servers

**Custom clients:**
- Defined by implementation (commonly `~/.config/mcp/config.json`)

### Basic Structure

```json
{
  "mcpServers": {
    "server-name": {
      "command": "executable-or-npx",
      "args": ["array", "of", "arguments"],
      "env": {
        "ENVIRONMENT_VARIABLE": "value"
      }
    }
  }
}
```

### Validation

MCP configuration files must be valid JSON. Common mistakes:

- Missing commas between objects
- Trailing commas (not allowed in JSON)
- Unquoted keys or string values
- Incorrect path separators (use forward slashes or escaped backslashes)

**Validate your JSON:**
```bash
# Using Python
python -m json.tool claude_desktop_config.json

# Using Node.js
node -e "console.log(JSON.parse(require('fs').readFileSync('claude_desktop_config.json')))"

# Online validators
# https://jsonlint.com
```

## Server Configuration

### Single Server Setup

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/username/Documents"
      ]
    }
  }
}
```

### Multiple Servers Setup

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/username/Documents"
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
        "GITHUB_TOKEN": "ghp_yourtoken"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://user:pass@localhost:5432/mydb"
      }
    }
  }
}
```

### Server-Specific Options

#### Filesystem Server

```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/path/to/allowed/directory",
      "--allow-write",           // Enable write operations
      "--allow-delete",          // Enable delete operations
      "--max-file-size", "10MB"  // Limit file size
    ]
  }
}
```

#### Git Server

```json
{
  "git": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-git",
      "--repository", "/path/to/repo",
      "--allow-push"  // Enable push operations
    ]
  }
}
```

#### GitHub Server

```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "ghp_yourtoken",
      "GITHUB_OWNER": "your-username",  // Default owner
      "GITHUB_REPO": "your-repo"        // Default repository
    }
  }
}
```

#### Database Servers

**PostgreSQL:**
```json
{
  "postgres": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-postgres"],
    "env": {
      "DATABASE_URL": "postgresql://user:password@localhost:5432/dbname",
      "MAX_CONNECTIONS": "10",
      "TIMEOUT": "30000"
    }
  }
}
```

**SQLite:**
```json
{
  "sqlite": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-sqlite",
      "--db-path", "/path/to/database.db",
      "--read-only"  // Optional: restrict to read-only
    ]
  }
}
```

#### Web Servers

**Fetch Server:**
```json
{
  "fetch": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-fetch"],
    "env": {
      "ALLOWED_DOMAINS": "example.com,api.github.com",  // Restrict domains
      "USER_AGENT": "MyMCPClient/1.0",
      "TIMEOUT": "10000"
    }
  }
}
```

**Puppeteer Server:**
```json
{
  "puppeteer": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-puppeteer"],
    "env": {
      "HEADLESS": "true",
      "VIEWPORT_WIDTH": "1920",
      "VIEWPORT_HEIGHT": "1080"
    }
  }
}
```

## Environment Variables

### Common Patterns

**Using system environment variables:**
```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "${GITHUB_TOKEN}"  // Reference system env var
    }
  }
}
```

**Note**: Not all clients support variable expansion. Check your client documentation.

### Environment File (.env)

For better security, use a separate environment file:

**.env file:**
```bash
GITHUB_TOKEN=ghp_yourtoken
DATABASE_URL=postgresql://user:pass@localhost/db
SLACK_TOKEN=xoxb-yourtoken
```

**Configuration:**
```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "${GITHUB_TOKEN}"
    }
  }
}
```

### Platform-Specific Variables

**macOS/Linux:**
```json
{
  "env": {
    "PATH": "/usr/local/bin:/usr/bin:/bin",
    "HOME": "/Users/username"
  }
}
```

**Windows:**
```json
{
  "env": {
    "PATH": "C:\\Program Files\\nodejs;C:\\Windows\\System32",
    "USERPROFILE": "C:\\Users\\username"
  }
}
```

## Advanced Configuration

### Conditional Configuration

**Development vs Production:**

Create separate config files:
- `claude_desktop_config.dev.json`
- `claude_desktop_config.prod.json`

**Development configuration:**
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/dev/project"]
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://localhost/dev_db"
      }
    }
  }
}
```

**Production configuration:**
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/prod/data", "--read-only"]
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://prod-host/prod_db"
      }
    }
  }
}
```

### Custom Server Paths

**Using globally installed servers:**
```json
{
  "filesystem": {
    "command": "mcp-server-filesystem",  // Assumes it's in PATH
    "args": ["/path/to/directory"]
  }
}
```

**Using local project servers:**
```json
{
  "custom-server": {
    "command": "node",
    "args": ["/absolute/path/to/your/server/index.js"]
  }
}
```

**Using Python servers:**
```json
{
  "python-server": {
    "command": "python",
    "args": ["-m", "mcp_server_git"]
  }
}
```

### Docker-Based Servers

```json
{
  "docker-server": {
    "command": "docker",
    "args": [
      "run",
      "--rm",
      "-i",
      "-v", "/local/path:/container/path",
      "your-mcp-server-image"
    ]
  }
}
```

### Logging Configuration

**Enable verbose logging:**
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/path/to/directory"
    ],
    "env": {
      "DEBUG": "mcp:*",           // Enable debug logs
      "LOG_LEVEL": "debug",       // Set log level
      "LOG_FILE": "/path/to/log"  // Log to file
    }
  }
}
```

## Client-Specific Configuration

### Claude Desktop

**Full configuration example:**
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/username/Documents"]
    }
  },
  "globalShortcut": "CommandOrControl+Shift+.",
  "theme": "dark",
  "features": {
    "mcp": {
      "enabled": true,
      "autoConnect": true,
      "timeout": 30000
    }
  }
}
```

### VS Code (Cline)

**Settings.json:**
```json
{
  "cline.mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

### Custom Client Configuration

**Example programmatic configuration:**

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const transport = new StdioClientTransport({
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-filesystem', '/path/to/dir'],
  env: {
    PATH: process.env.PATH
  }
});

const client = new Client({
  name: 'my-client',
  version: '1.0.0'
}, {
  capabilities: {
    roots: {
      listChanged: true
    }
  }
});

await client.connect(transport);
```

## Security Configuration

### Restricting Access

**Filesystem restrictions:**
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/allowed/path",
      "--read-only",           // Disable writes
      "--no-hidden-files",     // Exclude hidden files
      "--exclude", "*.secret", // Exclude patterns
      "--exclude", ".env"
    ]
  }
}
```

**Network restrictions:**
```json
{
  "fetch": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-fetch"],
    "env": {
      "ALLOWED_DOMAINS": "api.example.com,cdn.example.com",
      "BLOCKED_DOMAINS": "malicious.com",
      "MAX_REQUEST_SIZE": "10485760"  // 10MB
    }
  }
}
```

### Credential Management

**Using system keychain (macOS):**
```bash
# Store token in keychain
security add-generic-password -a "$USER" -s "mcp-github-token" -w "ghp_yourtoken"

# Retrieve in script
TOKEN=$(security find-generic-password -a "$USER" -s "mcp-github-token" -w)
```

**Using environment variables:**
```bash
# .env file (never commit this!)
GITHUB_TOKEN=ghp_yourtoken
DATABASE_PASSWORD=secretpassword

# Load before starting client
source .env
```

**Using secret management tools:**
```json
{
  "github": {
    "command": "sh",
    "args": ["-c", "GITHUB_TOKEN=$(vault kv get -field=token secret/github) npx @modelcontextprotocol/server-github"]
  }
}
```

## Performance Tuning

### Connection Timeouts

```json
{
  "server": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-name"],
    "env": {
      "CONNECT_TIMEOUT": "5000",    // 5 seconds
      "REQUEST_TIMEOUT": "30000",   // 30 seconds
      "IDLE_TIMEOUT": "300000"      // 5 minutes
    }
  }
}
```

### Resource Limits

```json
{
  "server": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-name"],
    "env": {
      "MAX_MEMORY": "512MB",
      "MAX_CONCURRENT_REQUESTS": "10",
      "CACHE_SIZE": "100MB"
    }
  }
}
```

### Caching Configuration

```json
{
  "fetch": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-fetch"],
    "env": {
      "ENABLE_CACHE": "true",
      "CACHE_TTL": "3600",          // 1 hour
      "CACHE_DIRECTORY": "/tmp/mcp-cache"
    }
  }
}
```

## Configuration Examples

### Developer Setup

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/dev/projects"]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    }
  }
}
```

### Data Analyst Setup

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://analyst:password@localhost/analytics"
      }
    },
    "sqlite": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sqlite", "--db-path", "/data/local.db"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/data/datasets"]
    }
  }
}
```

### Content Manager Setup

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/content"]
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

## Troubleshooting Configuration

### Validate Configuration

```bash
# Check JSON syntax
python -m json.tool config.json

# Test server startup manually
npx @modelcontextprotocol/server-filesystem /test/path

# Check environment variables
echo $GITHUB_TOKEN
```

### Common Issues

**Server not connecting:**
- Verify command and args are correct
- Check environment variables are set
- Ensure server is installed
- Review client logs

**Permission errors:**
- Check file/directory permissions
- Verify user has access to configured paths
- Review security settings

**Path issues:**
- Use absolute paths, not relative
- Escape backslashes on Windows (`\\` or use `/`)
- Check for typos in paths

## Next Steps

- [Server Reference](server-reference.md) - Explore all available servers
- [Security Guide](security.md) - Secure your configuration
- [Troubleshooting](troubleshooting.md) - Fix common issues
- [Best Practices](best-practices.md) - Configuration patterns

## Additional Resources

- [Official Documentation](https://modelcontextprotocol.io)
- [Example Configurations](examples/)
- [Community Configurations](https://github.com/modelcontextprotocol/servers/discussions)
