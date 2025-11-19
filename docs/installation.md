# Installation Guide

This comprehensive guide covers installing MCP servers and clients across different platforms and environments.

## Table of Contents

- [System Requirements](#system-requirements)
- [Installing MCP Clients](#installing-mcp-clients)
- [Installing MCP Servers](#installing-mcp-servers)
- [Platform-Specific Instructions](#platform-specific-instructions)
- [SDK Installation](#sdk-installation)
- [Verification](#verification)

## System Requirements

### General Requirements

- **Operating System**: macOS 10.15+, Windows 10+, Linux (Ubuntu 20.04+, Debian 11+, etc.)
- **Memory**: Minimum 4GB RAM (8GB+ recommended)
- **Disk Space**: 500MB+ for MCP components and dependencies

### Language Runtimes

Depending on the servers you plan to use:

**For Node.js/TypeScript servers:**
- Node.js 18.0.0 or higher
- npm 9.0.0 or higher (or yarn/pnpm)

**For Python servers:**
- Python 3.10 or higher
- pip 23.0 or higher

**For other languages:**
- Java 17+ (for Java-based servers)
- .NET 8.0+ (for C# servers)
- Go 1.21+ (for Go servers)
- Ruby 3.0+ (for Ruby servers)

## Installing MCP Clients

### Claude Desktop (Recommended for Beginners)

Claude Desktop is the easiest way to start using MCP servers.

#### macOS

1. **Download** from [claude.ai/download](https://claude.ai/download)
2. **Open the DMG file** and drag Claude to Applications
3. **Launch Claude Desktop** from Applications
4. **Sign in** with your Anthropic account

#### Windows

1. **Download** the installer from [claude.ai/download](https://claude.ai/download)
2. **Run the installer** (.exe file)
3. **Follow the installation wizard**
4. **Launch Claude Desktop** from Start Menu
5. **Sign in** with your Anthropic account

#### Linux

Currently, Claude Desktop is not officially available for Linux, but you can use alternative clients or build from source.

### VS Code Extensions

#### Cline

```bash
# Install from VS Code Marketplace
# Or via command line:
code --install-extension saoudrizwan.claude-dev
```

#### Continue

```bash
# Install from VS Code Marketplace
code --install-extension continue.continue
```

### Command-Line Clients

For advanced users or server development:

```bash
# Install MCP inspector tool
npm install -g @modelcontextprotocol/inspector

# Run inspector
mcp-inspector
```

## Installing MCP Servers

### Installation Methods

MCP servers can be installed in several ways:

1. **Package managers** (npm, pip, etc.) - Recommended
2. **npx/uvx** - No installation required
3. **Docker containers** - Isolated environments
4. **From source** - For development

### Method 1: Package Managers

#### Node.js Servers (npm)

**Global installation:**
```bash
npm install -g @modelcontextprotocol/server-filesystem
npm install -g @modelcontextprotocol/server-git
npm install -g @modelcontextprotocol/server-github
```

**Project-specific installation:**
```bash
npm install @modelcontextprotocol/server-filesystem
```

#### Python Servers (pip)

**Global installation:**
```bash
pip install mcp-server-git
pip install mcp-server-sqlite
```

**Virtual environment (recommended):**
```bash
# Create virtual environment
python -m venv mcp-env

# Activate virtual environment
# On macOS/Linux:
source mcp-env/bin/activate
# On Windows:
mcp-env\Scripts\activate

# Install servers
pip install mcp-server-git
```

### Method 2: npx (Node.js - No Installation)

Use servers without installing them globally:

```bash
npx @modelcontextprotocol/server-filesystem /path/to/directory
```

This is useful for:
- Testing servers before installing
- Using servers occasionally
- Avoiding global installations

### Method 3: Docker

**Official Docker images** (when available):

```bash
# Pull image
docker pull modelcontextprotocol/server-filesystem

# Run container
docker run -v /your/local/path:/mcp/data modelcontextprotocol/server-filesystem
```

**Build custom Docker image:**

```dockerfile
FROM node:18-alpine

# Install server
RUN npm install -g @modelcontextprotocol/server-filesystem

# Expose MCP port
EXPOSE 3000

# Run server
CMD ["npx", "@modelcontextprotocol/server-filesystem", "/data"]
```

### Method 4: From Source

For development or customization:

```bash
# Clone repository
git clone https://github.com/modelcontextprotocol/servers.git
cd servers

# Install dependencies
npm install

# Build servers
npm run build

# Link for local development
cd src/filesystem
npm link
```

## Platform-Specific Instructions

### macOS

#### Prerequisites

**Install Homebrew** (if not already installed):
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

**Install Node.js:**
```bash
brew install node
```

**Install Python:**
```bash
brew install python@3.11
```

#### Configuration File Location

```
~/Library/Application Support/Claude/claude_desktop_config.json
```

#### Example Setup Script

```bash
#!/bin/bash

# Install Node.js and Python
brew install node python@3.11

# Install common MCP servers
npm install -g @modelcontextprotocol/server-filesystem
npm install -g @modelcontextprotocol/server-git
npm install -g @modelcontextprotocol/server-fetch

# Create config directory
mkdir -p ~/Library/Application\ Support/Claude

# Create basic configuration
cat > ~/Library/Application\ Support/Claude/claude_desktop_config.json << EOF
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "$HOME/Documents"]
    }
  }
}
EOF

echo "MCP setup complete!"
```

### Windows

#### Prerequisites

**Install Node.js:**
1. Download from [nodejs.org](https://nodejs.org)
2. Run installer and follow prompts
3. Verify: `node --version`

**Install Python:**
1. Download from [python.org](https://python.org)
2. Check "Add Python to PATH" during installation
3. Verify: `python --version`

#### Configuration File Location

```
%APPDATA%\Claude\claude_desktop_config.json
```

Full path example:
```
C:\Users\YourUsername\AppData\Roaming\Claude\claude_desktop_config.json
```

#### Example Setup Script (PowerShell)

```powershell
# Install common MCP servers
npm install -g @modelcontextprotocol/server-filesystem
npm install -g @modelcontextprotocol/server-git
npm install -g @modelcontextprotocol/server-fetch

# Create config directory
$configDir = "$env:APPDATA\Claude"
New-Item -ItemType Directory -Force -Path $configDir

# Create basic configuration
$config = @{
    mcpServers = @{
        filesystem = @{
            command = "npx"
            args = @("-y", "@modelcontextprotocol/server-filesystem", "$env:USERPROFILE\Documents")
        }
    }
} | ConvertTo-Json -Depth 10

Set-Content -Path "$configDir\claude_desktop_config.json" -Value $config

Write-Host "MCP setup complete!"
```

### Linux

#### Prerequisites

**Ubuntu/Debian:**
```bash
# Update package list
sudo apt update

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Python
sudo apt install -y python3.11 python3-pip

# Verify installations
node --version
python3 --version
```

**Fedora/RHEL:**
```bash
# Install Node.js
sudo dnf install nodejs

# Install Python
sudo dnf install python3.11

# Verify installations
node --version
python3 --version
```

**Arch Linux:**
```bash
# Install Node.js and Python
sudo pacman -S nodejs npm python python-pip

# Verify installations
node --version
python --version
```

#### Configuration

Since Claude Desktop isn't available for Linux, use alternative clients:

**With Cline (VS Code):**
1. Install VS Code
2. Install Cline extension
3. Configure in VS Code settings

**With custom client:**
Create configuration at: `~/.config/mcp/config.json`

## SDK Installation

### TypeScript SDK

```bash
# For server development
npm install @modelcontextprotocol/sdk

# For client development
npm install @modelcontextprotocol/sdk
```

### Python SDK

```bash
# For server development
pip install mcp

# Or with development dependencies
pip install mcp[dev]
```

### C# SDK

```bash
dotnet add package ModelContextProtocol.SDK
```

### Other SDKs

- **Java**: Add Maven/Gradle dependency (see Java SDK docs)
- **Go**: `go get github.com/modelcontextprotocol/go-sdk`
- **Rust**: Add to Cargo.toml
- **Ruby**: `gem install mcp`

## Verification

### Verify Node.js Installation

```bash
node --version  # Should show v18.0.0 or higher
npm --version   # Should show 9.0.0 or higher
```

### Verify Python Installation

```bash
python --version  # Should show 3.10.0 or higher
pip --version     # Should show 23.0 or higher
```

### Verify MCP Server Installation

**Test Node.js server:**
```bash
npx @modelcontextprotocol/server-filesystem --help
```

**Test Python server:**
```bash
python -m mcp_server_git --help
```

### Verify Client Configuration

1. **Open your MCP client** (e.g., Claude Desktop)
2. **Check for MCP indicators** in the UI
3. **Look for connected servers** in settings/status
4. **Test with a simple command**: "List available tools"

### Check Logs

**Claude Desktop logs:**

- **macOS**: `~/Library/Logs/Claude/`
- **Windows**: `%APPDATA%\Claude\logs\`

**Server logs:**

Most servers output logs to stdout/stderr. Check your client's log viewer or terminal output.

## Common Installation Issues

### Issue: Command Not Found

**Problem**: `npx` or `npm` not recognized

**Solution**:
```bash
# Verify Node.js installation
which node
which npm

# If not found, reinstall Node.js
# Or add to PATH:
export PATH="/usr/local/bin:$PATH"
```

### Issue: Permission Denied

**Problem**: Cannot install globally on macOS/Linux

**Solution**:
```bash
# Option 1: Use npx (no installation needed)
npx @modelcontextprotocol/server-filesystem

# Option 2: Fix npm permissions
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc

# Option 3: Use sudo (not recommended)
sudo npm install -g @modelcontextprotocol/server-filesystem
```

### Issue: Python Module Not Found

**Problem**: Installed package not found

**Solution**:
```bash
# Verify pip installation path
pip show mcp-server-git

# Use python -m to run
python -m mcp_server_git

# Or ensure pip bin directory is in PATH
export PATH="$HOME/.local/bin:$PATH"
```

### Issue: Windows Path Issues

**Problem**: Spaces in paths causing errors

**Solution**: Use quotes in configuration:
```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "C:\\Users\\My Name\\Documents"]
}
```

## Next Steps

After installation:

1. **Configure your servers** - See [Configuration Guide](configuration.md)
2. **Test basic functionality** - See [Getting Started](getting-started.md)
3. **Explore available servers** - See [Server Reference](server-reference.md)
4. **Build custom servers** - See [Development Guide](custom-server-development.md)

## Getting Help

- **Installation issues**: [GitHub Discussions](https://github.com/orgs/modelcontextprotocol/discussions)
- **Platform-specific help**: Check your OS community forums
- **Server-specific issues**: Open issue in server repository

## Additional Resources

- [Official Documentation](https://modelcontextprotocol.io)
- [Troubleshooting Guide](troubleshooting.md)
- [Configuration Guide](configuration.md)
- [Best Practices](best-practices.md)
