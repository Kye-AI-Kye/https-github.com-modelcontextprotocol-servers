#!/bin/bash

# Per-Repository MCP Setup Script
# Initializes MCP configuration for a specific repository

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="${REPO_ROOT:-$(pwd)}"
MCP_HOME="${MCP_HOME:-$HOME/.mcp}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

echo_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

echo_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

echo_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if global MCP is installed
check_global_installation() {
    echo_info "Checking global MCP installation..."

    if [ ! -d "$MCP_HOME" ]; then
        echo_error "Global MCP not found at $MCP_HOME"
        echo_info "Please run the global installation script first:"
        echo_info "  cd global-mcp-setup && ./install.sh"
        exit 1
    fi

    echo_success "Global MCP found"
}

# Initialize repository MCP directory
init_repo_mcp() {
    echo_info "Initializing repository MCP configuration..."

    local mcp_dir="$REPO_ROOT/.mcp"

    if [ -d "$mcp_dir" ]; then
        echo_warning "MCP directory already exists in this repository"
        read -p "Overwrite existing configuration? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            echo_info "Keeping existing configuration"
            return
        fi
    fi

    mkdir -p "$mcp_dir"

    # Copy templates
    cp "$SCRIPT_DIR/.mcp/config.json" "$mcp_dir/config.json"
    cp "$SCRIPT_DIR/.mcp/servers.json" "$mcp_dir/servers.json"

    echo_success "Repository MCP directory initialized"
}

# Detect repository type and suggest servers
detect_repo_type() {
    echo_info "Detecting repository type..."

    local suggested_servers=()

    # Check for package.json (Node.js/JavaScript)
    if [ -f "$REPO_ROOT/package.json" ]; then
        suggested_servers+=("filesystem" "git" "github")
        echo_info "Detected: Node.js/JavaScript project"
    fi

    # Check for requirements.txt or setup.py (Python)
    if [ -f "$REPO_ROOT/requirements.txt" ] || [ -f "$REPO_ROOT/setup.py" ] || [ -f "$REPO_ROOT/pyproject.toml" ]; then
        suggested_servers+=("filesystem" "git" "github")
        echo_info "Detected: Python project"
    fi

    # Check for Go files
    if [ -f "$REPO_ROOT/go.mod" ]; then
        suggested_servers+=("filesystem" "git" "github")
        echo_info "Detected: Go project"
    fi

    # Check for database files
    if find "$REPO_ROOT" -name "*.db" -o -name "*.sqlite" -o -name "*.sqlite3" 2>/dev/null | grep -q .; then
        suggested_servers+=("sqlite")
        echo_info "Detected: SQLite database files"
    fi

    # Check for docker-compose with postgres
    if [ -f "$REPO_ROOT/docker-compose.yml" ] || [ -f "$REPO_ROOT/docker-compose.yaml" ]; then
        if grep -q "postgres" "$REPO_ROOT/docker-compose.yml" "$REPO_ROOT/docker-compose.yaml" 2>/dev/null; then
            suggested_servers+=("postgres")
            echo_info "Detected: PostgreSQL in Docker Compose"
        fi
    fi

    if [ ${#suggested_servers[@]} -gt 0 ]; then
        echo_success "Suggested servers: ${suggested_servers[*]}"
        enable_servers "${suggested_servers[@]}"
    else
        echo_info "No specific project type detected, using default servers"
    fi
}

# Enable specific servers for this repository
enable_servers() {
    local servers=("$@")
    local servers_config="$REPO_ROOT/.mcp/servers.json"

    echo_info "Enabling servers: ${servers[*]}"

    # Update servers.json with enabled servers
    node -e "
        const fs = require('fs');
        const config = JSON.parse(fs.readFileSync('$servers_config', 'utf8'));

        const servers = '$*'.split(' ');
        servers.forEach(server => {
            if (config.servers[server]) {
                config.servers[server].enabled = true;
            }
        });

        fs.writeFileSync('$servers_config', JSON.stringify(config, null, 2));
    "

    echo_success "Servers enabled"
}

# Add .mcp to .gitignore
update_gitignore() {
    echo_info "Updating .gitignore..."

    local gitignore="$REPO_ROOT/.gitignore"

    if [ -f "$gitignore" ]; then
        if grep -q "^\.mcp/" "$gitignore" 2>/dev/null; then
            echo_info ".mcp already in .gitignore"
        else
            echo "" >> "$gitignore"
            echo "# MCP local configuration" >> "$gitignore"
            echo ".mcp/local.json" >> "$gitignore"
            echo ".mcp/secrets.json" >> "$gitignore"
            echo_success "Added .mcp to .gitignore"
        fi
    else
        echo "# MCP local configuration" > "$gitignore"
        echo ".mcp/local.json" >> "$gitignore"
        echo ".mcp/secrets.json" >> "$gitignore"
        echo_success "Created .gitignore with .mcp entries"
    fi
}

# Create README for the repository MCP setup
create_readme() {
    echo_info "Creating MCP README..."

    cat > "$REPO_ROOT/.mcp/README.md" << 'EOF'
# MCP Configuration for This Repository

This directory contains MCP (Model Context Protocol) server configuration for this repository.

## Files

- `config.json` - Main configuration file for repository-specific MCP settings
- `servers.json` - Server definitions and overrides for this repository
- `local.json` - Local overrides (gitignored, not committed)
- `secrets.json` - Secret values like API keys (gitignored, not committed)

## Usage

### Enable/Disable Servers

Use the mcp-cli tool:

```bash
# Enable a server for this repository
mcp-cli enable <server-name>

# Disable a server
mcp-cli disable <server-name>

# List available servers
mcp-cli list
```

### Per-Repository Overrides

You can override global server settings in `servers.json`:

```json
{
  "servers": {
    "github": {
      "enabled": true,
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    }
  }
}
```

### Local Configuration

Create `local.json` for machine-specific settings:

```json
{
  "servers": {
    "postgres": {
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://localhost:5432/mydb"
      }
    }
  }
}
```

## Configuration Priority

Configuration is merged in this order (later overrides earlier):
1. Global MCP configuration (`~/.mcp/`)
2. Repository configuration (`.mcp/servers.json`)
3. Local configuration (`.mcp/local.json`)
4. Environment variables

## Security

- Never commit `local.json` or `secrets.json`
- Use environment variable references for sensitive data
- Keep API keys in environment variables or local config
EOF

    echo_success "README created"
}

# Main setup flow
main() {
    echo_info "Per-Repository MCP Setup"
    echo_info "========================="
    echo_info "Repository: $REPO_ROOT"
    echo ""

    check_global_installation
    init_repo_mcp
    detect_repo_type
    update_gitignore
    create_readme

    echo ""
    echo_success "========================="
    echo_success "Repository MCP setup completed!"
    echo_success "========================="
    echo ""
    echo_info "Configuration directory: $REPO_ROOT/.mcp"
    echo ""
    echo_info "Next steps:"
    echo_info "  1. Review and edit .mcp/servers.json to configure servers"
    echo_info "  2. Use 'mcp-cli' to manage servers for this repository"
    echo_info "  3. Add any secret values to .mcp/local.json (not committed)"
}

# Run main setup
main "$@"
