#!/usr/bin/env bash

################################################################################
# MCP Servers - Health Check Script
# Description: Comprehensive system health check for MCP servers
# Usage: ./health-check.sh [--verbose] [--json] [--help]
################################################################################

set -euo pipefail

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="${PROJECT_ROOT}/logs"
readonly LOG_FILE="${LOG_DIR}/health-check-$(date +%Y%m%d-%H%M%S).log"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly VERSION="1.0.0"

# Colors
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m'

# Flags
VERBOSE=false
JSON_OUTPUT=false

# Health check results
declare -A CHECKS
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0
WARNING_CHECKS=0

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

    if [[ "$JSON_OUTPUT" == false ]]; then
        case "$level" in
            INFO)    echo -e "${BLUE}ℹ ${message}${NC}" ;;
            SUCCESS) echo -e "${GREEN}✓ ${message}${NC}" ;;
            WARNING) echo -e "${YELLOW}⚠ ${message}${NC}" ;;
            ERROR)   echo -e "${RED}✗ ${message}${NC}" ;;
        esac
    fi
}

log_verbose() {
    [[ "$VERBOSE" == true ]] && log INFO "$@"
}

################################################################################
# Utility Functions
################################################################################

show_help() {
    cat <<EOF
MCP Servers Health Check Script v${VERSION}

USAGE:
    $0 [OPTIONS]

OPTIONS:
    --verbose       Enable verbose logging
    --json          Output results in JSON format
    --help          Show this help message

DESCRIPTION:
    Performs comprehensive health checks on MCP servers installation,
    configuration, dependencies, and system resources.

CHECKS PERFORMED:
    - System requirements (Node.js, npm, git)
    - Directory structure and permissions
    - Configuration files validity
    - Package dependencies
    - Network connectivity
    - Disk space
    - Memory usage
    - Running services

EXAMPLES:
    $0                      # Run health checks
    $0 --verbose            # Detailed output
    $0 --json               # JSON output for automation

EXIT CODES:
    0 - All checks passed
    1 - One or more checks failed
    2 - Critical failure

EOF
    exit 0
}

record_check() {
    local check_name="$1"
    local status="$2"
    local message="${3:-}"

    CHECKS["$check_name"]="$status|$message"
    ((TOTAL_CHECKS++))

    case "$status" in
        PASS)
            ((PASSED_CHECKS++))
            log SUCCESS "$check_name: PASS${message:+ - $message}"
            ;;
        WARN)
            ((WARNING_CHECKS++))
            log WARNING "$check_name: WARNING${message:+ - $message}"
            ;;
        FAIL)
            ((FAILED_CHECKS++))
            log ERROR "$check_name: FAIL${message:+ - $message}"
            ;;
    esac
}

################################################################################
# Health Check Functions
################################################################################

check_system_requirements() {
    log INFO "Checking system requirements..."

    # Check Node.js
    if command -v node &> /dev/null; then
        local node_version=$(node -v | sed 's/v//')
        local required_version="18.0.0"

        if [[ "$(printf '%s\n' "$node_version" "$required_version" | sort -V | head -n1)" == "$required_version" ]]; then
            record_check "Node.js Version" "PASS" "v$node_version"
        else
            record_check "Node.js Version" "WARN" "v$node_version (recommended >= $required_version)"
        fi
    else
        record_check "Node.js Installation" "FAIL" "Node.js not found"
    fi

    # Check npm
    if command -v npm &> /dev/null; then
        local npm_version=$(npm -v)
        record_check "npm Installation" "PASS" "v$npm_version"
    else
        record_check "npm Installation" "FAIL" "npm not found"
    fi

    # Check git
    if command -v git &> /dev/null; then
        local git_version=$(git --version | cut -d' ' -f3)
        record_check "Git Installation" "PASS" "v$git_version"
    else
        record_check "Git Installation" "WARN" "Git not found"
    fi
}

check_directory_structure() {
    log INFO "Checking directory structure..."

    # Check project root
    if [[ -d "$PROJECT_ROOT" ]]; then
        record_check "Project Root" "PASS" "$PROJECT_ROOT"
    else
        record_check "Project Root" "FAIL" "Directory not found"
    fi

    # Check config directory
    if [[ -d "$CONFIG_DIR" ]]; then
        if [[ -w "$CONFIG_DIR" ]]; then
            record_check "Config Directory" "PASS" "Writable"
        else
            record_check "Config Directory" "WARN" "Not writable"
        fi
    else
        record_check "Config Directory" "FAIL" "Not found"
    fi

    # Check log directory
    if [[ -d "$LOG_DIR" ]]; then
        record_check "Log Directory" "PASS" "Exists"
    else
        record_check "Log Directory" "WARN" "Not found"
    fi

    # Check scripts directory
    if [[ -d "$SCRIPT_DIR" ]]; then
        record_check "Scripts Directory" "PASS" "Exists"
    else
        record_check "Scripts Directory" "FAIL" "Not found"
    fi
}

check_configuration_files() {
    log INFO "Checking configuration files..."

    local config_file="${CONFIG_DIR}/config.json"

    # Check if config exists
    if [[ -f "$config_file" ]]; then
        # Validate JSON
        if command -v jq &> /dev/null; then
            if jq empty "$config_file" 2>/dev/null; then
                record_check "Config File Validity" "PASS" "Valid JSON"
            else
                record_check "Config File Validity" "FAIL" "Invalid JSON"
            fi
        else
            if node -e "JSON.parse(require('fs').readFileSync('$config_file'))" 2>/dev/null; then
                record_check "Config File Validity" "PASS" "Valid JSON"
            else
                record_check "Config File Validity" "FAIL" "Invalid JSON"
            fi
        fi
    else
        record_check "Config File" "WARN" "Not found"
    fi
}

check_package_dependencies() {
    log INFO "Checking package dependencies..."

    cd "$PROJECT_ROOT"

    # Check package.json
    if [[ -f "package.json" ]]; then
        record_check "package.json" "PASS" "Found"

        # Check node_modules
        if [[ -d "node_modules" ]]; then
            record_check "Dependencies Installed" "PASS" "node_modules exists"

            # Check for vulnerabilities
            if command -v npm &> /dev/null; then
                local audit_output=$(npm audit --json 2>/dev/null || echo '{"error": true}')

                if echo "$audit_output" | grep -q '"error"'; then
                    record_check "Security Audit" "WARN" "Could not run audit"
                else
                    local vulnerabilities=$(echo "$audit_output" | grep -o '"vulnerabilities":[^,}]*' | cut -d':' -f2 || echo "0")
                    if [[ "$vulnerabilities" == "0" ]] || [[ -z "$vulnerabilities" ]]; then
                        record_check "Security Audit" "PASS" "No vulnerabilities"
                    else
                        record_check "Security Audit" "WARN" "$vulnerabilities vulnerabilities found"
                    fi
                fi
            fi
        else
            record_check "Dependencies Installed" "FAIL" "node_modules not found"
        fi
    else
        record_check "package.json" "WARN" "Not found"
    fi
}

check_system_resources() {
    log INFO "Checking system resources..."

    # Check disk space
    local disk_usage=$(df -h "$PROJECT_ROOT" | awk 'NR==2 {print $5}' | sed 's/%//')

    if [[ $disk_usage -lt 80 ]]; then
        record_check "Disk Space" "PASS" "${disk_usage}% used"
    elif [[ $disk_usage -lt 90 ]]; then
        record_check "Disk Space" "WARN" "${disk_usage}% used"
    else
        record_check "Disk Space" "FAIL" "${disk_usage}% used (critical)"
    fi

    # Check memory
    if command -v free &> /dev/null; then
        local mem_available=$(free -m | awk 'NR==2 {print $7}')
        if [[ $mem_available -gt 512 ]]; then
            record_check "Available Memory" "PASS" "${mem_available}MB"
        elif [[ $mem_available -gt 256 ]]; then
            record_check "Available Memory" "WARN" "${mem_available}MB"
        else
            record_check "Available Memory" "FAIL" "${mem_available}MB (low)"
        fi
    fi

    # Check load average
    if [[ -f /proc/loadavg ]]; then
        local load_avg=$(cut -d' ' -f1 /proc/loadavg)
        local cpu_count=$(nproc 2>/dev/null || echo 1)
        local load_threshold=$(echo "$cpu_count * 2" | bc 2>/dev/null || echo 2)

        if (( $(echo "$load_avg < $load_threshold" | bc -l 2>/dev/null || echo 1) )); then
            record_check "System Load" "PASS" "$load_avg"
        else
            record_check "System Load" "WARN" "$load_avg (high)"
        fi
    fi
}

check_network_connectivity() {
    log INFO "Checking network connectivity..."

    # Check internet connectivity
    if ping -c 1 -W 2 8.8.8.8 &> /dev/null; then
        record_check "Internet Connectivity" "PASS" "Online"
    else
        record_check "Internet Connectivity" "WARN" "No connectivity"
    fi

    # Check npm registry
    if command -v npm &> /dev/null; then
        if npm ping &> /dev/null; then
            record_check "npm Registry" "PASS" "Reachable"
        else
            record_check "npm Registry" "WARN" "Not reachable"
        fi
    fi
}

check_running_services() {
    log INFO "Checking running services..."

    # Check for MCP processes
    local mcp_processes=$(pgrep -f "mcp-server" | wc -l || echo 0)

    if [[ $mcp_processes -gt 0 ]]; then
        record_check "MCP Services" "PASS" "$mcp_processes process(es) running"
    else
        record_check "MCP Services" "WARN" "No processes running"
    fi
}

check_environment_variables() {
    log INFO "Checking environment variables..."

    if [[ -n "${MCP_SERVERS_HOME:-}" ]]; then
        record_check "MCP_SERVERS_HOME" "PASS" "$MCP_SERVERS_HOME"
    else
        record_check "MCP_SERVERS_HOME" "WARN" "Not set"
    fi
}

################################################################################
# Report Generation
################################################################################

generate_json_report() {
    cat <<EOF
{
  "timestamp": "$(date -Iseconds)",
  "version": "$VERSION",
  "summary": {
    "total": $TOTAL_CHECKS,
    "passed": $PASSED_CHECKS,
    "warnings": $WARNING_CHECKS,
    "failed": $FAILED_CHECKS
  },
  "checks": {
EOF

    local first=true
    for check in "${!CHECKS[@]}"; do
        local status=$(echo "${CHECKS[$check]}" | cut -d'|' -f1)
        local message=$(echo "${CHECKS[$check]}" | cut -d'|' -f2-)

        if [[ "$first" == false ]]; then
            echo ","
        fi
        first=false

        cat <<EOF
    "$(echo "$check" | sed 's/"/\\"/g')": {
      "status": "$status",
      "message": "$(echo "$message" | sed 's/"/\\"/g')"
    }
EOF
    done

    cat <<EOF

  }
}
EOF
}

generate_text_report() {
    echo ""
    echo "═══════════════════════════════════════════════════════════════"
    echo "              MCP SERVERS HEALTH CHECK REPORT"
    echo "═══════════════════════════════════════════════════════════════"
    echo ""
    echo "Timestamp: $(date)"
    echo "Version: $VERSION"
    echo ""
    echo "Summary:"
    echo "  Total Checks:    $TOTAL_CHECKS"
    echo "  Passed:          $PASSED_CHECKS"
    echo "  Warnings:        $WARNING_CHECKS"
    echo "  Failed:          $FAILED_CHECKS"
    echo ""
    echo "Overall Status:"

    if [[ $FAILED_CHECKS -eq 0 ]] && [[ $WARNING_CHECKS -eq 0 ]]; then
        echo -e "  ${GREEN}✓ ALL SYSTEMS OPERATIONAL${NC}"
    elif [[ $FAILED_CHECKS -eq 0 ]]; then
        echo -e "  ${YELLOW}⚠ OPERATIONAL WITH WARNINGS${NC}"
    else
        echo -e "  ${RED}✗ CRITICAL ISSUES DETECTED${NC}"
    fi

    echo ""
    echo "═══════════════════════════════════════════════════════════════"
    echo ""

    if [[ $FAILED_CHECKS -gt 0 ]]; then
        echo "Failed Checks:"
        for check in "${!CHECKS[@]}"; do
            local status=$(echo "${CHECKS[$check]}" | cut -d'|' -f1)
            if [[ "$status" == "FAIL" ]]; then
                local message=$(echo "${CHECKS[$check]}" | cut -d'|' -f2-)
                echo "  ✗ $check${message:+ - $message}"
            fi
        done
        echo ""
    fi

    if [[ $WARNING_CHECKS -gt 0 ]]; then
        echo "Warnings:"
        for check in "${!CHECKS[@]}"; do
            local status=$(echo "${CHECKS[$check]}" | cut -d'|' -f1)
            if [[ "$status" == "WARN" ]]; then
                local message=$(echo "${CHECKS[$check]}" | cut -d'|' -f2-)
                echo "  ⚠ $check${message:+ - $message}"
            fi
        done
        echo ""
    fi

    echo "Log file: $LOG_FILE"
    echo ""
}

################################################################################
# Main Health Check Flow
################################################################################

main() {
    # Parse arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --verbose)
                VERBOSE=true
                shift
                ;;
            --json)
                JSON_OUTPUT=true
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

    # Run all health checks
    if [[ "$JSON_OUTPUT" == false ]]; then
        log INFO "Starting health check v${VERSION}..."
        echo ""
    fi

    check_system_requirements
    check_directory_structure
    check_configuration_files
    check_package_dependencies
    check_system_resources
    check_network_connectivity
    check_running_services
    check_environment_variables

    # Generate report
    if [[ "$JSON_OUTPUT" == true ]]; then
        generate_json_report
    else
        generate_text_report
    fi

    # Exit with appropriate code
    if [[ $FAILED_CHECKS -gt 0 ]]; then
        exit 1
    else
        exit 0
    fi
}

# Run main function
main "$@"
