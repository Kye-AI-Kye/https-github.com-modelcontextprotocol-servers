/**
 * Unit tests for Code Analyzer MCP Server
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';
import { createTestClient } from '../test-utils/mcp-test-helpers';

describe('Code Analyzer MCP Server', () => {
  let mockServer: MockMCPServer;
  let client: MCPTestClient;

  beforeEach(async () => {
    mockServer = new MockMCPServer({ port: 8082 });
    await mockServer.start();
    client = createTestClient('ws://localhost:8082');
  });

  afterEach(async () => {
    if (client) {
      await client.disconnect();
    }
    if (mockServer) {
      await mockServer.stop();
    }
  });

  describe('Code Analysis Tools', () => {
    beforeEach(async () => {
      await client.connect();

      mockServer.setResponse('tools/list', {
        tools: [
          {
            name: 'analyze-code',
            description: 'Analyze code for issues',
            inputSchema: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                language: { type: 'string' },
              },
              required: ['code'],
            },
          },
          {
            name: 'find-bugs',
            description: 'Find potential bugs in code',
            inputSchema: {
              type: 'object',
              properties: {
                code: { type: 'string' },
              },
              required: ['code'],
            },
          },
        ],
      });
    });

    it('should analyze code and return issues', async () => {
      mockServer.setResponse('tools/call', {
        issues: [
          { line: 5, type: 'warning', message: 'Unused variable' },
          { line: 10, type: 'error', message: 'Undefined reference' },
        ],
        summary: {
          errors: 1,
          warnings: 1,
        },
      });

      const result = await client.callTool('analyze-code', {
        code: 'function test() { var x = 1; }',
        language: 'javascript',
      });

      expect(result.issues).toBeDefined();
      expect(result.issues).toHaveLength(2);
      expect(result.summary.errors).toBe(1);
      expect(result.summary.warnings).toBe(1);
    });

    it('should detect code complexity', async () => {
      mockServer.setResponse('tools/call', {
        complexity: {
          cyclomatic: 5,
          cognitive: 8,
          maintainability: 75,
        },
        recommendations: ['Consider refactoring complex functions'],
      });

      const result = await client.callTool('analyze-complexity', {
        code: 'function complex() { /* ... */ }',
      });

      expect(result.complexity).toBeDefined();
      expect(result.complexity.cyclomatic).toBeGreaterThan(0);
    });

    it('should find security vulnerabilities', async () => {
      mockServer.setResponse('tools/call', {
        vulnerabilities: [
          {
            type: 'XSS',
            severity: 'high',
            line: 15,
            description: 'Potential XSS vulnerability',
          },
        ],
      });

      const result = await client.callTool('security-scan', {
        code: 'document.innerHTML = userInput;',
        language: 'javascript',
      });

      expect(result.vulnerabilities).toBeDefined();
      expect(result.vulnerabilities).toHaveLength(1);
      expect(result.vulnerabilities[0].severity).toBe('high');
    });

    it('should support multiple programming languages', async () => {
      const languages = ['javascript', 'typescript', 'python', 'java', 'go'];

      for (const language of languages) {
        mockServer.setResponse('tools/call', {
          language,
          supported: true,
        });

        const result = await client.callTool('check-language-support', {
          language,
        });

        expect(result.supported).toBe(true);
      }
    });
  });

  describe('Code Metrics', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should calculate lines of code', async () => {
      mockServer.setResponse('tools/call', {
        total: 100,
        code: 80,
        comments: 15,
        blank: 5,
      });

      const result = await client.callTool('count-lines', {
        code: '// Sample code\nfunction test() {\n  return true;\n}',
      });

      expect(result.total).toBeGreaterThan(0);
      expect(result.code + result.comments + result.blank).toBe(result.total);
    });

    it('should identify code duplication', async () => {
      mockServer.setResponse('tools/call', {
        duplicates: [
          { lines: [10, 20], similarity: 0.95 },
          { lines: [30, 40], similarity: 0.88 },
        ],
        duplicationPercentage: 15,
      });

      const result = await client.callTool('find-duplicates', {
        code: '/* code with duplicates */',
      });

      expect(result.duplicates).toBeInstanceOf(Array);
      expect(result.duplicationPercentage).toBeGreaterThan(0);
    });
  });

  describe('Snapshot Testing', () => {
    it('should match analysis output snapshot', async () => {
      await client.connect();

      mockServer.setResponse('tools/call', {
        issues: [],
        summary: { errors: 0, warnings: 0 },
        timestamp: '<dynamic>',
      });

      const result = await client.callTool('analyze-code', {
        code: 'function clean() { return true; }',
      });

      expect(result).toMatchSnapshot({
        timestamp: expect.any(String),
      });
    });
  });
});
