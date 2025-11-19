#!/usr/bin/env bash

################################################################################
# MCP Servers - Backup Script
# Description: Creates comprehensive backups of configurations and data
# Usage: ./backup.sh [--full] [--config-only] [--compress] [--help]
################################################################################

set -euo pipefail

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="${PROJECT_ROOT}/logs"
readonly LOG_FILE="${LOG_DIR}/backup-$(date +%Y%m%d-%H%M%S).log"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly BACKUP_ROOT="${HOME}/.mcp-servers-backups"
readonly TIMESTAMP=$(date +%Y%m%d-%H%M%S)
readonly VERSION="1.0.0"

# Colors
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m'

# Flags
FULL_BACKUP=false
CONFIG_ONLY=false
COMPRESS=true
VERBOSE=false
DRY_RUN=false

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
MCP Servers Backup Script v${VERSION}

USAGE:
    $0 [OPTIONS]

OPTIONS:
    --full          Create full backup (including node_modules)
    --config-only   Backup only configuration files
    --compress      Compress backup (default: enabled)
    --no-compress   Disable compression
    --verbose       Enable verbose logging
    --dry-run       Show what would be backed up
    --help          Show this help message

DESCRIPTION:
    Creates comprehensive backups of MCP servers configurations,
    data, and optionally source code. Supports incremental and
    full backup modes with automatic rotation.

BACKUP INCLUDES:
    - Configuration files
    - User data
    - Log files
    - Package manifests
    - (Optional) Source code and dependencies

EXAMPLES:
    $0                      # Standard backup
    $0 --full               # Full backup including dependencies
    $0 --config-only        # Quick config backup
    $0 --dry-run            # Preview backup contents

BACKUP LOCATION:
    $BACKUP_ROOT/backup-$TIMESTAMP/

EOF
    exit 0
}

get_backup_size() {
    local path="$1"
    if [[ -d "$path" ]] || [[ -f "$path" ]]; then
        du -sh "$path" 2>/dev/null | cut -f1
    else
        echo "0"
    fi
}

create_backup_directory() {
    local backup_dir="${BACKUP_ROOT}/backup-${TIMESTAMP}"

    log INFO "Creating backup directory..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would create: $backup_dir"
        echo "$backup_dir"
        return 0
    fi

    mkdir -p "$backup_dir"
    log_verbose "Created: $backup_dir"

    echo "$backup_dir"
}

backup_configuration() {
    local backup_dir="$1"
    local config_backup="${backup_dir}/config"

    log INFO "Backing up configuration files..."

    if [[ ! -d "$CONFIG_DIR" ]]; then
        log WARNING "Configuration directory not found: $CONFIG_DIR"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would backup: $CONFIG_DIR -> $config_backup"
        return 0
    fi

    mkdir -p "$config_backup"
    cp -r "$CONFIG_DIR"/* "$config_backup/" 2>/dev/null || true

    local size=$(get_backup_size "$config_backup")
    log SUCCESS "Configuration backed up (${size})"
}

backup_logs() {
    local backup_dir="$1"
    local logs_backup="${backup_dir}/logs"

    log INFO "Backing up log files..."

    if [[ ! -d "$LOG_DIR" ]]; then
        log_verbose "No logs to backup"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would backup: $LOG_DIR -> $logs_backup"
        return 0
    fi

    mkdir -p "$logs_backup"
    cp -r "$LOG_DIR"/* "$logs_backup/" 2>/dev/null || true

    local size=$(get_backup_size "$logs_backup")
    log_verbose "Logs backed up (${size})"
}

backup_package_files() {
    local backup_dir="$1"
    local pkg_backup="${backup_dir}/packages"

    log INFO "Backing up package manifests..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would backup package files"
        return 0
    fi

    mkdir -p "$pkg_backup"

    # Backup package files
    local files=(
        "package.json"
        "package-lock.json"
        "tsconfig.json"
        ".npmrc"
        ".nvmrc"
    )

    for file in "${files[@]}"; do
        if [[ -f "${PROJECT_ROOT}/${file}" ]]; then
            cp "${PROJECT_ROOT}/${file}" "$pkg_backup/"
            log_verbose "Backed up: $file"
        fi
    done

    log SUCCESS "Package files backed up"
}

backup_source_code() {
    local backup_dir="$1"
    local src_backup="${backup_dir}/source"

    log INFO "Backing up source code..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would backup source code"
        return 0
    fi

    mkdir -p "$src_backup"

    # Backup source directories
    local src_dirs=("src" "lib" "scripts" "automation")

    for dir in "${src_dirs[@]}"; do
        if [[ -d "${PROJECT_ROOT}/${dir}" ]]; then
            cp -r "${PROJECT_ROOT}/${dir}" "$src_backup/" 2>/dev/null || true
            log_verbose "Backed up: $dir"
        fi
    done

    local size=$(get_backup_size "$src_backup")
    log SUCCESS "Source code backed up (${size})"
}

backup_dependencies() {
    local backup_dir="$1"
    local deps_backup="${backup_dir}/node_modules"

    log INFO "Backing up dependencies (this may take a while)..."

    if [[ ! -d "${PROJECT_ROOT}/node_modules" ]]; then
        log_verbose "No node_modules to backup"
        return 0
    fi

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would backup: node_modules"
        return 0
    fi

    # Create a tarball instead of copying (faster)
    tar -czf "${deps_backup}.tar.gz" -C "$PROJECT_ROOT" node_modules 2>/dev/null || {
        log WARNING "Failed to backup dependencies"
        return 0
    }

    local size=$(get_backup_size "${deps_backup}.tar.gz")
    log SUCCESS "Dependencies backed up (${size})"
}

backup_git_info() {
    local backup_dir="$1"
    local git_backup="${backup_dir}/git-info.txt"

    log INFO "Saving git information..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would save git info"
        return 0
    fi

    cd "$PROJECT_ROOT"

    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        log_verbose "Not a git repository"
        return 0
    fi

    {
        echo "Git Information"
        echo "==============="
        echo ""
        echo "Current Branch:"
        git branch --show-current
        echo ""
        echo "Current Commit:"
        git log -1 --pretty=format:"%H - %an - %ad - %s"
        echo ""
        echo ""
        echo "Status:"
        git status --short
        echo ""
        echo "Remotes:"
        git remote -v
    } > "$git_backup"

    log_verbose "Git info saved"
}

create_manifest() {
    local backup_dir="$1"
    local manifest="${backup_dir}/MANIFEST.txt"

    log INFO "Creating backup manifest..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would create manifest"
        return 0
    fi

    {
        echo "MCP Servers Backup Manifest"
        echo "==========================="
        echo ""
        echo "Backup Date: $(date)"
        echo "Backup Version: $VERSION"
        echo "Hostname: $(hostname)"
        echo "User: $(whoami)"
        echo ""
        echo "Backup Type:"
        if [[ "$FULL_BACKUP" == true ]]; then
            echo "  Full Backup (including dependencies)"
        elif [[ "$CONFIG_ONLY" == true ]]; then
            echo "  Configuration Only"
        else
            echo "  Standard Backup"
        fi
        echo ""
        echo "Contents:"
        find "$backup_dir" -type f -o -type d | sort
        echo ""
        echo "Total Size: $(get_backup_size "$backup_dir")"
    } > "$manifest"

    log_verbose "Manifest created"
}

compress_backup() {
    local backup_dir="$1"
    local archive_name="$(basename "$backup_dir").tar.gz"
    local archive_path="${BACKUP_ROOT}/${archive_name}"

    log INFO "Compressing backup..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would compress to: $archive_path"
        return 0
    fi

    tar -czf "$archive_path" -C "$(dirname "$backup_dir")" "$(basename "$backup_dir")" 2>/dev/null || {
        log ERROR "Compression failed"
        return 1
    }

    # Remove uncompressed directory
    rm -rf "$backup_dir"

    local size=$(get_backup_size "$archive_path")
    log SUCCESS "Backup compressed: $archive_path (${size})"

    echo "$archive_path"
}

rotate_old_backups() {
    log INFO "Rotating old backups..."

    if [[ ! -d "$BACKUP_ROOT" ]]; then
        return 0
    fi

    # Keep last 10 backups
    local backup_count=$(find "$BACKUP_ROOT" -maxdepth 1 \( -name "backup-*.tar.gz" -o -name "backup-*" -type d \) | wc -l)

    if [[ $backup_count -gt 10 ]]; then
        if [[ "$DRY_RUN" == true ]]; then
            log INFO "[DRY RUN] Would remove $((backup_count - 10)) old backups"
        else
            find "$BACKUP_ROOT" -maxdepth 1 \( -name "backup-*.tar.gz" -o -name "backup-*" -type d \) | \
                sort | head -n $((backup_count - 10)) | \
                xargs rm -rf

            log_verbose "Removed $((backup_count - 10)) old backups"
        fi
    fi

    log SUCCESS "Backup rotation completed"
}

verify_backup() {
    local backup_path="$1"

    log INFO "Verifying backup integrity..."

    if [[ "$DRY_RUN" == true ]]; then
        log INFO "[DRY RUN] Would verify backup"
        return 0
    fi

    # If compressed, verify tar integrity
    if [[ "$backup_path" == *.tar.gz ]]; then
        if tar -tzf "$backup_path" > /dev/null 2>&1; then
            log SUCCESS "Backup archive is valid"
        else
            log ERROR "Backup archive is corrupted"
            return 1
        fi
    else
        # Verify directory exists and has content
        if [[ -d "$backup_path" ]] && [[ -n "$(ls -A "$backup_path")" ]]; then
            log SUCCESS "Backup directory is valid"
        else
            log ERROR "Backup directory is empty or invalid"
            return 1
        fi
    fi
}

################################################################################
# Main Backup Flow
################################################################################

main() {
    # Parse arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --full)
                FULL_BACKUP=true
                shift
                ;;
            --config-only)
                CONFIG_ONLY=true
                shift
                ;;
            --compress)
                COMPRESS=true
                shift
                ;;
            --no-compress)
                COMPRESS=false
                shift
                ;;
            --verbose)
                VERBOSE=true
                shift
                ;;
            --dry-run)
                DRY_RUN=true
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

    # Start backup
    log INFO "Starting backup v${VERSION}..."

    if [[ "$DRY_RUN" == true ]]; then
        log WARNING "DRY RUN MODE - No changes will be made"
    fi

    # Create backup directory
    local backup_dir=$(create_backup_directory)

    # Perform backup based on mode
    backup_configuration "$backup_dir"

    if [[ "$CONFIG_ONLY" == false ]]; then
        backup_logs "$backup_dir"
        backup_package_files "$backup_dir"
        backup_source_code "$backup_dir"
        backup_git_info "$backup_dir"

        if [[ "$FULL_BACKUP" == true ]]; then
            backup_dependencies "$backup_dir"
        fi
    fi

    if [[ "$DRY_RUN" == false ]]; then
        create_manifest "$backup_dir"

        # Compress if requested
        if [[ "$COMPRESS" == true ]]; then
            backup_dir=$(compress_backup "$backup_dir")
        fi

        # Verify backup
        if verify_backup "$backup_dir"; then
            log SUCCESS "Backup completed successfully!"
            log INFO "Backup location: $backup_dir"
            log INFO "Backup size: $(get_backup_size "$backup_dir")"

            # Save backup location for restore
            echo "$backup_dir" > "${BACKUP_ROOT}/.last-backup"

            rotate_old_backups

            echo ""
            echo "To restore this backup, run:"
            echo "  ./scripts/restore.sh $backup_dir"
        else
            log ERROR "Backup verification failed"
            exit 1
        fi
    else
        log INFO "Dry run completed. Run without --dry-run to perform backup."
    fi
}

# Run main function
main "$@"
