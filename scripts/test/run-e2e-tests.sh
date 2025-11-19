#!/bin/bash
# Run end-to-end tests for MCP servers

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}Running End-to-End Tests...${NC}"
echo ""

# Check if browsers are installed
if ! npx playwright --version &> /dev/null; then
    echo -e "${YELLOW}Installing Playwright browsers...${NC}"
    npx playwright install --with-deps
    echo ""
fi

# Set environment variables
export CI=${CI:-false}
export BASE_URL=${BASE_URL:-http://localhost:3000}

# Run Playwright tests
npx playwright test \
    --config=playwright.config.ts \
    --reporter=html,json,junit \
    --output=coverage/test-results

echo ""
echo -e "${GREEN}✓ E2E tests completed${NC}"

# Show report location
if [ -f coverage/playwright-report/index.html ]; then
    echo ""
    echo "HTML Report: coverage/playwright-report/index.html"
    echo "Run 'npx playwright show-report coverage/playwright-report' to view"
fi
