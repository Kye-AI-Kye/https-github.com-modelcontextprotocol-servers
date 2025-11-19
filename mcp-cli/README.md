# MCP CLI

A command-line tool for managing MCP (Model Context Protocol) servers across multiple repositories.

## Features

- Global and per-repository MCP server management
- Easy installation and updates of MCP servers
- Enable/disable servers with simple commands
- Configuration management with inheritance
- Server discovery and search
- Cross-platform support (Linux, macOS, Windows)

## Installation

### Prerequisites

- Node.js 16 or higher
- npm
- git

### Global Installation

```bash
cd mcp-cli
npm install
npm run build
npm link
```

This will make the `mcp` and `mcp-cli` commands available globally.

### Local Development

```bash
cd mcp-cli
npm install
npm run dev  # Watch mode for development
```

## Usage

### Basic Commands

```bash
# List all available servers
mcp list

# Install a server globally
mcp install filesystem --global

# Install multiple servers
mcp install filesystem git github --global

# Enable a server in current repository
mcp enable filesystem

# Disable a server
mcp disable filesystem

# Update servers
mcp update --all

# Show status
mcp status

# Show detailed server information
mcp info filesystem

# Search for servers
mcp search database
```

### Repository Management

```bash
# Initialize MCP in current repository
mcp init

# List repository servers
mcp list --local

# Enable a server for this repository only
mcp enable github

# Disable a server globally
mcp disable puppeteer --global
```

### Configuration

```bash
# Show current configuration
mcp config --show

# Edit global configuration
mcp config --edit --global

# Edit repository configuration
mcp config --edit
```

## Commands Reference

### `mcp install [servers...]`

Install one or more MCP servers.

**Options:**
- `-g, --global` - Install globally
- `-f, --force` - Force reinstall even if already installed

**Examples:**
```bash
mcp install filesystem git --global
mcp install sqlite --force
```

### `mcp list`

List available and installed MCP servers.

**Aliases:** `ls`

**Options:**
- `-a, --all` - Show all servers including disabled ones
- `-e, --enabled` - Show only enabled servers
- `-g, --global` - Show global servers
- `-l, --local` - Show local/repository servers

**Examples:**
```bash
mcp list --enabled
mcp list --global
mcp ls -a
```

### `mcp enable <servers...>`

Enable one or more MCP servers.

**Options:**
- `-g, --global` - Enable globally

**Examples:**
```bash
mcp enable filesystem git
mcp enable github --global
```

### `mcp disable <servers...>`

Disable one or more MCP servers.

**Options:**
- `-g, --global` - Disable globally

**Examples:**
```bash
mcp disable puppeteer
mcp disable slack --global
```

### `mcp update [servers...]`

Update MCP servers to latest version.

**Options:**
- `-a, --all` - Update all servers
- `-g, --global` - Update global servers

**Examples:**
```bash
mcp update filesystem
mcp update --all
```

### `mcp status`

Show status of MCP installation and servers.

**Options:**
- `-v, --verbose` - Show detailed status

**Examples:**
```bash
mcp status
mcp status --verbose
```

### `mcp info <server>`

Show detailed information about a server.

**Examples:**
```bash
mcp info github
mcp info postgres
```

### `mcp search <query>`

Search for MCP servers.

**Examples:**
```bash
mcp search database
mcp search git
```

### `mcp init`

Initialize MCP in current repository.

**Options:**
- `-f, --force` - Force initialization even if already initialized

**Examples:**
```bash
mcp init
mcp init --force
```

### `mcp config`

Manage MCP configuration.

**Options:**
- `-s, --show` - Show current configuration
- `-e, --edit` - Edit configuration
- `-g, --global` - Manage global configuration

**Examples:**
```bash
mcp config --show
mcp config --edit --global
```

## Configuration Files

### Global Configuration

Location varies by platform:
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux:** `~/.config/Claude/claude_desktop_config.json`

### Repository Configuration

Located in `.mcp/` directory:
- `.mcp/config.json` - Main configuration
- `.mcp/servers.json` - Server definitions
- `.mcp/local.json` - Local overrides (not committed)
- `.mcp/secrets.json` - Secret values (not committed)

## Configuration Priority

Configuration is merged in this order (later overrides earlier):
1. Global MCP configuration
2. Repository configuration (`.mcp/servers.json`)
3. Local configuration (`.mcp/local.json`)
4. Environment variables

## Environment Variables

- `MCP_HOME` - Override default MCP home directory (default: `~/.mcp`)
- `EDITOR` or `VISUAL` - Editor for `mcp config --edit` command

## Development

### Project Structure

```
mcp-cli/
├── src/
│   ├── cli.ts              # Main CLI entry point
│   ├── commands/           # Command implementations
│   │   ├── install.ts
│   │   ├── list.ts
│   │   ├── enable.ts
│   │   ├── disable.ts
│   │   ├── update.ts
│   │   ├── status.ts
│   │   └── config.ts
│   └── utils/              # Utility functions
│       ├── registry.ts     # Registry management
│       ├── repository.ts   # Repository operations
│       └── config.ts       # Configuration management
├── package.json
└── README.md
```

### Building

```bash
npm run build
```

### Testing

```bash
npm test
```

### Linting

```bash
npm run lint
npm run format
```

## Troubleshooting

### Command not found

If `mcp` command is not found after installation:
1. Make sure `npm link` was run successfully
2. Check that npm global bin directory is in your PATH
3. Try running `npm bin -g` to see the global bin directory

### Permission errors

If you encounter permission errors during global installation:
```bash
# On Unix-like systems
sudo npm link

# Or configure npm to use a different directory
npm config set prefix ~/.npm-global
export PATH=~/.npm-global/bin:$PATH
```

### Configuration not found

If configuration is not found:
1. Run `mcp status` to check installation
2. Run global installation: `cd global-mcp-setup && ./install.sh`
3. Initialize repository: `mcp init`

## License

MIT

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting PRs.
