#!/bin/bash
# Run integration tests for MCP servers

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}Running Integration Tests...${NC}"
echo ""

# Check if Docker is available for integration tests
if command -v docker &> /dev/null; then
    echo -e "${YELLOW}Docker detected - starting test services...${NC}"
    # Start any required services for integration tests
    # docker-compose -f tests/docker-compose.test.yml up -d
    echo ""
fi

# Run Jest integration tests
npx jest \
    --config=jest.config.js \
    --testPathPattern="tests/integration" \
    --coverage \
    --coverageDirectory=coverage/integration \
    --maxWorkers=25% \
    --runInBand \
    --verbose \
    --testTimeout=60000

echo ""
echo -e "${GREEN}✓ Integration tests completed${NC}"

# Cleanup
if command -v docker &> /dev/null; then
    echo ""
    echo -e "${YELLOW}Cleaning up test services...${NC}"
    # docker-compose -f tests/docker-compose.test.yml down
fi

# Show coverage
if [ -f coverage/integration/coverage-summary.json ]; then
    echo ""
    echo "Coverage Summary:"
    cat coverage/integration/coverage-summary.json | grep -A 5 "total"
fi
