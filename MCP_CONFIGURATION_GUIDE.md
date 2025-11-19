# MCP Server Configuration Guide

Complete guide to configuring Model Context Protocol (MCP) servers for your development environment.

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Configuration Files](#configuration-files)
- [Available MCP Servers](#available-mcp-servers)
- [Environment Variables](#environment-variables)
- [Security Best Practices](#security-best-practices)
- [Troubleshooting](#troubleshooting)

## Overview

MCP (Model Context Protocol) enables AI assistants to interact with various tools and services in your development environment. This guide covers how to configure MCP servers for different use cases.

## Quick Start

### 1. Choose Your Configuration

Select a pre-built configuration based on your needs:

- **Minimal** (`mcp-config-examples/minimal-config.json`): Basic filesystem, memory, and fetch
- **Developer** (`mcp-config-examples/developer-config.json`): Full development stack
- **Data Science** (`mcp-config-examples/data-science-config.json`): Data analysis and ML tools
- **DevOps** (`mcp-config-examples/devops-config.json`): Infrastructure management

### 2. Set Up Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your credentials
nano .env  # or use your preferred editor
```

### 3. Copy Configuration to Claude Directory

```bash
# For Claude Desktop
mkdir -p ~/.config/claude/
cp mcp-config-examples/developer-config.json ~/.config/claude/mcp_config.json

# For VS Code with Claude extension
cp .vscode/mcp_settings.json .vscode/settings.json
```

### 4. Validate Your Configuration

```bash
# Using Node.js validator
node validate-mcp-config.js ~/.config/claude/mcp_config.json

# Or using Python validator
python validate-mcp-config.py ~/.config/claude/mcp_config.json
```

## Configuration Files

### Main Configuration: `.claude/mcp_config.json`

The main configuration file that defines all available MCP servers.

**Structure:**

```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-name"],
      "description": "Description of what this server does",
      "env": {
        "API_KEY": "${ENV_VAR_NAME}"
      }
    }
  }
}
```

**Fields:**

- `command`: The executable to run (usually `npx`, `node`, `python`, or `python3`)
- `args`: Array of command-line arguments
- `description`: Human-readable description of the server
- `env`: Environment variables passed to the server

### VS Code Configuration: `.vscode/mcp_settings.json`

VS Code-specific settings with additional options:

**Additional Fields:**

- `enabled`: Enable/disable individual servers
- `priority`: Server startup order (lower numbers start first)
- `autoStart`: Start servers automatically when VS Code opens
- `timeout`: Maximum time to wait for server response
- `logLevel`: Logging verbosity (`debug`, `info`, `warn`, `error`)

## Available MCP Servers

### Filesystem Access

**Server:** `@modelcontextprotocol/server-filesystem`

**Purpose:** Read and write files in specified directories

**Configuration:**
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/path/to/directory1",
      "/path/to/directory2"
    ],
    "env": {}
  }
}
```

**Security Note:** Only grant access to directories that the AI should be able to modify.

### GitHub Integration

**Server:** `@modelcontextprotocol/server-github`

**Purpose:** Interact with GitHub repositories, issues, pull requests

**Configuration:**
```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_PERSONAL_ACCESS_TOKEN": "${GITHUB_TOKEN}"
    }
  }
}
```

**Required Scopes:**
- `repo` - Full repository access
- `read:org` - Read organization data
- `read:user` - Read user profile data
- `workflow` - Update GitHub Actions workflows

**Setup:**
1. Go to https://github.com/settings/tokens
2. Create a new Personal Access Token
3. Select required scopes
4. Add token to `.env` as `GITHUB_TOKEN`

### GitLab Integration

**Server:** `@modelcontextprotocol/server-gitlab`

**Purpose:** Interact with GitLab repositories, issues, merge requests

**Configuration:**
```json
{
  "gitlab": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-gitlab"],
    "env": {
      "GITLAB_PERSONAL_ACCESS_TOKEN": "${GITLAB_TOKEN}",
      "GITLAB_API_URL": "${GITLAB_API_URL}"
    }
  }
}
```

**Required Scopes:**
- `api` - Full API access
- `read_api` - Read-only API access
- `read_repository` - Read repository data
- `write_repository` - Write to repository

### PostgreSQL Database

**Server:** `@modelcontextprotocol/server-postgres`

**Purpose:** Execute SQL queries on PostgreSQL databases

**Configuration:**
```json
{
  "postgres": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-postgres",
      "${POSTGRES_CONNECTION_STRING}"
    ],
    "env": {}
  }
}
```

**Connection String Format:**
```
postgresql://[user[:password]@][host][:port][/dbname][?param1=value1&...]
```

**Example:**
```
postgresql://myuser:mypassword@localhost:5432/mydatabase
```

### SQLite Database

**Server:** `@modelcontextprotocol/server-sqlite`

**Purpose:** Execute SQL queries on SQLite databases

**Configuration:**
```json
{
  "sqlite": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-sqlite",
      "${SQLITE_DB_PATH}"
    ],
    "env": {}
  }
}
```

### Brave Search

**Server:** `@modelcontextprotocol/server-brave-search`

**Purpose:** Perform web searches using Brave Search API

**Configuration:**
```json
{
  "brave-search": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-brave-search"],
    "env": {
      "BRAVE_API_KEY": "${BRAVE_API_KEY}"
    }
  }
}
```

**Setup:**
1. Go to https://brave.com/search/api/
2. Sign up for API access
3. Get your API key
4. Add to `.env` as `BRAVE_API_KEY`

### Google Drive

**Server:** `@modelcontextprotocol/server-google-drive`

**Purpose:** Access and manage files in Google Drive

**Configuration:**
```json
{
  "google-drive": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-google-drive"],
    "env": {
      "GOOGLE_CLIENT_ID": "${GOOGLE_CLIENT_ID}",
      "GOOGLE_CLIENT_SECRET": "${GOOGLE_CLIENT_SECRET}",
      "GOOGLE_REDIRECT_URI": "${GOOGLE_REDIRECT_URI}"
    }
  }
}
```

**Setup:**
1. Go to https://console.cloud.google.com/apis/credentials
2. Create OAuth 2.0 credentials
3. Add authorized redirect URIs
4. Download credentials and add to `.env`

### Slack Integration

**Server:** `@modelcontextprotocol/server-slack`

**Purpose:** Send messages, read channels, interact with Slack workspace

**Configuration:**
```json
{
  "slack": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-slack"],
    "env": {
      "SLACK_BOT_TOKEN": "${SLACK_BOT_TOKEN}",
      "SLACK_TEAM_ID": "${SLACK_TEAM_ID}"
    }
  }
}
```

**Required Scopes:**
- `chat:write` - Send messages
- `channels:read` - View channels
- `users:read` - View users

### Puppeteer (Browser Automation)

**Server:** `@modelcontextprotocol/server-puppeteer`

**Purpose:** Automate web browsers, scrape websites, take screenshots

**Configuration:**
```json
{
  "puppeteer": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-puppeteer"],
    "env": {}
  }
}
```

**Use Cases:**
- Web scraping
- Automated testing
- Screenshot generation
- PDF generation from web pages

### Memory (Persistent Storage)

**Server:** `@modelcontextprotocol/server-memory`

**Purpose:** Store and retrieve information across sessions

**Configuration:**
```json
{
  "memory": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-memory"],
    "env": {}
  }
}
```

**Use Cases:**
- Remember user preferences
- Store project context
- Maintain conversation history
- Build knowledge base

### Fetch (HTTP Requests)

**Server:** `@modelcontextprotocol/server-fetch`

**Purpose:** Make HTTP requests to web APIs

**Configuration:**
```json
{
  "fetch": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-fetch"],
    "env": {}
  }
}
```

### AWS Services

**Server:** `@modelcontextprotocol/server-aws`

**Purpose:** Interact with AWS services (S3, EC2, Lambda, etc.)

**Configuration:**
```json
{
  "aws": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-aws"],
    "env": {
      "AWS_ACCESS_KEY_ID": "${AWS_ACCESS_KEY_ID}",
      "AWS_SECRET_ACCESS_KEY": "${AWS_SECRET_ACCESS_KEY}",
      "AWS_REGION": "${AWS_REGION}"
    }
  }
}
```

**Setup:**
1. Go to AWS IAM Console
2. Create new access key
3. Configure appropriate permissions
4. Add credentials to `.env`

### Docker Management

**Server:** `@modelcontextprotocol/server-docker`

**Purpose:** Manage Docker containers, images, networks

**Configuration:**
```json
{
  "docker": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-docker"],
    "env": {}
  }
}
```

**Requirements:**
- Docker daemon must be running
- User must have Docker permissions

### Kubernetes Management

**Server:** `@modelcontextprotocol/server-kubernetes`

**Purpose:** Manage Kubernetes clusters, pods, deployments

**Configuration:**
```json
{
  "kubernetes": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-kubernetes"],
    "env": {
      "KUBECONFIG": "${KUBECONFIG}"
    }
  }
}
```

**Requirements:**
- kubectl configured
- Valid kubeconfig file

### Sequential Thinking

**Server:** `@modelcontextprotocol/server-sequential-thinking`

**Purpose:** Enhanced reasoning and problem-solving capabilities

**Configuration:**
```json
{
  "sequential-thinking": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"],
    "env": {}
  }
}
```

### Sentry Error Tracking

**Server:** `@modelcontextprotocol/server-sentry`

**Purpose:** Monitor errors, track performance, manage issues

**Configuration:**
```json
{
  "sentry": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-sentry"],
    "env": {
      "SENTRY_AUTH_TOKEN": "${SENTRY_AUTH_TOKEN}",
      "SENTRY_ORG": "${SENTRY_ORG}"
    }
  }
}
```

## Environment Variables

### Using Environment Variable Substitution

MCP configurations support environment variable substitution using the `${VAR_NAME}` syntax:

```json
{
  "env": {
    "API_KEY": "${MY_API_KEY}"
  },
  "args": [
    "${DATABASE_URL}"
  ]
}
```

### Loading Environment Variables

**Option 1: .env file (Recommended)**

Create a `.env` file in your project root:

```bash
GITHUB_TOKEN=ghp_your_token_here
POSTGRES_CONNECTION_STRING=postgresql://user:pass@localhost:5432/db
```

**Option 2: Shell environment**

```bash
export GITHUB_TOKEN=ghp_your_token_here
export POSTGRES_CONNECTION_STRING=postgresql://user:pass@localhost:5432/db
```

**Option 3: System environment variables**

Add to `~/.bashrc`, `~/.zshrc`, or system environment:

```bash
echo 'export GITHUB_TOKEN=ghp_your_token_here' >> ~/.bashrc
source ~/.bashrc
```

## Security Best Practices

### 1. Never Commit Secrets

Add to `.gitignore`:

```gitignore
.env
.env.local
.env.*.local
**/mcp_config.json  # If it contains secrets
```

### 2. Use Environment Variables

Always use environment variable substitution for sensitive data:

**Good:**
```json
{
  "env": {
    "API_KEY": "${MY_API_KEY}"
  }
}
```

**Bad:**
```json
{
  "env": {
    "API_KEY": "sk-1234567890abcdef"
  }
}
```

### 3. Limit Filesystem Access

Only grant access to necessary directories:

```json
{
  "filesystem": {
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "${HOME}/projects/my-project",  // Specific project only
      "${HOME}/documents/work"        // Not entire home directory
    ]
  }
}
```

### 4. Use Least Privilege

Grant minimum required permissions:

- GitHub tokens: Only enable necessary scopes
- Database users: Read-only when possible
- AWS IAM: Specific resource permissions only

### 5. Rotate Credentials Regularly

- Change API keys every 90 days
- Use short-lived tokens when available
- Monitor access logs for unusual activity

### 6. Validate Configurations

Always validate before use:

```bash
node validate-mcp-config.js .claude/mcp_config.json
```

### 7. Use Separate Credentials for Development/Production

```bash
# .env.development
POSTGRES_CONNECTION_STRING=postgresql://localhost:5432/dev_db

# .env.production
POSTGRES_CONNECTION_STRING=postgresql://prod-host:5432/prod_db
```

### 8. Enable Two-Factor Authentication

Enable 2FA on all accounts:
- GitHub
- GitLab
- AWS
- Google Cloud
- Slack

### 9. Monitor and Audit

- Review MCP server logs regularly
- Monitor API usage
- Set up alerts for unusual patterns
- Regular security audits

### 10. Secure Storage

- Encrypt `.env` files at rest
- Use secret management tools:
  - HashiCorp Vault
  - AWS Secrets Manager
  - Azure Key Vault
  - Google Secret Manager

## Troubleshooting

### Server Won't Start

**Check 1: Validate Configuration**
```bash
node validate-mcp-config.js .claude/mcp_config.json
```

**Check 2: Verify Environment Variables**
```bash
# Check if variables are set
echo $GITHUB_TOKEN
echo $AWS_ACCESS_KEY_ID
```

**Check 3: Test Command Manually**
```bash
npx -y @modelcontextprotocol/server-github
```

### Connection Errors

**Database Connection Issues:**
```bash
# Test PostgreSQL connection
psql "${POSTGRES_CONNECTION_STRING}"

# Test SQLite file exists
ls -la "${SQLITE_DB_PATH}"
```

**Network Issues:**
```bash
# Test API endpoint
curl -H "Authorization: Bearer ${GITHUB_TOKEN}" https://api.github.com/user
```

### Permission Errors

**Filesystem Access:**
```bash
# Check directory permissions
ls -la /path/to/directory

# Make directory readable
chmod 755 /path/to/directory
```

**Docker Permissions:**
```bash
# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker
```

### Performance Issues

**Too Many Servers:**
- Disable unused servers
- Increase timeout values
- Limit concurrent servers

**Slow Responses:**
- Check network latency
- Verify database performance
- Review server logs

### Validation Errors

**Invalid JSON:**
```bash
# Use JSON linter
jsonlint .claude/mcp_config.json
```

**Missing Fields:**
- Ensure all required fields present
- Check for typos in field names
- Verify proper nesting

### Logs and Debugging

**Enable Debug Logging:**
```json
{
  "mcp": {
    "logLevel": "debug"
  }
}
```

**View Logs:**
```bash
# Claude Desktop logs (macOS)
tail -f ~/Library/Logs/Claude/mcp.log

# Claude Desktop logs (Linux)
tail -f ~/.config/Claude/logs/mcp.log

# VS Code logs
# View > Output > Select "MCP" from dropdown
```

## Advanced Topics

### Custom MCP Servers

You can create custom MCP servers:

```json
{
  "my-custom-server": {
    "command": "node",
    "args": ["/path/to/my-server.js"],
    "env": {
      "CUSTOM_CONFIG": "${MY_CONFIG}"
    }
  }
}
```

### Multiple Instances

Run multiple instances of the same server:

```json
{
  "postgres-main": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-postgres", "${DB_MAIN}"]
  },
  "postgres-analytics": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-postgres", "${DB_ANALYTICS}"]
  }
}
```

### Conditional Configuration

Use different configs for different environments:

```bash
# Development
cp mcp-config-examples/developer-config.json .claude/mcp_config.json

# Production
cp mcp-config-examples/minimal-config.json .claude/mcp_config.json
```

## Additional Resources

- [MCP Documentation](https://modelcontextprotocol.io)
- [Claude Documentation](https://docs.anthropic.com/claude)
- [GitHub: MCP Servers](https://github.com/modelcontextprotocol/servers)
- [Security Best Practices](https://docs.anthropic.com/claude/docs/security)

## Support

For issues and questions:
- GitHub Issues: https://github.com/modelcontextprotocol/servers/issues
- Discord Community: https://discord.gg/modelcontextprotocol
- Email Support: support@anthropic.com
