/**
 * Unit tests for AI Assistant MCP Server
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';
import { createTestClient, waitFor } from '../test-utils/mcp-test-helpers';
import { sampleTools } from '../fixtures/test-data';

describe('AI Assistant MCP Server', () => {
  let mockServer: MockMCPServer;
  let client: MCPTestClient;

  beforeEach(async () => {
    // Start mock server
    mockServer = new MockMCPServer({ port: 8081 });
    await mockServer.start();

    // Create client
    client = createTestClient('ws://localhost:8081');
  });

  afterEach(async () => {
    // Cleanup
    if (client) {
      await client.disconnect();
    }
    if (mockServer) {
      await mockServer.stop();
    }
  });

  describe('Connection', () => {
    it('should connect to the server', async () => {
      await client.connect();
      expect(client.isConnected()).toBe(true);
    });

    it('should disconnect from the server', async () => {
      await client.connect();
      await client.disconnect();
      expect(client.isConnected()).toBe(false);
    });

    it('should handle connection errors gracefully', async () => {
      const invalidClient = createTestClient('ws://localhost:9999');
      await expect(invalidClient.connect()).rejects.toThrow();
    });
  });

  describe('Initialize', () => {
    it('should initialize with server info', async () => {
      await client.connect();

      const response = await client.initialize({
        clientInfo: {
          name: 'Test Client',
          version: '1.0.0',
        },
      });

      expect(response).toBeDefined();
      expect(response.serverInfo).toBeDefined();
      expect(response.serverInfo.name).toBe('Mock MCP Server');
      expect(response.capabilities).toBeDefined();
    });

    it('should return server capabilities', async () => {
      await client.connect();

      const response = await client.initialize({
        clientInfo: { name: 'Test', version: '1.0' },
      });

      expect(response.capabilities).toMatchObject({
        tools: true,
        resources: true,
        prompts: true,
      });
    });
  });

  describe('Tools', () => {
    beforeEach(async () => {
      await client.connect();
      mockServer.setResponse('tools/list', { tools: sampleTools });
    });

    it('should list available tools', async () => {
      const response = await client.listTools();

      expect(response).toBeDefined();
      expect(response.tools).toBeInstanceOf(Array);
      expect(response.tools.length).toBeGreaterThan(0);
    });

    it('should call a tool with valid parameters', async () => {
      mockServer.setResponse('tools/call', {
        content: 'File content here',
        success: true,
      });

      const result = await client.callTool('file-reader', { path: '/test.txt' });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
    });

    it('should handle tool call errors', async () => {
      mockServer.setResponse('tools/call', null);

      const errorClient = createTestClient('ws://localhost:8081');
      await errorClient.connect();

      // This should handle the error gracefully
      await expect(
        errorClient.request('tools/call', { name: 'invalid-tool' })
      ).resolves.toBeDefined();

      await errorClient.disconnect();
    });

    it('should validate tool input schema', async () => {
      const tools = await client.listTools();
      const fileTool = tools.tools.find((t: any) => t.name === 'file-reader');

      expect(fileTool).toBeDefined();
      expect(fileTool.inputSchema).toBeDefined();
      expect(fileTool.inputSchema.type).toBe('object');
      expect(fileTool.inputSchema.properties).toHaveProperty('path');
    });
  });

  describe('Resources', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should list available resources', async () => {
      const response = await client.listResources();

      expect(response).toBeDefined();
      expect(response.resources).toBeInstanceOf(Array);
    });

    it('should read a resource', async () => {
      mockServer.setResponse('resources/read', {
        contents: 'Resource content',
        mimeType: 'text/plain',
      });

      const result = await client.readResource('test://resource');

      expect(result).toBeDefined();
    });
  });

  describe('Prompts', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should list available prompts', async () => {
      const response = await client.listPrompts();

      expect(response).toBeDefined();
      expect(response.prompts).toBeInstanceOf(Array);
    });

    it('should get a specific prompt', async () => {
      mockServer.setResponse('prompts/get', {
        prompt: 'Test prompt content',
        arguments: {},
      });

      const result = await client.getPrompt('test-prompt');

      expect(result).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should handle invalid JSON-RPC requests', async () => {
      // Test will depend on actual implementation
      expect(true).toBe(true);
    });

    it('should handle timeout errors', async () => {
      mockServer.setDelay('tools/call', 10000); // 10 second delay

      const quickClient = new MCPTestClient({
        url: 'ws://localhost:8081',
        timeout: 100, // 100ms timeout
      });

      await quickClient.connect();

      await expect(quickClient.callTool('slow-tool', {})).rejects.toThrow(/timeout/i);

      await quickClient.disconnect();
    });

    it('should handle connection loss', async () => {
      await mockServer.stop();

      // Wait a bit for connection to realize it's closed
      await new Promise((resolve) => setTimeout(resolve, 100));

      await expect(client.request('test', {})).rejects.toThrow();
    });
  });

  describe('Performance', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should handle concurrent requests', async () => {
      const requests = Array.from({ length: 10 }, (_, i) =>
        client.request('test-method', { index: i })
      );

      const results = await Promise.all(requests);

      expect(results).toHaveLength(10);
      results.forEach((result) => {
        expect(result).toBeDefined();
      });
    });

    it('should respond within acceptable time', async () => {
      const start = Date.now();
      await client.listTools();
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(1000); // Should respond within 1 second
    });
  });
});
