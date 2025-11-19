#!/bin/bash
# Push all MCP server Docker images to registry
# Usage: ./push-all.sh [--registry REGISTRY] [--org ORG] [--version VERSION]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
REGISTRY="${DOCKER_REGISTRY:-docker.io}"
ORG="${DOCKER_ORG:-mcp-server}"
VERSION="${VERSION:-latest}"

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --registry)
            REGISTRY="$2"
            shift 2
            ;;
        --org)
            ORG="$2"
            shift 2
            ;;
        --version)
            VERSION="$2"
            shift 2
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

echo -e "${GREEN}Pushing MCP Server Docker Images${NC}"
echo "=================================="
echo "Registry: $REGISTRY"
echo "Organization: $ORG"
echo "Version: $VERSION"
echo ""

# Check if logged in to registry
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}Docker daemon is not running${NC}"
    exit 1
fi

# Function to push an image
push_image() {
    local name=$1
    local tag="$REGISTRY/$ORG/$name:$VERSION"

    echo -e "${YELLOW}Pushing $name...${NC}"

    if docker push "$tag"; then
        echo -e "${GREEN}✓ Successfully pushed $name${NC}"

        # Push latest tag if version is specified
        if [[ "$VERSION" != "latest" ]]; then
            docker push "$REGISTRY/$ORG/$name:latest"
        fi

        return 0
    else
        echo -e "${RED}✗ Failed to push $name${NC}"
        return 1
    fi
}

# Get list of images
images=$(docker images --format "{{.Repository}}:{{.Tag}}" | grep "$ORG" | grep "$VERSION")

if [[ -z "$images" ]]; then
    echo -e "${RED}No images found matching $ORG:$VERSION${NC}"
    exit 1
fi

# Push each image
failed=0
for image in $images; do
    name=$(echo "$image" | cut -d'/' -f2 | cut -d':' -f1)
    if ! push_image "$name"; then
        ((failed++))
    fi
done

echo ""
if [[ $failed -eq 0 ]]; then
    echo -e "${GREEN}All images pushed successfully!${NC}"
    exit 0
else
    echo -e "${RED}$failed image(s) failed to push${NC}"
    exit 1
fi
