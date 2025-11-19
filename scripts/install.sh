#!/usr/bin/env bash

################################################################################
# MCP Servers - Universal Installation Script
# Description: Installs and configures MCP servers with comprehensive error handling
# Usage: ./install.sh [--dry-run] [--verbose] [--help]
################################################################################

set -euo pipefail

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="${PROJECT_ROOT}/logs"
readonly LOG_FILE="${LOG_DIR}/install-$(date +%Y%m%d-%H%M%S).log"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly VERSION="1.0.0"

# Colors for output
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m' # No Color

# Flags
DRY_RUN=false
VERBOSE=false

################################################################################
# Logging Functions
################################################################################

log() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    echo "[${timestamp}] [${level}] ${message}" >> "$LOG_FILE"

    case "$level" in
        INFO)
            echo -e "${BLUE}ℹ ${message}${NC}"
            ;;
        SUCCESS)
            echo -e "${GREEN}✓ ${message}${NC}"
            ;;
        WARNING)
            echo -e "${YELLOW}⚠ ${message}${NC}"
            ;;
        ERROR)
            echo -e "${RED}✗ ${message}${NC}"
            ;;
    esac
}

log_verbose() {
    if [[ "$VERBOSE" == true ]]; then
        log INFO "$@"
    fi
}

################################################################################
# Utility Functions
################################################################################

show_help() {
    cat <<EOF
MCP Servers Installation Script v${VERSION}

USAGE:
    $0 [OPTIONS]

OPTIONS:
    --dry-run       Show what would be installed without making changes
    --verbose       Enable verbose logging
    --help          Show this help message

DESCRIPTION:
    Installs MCP servers and all dependencies with proper error handling
    and logging. Supports Node.js, Python, and Docker-based servers.

EXAMPLES:
    $0                      # Normal installation
    $0 --dry-run            # Preview installation steps
    $0 --verbose            # Detailed output

EOF
    exit 0
}

check_requirements() {
    log INFO "Checking system requirements..."

    local missing_deps=()

    # Check for required commands
    for cmd in node npm git; do
        if ! command -v "$cmd" &> /dev/null; then
            missing_deps+=("$cmd")
        fi
    done

    if [[ ${#missing_deps[@]} -gt 0 ]]; then
        log ERROR "Missing required dependencies: ${missing_deps[*]}"
        log INFO "Please install: ${missing_deps[*]}"
        return 1
    fi

    # Check Node.js version
    local node_version=$(node -v | sed 's/v//')
    local required_version="18.0.0"

    if ! version_compare "$node_version" "$required_version"; then
        log WARNING "Node.js version $node_version found. Recommended: >= $required_version"
    fi

    log SUCCESS "All system requirements met"
    return 0
}

version_compare() {
    local version1=$1
    local version2=$2

    if [[ "$(printf '%s\n' "$version1" "$version2" | sort -V | head -n1)" == "$version2" ]]; then
        return 0
    else
        return 1
    fi
}

create_directories() {
    log INFO "Creating necessary directories..."

    local dirs=(
        "$LOG_DIR"
        "$CONFIG_DIR"
        "${CONFIG_DIR}/backups"
    )

    for dir in "${dirs[@]}"; do
        if [[ "$DRY_RUN" == true ]]; then
            log INFO "[DRY RUN] Would create directory: $dir"
        else
            mkdir -p "$dir"
            log_verbose "Created directory: $dir"
        fi
    done

    log SUCCESS "Directories created"
}

install_dependencies() {
    log INFO "Installing npm dependencies..."

    if [[ ! -f "${PROJECT_ROOT}/package.json" ]]; then
        log WARNING "No package.json found. Skipping npm install."
        return 0
    fi

    cd "$PROJECT_ROOT"

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would run: npm install"
    else
        if [[ "$VERBOSE" == true ]]; then
            npm install
        else
            npm install --silent > /dev/null 2>&1
        fi
        log SUCCESS "Dependencies installed"
    fi
}

setup_configuration() {
    log INFO "Setting up configuration files..."

    local config_file="${CONFIG_DIR}/config.json"

    if [[ -f "$config_file" ]]; then
        log WARNING "Configuration file already exists: $config_file"
        log INFO "Creating backup..."
        cp "$config_file" "${config_file}.backup-$(date +%Y%m%d-%H%M%S)"
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would create configuration at: $config_file"
    else
        cat > "$config_file" <<'CONFIGEOF'
{
  "version": "1.0.0",
  "servers": [],
  "logging": {
    "level": "info",
    "file": "~/.config/mcp-servers/logs/mcp-servers.log"
  },
  "autoUpdate": false,
  "telemetry": false
}
CONFIGEOF
        log SUCCESS "Configuration created at: $config_file"
    fi
}

setup_environment() {
    log INFO "Setting up environment..."

    local shell_rc=""
    if [[ -n "${BASH_VERSION:-}" ]]; then
        shell_rc="${HOME}/.bashrc"
    elif [[ -n "${ZSH_VERSION:-}" ]]; then
        shell_rc="${HOME}/.zshrc"
    fi

    if [[ -n "$shell_rc" && -f "$shell_rc" ]]; then
        local env_line="export MCP_SERVERS_HOME=\"${CONFIG_DIR}\""

        if ! grep -q "MCP_SERVERS_HOME" "$shell_rc"; then
            if [[ "$DRY_RUN" == true ]]; then
                log INFO "[DRY RUN] Would add to $shell_rc: $env_line"
            else
                echo "" >> "$shell_rc"
                echo "# MCP Servers Configuration" >> "$shell_rc"
                echo "$env_line" >> "$shell_rc"
                log SUCCESS "Environment variable added to $shell_rc"
            fi
        else
            log_verbose "Environment variable already configured"
        fi
    fi
}

post_install_checks() {
    log INFO "Running post-installation checks..."

    # Verify installation
    if [[ -d "$CONFIG_DIR" ]]; then
        log SUCCESS "Configuration directory exists"
    else
        log ERROR "Configuration directory not found"
        return 1
    fi

    # Check permissions
    if [[ -w "$CONFIG_DIR" ]]; then
        log SUCCESS "Configuration directory is writable"
    else
        log ERROR "Configuration directory is not writable"
        return 1
    fi

    log SUCCESS "Post-installation checks passed"
}

cleanup() {
    log_verbose "Cleaning up temporary files..."
    # Add cleanup logic here if needed
}

################################################################################
# Main Installation Flow
################################################################################

main() {
    # Parse arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --dry-run)
                DRY_RUN=true
                shift
                ;;
            --verbose)
                VERBOSE=true
                shift
                ;;
            --help|-h)
                show_help
                ;;
            *)
                log ERROR "Unknown option: $1"
                show_help
                ;;
        esac
    done

    # Create log directory first
    mkdir -p "$LOG_DIR"

    # Start installation
    log INFO "Starting MCP Servers installation v${VERSION}..."

    if [[ "$DRY_RUN" == true ]]; then
        log WARNING "DRY RUN MODE - No changes will be made"
    fi

    # Run installation steps
    if ! check_requirements; then
        log ERROR "Requirements check failed"
        exit 1
    fi

    create_directories
    install_dependencies
    setup_configuration
    setup_environment

    if [[ "$DRY_RUN" == false ]]; then
        if post_install_checks; then
            log SUCCESS "Installation completed successfully!"
            log INFO "Log file: $LOG_FILE"
            log INFO "Configuration: $CONFIG_DIR"
            echo ""
            echo "Next steps:"
            echo "  1. Review configuration: $CONFIG_DIR/config.json"
            echo "  2. Run health check: ./scripts/health-check.sh"
            echo "  3. Restart your shell or run: source ~/.bashrc (or ~/.zshrc)"
        else
            log ERROR "Installation completed with errors"
            exit 1
        fi
    else
        log INFO "Dry run completed. Run without --dry-run to perform installation."
    fi
}

# Trap errors and cleanup
trap cleanup EXIT

# Run main function
main "$@"
