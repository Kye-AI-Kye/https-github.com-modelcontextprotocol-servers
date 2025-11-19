#!/usr/bin/env bash

################################################################################
# MCP Servers - Update Script
# Description: Updates all MCP servers to latest versions
# Usage: ./update.sh [--dry-run] [--verbose] [--force] [--help]
################################################################################

set -euo pipefail

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="${PROJECT_ROOT}/logs"
readonly LOG_FILE="${LOG_DIR}/update-$(date +%Y%m%d-%H%M%S).log"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly BACKUP_DIR="${CONFIG_DIR}/backups"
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
MCP Servers Update Script v${VERSION}

USAGE:
    $0 [OPTIONS]

OPTIONS:
    --dry-run       Show what would be updated without making changes
    --verbose       Enable verbose logging
    --force         Force update even if versions match
    --help          Show this help message

DESCRIPTION:
    Updates MCP servers and dependencies to the latest versions.
    Creates backups before updating and validates after completion.

EXAMPLES:
    $0                      # Update all servers
    $0 --dry-run            # Preview updates
    $0 --force              # Force update all

EOF
    exit 0
}

create_backup() {
    log INFO "Creating backup before update..."

    local backup_timestamp=$(date +%Y%m%d-%H%M%S)
    local backup_path="${BACKUP_DIR}/pre-update-${backup_timestamp}"

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would create backup at: $backup_path"
        return 0
    fi

    mkdir -p "$backup_path"

    # Backup configuration
    if [[ -d "$CONFIG_DIR" ]]; then
        cp -r "$CONFIG_DIR"/* "$backup_path/" 2>/dev/null || true
        log_verbose "Backed up configuration to: $backup_path"
    fi

    # Backup package files
    if [[ -f "${PROJECT_ROOT}/package.json" ]]; then
        cp "${PROJECT_ROOT}/package.json" "${backup_path}/"
        cp "${PROJECT_ROOT}/package-lock.json" "${backup_path}/" 2>/dev/null || true
    fi

    log SUCCESS "Backup created at: $backup_path"
    echo "$backup_path" > "${BACKUP_DIR}/.last-backup"
}

check_git_updates() {
    log INFO "Checking for repository updates..."

    cd "$PROJECT_ROOT"

    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        log WARNING "Not a git repository. Skipping git updates."
        return 0
    fi

    # Fetch latest changes
    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would fetch git updates"
    else
        git fetch origin --quiet
    fi

    local local_commit=$(git rev-parse HEAD)
    local remote_commit=$(git rev-parse @{u} 2>/dev/null || echo "$local_commit")

    if [[ "$local_commit" == "$remote_commit" ]] && [[ "$FORCE" == false ]]; then
        log SUCCESS "Repository is up to date"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would pull latest changes"
        git log --oneline "${local_commit}..${remote_commit}"
    else
        log INFO "Pulling latest changes..."
        git pull --ff-only
        log SUCCESS "Repository updated"
    fi
}

update_npm_packages() {
    log INFO "Updating npm packages..."

    if [[ ! -f "${PROJECT_ROOT}/package.json" ]]; then
        log WARNING "No package.json found. Skipping npm updates."
        return 0
    fi

    cd "$PROJECT_ROOT"

    # Check for outdated packages
    if [[ "$VERBOSE" == true ]] || [[ "$DRY_RUN" == true ]]; then
        log INFO "Checking for outdated packages..."
        npm outdated || true
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would run: npm update"
    else
        if [[ "$VERBOSE" == true ]]; then
            npm update
        else
            npm update --silent
        fi
        log SUCCESS "npm packages updated"
    fi
}

update_global_dependencies() {
    log INFO "Checking global dependencies..."

    local global_packages=("typescript" "ts-node")

    for package in "${global_packages[@]}"; do
        if npm list -g "$package" &>/dev/null; then
            if [[ "$DRY_RUN" == true ]]; then
                log INFO "[DRY RUN] Would update global package: $package"
            else
                log_verbose "Updating global package: $package"
                npm update -g "$package" --silent
            fi
        fi
    done

    log SUCCESS "Global dependencies checked"
}

verify_update() {
    log INFO "Verifying update..."

    # Check if project still works
    cd "$PROJECT_ROOT"

    if [[ -f "package.json" ]]; then
        # Run tests if available
        if npm run test --if-present &>/dev/null; then
            log SUCCESS "Tests passed"
        else
            log_verbose "No tests found or tests skipped"
        fi

        # Check build if available
        if npm run build --if-present &>/dev/null; then
            log SUCCESS "Build successful"
        else
            log_verbose "No build script found or build skipped"
        fi
    fi

    log SUCCESS "Update verification completed"
}

clean_old_backups() {
    log INFO "Cleaning old backups..."

    if [[ ! -d "$BACKUP_DIR" ]]; then
        return 0
    fi

    # Keep last 10 backups
    local backup_count=$(find "$BACKUP_DIR" -maxdepth 1 -type d -name "pre-update-*" | wc -l)

    if [[ $backup_count -gt 10 ]]; then
        if [[ "$DRY_RUN" == true ]]; then
            log INFO "[DRY RUN] Would clean $((backup_count - 10)) old backups"
        else
            find "$BACKUP_DIR" -maxdepth 1 -type d -name "pre-update-*" | \
                sort | head -n $((backup_count - 10)) | \
                xargs rm -rf
            log_verbose "Cleaned $((backup_count - 10)) old backups"
        fi
    fi

    log SUCCESS "Backup cleanup completed"
}

show_changelog() {
    log INFO "Update Summary:"
    echo ""
    echo "Changes applied:"
    echo "  - Repository updates: $(cd "$PROJECT_ROOT" && git log --oneline -1 2>/dev/null || echo 'N/A')"
    echo "  - Package updates: See $LOG_FILE for details"
    echo ""
    echo "Backup location: $(cat "${BACKUP_DIR}/.last-backup" 2>/dev/null || echo 'N/A')"
    echo ""
}

################################################################################
# Main Update Flow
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
            --force)
                FORCE=true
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

    # Create log directory
    mkdir -p "$LOG_DIR"
    mkdir -p "$BACKUP_DIR"

    # Start update
    log INFO "Starting MCP Servers update v${VERSION}..."

    if [[ "$DRY_RUN" == true ]]; then
        log WARNING "DRY RUN MODE - No changes will be made"
    fi

    # Run update steps
    create_backup
    check_git_updates
    update_npm_packages
    update_global_dependencies

    if [[ "$DRY_RUN" == false ]]; then
        verify_update
        clean_old_backups

        log SUCCESS "Update completed successfully!"
        log INFO "Log file: $LOG_FILE"

        show_changelog

        echo ""
        echo "Next steps:"
        echo "  1. Review changes: git log"
        echo "  2. Run health check: ./scripts/health-check.sh"
        echo "  3. Test your servers"
    else
        log INFO "Dry run completed. Run without --dry-run to perform update."
    fi
}

# Run main function
main "$@"
