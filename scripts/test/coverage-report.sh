#!/bin/bash
# Generate and display coverage report

set -e

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}Generating Coverage Report...${NC}"
echo ""

# Merge coverage reports if multiple exist
if [ -d coverage ]; then
    echo "Coverage files found:"
    find coverage -name "lcov.info" -o -name "coverage-summary.json"
    echo ""
fi

# Generate combined coverage report
npx nyc report \
    --reporter=html \
    --reporter=text \
    --reporter=lcov \
    --reporter=json-summary \
    --report-dir=coverage/combined \
    --temp-dir=coverage 2>/dev/null || echo "Using existing coverage data"

# Display coverage summary
echo ""
echo -e "${BLUE}═══════════════════════════════════════════════${NC}"
echo -e "${BLUE}           Coverage Summary                    ${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════${NC}"
echo ""

# Check if coverage summary exists
if [ -f coverage/coverage-summary.json ]; then
    # Parse and display coverage percentages
    if command -v jq &> /dev/null; then
        LINES=$(jq -r '.total.lines.pct' coverage/coverage-summary.json)
        STATEMENTS=$(jq -r '.total.statements.pct' coverage/coverage-summary.json)
        FUNCTIONS=$(jq -r '.total.functions.pct' coverage/coverage-summary.json)
        BRANCHES=$(jq -r '.total.branches.pct' coverage/coverage-summary.json)

        echo "Lines:      ${LINES}%"
        echo "Statements: ${STATEMENTS}%"
        echo "Functions:  ${FUNCTIONS}%"
        echo "Branches:   ${BRANCHES}%"
        echo ""

        # Check if coverage meets 90% threshold
        THRESHOLD=90
        PASS=true

        for pct in $LINES $STATEMENTS $FUNCTIONS $BRANCHES; do
            if (( $(echo "$pct < $THRESHOLD" | bc -l) )); then
                PASS=false
            fi
        done

        if [ "$PASS" = true ]; then
            echo -e "${GREEN}✓ Coverage meets 90% threshold!${NC}"
        else
            echo -e "${YELLOW}⚠ Coverage is below 90% threshold${NC}"
        fi
    else
        cat coverage/coverage-summary.json
    fi
else
    echo "No coverage summary found"
fi

echo ""
echo "Detailed coverage reports:"
echo "  HTML:  coverage/html/index.html"
echo "  LCOV:  coverage/lcov.info"
echo "  JSON:  coverage/coverage-summary.json"
echo ""

# Open coverage report in browser (optional)
if [ -f coverage/html/index.html ] && [ "$OPEN_COVERAGE" = "true" ]; then
    if command -v xdg-open &> /dev/null; then
        xdg-open coverage/html/index.html
    elif command -v open &> /dev/null; then
        open coverage/html/index.html
    fi
fi
