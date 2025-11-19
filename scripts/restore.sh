#!/usr/bin/env bash

################################################################################
# MCP Servers - Restore Script
# Description: Restores MCP servers from backup
# Usage: ./restore.sh [BACKUP_PATH] [--dry-run] [--force] [--help]
################################################################################

set -euo pipefail

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="${PROJECT_ROOT}/logs"
readonly LOG_FILE="${LOG_DIR}/restore-$(date +%Y%m%d-%H%M%S).log"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly BACKUP_ROOT="${HOME}/.mcp-servers-backups"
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
FORCE=false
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
    echo "[${timestamp}] [${level}] ${message}" >> "$LOG_FILE"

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
MCP Servers Restore Script v${VERSION}

USAGE:
    $0 [BACKUP_PATH] [OPTIONS]

ARGUMENTS:
    BACKUP_PATH     Path to backup file or directory
                    (If not specified, uses last backup)

OPTIONS:
    --dry-run       Show what would be restored without making changes
    --verbose       Enable verbose logging
    --force         Skip confirmation prompt
    --help          Show this help message

DESCRIPTION:
    Restores MCP servers configuration and data from a backup.
    Creates a pre-restore backup of current state.

EXAMPLES:
    $0                                          # Restore from last backup
    $0 ~/.mcp-servers-backups/backup-*.tar.gz   # Restore specific backup
    $0 --dry-run                                # Preview restore
    $0 --force                                  # Skip confirmation

RESTORE PROCESS:
    1. Validates backup integrity
    2. Creates pre-restore backup of current state
    3. Stops running services
    4. Restores files and configurations
    5. Verifies restored installation
    6. Restarts services

EOF
    exit 0
}

find_last_backup() {
    if [[ -f "${BACKUP_ROOT}/.last-backup" ]]; then
        local last_backup=$(cat "${BACKUP_ROOT}/.last-backup")
        if [[ -e "$last_backup" ]]; then
            echo "$last_backup"
            return 0
        fi
    fi

    # Find most recent backup
    local latest=$(find "$BACKUP_ROOT" -maxdepth 1 \( -name "backup-*.tar.gz" -o -name "backup-*" -type d \) 2>/dev/null | sort -r | head -n1)

    if [[ -n "$latest" ]]; then
        echo "$latest"
        return 0
    fi

    return 1
}

validate_backup() {
    local backup_path="$1"

    log INFO "Validating backup..."

    if [[ ! -e "$backup_path" ]]; then
        log ERROR "Backup not found: $backup_path"
        return 1
    fi

    # Check if it's a compressed backup
    if [[ "$backup_path" == *.tar.gz ]]; then
        if ! tar -tzf "$backup_path" > /dev/null 2>&1; then
            log ERROR "Backup archive is corrupted or invalid"
            return 1
        fi
        log_verbose "Backup archive is valid"
    elif [[ -d "$backup_path" ]]; then
        if [[ ! -f "${backup_path}/MANIFEST.txt" ]]; then
            log WARNING "Backup manifest not found (old backup format?)"
        fi
        log_verbose "Backup directory is valid"
    else
        log ERROR "Unknown backup format"
        return 1
    fi

    log SUCCESS "Backup validation passed"
    return 0
}

show_backup_info() {
    local backup_path="$1"
    local temp_dir=""

    log INFO "Backup Information:"

    # Extract manifest if compressed
    if [[ "$backup_path" == *.tar.gz ]]; then
        temp_dir=$(mktemp -d)
        tar -xzf "$backup_path" -C "$temp_dir" --wildcards "*/MANIFEST.txt" 2>/dev/null || true
        local manifest=$(find "$temp_dir" -name "MANIFEST.txt" 2>/dev/null | head -n1)
    else
        local manifest="${backup_path}/MANIFEST.txt"
    fi

    if [[ -f "$manifest" ]]; then
        cat "$manifest"
    else
        echo "  No manifest available"
        echo "  Backup: $backup_path"
    fi

    # Cleanup temp directory
    [[ -n "$temp_dir" ]] && rm -rf "$temp_dir"
}

confirm_restore() {
    if [[ "$CONFIRMED" == true ]]; then
        return 0
    fi

    echo ""
    echo -e "${YELLOW}WARNING: This will restore from backup and replace:${NC}"
    echo "  - Current configuration files"
    echo "  - User data"
    echo "  - Package files"
    echo ""
    echo "A pre-restore backup will be created automatically."
    echo ""
    read -p "Are you sure you want to continue? (yes/no): " response

    if [[ "$response" != "yes" ]]; then
        log INFO "Restore cancelled by user"
        exit 0
    fi
}

create_pre_restore_backup() {
    log INFO "Creating pre-restore backup of current state..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would create pre-restore backup"
        return 0
    fi

    # Use backup script if available
    if [[ -x "${SCRIPT_DIR}/backup.sh" ]]; then
        "${SCRIPT_DIR}/backup.sh" --compress --verbose > /dev/null 2>&1 || {
            log WARNING "Pre-restore backup failed, continuing anyway..."
            return 0
        }
        log SUCCESS "Pre-restore backup created"
    else
        # Simple manual backup
        local pre_restore_dir="${BACKUP_ROOT}/pre-restore-$(date +%Y%m%d-%H%M%S)"
        mkdir -p "$pre_restore_dir"

        [[ -d "$CONFIG_DIR" ]] && cp -r "$CONFIG_DIR" "${pre_restore_dir}/" 2>/dev/null || true

        log_verbose "Created simple pre-restore backup: $pre_restore_dir"
    fi
}

stop_services() {
    log INFO "Stopping running services..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would stop MCP services"
        return 0
    fi

    # Stop MCP processes
    local mcp_processes=$(pgrep -f "mcp-server" || true)

    if [[ -n "$mcp_processes" ]]; then
        log_verbose "Stopping MCP processes..."
        pkill -f "mcp-server" || true
        sleep 2
        log SUCCESS "Services stopped"
    else
        log_verbose "No services running"
    fi
}

extract_backup() {
    local backup_path="$1"
    local extract_dir=""

    if [[ "$backup_path" == *.tar.gz ]]; then
        log INFO "Extracting backup archive..."

        if [[ "$DRY_RUN" == true ]]; then
            log INFO "[DRY RUN] Would extract: $backup_path"
            echo "$backup_path"
            return 0
        fi

        extract_dir=$(mktemp -d)
        tar -xzf "$backup_path" -C "$extract_dir"

        # Find the actual backup directory
        local backup_dir=$(find "$extract_dir" -mindepth 1 -maxdepth 1 -type d | head -n1)

        if [[ -z "$backup_dir" ]]; then
            log ERROR "Failed to extract backup"
            rm -rf "$extract_dir"
            return 1
        fi

        log_verbose "Extracted to: $backup_dir"
        echo "$backup_dir"
    else
        echo "$backup_path"
    fi
}

restore_configuration() {
    local backup_dir="$1"
    local config_backup="${backup_dir}/config"

    log INFO "Restoring configuration files..."

    if [[ ! -d "$config_backup" ]]; then
        log WARNING "No configuration files in backup"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would restore: $config_backup -> $CONFIG_DIR"
        return 0
    fi

    # Remove current config (already backed up)
    rm -rf "$CONFIG_DIR"

    # Restore from backup
    mkdir -p "$(dirname "$CONFIG_DIR")"
    cp -r "$config_backup" "$CONFIG_DIR"

    log SUCCESS "Configuration restored"
}

restore_package_files() {
    local backup_dir="$1"
    local pkg_backup="${backup_dir}/packages"

    log INFO "Restoring package files..."

    if [[ ! -d "$pkg_backup" ]]; then
        log WARNING "No package files in backup"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would restore package files"
        return 0
    fi

    # Restore package files
    for file in "$pkg_backup"/*; do
        if [[ -f "$file" ]]; then
            cp "$file" "$PROJECT_ROOT/"
            log_verbose "Restored: $(basename "$file")"
        fi
    done

    log SUCCESS "Package files restored"
}

restore_source_code() {
    local backup_dir="$1"
    local src_backup="${backup_dir}/source"

    log INFO "Restoring source code..."

    if [[ ! -d "$src_backup" ]]; then
        log_verbose "No source code in backup"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would restore source code"
        return 0
    fi

    # Restore source directories
    for dir in "$src_backup"/*; do
        if [[ -d "$dir" ]]; then
            local dirname=$(basename "$dir")
            rm -rf "${PROJECT_ROOT}/${dirname}"
            cp -r "$dir" "${PROJECT_ROOT}/"
            log_verbose "Restored: $dirname"
        fi
    done

    log SUCCESS "Source code restored"
}

restore_dependencies() {
    local backup_dir="$1"
    local deps_backup="${backup_dir}/node_modules.tar.gz"

    log INFO "Restoring dependencies..."

    if [[ ! -f "$deps_backup" ]]; then
        log INFO "No dependencies in backup, will reinstall from package.json"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would restore: node_modules"
        return 0
    fi

    # Extract node_modules
    tar -xzf "$deps_backup" -C "$PROJECT_ROOT" 2>/dev/null || {
        log WARNING "Failed to restore dependencies, will reinstall"
        return 0
    }

    log SUCCESS "Dependencies restored"
}

reinstall_dependencies() {
    log INFO "Reinstalling dependencies..."

    if [[ ! -f "${PROJECT_ROOT}/package.json" ]]; then
        log_verbose "No package.json found, skipping"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would run: npm install"
        return 0
    fi

    cd "$PROJECT_ROOT"

    if [[ "$VERBOSE" == true ]]; then
        npm install
    else
        npm install --silent
    fi

    log SUCCESS "Dependencies reinstalled"
}

verify_restore() {
    log INFO "Verifying restore..."

    local issues=()

    # Check configuration
    if [[ ! -d "$CONFIG_DIR" ]]; then
        issues+=("Configuration directory not found")
    fi

    # Check package.json
    if [[ ! -f "${PROJECT_ROOT}/package.json" ]]; then
        issues+=("package.json not found")
    fi

    if [[ ${#issues[@]} -gt 0 ]]; then
        log WARNING "Verification found issues:"
        for issue in "${issues[@]}"; do
            log WARNING "  - $issue"
        done
        return 1
    fi

    log SUCCESS "Restore verification passed"
    return 0
}

################################################################################
# Main Restore Flow
################################################################################

main() {
    local backup_path=""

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
            --force)
                CONFIRMED=true
                shift
                ;;
            --help|-h)
                show_help
                ;;
            -*)
                log ERROR "Unknown option: $1"
                show_help
                ;;
            *)
                backup_path="$1"
                shift
                ;;
        esac
    done

    # Find backup if not specified
    if [[ -z "$backup_path" ]]; then
        log INFO "No backup specified, looking for last backup..."
        if ! backup_path=$(find_last_backup); then
            log ERROR "No backup found"
            echo "Available backups:"
            find "$BACKUP_ROOT" -maxdepth 1 \( -name "backup-*.tar.gz" -o -name "backup-*" -type d \) 2>/dev/null || echo "  None"
            exit 1
        fi
        log INFO "Found last backup: $backup_path"
    fi

    # Start restore
    log INFO "Starting restore v${VERSION}..."

    if [[ "$DRY_RUN" == true ]]; then
        log WARNING "DRY RUN MODE - No changes will be made"
    fi

    # Validate backup
    if ! validate_backup "$backup_path"; then
        exit 1
    fi

    # Show backup info and confirm
    show_backup_info "$backup_path"

    if [[ "$DRY_RUN" == false ]]; then
        confirm_restore
    fi

    # Create pre-restore backup
    create_pre_restore_backup

    # Stop services
    stop_services

    # Extract backup if compressed
    local backup_dir=$(extract_backup "$backup_path")
    local temp_extraction=$([[ "$backup_path" == *.tar.gz ]] && echo "true" || echo "false")

    # Restore components
    restore_configuration "$backup_dir"
    restore_package_files "$backup_dir"
    restore_source_code "$backup_dir"
    restore_dependencies "$backup_dir"

    # Reinstall dependencies if not in backup
    if [[ ! -f "${backup_dir}/node_modules.tar.gz" ]]; then
        reinstall_dependencies
    fi

    # Cleanup temp extraction
    if [[ "$temp_extraction" == "true" ]] && [[ -d "$backup_dir" ]]; then
        rm -rf "$(dirname "$backup_dir")"
    fi

    if [[ "$DRY_RUN" == false ]]; then
        if verify_restore; then
            log SUCCESS "Restore completed successfully!"
            log INFO "Log file: $LOG_FILE"

            echo ""
            echo "Next steps:"
            echo "  1. Review configuration: $CONFIG_DIR/config.json"
            echo "  2. Run health check: ./scripts/health-check.sh"
            echo "  3. Start your services"
        else
            log ERROR "Restore completed with warnings"
            exit 1
        fi
    else
        log INFO "Dry run completed. Run without --dry-run to perform restore."
    fi
}

# Run main function
main "$@"
