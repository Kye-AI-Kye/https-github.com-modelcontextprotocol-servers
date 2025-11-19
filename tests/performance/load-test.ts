/**
 * Load and stress testing for MCP servers
 */

import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';

interface LoadTestResult {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageLatency: number;
  minLatency: number;
  maxLatency: number;
  requestsPerSecond: number;
  duration: number;
}

async function runLoadTest(
  serverPort: number,
  concurrentClients: number,
  requestsPerClient: number
): Promise<LoadTestResult> {
  const server = new MockMCPServer({ port: serverPort });
  await server.start();

  const startTime = Date.now();
  const latencies: number[] = [];
  let successful = 0;
  let failed = 0;

  // Create concurrent clients
  const clientPromises = Array.from({ length: concurrentClients }, async (_, clientIndex) => {
    const client = new MCPTestClient({ url: `ws://localhost:${serverPort}` });

    try {
      await client.connect();

      // Send requests
      for (let i = 0; i < requestsPerClient; i++) {
        const requestStart = Date.now();

        try {
          await client.request('test-method', { clientIndex, requestIndex: i });
          const latency = Date.now() - requestStart;
          latencies.push(latency);
          successful++;
        } catch (error) {
          failed++;
        }
      }

      await client.disconnect();
    } catch (error) {
      failed += requestsPerClient;
    }
  });

  await Promise.all(clientPromises);

  const endTime = Date.now();
  const duration = (endTime - startTime) / 1000; // in seconds

  await server.stop();

  return {
    totalRequests: concurrentClients * requestsPerClient,
    successfulRequests: successful,
    failedRequests: failed,
    averageLatency: latencies.reduce((a, b) => a + b, 0) / latencies.length,
    minLatency: Math.min(...latencies),
    maxLatency: Math.max(...latencies),
    requestsPerSecond: successful / duration,
    duration,
  };
}

// Run load tests
async function main() {
  console.log('🚀 Starting MCP Server Load Tests\n');

  // Test 1: Light load
  console.log('Test 1: Light load (10 clients, 10 requests each)');
  const lightLoad = await runLoadTest(8301, 10, 10);
  console.log(`  ✓ ${lightLoad.requestsPerSecond.toFixed(2)} req/s`);
  console.log(`  ✓ Avg latency: ${lightLoad.averageLatency.toFixed(2)}ms`);
  console.log('');

  // Test 2: Medium load
  console.log('Test 2: Medium load (50 clients, 20 requests each)');
  const mediumLoad = await runLoadTest(8302, 50, 20);
  console.log(`  ✓ ${mediumLoad.requestsPerSecond.toFixed(2)} req/s`);
  console.log(`  ✓ Avg latency: ${mediumLoad.averageLatency.toFixed(2)}ms`);
  console.log('');

  // Test 3: Heavy load
  console.log('Test 3: Heavy load (100 clients, 50 requests each)');
  const heavyLoad = await runLoadTest(8303, 100, 50);
  console.log(`  ✓ ${heavyLoad.requestsPerSecond.toFixed(2)} req/s`);
  console.log(`  ✓ Avg latency: ${heavyLoad.averageLatency.toFixed(2)}ms`);
  console.log('');

  // Summary
  console.log('📊 Load Test Summary');
  console.log('═══════════════════════════════════════════');
  console.log(`Light Load:  ${lightLoad.requestsPerSecond.toFixed(2)} req/s`);
  console.log(`Medium Load: ${mediumLoad.requestsPerSecond.toFixed(2)} req/s`);
  console.log(`Heavy Load:  ${heavyLoad.requestsPerSecond.toFixed(2)} req/s`);
  console.log('');
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { runLoadTest, LoadTestResult };
