#!/bin/bash
# Run performance benchmarks for MCP servers

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}Running Performance Benchmarks...${NC}"
echo ""

# Create benchmark results directory
mkdir -p coverage/benchmarks

# Run Vitest benchmarks
echo -e "${YELLOW}Running Vitest benchmarks...${NC}"
npx vitest bench \
    --config=vitest.config.ts \
    --reporter=verbose \
    --reporter=json \
    --outputFile=coverage/benchmarks/vitest-bench.json \
    tests/performance

echo ""

# Run custom performance tests
echo -e "${YELLOW}Running custom performance tests...${NC}"
node scripts/test/run-performance-tests.js

echo ""
echo -e "${GREEN}✓ Performance benchmarks completed${NC}"

# Display results summary
if [ -f coverage/benchmarks/results.json ]; then
    echo ""
    echo "Performance Results:"
    cat coverage/benchmarks/results.json | head -20
    echo ""
    echo "Full results: coverage/benchmarks/results.json"
fi

# Generate performance report
echo ""
echo "Benchmark reports:"
echo "  Vitest:  coverage/benchmarks/vitest-bench.json"
echo "  Custom:  coverage/benchmarks/results.json"
echo "  HTML:    coverage/benchmarks/report.html"
echo ""
