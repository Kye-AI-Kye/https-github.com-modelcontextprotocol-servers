# Quick Start Guide

Get up and running with the Cross-Repository MCP Server Setup System in 5 minutes.

## Prerequisites

Ensure you have installed:
- Node.js (v16 or higher)
- npm
- git

Check with:
```bash
node --version  # Should be v16+
npm --version
git --version
```

## Step-by-Step Setup

### Step 1: Global Installation (One-time setup)

Choose your platform:

#### macOS/Linux:
```bash
cd global-mcp-setup
chmod +x install.sh
./install.sh
```

#### Windows (PowerShell):
```powershell
cd global-mcp-setup
.\install.ps1
```

**What this does:**
- Creates `~/.mcp` directory
- Installs MCP server registry
- Configures Claude Desktop
- Sets up core servers (filesystem, git, etc.)

**Expected output:**
```
[INFO] Starting Global MCP Server Installation
[SUCCESS] All dependencies found
[SUCCESS] MCP directories created
[SUCCESS] Global registry initialized
[INFO] Installing filesystem...
[SUCCESS] filesystem installed successfully
...
[SUCCESS] Global MCP installation completed!
```

### Step 2: Install CLI Tool

```bash
cd mcp-cli
npm install
npm run build
npm link
```

**Verify installation:**
```bash
mcp --version
```

You should see the version number.

### Step 3: Initialize Your First Repository

Navigate to any repository:
```bash
cd /path/to/your/project
mcp init
```

**Expected output:**
```
✓ MCP initialized successfully

Next steps:
  1. Review .mcp/servers.json
  2. Enable servers: mcp enable <server>
  3. Configure environment variables in .mcp/local.json
```

### Step 4: Enable Servers

Enable the servers you need:

```bash
# For a typical development project
mcp enable filesystem git

# If you work with GitHub
mcp enable github

# For database projects
mcp enable sqlite
# or
mcp enable postgres
```

**View enabled servers:**
```bash
mcp list --enabled
```

### Step 5: Configure Secrets (Optional)

If you enabled servers that require configuration (like GitHub), add your credentials:

```bash
# Create local config file
cat > .mcp/local.json << 'EOF'
{
  "servers": {
    "github": {
      "env": {
        "GITHUB_TOKEN": "your-github-token-here"
      }
    }
  }
}
EOF
```

**Important:** `.mcp/local.json` is automatically added to `.gitignore` and will not be committed.

### Step 6: Verify Setup

Check everything is working:

```bash
mcp status --verbose
```

You should see:
- MCP Home: ✓ Initialized
- Global Configuration: ✓ Found
- Repository Configuration: ✓ Configured
- Installed Servers: List of your servers

### Step 7: Restart Claude Desktop

For the changes to take effect in Claude Desktop:

1. Quit Claude Desktop completely
2. Restart it
3. Your MCP servers are now available!

## Common First-Time Setups

### Setup for Web Development

```bash
cd my-web-project
mcp init
mcp enable filesystem git github
```

### Setup for Python Data Science

```bash
cd my-python-project
mcp init
mcp enable filesystem git sqlite memory
```

### Setup for Full-Stack Application

```bash
cd my-fullstack-app
mcp init
mcp enable filesystem git github postgres
# Configure postgres
echo '{"servers":{"postgres":{"env":{"POSTGRES_CONNECTION_STRING":"postgresql://localhost:5432/mydb"}}}}' > .mcp/local.json
```

## Verification Checklist

After setup, verify:

- [ ] `mcp --version` shows version number
- [ ] `mcp status` shows initialized MCP Home
- [ ] `.mcp/` directory exists in your repository
- [ ] `mcp list` shows your enabled servers
- [ ] Claude Desktop config file exists:
  - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
  - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
  - Linux: `~/.config/Claude/claude_desktop_config.json`

## What's Next?

Now that you're set up:

1. **Explore available servers:**
   ```bash
   mcp list --all
   mcp info <server-name>
   mcp search <keyword>
   ```

2. **Configure more repositories:**
   ```bash
   cd /another/project
   mcp init
   mcp enable <servers...>
   ```

3. **Keep servers updated:**
   ```bash
   mcp update --all
   ```

4. **Read the full documentation:**
   - [Main README](README.md) - Complete system documentation
   - [CLI README](mcp-cli/README.md) - CLI command reference
   - [Configuration Guide](CONFIGURATION.md) - Advanced configuration

## Troubleshooting Quick Fixes

### "mcp: command not found"

**Solution:**
```bash
# Re-run npm link
cd mcp-cli
npm link

# Or add npm global bin to PATH
export PATH="$(npm bin -g):$PATH"
```

### "Registry not found"

**Solution:**
```bash
# Run global installation again
cd global-mcp-setup
./install.sh  # or .\install.ps1 on Windows
```

### "Not in a repository"

**Solution:**
```bash
# Make sure you're in a repository directory
git init  # if needed
mcp init
```

### Servers not appearing in Claude Desktop

**Solution:**
1. Check config file exists:
   ```bash
   # macOS
   cat ~/Library/Application\ Support/Claude/claude_desktop_config.json
   ```

2. Restart Claude Desktop (quit completely, then restart)

3. Verify servers are enabled:
   ```bash
   mcp list --enabled
   ```

## Getting Help

- Run `mcp --help` for command help
- Run `mcp <command> --help` for specific command help
- Check `mcp status --verbose` for diagnostic info
- Review logs in `~/.mcp/logs/`

## Summary

You've successfully:
1. ✅ Installed MCP globally
2. ✅ Installed the CLI tool
3. ✅ Initialized a repository
4. ✅ Enabled MCP servers
5. ✅ Configured Claude Desktop

You're ready to use MCP servers across all your repositories!
