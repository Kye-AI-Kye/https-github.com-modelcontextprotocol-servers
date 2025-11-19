#!/bin/bash
# Build all MCP server Docker images
# Usage: ./build-all.sh [--production|--development] [--push]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REGISTRY="${DOCKER_REGISTRY:-docker.io}"
ORG="${DOCKER_ORG:-mcp-server}"
VERSION="${VERSION:-latest}"
BUILD_TYPE="production"
PUSH_IMAGES=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --production)
            BUILD_TYPE="production"
            shift
            ;;
        --development|--dev)
            BUILD_TYPE="development"
            shift
            ;;
        --push)
            PUSH_IMAGES=true
            shift
            ;;
        --version)
            VERSION="$2"
            shift 2
            ;;
        --registry)
            REGISTRY="$2"
            shift 2
            ;;
        --org)
            ORG="$2"
            shift 2
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

echo -e "${GREEN}Building MCP Server Docker Images${NC}"
echo "=================================="
echo "Build Type: $BUILD_TYPE"
echo "Registry: $REGISTRY"
echo "Organization: $ORG"
echo "Version: $VERSION"
echo "Push: $PUSH_IMAGES"
echo ""

# Function to build an image
build_image() {
    local name=$1
    local dockerfile=$2
    local context=$3
    local tag="$REGISTRY/$ORG/$name:$VERSION"

    echo -e "${YELLOW}Building $name...${NC}"

    if docker build \
        -t "$tag" \
        -f "$dockerfile" \
        --build-arg VERSION="$VERSION" \
        --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
        "$context"; then
        echo -e "${GREEN}✓ Successfully built $name${NC}"

        # Tag as latest if version is specified
        if [[ "$VERSION" != "latest" ]]; then
            docker tag "$tag" "$REGISTRY/$ORG/$name:latest"
        fi

        # Push if requested
        if [[ "$PUSH_IMAGES" == true ]]; then
            echo -e "${YELLOW}Pushing $tag...${NC}"
            docker push "$tag"
            if [[ "$VERSION" != "latest" ]]; then
                docker push "$REGISTRY/$ORG/$name:latest"
            fi
            echo -e "${GREEN}✓ Successfully pushed $name${NC}"
        fi

        return 0
    else
        echo -e "${RED}✗ Failed to build $name${NC}"
        return 1
    fi
}

# Build base image
echo -e "${YELLOW}Building base image...${NC}"
if [[ "$BUILD_TYPE" == "production" ]]; then
    DOCKERFILE="$PROJECT_ROOT/docker/Dockerfile.production"
else
    DOCKERFILE="$PROJECT_ROOT/docker/Dockerfile.development"
fi

build_image "base" "$DOCKERFILE" "$PROJECT_ROOT"

# Build individual server images if they exist
if [[ -d "$PROJECT_ROOT/src" ]]; then
    for server_dir in "$PROJECT_ROOT/src"/*; do
        if [[ -d "$server_dir" && -f "$server_dir/Dockerfile" ]]; then
            server_name=$(basename "$server_dir")
            echo -e "${YELLOW}Building $server_name server...${NC}"
            build_image "$server_name" "$server_dir/Dockerfile" "$PROJECT_ROOT"
        fi
    done
fi

echo ""
echo -e "${GREEN}Build complete!${NC}"
echo ""
echo "Built images:"
docker images | grep "$ORG" | grep "$VERSION"

# Show image sizes
echo ""
echo "Image sizes:"
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | grep "$ORG"

exit 0
