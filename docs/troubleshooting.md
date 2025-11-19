# Troubleshooting Guide

Common issues and solutions for MCP servers and clients.

## Table of Contents

- [Installation Issues](#installation-issues)
- [Connection Problems](#connection-problems)
- [Configuration Errors](#configuration-errors)
- [Server-Specific Issues](#server-specific-issues)
- [Performance Problems](#performance-problems)
- [Security and Permission Issues](#security-and-permission-issues)
- [Debugging Tools](#debugging-tools)
- [Getting Help](#getting-help)

## Installation Issues

### npm Installation Fails

**Problem**: `npm install` fails with permission errors

**Symptoms**:
```
EACCES: permission denied, access '/usr/local/lib/node_modules'
```

**Solutions**:

**Option 1: Use npx (no installation)**
```bash
npx @modelcontextprotocol/server-filesystem /path/to/dir
```

**Option 2: Fix npm permissions**
```bash
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

**Option 3: Use nvm (recommended)**
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18
```

---

### Python Package Not Found

**Problem**: Server installed but not found

**Symptoms**:
```
ModuleNotFoundError: No module named 'mcp'
```

**Solutions**:

**Check installation:**
```bash
pip show mcp
python -m pip list | grep mcp
```

**Reinstall in user directory:**
```bash
pip install --user mcp
```

**Use virtual environment:**
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install mcp
```

**Verify Python version:**
```bash
python --version  # Should be 3.10+
```

---

### Command Not Found

**Problem**: Installed server command not recognized

**Symptoms**:
```
bash: mcp-server-filesystem: command not found
```

**Solutions**:

**Check PATH:**
```bash
echo $PATH
which npx
which node
```

**Add npm global bin to PATH:**
```bash
# macOS/Linux
export PATH="$(npm bin -g):$PATH"

# Or add to shell profile
echo 'export PATH="$(npm bin -g):$PATH"' >> ~/.bashrc
```

**Use full path:**
```bash
$(npm bin -g)/mcp-server-filesystem
```

**Verify installation:**
```bash
npm list -g --depth=0
```

## Connection Problems

### Server Not Connecting

**Problem**: Client can't connect to MCP server

**Symptoms**:
- No server indicator in client UI
- Timeout errors
- "Failed to start server" messages

**Diagnostic Steps**:

**1. Test server manually:**
```bash
# Run server directly
npx @modelcontextprotocol/server-filesystem /test/path

# Check for errors in output
```

**2. Verify configuration syntax:**
```bash
# Validate JSON
python -m json.tool config.json

# Or use jq
jq . config.json
```

**3. Check server logs:**
- Claude Desktop: `~/Library/Logs/Claude/` (Mac) or `%APPDATA%\Claude\logs\` (Windows)
- VS Code: Output panel → GitHub Copilot

**4. Verify command and args:**
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",  // Correct executable
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/absolute/path"  // Use absolute paths
      ]
    }
  }
}
```

**Common fixes:**
- Restart client application
- Use absolute paths instead of relative
- Check command exists: `which npx`
- Verify environment variables are set

---

### Connection Timeout

**Problem**: Server starts but times out during connection

**Symptoms**:
```
Error: Connection timeout after 30000ms
```

**Solutions**:

**Increase timeout:**
```json
{
  "mcpServers": {
    "slow-server": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-name"],
      "env": {
        "CONNECT_TIMEOUT": "60000"  // 60 seconds
      }
    }
  }
}
```

**Check server health:**
```bash
# Test server startup time
time npx @modelcontextprotocol/server-name
```

**Possible causes:**
- Slow network connection (if downloading package)
- Server initialization taking too long
- System resource constraints

---

### Server Crashes on Startup

**Problem**: Server starts then immediately crashes

**Symptoms**:
- Server process exits immediately
- "Server disconnected" errors
- No error messages visible

**Diagnostic Steps**:

**1. Run server with debug logging:**
```bash
DEBUG=mcp:* npx @modelcontextprotocol/server-name
```

**2. Check for missing dependencies:**
```bash
npm ls @modelcontextprotocol/sdk
```

**3. Verify Node.js version:**
```bash
node --version  # Should be 18+
```

**4. Check stderr output:**
```json
{
  "command": "bash",
  "args": [
    "-c",
    "npx @modelcontextprotocol/server-name 2> /tmp/server-errors.log"
  ]
}
```

Then check `/tmp/server-errors.log` for errors.

## Configuration Errors

### Invalid JSON Syntax

**Problem**: Configuration file has syntax errors

**Symptoms**:
```
SyntaxError: Unexpected token } in JSON
```

**Common mistakes:**

**Trailing commas:**
```json
{
  "mcpServers": {
    "filesystem": { /* ... */ },  // ❌ Remove this comma
  }
}
```

**Missing commas:**
```json
{
  "mcpServers": {
    "filesystem": { /* ... */ }
    "git": { /* ... */ }  // ❌ Add comma after previous object
  }
}
```

**Unquoted keys:**
```json
{
  mcpServers: { /* ... */ }  // ❌ Keys must be quoted
}
```

**Solution**: Use a JSON validator or linter:
```bash
python -m json.tool config.json
# or
npx jsonlint config.json
```

---

### Environment Variables Not Working

**Problem**: Server can't access environment variables

**Symptoms**:
```
Error: GITHUB_TOKEN not set
```

**Solutions**:

**1. Verify variable is set:**
```bash
echo $GITHUB_TOKEN
printenv | grep GITHUB
```

**2. Restart client after setting variables:**
```bash
export GITHUB_TOKEN=your_token
# Then restart Claude Desktop or VS Code
```

**3. Set in shell profile:**
```bash
# ~/.bashrc or ~/.zshrc
export GITHUB_TOKEN=your_token
export DATABASE_URL=postgresql://...

# Reload profile
source ~/.bashrc
```

**4. Use client-specific config:**

**Claude Desktop** - set in config:
```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "ghp_your_actual_token"
      }
    }
  }
}
```

---

### Path Issues

**Problem**: Server can't find files or directories

**Symptoms**:
```
Error: ENOENT: no such file or directory
```

**Solutions**:

**Use absolute paths:**
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/Users/username/Documents"  // Absolute path
    ]
  }
}
```

**Resolve ~ and variables:**
```bash
# Don't use ~ in JSON
# ❌ "~/Documents"
# ✅ "/Users/username/Documents"

# Or use workspace variable in VS Code
# ✅ "${workspaceFolder}/data"
```

**Windows path issues:**
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "C:/Users/username/Documents"  // Use forward slashes
      // or "C:\\Users\\username\\Documents"  // Escaped backslashes
    ]
  }
}
```

## Server-Specific Issues

### Filesystem Server

**Problem**: Access denied errors

**Solution**: Check directory permissions:
```bash
ls -la /path/to/directory
# Ensure user has read/write access

# Fix permissions if needed
chmod 755 /path/to/directory
```

**Problem**: Can't write files

**Solution**: Enable write mode:
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/path/to/dir",
      "--allow-write"  // Add this flag
    ]
  }
}
```

---

### Git Server

**Problem**: Repository not found

**Solution**: Run from repository directory:
```bash
# Ensure current directory is a git repository
git rev-parse --git-dir

# Or specify repository path
cd /path/to/repo
npx @modelcontextprotocol/server-git
```

**Problem**: Git commands fail

**Solution**: Verify git installation:
```bash
git --version
which git

# Ensure git is in PATH
export PATH="/usr/local/bin:$PATH"
```

---

### Database Servers

**Problem**: Connection refused

**Solution**: Check database is running:
```bash
# PostgreSQL
pg_isready
psql -h localhost -U user -d dbname

# MySQL
mysql -h localhost -u user -p

# MongoDB
mongo --eval "db.version()"
```

**Problem**: Authentication failed

**Solution**: Verify connection string:
```bash
# Test connection
psql postgresql://user:password@host:port/dbname

# Check credentials
echo $DATABASE_URL
```

---

### GitHub Server

**Problem**: API rate limit exceeded

**Solution**: Use authenticated token:
```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "ghp_yourtoken"  // Increases rate limit
    }
  }
}
```

**Problem**: Token insufficient permissions

**Solution**: Create new token with required scopes:
1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Generate new token (classic)
3. Select scopes: `repo`, `read:org`, `read:user`
4. Copy token and update configuration

## Performance Problems

### Slow Response Times

**Problem**: Server responds slowly

**Diagnostic**:
```bash
# Time server operations
time npx @modelcontextprotocol/server-filesystem /path

# Check system resources
top
htop
```

**Solutions**:

**Limit scope:**
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/specific/subdirectory"  // Smaller scope
    ]
  }
}
```

**Enable caching:**
```json
{
  "server": {
    "env": {
      "ENABLE_CACHE": "true",
      "CACHE_TTL": "3600"
    }
  }
}
```

**Reduce concurrent operations:**
```json
{
  "server": {
    "env": {
      "MAX_CONCURRENT_REQUESTS": "5"
    }
  }
}
```

---

### High Memory Usage

**Problem**: Server consuming too much memory

**Solutions**:

**Set memory limits:**
```json
{
  "server": {
    "command": "node",
    "args": [
      "--max-old-space-size=512",  // Limit to 512MB
      "/path/to/server.js"
    ]
  }
}
```

**Monitor memory:**
```bash
# Check process memory
ps aux | grep mcp

# Monitor in real-time
top -p $(pgrep -f mcp-server)
```

## Security and Permission Issues

### Access Denied

**Problem**: Permission errors when accessing files/directories

**Solutions**:

**Check file permissions:**
```bash
ls -la /path/to/file
stat /path/to/file
```

**Fix permissions:**
```bash
chmod 644 file.txt  # Read/write for owner
chmod 755 directory  # Execute permission for directory
```

**Run with correct user:**
```bash
# Verify current user
whoami
id

# Check file owner
ls -l /path/to/file
```

---

### Credential Errors

**Problem**: Authentication failures

**Solutions**:

**Test credentials manually:**
```bash
# Test GitHub token
curl -H "Authorization: token YOUR_TOKEN" https://api.github.com/user

# Test database
psql $DATABASE_URL
```

**Use secure credential storage:**
```bash
# macOS Keychain
security add-generic-password -a "$USER" -s "mcp-token" -w "your_token"
TOKEN=$(security find-generic-password -a "$USER" -s "mcp-token" -w)

# Linux secret-tool
secret-tool store --label="MCP Token" mcp token
TOKEN=$(secret-tool lookup mcp token)
```

## Debugging Tools

### MCP Inspector

Test servers interactively:

```bash
# Install
npm install -g @modelcontextprotocol/inspector

# Run with server
npx @modelcontextprotocol/inspector npx @modelcontextprotocol/server-filesystem /path

# Opens web interface for testing
```

### Debug Logging

**Enable verbose logging:**

```bash
# TypeScript servers
DEBUG=mcp:* npx @modelcontextprotocol/server-name

# Python servers
LOG_LEVEL=debug python -m mcp_server_name
```

**In configuration:**
```json
{
  "server": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-name"],
    "env": {
      "DEBUG": "mcp:*",
      "LOG_LEVEL": "debug"
    }
  }
}
```

### Log Files

**Check logs:**

**Claude Desktop:**
```bash
# macOS
tail -f ~/Library/Logs/Claude/mcp*.log

# Windows
type %APPDATA%\Claude\logs\mcp*.log
```

**VS Code:**
1. Open Output panel (View → Output)
2. Select "GitHub Copilot" or "MCP" from dropdown
3. Watch for errors

### Network Debugging

**Test connectivity:**
```bash
# Check if server listens on port
lsof -i :3000
netstat -an | grep 3000

# Test with curl
curl -v http://localhost:3000
```

## Common Error Messages

### "Cannot find module"

**Cause**: Missing dependencies

**Solution**:
```bash
npm install
# or
npm install @modelcontextprotocol/sdk
```

### "ECONNREFUSED"

**Cause**: Server not running or wrong host/port

**Solution**:
```bash
# Check server is running
ps aux | grep mcp-server

# Verify host and port
netstat -an | grep LISTEN
```

### "JSON Parse Error"

**Cause**: Invalid JSON in configuration or response

**Solution**:
```bash
# Validate config
python -m json.tool config.json

# Check for:
# - Trailing commas
# - Unquoted strings
# - Missing brackets
```

### "Timeout waiting for response"

**Cause**: Server taking too long to respond

**Solution**:
- Increase timeout in configuration
- Optimize server operations
- Check system resources
- Test server performance

## Getting Help

### Before Asking for Help

Gather this information:

1. **Version information:**
```bash
node --version
npm --version
python --version
```

2. **Configuration:**
```json
// Your mcpServers config (remove sensitive data)
```

3. **Error messages:**
```
// Full error output
```

4. **Steps to reproduce:**
- List exact steps that cause the issue

### Where to Get Help

**GitHub Discussions:**
- [MCP Discussions](https://github.com/orgs/modelcontextprotocol/discussions)
- Search existing discussions first
- Provide full context when posting

**GitHub Issues:**
- [Server Issues](https://github.com/modelcontextprotocol/servers/issues)
- Check if issue already reported
- Use issue templates

**Discord/Slack Communities:**
- Real-time help from community
- Share configuration (sanitized)

**Stack Overflow:**
- Tag: `model-context-protocol`
- Search existing questions

### Reporting Bugs

**Include:**
1. Server and client versions
2. Operating system and version
3. Configuration (sanitized)
4. Complete error messages
5. Steps to reproduce
6. Expected vs actual behavior

**Template:**
```markdown
**Environment:**
- OS: macOS 14.0
- Client: Claude Desktop 0.7.0
- Server: @modelcontextprotocol/server-filesystem@0.5.0
- Node.js: 18.17.0

**Configuration:**
```json
{
  "mcpServers": {
    "filesystem": { /* config */ }
  }
}
```

**Issue:**
Server fails to start with error: [error message]

**Steps to Reproduce:**
1. Install server
2. Configure in Claude Desktop
3. Restart application
4. Error appears in logs

**Expected:** Server should connect
**Actual:** Connection fails
```

## Next Steps

- [Configuration Guide](configuration.md) - Fix configuration issues
- [Security Guide](security.md) - Resolve security problems
- [Best Practices](best-practices.md) - Avoid common issues
- [FAQ](faq.md) - Quick answers to common questions

## Additional Resources

- [MCP Specification](https://modelcontextprotocol.io)
- [Server Repository](https://github.com/modelcontextprotocol/servers)
- [TypeScript SDK Docs](https://github.com/modelcontextprotocol/typescript-sdk)
- [Python SDK Docs](https://github.com/modelcontextprotocol/python-sdk)
