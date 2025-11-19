#!/bin/bash
# Health check script for MCP servers
# Usage: ./health-check.sh [--compose|--k8s] [--namespace NS]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
CHECK_METHOD="compose"
NAMESPACE="mcp-servers"
TIMEOUT=30

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --compose)
            CHECK_METHOD="compose"
            shift
            ;;
        --k8s|--kubernetes)
            CHECK_METHOD="k8s"
            shift
            ;;
        --namespace)
            NAMESPACE="$2"
            shift 2
            ;;
        --timeout)
            TIMEOUT="$2"
            shift 2
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

echo -e "${GREEN}MCP Servers Health Check${NC}"
echo "========================="
echo "Method: $CHECK_METHOD"
echo "Namespace: $NAMESPACE"
echo "Timeout: ${TIMEOUT}s"
echo ""

# Function to check HTTP endpoint
check_http() {
    local name=$1
    local url=$2
    local timeout=$3

    if curl -f -s -m "$timeout" "$url" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ $name is healthy${NC}"
        return 0
    else
        echo -e "${RED}✗ $name is unhealthy${NC}"
        return 1
    fi
}

# Function to check Docker Compose services
check_compose() {
    cd "$PROJECT_ROOT/docker"

    echo -e "${BLUE}Checking Docker Compose services...${NC}"
    echo ""

    # Get running services
    services=$(docker-compose ps --services --filter "status=running")

    if [[ -z "$services" ]]; then
        echo -e "${RED}No running services found${NC}"
        return 1
    fi

    failed=0
    total=0

    for service in $services; do
        ((total++))

        # Get container name
        container=$(docker-compose ps -q "$service")

        if [[ -z "$container" ]]; then
            echo -e "${RED}✗ $service - container not found${NC}"
            ((failed++))
            continue
        fi

        # Check if container is running
        if ! docker ps -q --filter "id=$container" | grep -q .; then
            echo -e "${RED}✗ $service - container not running${NC}"
            ((failed++))
            continue
        fi

        # Try to get health status from Docker
        health=$(docker inspect --format='{{.State.Health.Status}}' "$container" 2>/dev/null || echo "none")

        if [[ "$health" == "healthy" ]]; then
            echo -e "${GREEN}✓ $service is healthy${NC}"
        elif [[ "$health" == "none" ]]; then
            # No health check defined, assume healthy if running
            echo -e "${YELLOW}○ $service is running (no health check)${NC}"
        else
            echo -e "${RED}✗ $service is $health${NC}"
            ((failed++))
        fi
    done

    echo ""
    echo "Summary: $((total - failed))/$total services healthy"

    return $failed
}

# Function to check Kubernetes pods
check_k8s() {
    echo -e "${BLUE}Checking Kubernetes pods...${NC}"
    echo ""

    # Check if kubectl is available
    if ! command -v kubectl &> /dev/null; then
        echo -e "${RED}kubectl not found${NC}"
        return 1
    fi

    # Get pods
    if ! kubectl get pods -n "$NAMESPACE" &> /dev/null; then
        echo -e "${RED}Namespace $NAMESPACE not found or no access${NC}"
        return 1
    fi

    pods=$(kubectl get pods -n "$NAMESPACE" -o json)

    if [[ $(echo "$pods" | jq '.items | length') -eq 0 ]]; then
        echo -e "${RED}No pods found in namespace $NAMESPACE${NC}"
        return 1
    fi

    failed=0
    total=0

    # Check each pod
    while read -r pod; do
        ((total++))

        name=$(echo "$pod" | jq -r '.metadata.name')
        phase=$(echo "$pod" | jq -r '.status.phase')
        ready=$(echo "$pod" | jq -r '.status.containerStatuses[0].ready // false')

        if [[ "$phase" == "Running" && "$ready" == "true" ]]; then
            echo -e "${GREEN}✓ $name is healthy${NC}"
        elif [[ "$phase" == "Pending" ]]; then
            echo -e "${YELLOW}○ $name is pending${NC}"
        else
            echo -e "${RED}✗ $name is $phase (ready: $ready)${NC}"
            ((failed++))
        fi
    done < <(echo "$pods" | jq -c '.items[]')

    echo ""
    echo -e "${BLUE}Deployments:${NC}"
    kubectl get deployments -n "$NAMESPACE"

    echo ""
    echo -e "${BLUE}Services:${NC}"
    kubectl get services -n "$NAMESPACE"

    echo ""
    echo "Summary: $((total - failed))/$total pods healthy"

    return $failed
}

# Run health check based on method
case $CHECK_METHOD in
    compose)
        check_compose
        result=$?
        ;;
    k8s)
        check_k8s
        result=$?
        ;;
    *)
        echo -e "${RED}Unknown check method: $CHECK_METHOD${NC}"
        exit 1
        ;;
esac

echo ""
if [[ $result -eq 0 ]]; then
    echo -e "${GREEN}All health checks passed!${NC}"
    exit 0
else
    echo -e "${RED}Some health checks failed${NC}"
    exit 1
fi
