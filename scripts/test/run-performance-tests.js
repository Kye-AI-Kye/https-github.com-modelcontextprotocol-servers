#!/usr/bin/env node
/**
 * Custom performance test runner for MCP servers
 */

const fs = require('fs');
const path = require('path');

// Performance test utilities
class PerformanceTest {
  constructor(name) {
    this.name = name;
    this.results = [];
  }

  async measure(fn, iterations = 100) {
    const times = [];

    // Warm up
    for (let i = 0; i < 10; i++) {
      await fn();
    }

    // Measure
    for (let i = 0; i < iterations; i++) {
      const start = process.hrtime.bigint();
      await fn();
      const end = process.hrtime.bigint();
      times.push(Number(end - start) / 1_000_000); // Convert to ms
    }

    const stats = this.calculateStats(times);
    this.results.push({
      name: this.name,
      iterations,
      ...stats,
    });

    return stats;
  }

  calculateStats(times) {
    const sorted = times.sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const mean = sum / sorted.length;
    const median = sorted[Math.floor(sorted.length / 2)];
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const p99 = sorted[Math.floor(sorted.length * 0.99)];

    // Calculate standard deviation
    const variance = sorted.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / sorted.length;
    const stdDev = Math.sqrt(variance);

    return {
      mean: mean.toFixed(3),
      median: median.toFixed(3),
      min: min.toFixed(3),
      max: max.toFixed(3),
      p95: p95.toFixed(3),
      p99: p99.toFixed(3),
      stdDev: stdDev.toFixed(3),
      opsPerSec: (1000 / mean).toFixed(2),
    };
  }

  report() {
    return this.results;
  }
}

// Example performance tests
async function runTests() {
  console.log('🚀 Starting performance tests...\n');

  const tests = [];

  // Test 1: JSON serialization
  const jsonTest = new PerformanceTest('JSON Serialization');
  await jsonTest.measure(() => {
    const data = { jsonrpc: '2.0', id: 1, method: 'test', params: { foo: 'bar' } };
    JSON.stringify(data);
  }, 1000);
  tests.push(jsonTest);

  // Test 2: JSON parsing
  const parseTest = new PerformanceTest('JSON Parsing');
  const jsonString = JSON.stringify({ jsonrpc: '2.0', id: 1, result: { data: 'test' } });
  await parseTest.measure(() => {
    JSON.parse(jsonString);
  }, 1000);
  tests.push(parseTest);

  // Test 3: Object cloning
  const cloneTest = new PerformanceTest('Object Deep Clone');
  const complexObj = {
    a: { b: { c: { d: { e: 'value' } } } },
    arr: [1, 2, 3, 4, 5],
    nested: { x: { y: { z: 'test' } } },
  };
  await cloneTest.measure(() => {
    JSON.parse(JSON.stringify(complexObj));
  }, 1000);
  tests.push(cloneTest);

  // Test 4: Array operations
  const arrayTest = new PerformanceTest('Array Operations');
  await arrayTest.measure(() => {
    const arr = Array.from({ length: 1000 }, (_, i) => i);
    arr.filter(x => x % 2 === 0).map(x => x * 2);
  }, 100);
  tests.push(arrayTest);

  // Collect all results
  const results = {};
  tests.forEach(test => {
    results[test.name] = test.report();
  });

  // Save results
  const outputDir = path.join(process.cwd(), 'coverage', 'benchmarks');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputFile = path.join(outputDir, 'results.json');
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));

  // Print summary
  console.log('Performance Test Results:');
  console.log('═══════════════════════════════════════════════════\n');

  tests.forEach(test => {
    const result = test.results[0];
    console.log(`📊 ${result.name}`);
    console.log(`   Mean:        ${result.mean} ms`);
    console.log(`   Median:      ${result.median} ms`);
    console.log(`   Min:         ${result.min} ms`);
    console.log(`   Max:         ${result.max} ms`);
    console.log(`   P95:         ${result.p95} ms`);
    console.log(`   P99:         ${result.p99} ms`);
    console.log(`   Std Dev:     ${result.stdDev} ms`);
    console.log(`   Ops/sec:     ${result.opsPerSec}`);
    console.log('');
  });

  console.log(`✓ Results saved to: ${outputFile}`);
}

// Run tests
runTests().catch(error => {
  console.error('Error running performance tests:', error);
  process.exit(1);
});
