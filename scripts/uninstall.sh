#!/usr/bin/env bash

################################################################################
# MCP Servers - Uninstall Script
# Description: Cleanly removes MCP servers and all associated data
# Usage: ./uninstall.sh [--keep-data] [--dry-run] [--verbose] [--help]
################################################################################

set -euo pipefail

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="${PROJECT_ROOT}/logs"
readonly LOG_FILE="${LOG_DIR}/uninstall-$(date +%Y%m%d-%H%M%S).log"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly VERSION="1.0.0"

# Colors
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m'

# Flags
DRY_RUN=false
VERBOSE=false
KEEP_DATA=false
CONFIRMED=false

################################################################################
# Logging Functions
################################################################################

log() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    mkdir -p "$LOG_DIR" 2>/dev/null || true
    echo "[${timestamp}] [${level}] ${message}" >> "$LOG_FILE" 2>/dev/null || true

    case "$level" in
        INFO)    echo -e "${BLUE}ℹ ${message}${NC}" ;;
        SUCCESS) echo -e "${GREEN}✓ ${message}${NC}" ;;
        WARNING) echo -e "${YELLOW}⚠ ${message}${NC}" ;;
        ERROR)   echo -e "${RED}✗ ${message}${NC}" ;;
    esac
}

log_verbose() {
    [[ "$VERBOSE" == true ]] && log INFO "$@"
}

################################################################################
# Utility Functions
################################################################################

show_help() {
    cat <<EOF
MCP Servers Uninstall Script v${VERSION}

USAGE:
    $0 [OPTIONS]

OPTIONS:
    --keep-data     Keep user data and configuration files
    --dry-run       Show what would be removed without making changes
    --verbose       Enable verbose logging
    --yes           Skip confirmation prompt
    --help          Show this help message

DESCRIPTION:
    Completely removes MCP servers and all associated files.
    Creates a final backup before uninstallation.

EXAMPLES:
    $0                      # Uninstall with confirmation
    $0 --keep-data          # Uninstall but keep config
    $0 --dry-run            # Preview what will be removed
    $0 --yes                # Uninstall without confirmation

WARNING:
    This will remove all MCP servers data and configurations.
    Make sure to backup any important data before proceeding.

EOF
    exit 0
}

confirm_uninstall() {
    if [[ "$CONFIRMED" == true ]]; then
        return 0
    fi

    echo ""
    echo -e "${YELLOW}WARNING: This will uninstall MCP Servers and remove:${NC}"
    echo "  - All installed packages"
    echo "  - Configuration files in: $CONFIG_DIR"
    echo "  - Environment variables"
    echo "  - Log files"

    if [[ "$KEEP_DATA" == false ]]; then
        echo -e "${RED}  - All user data and backups${NC}"
    else
        echo -e "${GREEN}  - User data will be preserved${NC}"
    fi

    echo ""
    read -p "Are you sure you want to continue? (yes/no): " response

    if [[ "$response" != "yes" ]]; then
        log INFO "Uninstallation cancelled by user"
        exit 0
    fi
}

create_final_backup() {
    if [[ "$KEEP_DATA" == true ]]; then
        log INFO "Skipping backup (--keep-data specified)"
        return 0
    fi

    log INFO "Creating final backup before uninstallation..."

    local backup_dir="${HOME}/.mcp-servers-backup-$(date +%Y%m%d-%H%M%S)"

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would create backup at: $backup_dir"
        return 0
    fi

    mkdir -p "$backup_dir"

    # Backup configuration
    if [[ -d "$CONFIG_DIR" ]]; then
        cp -r "$CONFIG_DIR" "$backup_dir/" 2>/dev/null || true
        log_verbose "Backed up configuration"
    fi

    # Backup logs
    if [[ -d "$LOG_DIR" ]]; then
        cp -r "$LOG_DIR" "$backup_dir/" 2>/dev/null || true
        log_verbose "Backed up logs"
    fi

    log SUCCESS "Final backup created at: $backup_dir"
    echo "$backup_dir" > /tmp/mcp-servers-last-backup
}

stop_running_services() {
    log INFO "Stopping running services..."

    # Check for running Node processes related to MCP
    local mcp_processes=$(pgrep -f "mcp-server" || true)

    if [[ -n "$mcp_processes" ]]; then
        if [[ "$DRY_RUN" == true ]]; then
            log INFO "[DRY RUN] Would stop processes: $mcp_processes"
        else
            log WARNING "Stopping MCP processes..."
            pkill -f "mcp-server" || true
            sleep 2
            log SUCCESS "Processes stopped"
        fi
    else
        log_verbose "No running MCP processes found"
    fi
}

remove_npm_packages() {
    log INFO "Removing npm packages..."

    cd "$PROJECT_ROOT"

    if [[ ! -d "node_modules" ]]; then
        log_verbose "No node_modules directory found"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would remove node_modules"
    else
        rm -rf node_modules
        rm -f package-lock.json
        log SUCCESS "npm packages removed"
    fi
}

remove_global_packages() {
    log INFO "Checking global npm packages..."

    local global_packages=()

    # Check if any MCP-related global packages are installed
    if npm list -g 2>/dev/null | grep -q "mcp-"; then
        mapfile -t global_packages < <(npm list -g --depth=0 2>/dev/null | grep "mcp-" | cut -d' ' -f2 | cut -d'@' -f1)
    fi

    if [[ ${#global_packages[@]} -gt 0 ]]; then
        if [[ "$DRY_RUN" == true ]]; then
            log INFO "[DRY RUN] Would remove global packages: ${global_packages[*]}"
        else
            for package in "${global_packages[@]}"; do
                log_verbose "Removing global package: $package"
                npm uninstall -g "$package" --silent
            done
            log SUCCESS "Global packages removed"
        fi
    else
        log_verbose "No global MCP packages found"
    fi
}

remove_configuration() {
    log INFO "Removing configuration files..."

    if [[ "$KEEP_DATA" == true ]]; then
        log INFO "Keeping configuration (--keep-data specified)"
        return 0
    fi

    if [[ ! -d "$CONFIG_DIR" ]]; then
        log_verbose "No configuration directory found"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would remove: $CONFIG_DIR"
    else
        rm -rf "$CONFIG_DIR"
        log SUCCESS "Configuration removed"
    fi
}

remove_environment_variables() {
    log INFO "Removing environment variables..."

    local shell_files=(
        "${HOME}/.bashrc"
        "${HOME}/.zshrc"
        "${HOME}/.profile"
    )

    for shell_file in "${shell_files[@]}"; do
        if [[ ! -f "$shell_file" ]]; then
            continue
        fi

        if grep -q "MCP_SERVERS_HOME" "$shell_file"; then
            if [[ "$DRY_RUN" == true ]]; then
                log INFO "[DRY RUN] Would remove MCP_SERVERS_HOME from: $shell_file"
            else
                # Create backup
                cp "$shell_file" "${shell_file}.backup-$(date +%Y%m%d-%H%M%S)"

                # Remove MCP-related lines
                sed -i.tmp '/# MCP Servers Configuration/d' "$shell_file"
                sed -i.tmp '/MCP_SERVERS_HOME/d' "$shell_file"
                rm -f "${shell_file}.tmp"

                log_verbose "Cleaned: $shell_file"
            fi
        fi
    done

    log SUCCESS "Environment variables removed"
}

remove_logs() {
    log INFO "Removing log files..."

    if [[ "$KEEP_DATA" == true ]]; then
        log INFO "Keeping logs (--keep-data specified)"
        return 0
    fi

    # Save current log file location before removing
    local current_log="$LOG_FILE"

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would remove: $LOG_DIR"
    else
        # Copy current log to temp location
        local temp_log="/tmp/mcp-uninstall-$(date +%Y%m%d-%H%M%S).log"
        cp "$current_log" "$temp_log" 2>/dev/null || true

        rm -rf "$LOG_DIR"

        log SUCCESS "Logs removed (saved to: $temp_log)"
    fi
}

verify_removal() {
    log INFO "Verifying uninstallation..."

    local issues=()

    # Check if files still exist
    if [[ "$KEEP_DATA" == false ]]; then
        [[ -d "$CONFIG_DIR" ]] && issues+=("Configuration directory still exists")
        [[ -d "$LOG_DIR" ]] && issues+=("Log directory still exists")
    fi

    [[ -d "${PROJECT_ROOT}/node_modules" ]] && issues+=("node_modules still exists")

    if [[ ${#issues[@]} -gt 0 ]]; then
        log WARNING "Some items were not removed:"
        for issue in "${issues[@]}"; do
            log WARNING "  - $issue"
        done
    else
        log SUCCESS "All components successfully removed"
    fi
}

show_summary() {
    echo ""
    log INFO "Uninstallation Summary:"
    echo ""
    echo "Removed:"
    echo "  ✓ npm packages and dependencies"
    echo "  ✓ Environment variables"

    if [[ "$KEEP_DATA" == false ]]; then
        echo "  ✓ Configuration files"
        echo "  ✓ Log files"
        echo "  ✓ User data"
    else
        echo "  ⊙ Configuration preserved"
        echo "  ⊙ User data preserved"
    fi

    if [[ -f /tmp/mcp-servers-last-backup ]]; then
        local backup_location=$(cat /tmp/mcp-servers-last-backup)
        echo ""
        echo "Final backup saved to: $backup_location"
    fi

    echo ""
    echo "To reinstall MCP Servers, run: ./scripts/install.sh"
    echo ""
}

################################################################################
# Main Uninstall Flow
################################################################################

main() {
    # Parse arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --keep-data)
                KEEP_DATA=true
                shift
                ;;
            --dry-run)
                DRY_RUN=true
                shift
                ;;
            --verbose)
                VERBOSE=true
                shift
                ;;
            --yes|-y)
                CONFIRMED=true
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

    # Start uninstallation
    log INFO "Starting MCP Servers uninstallation v${VERSION}..."

    if [[ "$DRY_RUN" == true ]]; then
        log WARNING "DRY RUN MODE - No changes will be made"
    else
        confirm_uninstall
    fi

    # Run uninstallation steps
    create_final_backup
    stop_running_services
    remove_npm_packages
    remove_global_packages
    remove_configuration
    remove_environment_variables
    remove_logs

    if [[ "$DRY_RUN" == false ]]; then
        verify_removal
        show_summary

        log SUCCESS "Uninstallation completed!"
        log INFO "Please restart your shell for changes to take effect"
    else
        log INFO "Dry run completed. Run without --dry-run to perform uninstallation."
    fi
}

# Run main function
main "$@"
