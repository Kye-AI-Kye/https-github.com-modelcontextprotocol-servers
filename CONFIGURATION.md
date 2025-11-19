# Configuration Guide

Complete guide to configuring the Cross-Repository MCP Server Setup System.

## Table of Contents

- [Overview](#overview)
- [Configuration Files](#configuration-files)
- [Configuration Priority](#configuration-priority)
- [Server Configuration](#server-configuration)
- [Environment Variables](#environment-variables)
- [Common Patterns](#common-patterns)
- [Security](#security)
- [Examples](#examples)

## Overview

The MCP Setup System uses a hierarchical configuration approach:

1. **Global** - Shared across all repositories
2. **Repository** - Specific to one repository
3. **Local** - Machine-specific overrides
4. **Environment** - Runtime variables

This allows you to:
- Define servers once, use everywhere
- Override settings per repository
- Keep secrets out of version control
- Share configuration with team members

## Configuration Files

### Global Configuration

**Location:** Platform-dependent
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- Linux: `~/.config/Claude/claude_desktop_config.json`

**Purpose:** Claude Desktop's main configuration file

**Structure:**
```json
{
  "mcpServers": {
    "server-name": {
      "command": "node",
      "args": ["/path/to/server/index.js"],
      "env": {
        "VAR_NAME": "value"
      },
      "enabled": true
    }
  },
  "globalSettings": {
    "mcpHome": "/path/to/.mcp",
    "logLevel": "info",
    "autoUpdate": false
  }
}
```

### Repository Configuration

**Location:** `.mcp/config.json` and `.mcp/servers.json`

**Purpose:** Repository-specific MCP settings

**config.json:**
```json
{
  "version": "1.0.0",
  "repository": {
    "name": "my-project",
    "type": "nodejs",
    "root": "/path/to/project"
  },
  "mcp": {
    "inheritGlobal": true,
    "configPriority": ["local", "repository", "global"],
    "enabledServers": ["filesystem", "git"],
    "disabledServers": []
  },
  "settings": {
    "autoDetectServers": true,
    "loadLocalConfig": true,
    "logLevel": "info",
    "logDir": ".mcp/logs"
  }
}
```

**servers.json:**
```json
{
  "version": "1.0.0",
  "servers": {
    "filesystem": {
      "enabled": true,
      "scope": "repository",
      "env": {
        "ALLOWED_DIRECTORIES": "${REPO_ROOT}"
      },
      "args": [],
      "inheritGlobal": true
    }
  }
}
```

### Local Configuration

**Location:** `.mcp/local.json`

**Purpose:** Machine-specific overrides and secrets (gitignored)

**Structure:**
```json
{
  "servers": {
    "github": {
      "env": {
        "GITHUB_TOKEN": "ghp_your_actual_token"
      }
    },
    "postgres": {
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://localhost:5432/mydb"
      }
    }
  }
}
```

### Global Registry

**Location:** `~/.mcp/global-mcp-registry.json`

**Purpose:** Catalog of available MCP servers

**Structure:**
```json
{
  "version": "1.0.0",
  "lastUpdated": "2025-11-19",
  "servers": [
    {
      "name": "filesystem",
      "displayName": "Filesystem",
      "description": "Access and manipulate local files",
      "version": "latest",
      "repository": "https://github.com/...",
      "installType": "git",
      "defaultEnabled": true,
      "requiresConfig": false,
      "tags": ["core", "filesystem"]
    }
  ],
  "categories": {
    "core": ["filesystem", "git"]
  }
}
```

## Configuration Priority

Configuration is merged in this specific order (later overrides earlier):

```
1. Global Config (~/.mcp/ and Claude Desktop)
   ↓
2. Repository Config (.mcp/servers.json)
   ↓
3. Local Config (.mcp/local.json)
   ↓
4. Environment Variables
```

### Example Priority Flow

**Global:**
```json
{
  "mcpServers": {
    "github": {
      "enabled": false,
      "env": {
        "GITHUB_TOKEN": ""
      }
    }
  }
}
```

**Repository:**
```json
{
  "servers": {
    "github": {
      "enabled": true,
      "env": {
        "GITHUB_REPOSITORY": "owner/repo"
      },
      "inheritGlobal": true
    }
  }
}
```

**Local:**
```json
{
  "servers": {
    "github": {
      "env": {
        "GITHUB_TOKEN": "ghp_actual_token"
      }
    }
  }
}
```

**Result:**
```json
{
  "github": {
    "enabled": true,  // From repository
    "env": {
      "GITHUB_TOKEN": "ghp_actual_token",  // From local
      "GITHUB_REPOSITORY": "owner/repo"     // From repository
    }
  }
}
```

## Server Configuration

### Server Definition

Each server can have these properties:

```json
{
  "server-name": {
    "enabled": true,              // Enable/disable the server
    "scope": "repository",        // "global", "repository", or "project"
    "command": "node",            // Command to run
    "args": ["path/to/index.js"], // Command arguments
    "env": {},                    // Environment variables
    "inheritGlobal": true,        // Inherit global settings
    "requiresConfig": false       // Whether config is required
  }
}
```

### Server Scopes

**global** - Available across all repositories
```json
{
  "slack": {
    "scope": "global",
    "env": {
      "SLACK_BOT_TOKEN": "${SLACK_BOT_TOKEN}"
    }
  }
}
```

**repository** - Restricted to repository directory
```json
{
  "filesystem": {
    "scope": "repository",
    "env": {
      "ALLOWED_DIRECTORIES": "${REPO_ROOT}"
    }
  }
}
```

**project** - Shared across related repositories
```json
{
  "postgres": {
    "scope": "project",
    "env": {
      "POSTGRES_CONNECTION_STRING": "${DATABASE_URL}"
    }
  }
}
```

## Environment Variables

### Variable Expansion

Use `${VAR_NAME}` syntax for variable expansion:

```json
{
  "env": {
    "DATABASE_URL": "${DATABASE_URL}",
    "REPO_ROOT": "${REPO_ROOT}",
    "CUSTOM_PATH": "${HOME}/custom"
  }
}
```

### Built-in Variables

These variables are always available:

- `${REPO_ROOT}` - Repository root directory
- `${MCP_HOME}` - MCP home directory (~/.mcp)
- `${HOME}` - User home directory
- `${USER}` - Current username
- `${PWD}` - Current working directory

### Custom Variables

Define in `.mcp/local.json`:

```json
{
  "variables": {
    "PROJECT_NAME": "my-app",
    "DATA_DIR": "/data/my-app"
  },
  "servers": {
    "filesystem": {
      "env": {
        "ALLOWED_DIRECTORIES": "${DATA_DIR}"
      }
    }
  }
}
```

## Common Patterns

### Pattern 1: Team Shared Config

**Committed (`.mcp/servers.json`):**
```json
{
  "servers": {
    "github": {
      "enabled": true,
      "env": {
        "GITHUB_REPOSITORY": "company/project",
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"  // Reference
      }
    }
  }
}
```

**Local (`.mcp/local.json`, gitignored):**
```json
{
  "servers": {
    "github": {
      "env": {
        "GITHUB_TOKEN": "ghp_actual_token"  // Actual value
      }
    }
  }
}
```

### Pattern 2: Multi-Environment Support

**Development:**
```json
{
  "servers": {
    "postgres": {
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://localhost:5432/dev"
      }
    }
  }
}
```

**Production:**
```json
{
  "servers": {
    "postgres": {
      "env": {
        "POSTGRES_CONNECTION_STRING": "${DATABASE_URL}"
      }
    }
  }
}
```

### Pattern 3: Conditional Server Enabling

**Base repository config:**
```json
{
  "servers": {
    "puppeteer": {
      "enabled": false,  // Disabled by default
      "requiresConfig": false
    }
  }
}
```

**Local override for specific machines:**
```json
{
  "servers": {
    "puppeteer": {
      "enabled": true  // Enable on machines that need it
    }
  }
}
```

### Pattern 4: Per-Directory Restrictions

Limit filesystem access:

```json
{
  "servers": {
    "filesystem": {
      "enabled": true,
      "env": {
        "ALLOWED_DIRECTORIES": "${REPO_ROOT}/src,${REPO_ROOT}/docs"
      }
    }
  }
}
```

## Security

### Best Practices

1. **Never commit secrets**
   ```bash
   # Verify .gitignore includes:
   .mcp/local.json
   .mcp/secrets.json
   ```

2. **Use environment variable references**
   ```json
   {
     "env": {
       "API_KEY": "${API_KEY}"  // Reference
     }
   }
   ```
   Not:
   ```json
   {
     "env": {
       "API_KEY": "hardcoded-key"  // Bad!
     }
   }
   ```

3. **Restrict file access**
   ```json
   {
     "filesystem": {
       "env": {
         "ALLOWED_DIRECTORIES": "${REPO_ROOT}",
         "READONLY": "true"
       }
     }
   }
   ```

4. **Review configurations regularly**
   ```bash
   mcp config --show | grep -i token
   ```

### Secrets Management

**Option 1: Environment Variables**
```bash
export GITHUB_TOKEN="ghp_your_token"
export DATABASE_URL="postgresql://..."
```

**Option 2: Local Config**
```json
// .mcp/local.json
{
  "servers": {
    "github": {
      "env": {
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

**Option 3: External Secret Manager**
```bash
# Load from 1Password, AWS Secrets Manager, etc.
export GITHUB_TOKEN=$(op read "op://vault/github/token")
```

## Examples

### Example 1: Full-Stack Application

```json
// .mcp/servers.json
{
  "servers": {
    "filesystem": {
      "enabled": true,
      "env": {
        "ALLOWED_DIRECTORIES": "${REPO_ROOT}"
      }
    },
    "git": {
      "enabled": true
    },
    "github": {
      "enabled": true,
      "env": {
        "GITHUB_REPOSITORY": "myorg/myapp",
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    },
    "postgres": {
      "enabled": true,
      "env": {
        "POSTGRES_CONNECTION_STRING": "${DATABASE_URL}"
      }
    }
  }
}
```

### Example 2: Data Science Project

```json
// .mcp/servers.json
{
  "servers": {
    "filesystem": {
      "enabled": true,
      "env": {
        "ALLOWED_DIRECTORIES": "${REPO_ROOT}/data,${REPO_ROOT}/notebooks"
      }
    },
    "sqlite": {
      "enabled": true,
      "env": {
        "SQLITE_DB_PATH": "${REPO_ROOT}/data"
      }
    },
    "memory": {
      "enabled": true,
      "env": {
        "MEMORY_STORAGE_PATH": "${REPO_ROOT}/.mcp/memory"
      }
    }
  }
}
```

### Example 3: Documentation Site

```json
// .mcp/servers.json
{
  "servers": {
    "filesystem": {
      "enabled": true,
      "env": {
        "ALLOWED_DIRECTORIES": "${REPO_ROOT}/docs,${REPO_ROOT}/content"
      }
    },
    "git": {
      "enabled": true
    },
    "brave-search": {
      "enabled": true,
      "env": {
        "BRAVE_API_KEY": "${BRAVE_API_KEY}"
      }
    }
  }
}
```

## Troubleshooting

### Config not taking effect

1. Check priority:
   ```bash
   mcp config --show
   ```

2. Verify file exists:
   ```bash
   ls -la .mcp/
   ```

3. Validate JSON:
   ```bash
   cat .mcp/servers.json | python -m json.tool
   ```

### Variables not expanding

1. Check variable is defined:
   ```bash
   echo $GITHUB_TOKEN
   ```

2. Verify syntax:
   ```json
   "${VAR_NAME}"  // Correct
   "$VAR_NAME"    // Incorrect
   "{VAR_NAME}"   // Incorrect
   ```

### Server not loading

1. Check if enabled:
   ```bash
   mcp list --enabled
   ```

2. Verify configuration:
   ```bash
   mcp info <server-name>
   ```

3. Check Claude Desktop config:
   ```bash
   # macOS
   cat ~/Library/Application\ Support/Claude/claude_desktop_config.json
   ```

## Advanced Topics

### Custom Configuration Loaders

You can create custom scripts to generate configuration:

```bash
#!/bin/bash
# .mcp/generate-config.sh

cat > .mcp/local.json << EOF
{
  "servers": {
    "github": {
      "env": {
        "GITHUB_TOKEN": "$(gh auth token)"
      }
    }
  }
}
EOF
```

### Configuration Validation

Validate configuration before applying:

```bash
# Custom validation script
node -e "
const fs = require('fs');
const config = JSON.parse(fs.readFileSync('.mcp/servers.json', 'utf8'));
// Add validation logic
console.log('Config valid!');
"
```

### Dynamic Configuration

Generate configuration based on environment:

```javascript
const config = {
  servers: {
    postgres: {
      enabled: true,
      env: {
        POSTGRES_CONNECTION_STRING:
          process.env.NODE_ENV === 'production'
            ? process.env.DATABASE_URL
            : 'postgresql://localhost:5432/dev'
      }
    }
  }
};
```

## Summary

Key points to remember:

1. Configuration is hierarchical: Global → Repository → Local → Environment
2. Use `.mcp/local.json` for secrets (gitignored)
3. Reference variables with `${VAR_NAME}` syntax
4. Server scope controls visibility
5. `inheritGlobal: true` merges with global settings
6. Always validate JSON syntax
7. Restart Claude Desktop after changes

For more information:
- [Main README](README.md)
- [Quick Start Guide](QUICK_START.md)
- [CLI Documentation](mcp-cli/README.md)
