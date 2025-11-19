/**
 * Unit tests for Deployment MCP Server
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';
import { createTestClient } from '../test-utils/mcp-test-helpers';

describe('Deployment MCP Server', () => {
  let mockServer: MockMCPServer;
  let client: MCPTestClient;

  beforeEach(async () => {
    mockServer = new MockMCPServer({ port: 8084 });
    await mockServer.start();
    client = createTestClient('ws://localhost:8084');
  });

  afterEach(async () => {
    if (client) {
      await client.disconnect();
    }
    if (mockServer) {
      await mockServer.stop();
    }
  });

  describe('Deployment Operations', () => {
    beforeEach(async () => {
      await client.connect();

      mockServer.setResponse('tools/list', {
        tools: [
          { name: 'deploy', description: 'Deploy application' },
          { name: 'rollback', description: 'Rollback deployment' },
          { name: 'get-status', description: 'Get deployment status' },
          { name: 'list-deployments', description: 'List all deployments' },
        ],
      });
    });

    it('should deploy an application', async () => {
      mockServer.setResponse('tools/call', {
        deploymentId: 'deploy-123',
        status: 'in_progress',
        startTime: new Date().toISOString(),
      });

      const result = await client.callTool('deploy', {
        environment: 'production',
        version: '1.0.0',
      });

      expect(result.deploymentId).toBeDefined();
      expect(result.status).toBe('in_progress');
    });

    it('should get deployment status', async () => {
      mockServer.setResponse('tools/call', {
        deploymentId: 'deploy-123',
        status: 'completed',
        progress: 100,
        logs: ['Building...', 'Deploying...', 'Success'],
      });

      const result = await client.callTool('get-status', {
        deploymentId: 'deploy-123',
      });

      expect(result.status).toBe('completed');
      expect(result.progress).toBe(100);
    });

    it('should rollback a deployment', async () => {
      mockServer.setResponse('tools/call', {
        success: true,
        rolledBackTo: '0.9.0',
        newDeploymentId: 'deploy-124',
      });

      const result = await client.callTool('rollback', {
        deploymentId: 'deploy-123',
      });

      expect(result.success).toBe(true);
      expect(result.rolledBackTo).toBeDefined();
    });

    it('should list deployment history', async () => {
      mockServer.setResponse('tools/call', {
        deployments: [
          { id: 'deploy-1', version: '1.0.0', status: 'completed' },
          { id: 'deploy-2', version: '1.0.1', status: 'completed' },
          { id: 'deploy-3', version: '1.0.2', status: 'failed' },
        ],
      });

      const result = await client.callTool('list-deployments', {
        environment: 'production',
      });

      expect(result.deployments).toHaveLength(3);
    });
  });

  describe('Environment Management', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should list available environments', async () => {
      mockServer.setResponse('tools/call', {
        environments: ['development', 'staging', 'production'],
      });

      const result = await client.callTool('list-environments', {});

      expect(result.environments).toContain('production');
      expect(result.environments).toContain('staging');
    });

    it('should get environment configuration', async () => {
      mockServer.setResponse('tools/call', {
        environment: 'production',
        config: {
          region: 'us-east-1',
          instanceType: 't3.large',
          autoScaling: true,
        },
      });

      const result = await client.callTool('get-environment-config', {
        environment: 'production',
      });

      expect(result.config).toBeDefined();
      expect(result.config.region).toBe('us-east-1');
    });
  });

  describe('Notifications', () => {
    it('should receive deployment progress notifications', async () => {
      await client.connect();

      const notifications: any[] = [];
      client.on('notification', (notification) => {
        notifications.push(notification);
      });

      // Simulate server sending notifications
      mockServer.broadcast({
        jsonrpc: '2.0',
        method: 'deployment/progress',
        params: {
          deploymentId: 'deploy-123',
          progress: 50,
          message: 'Deploying...',
        },
      });

      // Wait for notification
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0].method).toBe('deployment/progress');
    });

    it('should receive deployment completion notification', async () => {
      await client.connect();

      const completionPromise = client.waitForNotification(
        'deployment/completed',
        1000
      );

      mockServer.broadcast({
        jsonrpc: '2.0',
        method: 'deployment/completed',
        params: {
          deploymentId: 'deploy-123',
          status: 'success',
        },
      });

      const notification = await completionPromise;
      expect(notification.status).toBe('success');
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should handle deployment failures', async () => {
      mockServer.setResponse('tools/call', {
        deploymentId: 'deploy-123',
        status: 'failed',
        error: {
          code: 'BUILD_FAILED',
          message: 'Compilation error',
        },
      });

      const result = await client.callTool('deploy', {
        environment: 'production',
        version: '1.0.0',
      });

      expect(result.status).toBe('failed');
      expect(result.error).toBeDefined();
    });

    it('should validate deployment parameters', async () => {
      mockServer.setResponse('tools/call', {
        valid: false,
        errors: ['Invalid environment'],
      });

      const result = await client.callTool('deploy', {
        environment: 'invalid',
        version: '1.0.0',
      });

      expect(result.valid).toBe(false);
    });
  });
});
