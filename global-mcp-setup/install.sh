#!/bin/bash

# Global MCP Server Installation Script
# This script installs MCP servers globally and configures Claude Desktop

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MCP_HOME="${MCP_HOME:-$HOME/.mcp}"
CLAUDE_CONFIG_DIR="${CLAUDE_CONFIG_DIR:-$HOME/Library/Application Support/Claude}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# Check for required dependencies
check_dependencies() {
    echo_info "Checking dependencies..."

    local missing_deps=()

    if ! command -v node &> /dev/null; then
        missing_deps+=("node")
    fi

    if ! command -v npm &> /dev/null; then
        missing_deps+=("npm")
    fi

    if ! command -v git &> /dev/null; then
        missing_deps+=("git")
    fi

    if [ ${#missing_deps[@]} -ne 0 ]; then
        echo_error "Missing required dependencies: ${missing_deps[*]}"
        echo_info "Please install the missing dependencies and try again."
        exit 1
    fi

    echo_success "All dependencies found"
}

# Create MCP directories
create_mcp_directories() {
    echo_info "Creating MCP directories..."

    mkdir -p "$MCP_HOME"/{servers,configs,logs}
    mkdir -p "$CLAUDE_CONFIG_DIR"

    echo_success "MCP directories created at $MCP_HOME"
}

# Initialize global registry
initialize_registry() {
    echo_info "Initializing global MCP registry..."

    cp "$SCRIPT_DIR/config/global-mcp-registry.json" "$MCP_HOME/global-mcp-registry.json"

    echo_success "Global registry initialized"
}

# Install MCP servers from registry
install_servers() {
    echo_info "Installing MCP servers..."

    local registry="$MCP_HOME/global-mcp-registry.json"

    if [ ! -f "$registry" ]; then
        echo_error "Registry file not found: $registry"
        exit 1
    fi

    # Parse registry and install each server
    local servers=$(node -p "
        const fs = require('fs');
        const registry = JSON.parse(fs.readFileSync('$registry', 'utf8'));
        registry.servers.map(s => s.name).join(' ');
    ")

    for server in $servers; do
        echo_info "Installing $server..."
        install_server "$server"
    done

    echo_success "All servers installed"
}

# Install a single MCP server
install_server() {
    local server_name="$1"
    local server_dir="$MCP_HOME/servers/$server_name"

    # Get server info from registry
    local server_info=$(node -p "
        const fs = require('fs');
        const registry = JSON.parse(fs.readFileSync('$MCP_HOME/global-mcp-registry.json', 'utf8'));
        const server = registry.servers.find(s => s.name === '$server_name');
        JSON.stringify(server);
    ")

    if [ "$server_info" = "undefined" ]; then
        echo_warning "Server $server_name not found in registry"
        return 1
    fi

    local repo_url=$(echo "$server_info" | node -p "JSON.parse(require('fs').readFileSync('/dev/stdin', 'utf8')).repository")
    local install_type=$(echo "$server_info" | node -p "JSON.parse(require('fs').readFileSync('/dev/stdin', 'utf8')).installType")

    mkdir -p "$server_dir"

    case "$install_type" in
        "git")
            if [ -d "$server_dir/.git" ]; then
                echo_info "Updating $server_name..."
                cd "$server_dir" && git pull
            else
                echo_info "Cloning $server_name..."
                git clone "$repo_url" "$server_dir"
            fi

            # Install dependencies if package.json exists
            if [ -f "$server_dir/package.json" ]; then
                cd "$server_dir" && npm install --production
            fi
            ;;
        "npm")
            cd "$server_dir"
            npm install "$repo_url" --production
            ;;
        *)
            echo_warning "Unknown install type: $install_type"
            return 1
            ;;
    esac

    echo_success "$server_name installed successfully"
}

# Configure Claude Desktop
configure_claude_desktop() {
    echo_info "Configuring Claude Desktop..."

    local claude_config="$CLAUDE_CONFIG_DIR/claude_desktop_config.json"
    local template="$SCRIPT_DIR/config/claude_desktop_config.json"

    # Backup existing config
    if [ -f "$claude_config" ]; then
        cp "$claude_config" "$claude_config.backup.$(date +%s)"
        echo_info "Backed up existing config"
    fi

    # Generate config from template
    cp "$template" "$claude_config"

    # Update paths in config
    if [[ "$OSTYPE" == "darwin"* ]]; then
        sed -i '' "s|\$MCP_HOME|$MCP_HOME|g" "$claude_config"
    else
        sed -i "s|\$MCP_HOME|$MCP_HOME|g" "$claude_config"
    fi

    echo_success "Claude Desktop configured"
}

# Main installation flow
main() {
    echo_info "Starting Global MCP Server Installation"
    echo_info "========================================"
    echo ""

    check_dependencies
    create_mcp_directories
    initialize_registry
    install_servers
    configure_claude_desktop

    echo ""
    echo_success "========================================"
    echo_success "Global MCP installation completed!"
    echo_success "========================================"
    echo ""
    echo_info "MCP Home: $MCP_HOME"
    echo_info "Claude Config: $CLAUDE_CONFIG_DIR"
    echo ""
    echo_info "Next steps:"
    echo_info "  1. Restart Claude Desktop to load the new configuration"
    echo_info "  2. Use 'mcp-cli' to manage your servers"
    echo_info "  3. Run 'setup-mcp.sh' in individual repositories for repo-specific configs"
}

# Run main installation
main "$@"
