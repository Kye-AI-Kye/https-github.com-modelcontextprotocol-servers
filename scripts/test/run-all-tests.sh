#!/bin/bash
# Run all tests for MCP servers

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo -e "${BLUE}    MCP Servers - Comprehensive Test Suite        ${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo ""

# Store start time
START_TIME=$(date +%s)

# Track failures
FAILED=0

# Function to run a test suite
run_suite() {
    local suite_name=$1
    local command=$2

    echo -e "${BLUE}▶ Running ${suite_name}...${NC}"
    if eval "$command"; then
        echo -e "${GREEN}✓ ${suite_name} passed${NC}"
    else
        echo -e "${RED}✗ ${suite_name} failed${NC}"
        FAILED=$((FAILED + 1))
    fi
    echo ""
}

# 1. Linting and formatting
echo -e "${YELLOW}📋 Stage 1: Code Quality Checks${NC}"
echo "─────────────────────────────────────────────────"
run_suite "ESLint" "npm run lint"
run_suite "Prettier" "npm run format:check"
echo ""

# 2. Unit tests
echo -e "${YELLOW}🧪 Stage 2: Unit Tests${NC}"
echo "─────────────────────────────────────────────────"
run_suite "Unit Tests (Jest)" "bash scripts/test/run-unit-tests.sh"
echo ""

# 3. Integration tests
echo -e "${YELLOW}🔗 Stage 3: Integration Tests${NC}"
echo "─────────────────────────────────────────────────"
run_suite "Integration Tests" "bash scripts/test/run-integration-tests.sh"
echo ""

# 4. E2E tests
echo -e "${YELLOW}🎯 Stage 4: End-to-End Tests${NC}"
echo "─────────────────────────────────────────────────"
run_suite "E2E Tests (Playwright)" "bash scripts/test/run-e2e-tests.sh"
echo ""

# 5. Performance tests
echo -e "${YELLOW}⚡ Stage 5: Performance Tests${NC}"
echo "─────────────────────────────────────────────────"
run_suite "Performance Benchmarks" "bash scripts/test/performance-benchmark.sh"
echo ""

# 6. Security tests
echo -e "${YELLOW}🔒 Stage 6: Security Tests${NC}"
echo "─────────────────────────────────────────────────"
run_suite "Security Audit" "npm audit --audit-level=moderate"
run_suite "Security Tests" "npm run test:security"
echo ""

# Calculate execution time
END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))
MINUTES=$((DURATION / 60))
SECONDS=$((DURATION % 60))

# Generate coverage report
echo -e "${YELLOW}📊 Stage 7: Coverage Report${NC}"
echo "─────────────────────────────────────────────────"
bash scripts/test/coverage-report.sh

# Print summary
echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo -e "${BLUE}                  Test Summary                     ${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo ""
echo -e "Total execution time: ${MINUTES}m ${SECONDS}s"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All test suites passed!${NC}"
    echo ""
    exit 0
else
    echo -e "${RED}✗ $FAILED test suite(s) failed${NC}"
    echo ""
    exit 1
fi
