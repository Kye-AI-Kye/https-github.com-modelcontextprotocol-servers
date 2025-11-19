/**
 * End-to-end workflow integration tests
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';
import { createTestClient, sleep } from '../test-utils/mcp-test-helpers';

describe('End-to-End Workflow', () => {
  let servers: MockMCPServer[];
  let clients: MCPTestClient[];

  beforeAll(async () => {
    // Start servers
    servers = [
      new MockMCPServer({ port: 8101 }), // AI
      new MockMCPServer({ port: 8102 }), // Code
      new MockMCPServer({ port: 8103 }), // Project
      new MockMCPServer({ port: 8104 }), // Deploy
    ];

    await Promise.all(servers.map(s => s.start()));

    // Connect clients
    clients = [
      createTestClient('ws://localhost:8101'),
      createTestClient('ws://localhost:8102'),
      createTestClient('ws://localhost:8103'),
      createTestClient('ws://localhost:8104'),
    ];

    await Promise.all(clients.map(c => c.connect()));
  });

  afterAll(async () => {
    await Promise.all(clients.map(c => c.disconnect()));
    await Promise.all(servers.map(s => s.stop()));
  });

  it('should complete full development workflow', async () => {
    const [aiClient, codeClient, projectClient, deployClient] = clients;
    const [aiServer, codeServer, projectServer, deployServer] = servers;

    // Step 1: Create project
    projectServer.setResponse('tools/call', {
      project: { id: 'proj-123', name: 'My App', status: 'active' },
    });

    const project = await projectClient.callTool('create-project', {
      name: 'My App',
      template: 'web-app',
    });

    expect(project.project.id).toBeDefined();

    // Step 2: AI generates initial code
    aiServer.setResponse('tools/call', {
      files: [
        { path: 'src/index.ts', content: 'console.log("Hello");' },
        { path: 'package.json', content: '{"name": "my-app"}' },
      ],
    });

    const generated = await aiClient.callTool('generate-project-structure', {
      projectId: project.project.id,
      requirements: 'Simple web app',
    });

    expect(generated.files.length).toBeGreaterThan(0);

    // Step 3: Analyze generated code
    codeServer.setResponse('tools/call', {
      issues: [
        { severity: 'info', message: 'Consider adding types' },
      ],
      score: 75,
    });

    const analysis = await codeClient.callTool('analyze-project', {
      projectId: project.project.id,
    });

    expect(analysis.score).toBeGreaterThan(70);

    // Step 4: AI improves code based on analysis
    aiServer.setResponse('tools/call', {
      improved: true,
      newScore: 90,
    });

    const improved = await aiClient.callTool('improve-code', {
      projectId: project.project.id,
      issues: analysis.issues,
    });

    expect(improved.newScore).toBeGreaterThan(analysis.score);

    // Step 5: Deploy to staging
    deployServer.setResponse('tools/call', {
      deploymentId: 'deploy-456',
      status: 'success',
      url: 'https://staging.example.com',
    });

    const deployment = await deployClient.callTool('deploy', {
      projectId: project.project.id,
      environment: 'staging',
    });

    expect(deployment.status).toBe('success');
    expect(deployment.url).toBeDefined();
  });

  it('should handle error recovery in workflow', async () => {
    const [aiClient, codeClient] = clients;
    const [aiServer, codeServer] = servers;

    // Generate code that fails analysis
    aiServer.setResponse('tools/call', {
      code: 'var x = 1; eval(userInput);',
    });

    const badCode = await aiClient.callTool('generate-code', {
      prompt: 'Process user input',
    });

    // Analysis detects security issue
    codeServer.setResponse('tools/call', {
      issues: [
        { severity: 'critical', type: 'security', message: 'Unsafe eval' },
      ],
      blocked: true,
    });

    const analysis = await codeClient.callTool('analyze-code', {
      code: badCode.code,
    });

    expect(analysis.blocked).toBe(true);

    // AI fixes the issue
    aiServer.setResponse('tools/call', {
      code: 'const x = 1; const result = processInput(userInput);',
      fixed: true,
    });

    const fixed = await aiClient.callTool('fix-issues', {
      code: badCode.code,
      issues: analysis.issues,
    });

    expect(fixed.fixed).toBe(true);
  });

  it('should handle long-running operations', async () => {
    const deployClient = clients[3];
    const deployServer = servers[3];

    // Start deployment
    deployServer.setResponse('tools/call', {
      deploymentId: 'deploy-789',
      status: 'in_progress',
    });

    const deployment = await deployClient.callTool('deploy', {
      projectId: 'proj-123',
      environment: 'production',
    });

    // Poll for status
    for (let i = 0; i < 5; i++) {
      deployServer.setResponse('tools/call', {
        status: i < 4 ? 'in_progress' : 'completed',
        progress: (i + 1) * 20,
      });

      const status = await deployClient.callTool('get-deployment-status', {
        deploymentId: deployment.deploymentId,
      });

      if (status.status === 'completed') {
        expect(status.progress).toBe(100);
        break;
      }

      await sleep(100);
    }
  });
});
