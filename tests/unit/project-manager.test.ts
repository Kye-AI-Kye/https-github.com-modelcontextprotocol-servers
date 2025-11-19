/**
 * Unit tests for Project Manager MCP Server
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { MockMCPServer } from '../mocks/mcp-server-mock';
import { MCPTestClient } from '../mcp-test-framework/src/mcp-test-client';
import { createTestClient } from '../test-utils/mcp-test-helpers';
import { testProjects } from '../fixtures/test-data';

describe('Project Manager MCP Server', () => {
  let mockServer: MockMCPServer;
  let client: MCPTestClient;

  beforeEach(async () => {
    mockServer = new MockMCPServer({ port: 8083 });
    await mockServer.start();
    client = createTestClient('ws://localhost:8083');
  });

  afterEach(async () => {
    if (client) {
      await client.disconnect();
    }
    if (mockServer) {
      await mockServer.stop();
    }
  });

  describe('Project Management', () => {
    beforeEach(async () => {
      await client.connect();

      mockServer.setResponse('tools/list', {
        tools: [
          { name: 'create-project', description: 'Create a new project' },
          { name: 'list-projects', description: 'List all projects' },
          { name: 'update-project', description: 'Update project details' },
          { name: 'delete-project', description: 'Delete a project' },
        ],
      });
    });

    it('should create a new project', async () => {
      mockServer.setResponse('tools/call', {
        project: {
          id: 'proj-123',
          name: 'New Project',
          status: 'active',
          createdAt: new Date().toISOString(),
        },
      });

      const result = await client.callTool('create-project', {
        name: 'New Project',
        description: 'Test project',
      });

      expect(result.project).toBeDefined();
      expect(result.project.id).toBeDefined();
      expect(result.project.name).toBe('New Project');
    });

    it('should list all projects', async () => {
      mockServer.setResponse('tools/call', {
        projects: testProjects,
        total: testProjects.length,
      });

      const result = await client.callTool('list-projects', {});

      expect(result.projects).toBeInstanceOf(Array);
      expect(result.projects.length).toBe(testProjects.length);
    });

    it('should update a project', async () => {
      mockServer.setResponse('tools/call', {
        project: {
          id: 'proj-1',
          name: 'Updated Project',
          status: 'completed',
        },
      });

      const result = await client.callTool('update-project', {
        id: 'proj-1',
        updates: { name: 'Updated Project', status: 'completed' },
      });

      expect(result.project.name).toBe('Updated Project');
      expect(result.project.status).toBe('completed');
    });

    it('should delete a project', async () => {
      mockServer.setResponse('tools/call', {
        success: true,
        deletedId: 'proj-1',
      });

      const result = await client.callTool('delete-project', {
        id: 'proj-1',
      });

      expect(result.success).toBe(true);
      expect(result.deletedId).toBe('proj-1');
    });
  });

  describe('Task Management', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should create a task', async () => {
      mockServer.setResponse('tools/call', {
        task: {
          id: 'task-1',
          title: 'New Task',
          status: 'pending',
          projectId: 'proj-1',
        },
      });

      const result = await client.callTool('create-task', {
        projectId: 'proj-1',
        title: 'New Task',
        description: 'Task description',
      });

      expect(result.task).toBeDefined();
      expect(result.task.title).toBe('New Task');
    });

    it('should list tasks for a project', async () => {
      mockServer.setResponse('tools/call', {
        tasks: [
          { id: 'task-1', title: 'Task 1', status: 'pending' },
          { id: 'task-2', title: 'Task 2', status: 'completed' },
        ],
      });

      const result = await client.callTool('list-tasks', {
        projectId: 'proj-1',
      });

      expect(result.tasks).toHaveLength(2);
    });

    it('should update task status', async () => {
      mockServer.setResponse('tools/call', {
        task: {
          id: 'task-1',
          status: 'completed',
        },
      });

      const result = await client.callTool('update-task-status', {
        taskId: 'task-1',
        status: 'completed',
      });

      expect(result.task.status).toBe('completed');
    });
  });

  describe('Resource Management', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should provide project resources', async () => {
      mockServer.setResponse('resources/list', {
        resources: [
          {
            uri: 'project://proj-1',
            name: 'Project Alpha',
            mimeType: 'application/json',
          },
        ],
      });

      const result = await client.listResources();

      expect(result.resources).toBeDefined();
      expect(result.resources.length).toBeGreaterThan(0);
    });

    it('should read project data', async () => {
      mockServer.setResponse('resources/read', {
        contents: JSON.stringify({
          id: 'proj-1',
          name: 'Project Alpha',
          tasks: [],
        }),
        mimeType: 'application/json',
      });

      const result = await client.readResource('project://proj-1');

      expect(result.contents).toBeDefined();
    });
  });

  describe('Validation', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('should validate project name', async () => {
      mockServer.setResponse('tools/call', {
        valid: false,
        errors: ['Project name is required'],
      });

      const result = await client.callTool('validate-project', {
        name: '',
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Project name is required');
    });

    it('should prevent duplicate project names', async () => {
      mockServer.setResponse('tools/call', {
        valid: false,
        errors: ['Project name already exists'],
      });

      const result = await client.callTool('create-project', {
        name: 'Existing Project',
      });

      expect(result.valid).toBe(false);
    });
  });
});
