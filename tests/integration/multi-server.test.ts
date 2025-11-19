/**
 * Integration tests for multiple MCP servers
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';
import { createTestClient } from '../test-utils/mcp-test-helpers';

describe('Multi-Server Integration', () => {
  let aiServer: MockMCPServer;
  let codeServer: MockMCPServer;
  let projectServer: MockMCPServer;

  let aiClient: MCPTestClient;
  let codeClient: MCPTestClient;
  let projectClient: MCPTestClient;

  beforeAll(async () => {
    // Start all servers
    aiServer = new MockMCPServer({ port: 8091 });
    codeServer = new MockMCPServer({ port: 8092 });
    projectServer = new MockMCPServer({ port: 8093 });

    await Promise.all([
      aiServer.start(),
      codeServer.start(),
      projectServer.start(),
    ]);

    // Create clients
    aiClient = createTestClient('ws://localhost:8091');
    codeClient = createTestClient('ws://localhost:8092');
    projectClient = createTestClient('ws://localhost:8093');

    await Promise.all([
      aiClient.connect(),
      codeClient.connect(),
      projectClient.connect(),
    ]);
  });

  afterAll(async () => {
    // Cleanup
    await Promise.all([
      aiClient.disconnect(),
      codeClient.disconnect(),
      projectClient.disconnect(),
    ]);

    await Promise.all([
      aiServer.stop(),
      codeServer.stop(),
      projectServer.stop(),
    ]);
  });

  it('should coordinate between AI and Code Analyzer', async () => {
    // AI suggests code
    aiServer.setResponse('tools/call', {
      code: 'function add(a, b) { return a + b; }',
    });

    const suggestion = await aiClient.callTool('generate-code', {
      prompt: 'Create an add function',
    });

    // Code analyzer validates it
    codeServer.setResponse('tools/call', {
      issues: [],
      quality: 'good',
    });

    const analysis = await codeClient.callTool('analyze-code', {
      code: suggestion.code,
    });

    expect(analysis.quality).toBe('good');
  });

  it('should manage project workflow across servers', async () => {
    // Create project
    projectServer.setResponse('tools/call', {
      project: { id: 'proj-1', name: 'Test Project' },
    });

    const project = await projectClient.callTool('create-project', {
      name: 'Test Project',
    });

    // AI generates code for project
    aiServer.setResponse('tools/call', {
      files: [
        { name: 'index.ts', content: '// Code' },
      ],
    });

    const files = await aiClient.callTool('scaffold-project', {
      projectId: project.project.id,
    });

    // Analyze generated code
    codeServer.setResponse('tools/call', {
      score: 85,
      issues: [],
    });

    const score = await codeClient.callTool('score-project', {
      files: files.files,
    });

    expect(score.score).toBeGreaterThan(80);
  });

  it('should handle concurrent requests to multiple servers', async () => {
    const requests = await Promise.all([
      aiClient.listTools(),
      codeClient.listTools(),
      projectClient.listTools(),
    ]);

    expect(requests).toHaveLength(3);
    requests.forEach(result => {
      expect(result.tools).toBeInstanceOf(Array);
    });
  });

  it('should share data between servers', async () => {
    // Project manager stores code
    projectServer.setResponse('tools/call', {
      fileId: 'file-123',
      stored: true,
    });

    const stored = await projectClient.callTool('store-file', {
      name: 'main.ts',
      content: 'const x = 1;',
    });

    // Code analyzer reads from project
    codeServer.setResponse('tools/call', {
      analysis: { linesOfCode: 1 },
    });

    const analysis = await codeClient.callTool('analyze-file', {
      fileId: stored.fileId,
    });

    expect(analysis.analysis).toBeDefined();
  });
});
