#!/bin/bash
# Cleanup Docker resources for MCP servers
# Usage: ./cleanup.sh [--all|--images|--containers|--volumes] [--force]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
CLEANUP_TYPE="all"
FORCE=false
ORG="${DOCKER_ORG:-mcp-server}"

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --all)
            CLEANUP_TYPE="all"
            shift
            ;;
        --images)
            CLEANUP_TYPE="images"
            shift
            ;;
        --containers)
            CLEANUP_TYPE="containers"
            shift
            ;;
        --volumes)
            CLEANUP_TYPE="volumes"
            shift
            ;;
        --force|-f)
            FORCE=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            echo "Usage: $0 [--all|--images|--containers|--volumes] [--force]"
            exit 1
            ;;
    esac
done

echo -e "${YELLOW}MCP Servers Cleanup${NC}"
echo "==================="
echo "Cleanup type: $CLEANUP_TYPE"
echo "Force: $FORCE"
echo ""

# Confirmation prompt
if [[ "$FORCE" != true ]]; then
    read -p "This will remove Docker resources. Continue? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Cancelled"
        exit 0
    fi
fi

# Function to cleanup containers
cleanup_containers() {
    echo -e "${YELLOW}Cleaning up containers...${NC}"

    # Stop running containers
    containers=$(docker ps -a --filter "name=mcp-" --format "{{.ID}}")
    if [[ -n "$containers" ]]; then
        echo "Stopping containers..."
        docker stop $containers || true
        echo "Removing containers..."
        docker rm $containers || true
        echo -e "${GREEN}✓ Containers cleaned up${NC}"
    else
        echo "No containers to clean up"
    fi
}

# Function to cleanup images
cleanup_images() {
    echo -e "${YELLOW}Cleaning up images...${NC}"

    # Remove images
    images=$(docker images --filter "reference=*$ORG/*" --format "{{.ID}}")
    if [[ -n "$images" ]]; then
        echo "Removing images..."
        docker rmi -f $images || true
        echo -e "${GREEN}✓ Images cleaned up${NC}"
    else
        echo "No images to clean up"
    fi

    # Clean up dangling images
    echo "Removing dangling images..."
    docker image prune -f
}

# Function to cleanup volumes
cleanup_volumes() {
    echo -e "${YELLOW}Cleaning up volumes...${NC}"

    # Remove named volumes
    volumes=$(docker volume ls --filter "name=mcp-" --format "{{.Name}}")
    if [[ -n "$volumes" ]]; then
        echo "Removing volumes..."
        docker volume rm $volumes || true
        echo -e "${GREEN}✓ Volumes cleaned up${NC}"
    else
        echo "No volumes to clean up"
    fi

    # Clean up dangling volumes
    echo "Removing dangling volumes..."
    docker volume prune -f
}

# Function to cleanup networks
cleanup_networks() {
    echo -e "${YELLOW}Cleaning up networks...${NC}"

    # Remove custom networks
    networks=$(docker network ls --filter "name=mcp-" --format "{{.ID}}")
    if [[ -n "$networks" ]]; then
        echo "Removing networks..."
        docker network rm $networks || true
        echo -e "${GREEN}✓ Networks cleaned up${NC}"
    else
        echo "No networks to clean up"
    fi
}

# Perform cleanup based on type
case $CLEANUP_TYPE in
    containers)
        cleanup_containers
        ;;
    images)
        cleanup_images
        ;;
    volumes)
        cleanup_volumes
        ;;
    all)
        cleanup_containers
        cleanup_images
        cleanup_volumes
        cleanup_networks

        # System-wide cleanup
        echo -e "${YELLOW}Running system cleanup...${NC}"
        docker system prune -f
        ;;
    *)
        echo -e "${RED}Unknown cleanup type: $CLEANUP_TYPE${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}Cleanup complete!${NC}"

# Show disk space saved
echo ""
echo "Docker disk usage:"
docker system df

exit 0
