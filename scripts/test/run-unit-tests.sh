#!/bin/bash
# Run unit tests for MCP servers

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}Running Unit Tests...${NC}"
echo ""

# Run Jest unit tests
npx jest \
    --config=jest.config.js \
    --testPathPattern="tests/unit" \
    --coverage \
    --coverageDirectory=coverage/unit \
    --maxWorkers=50% \
    --verbose

echo ""
echo -e "${GREEN}✓ Unit tests completed${NC}"

# Check coverage thresholds
if [ -f coverage/unit/coverage-summary.json ]; then
    echo ""
    echo "Coverage Summary:"
    cat coverage/unit/coverage-summary.json | grep -A 5 "total"
fi
