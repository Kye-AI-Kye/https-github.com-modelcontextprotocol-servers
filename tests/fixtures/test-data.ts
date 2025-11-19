/**
 * Test fixtures and sample data
 */

export const sampleMCPRequest = {
  jsonrpc: '2.0' as const,
  id: 1,
  method: 'test-method',
  params: { key: 'value' },
};

export const sampleMCPResponse = {
  jsonrpc: '2.0' as const,
  id: 1,
  result: { success: true },
};

export const sampleMCPError = {
  jsonrpc: '2.0' as const,
  id: 1,
  error: {
    code: -32600,
    message: 'Invalid Request',
  },
};

export const sampleTools = [
  {
    name: 'file-reader',
    description: 'Read file contents',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' },
      },
      required: ['path'],
    },
  },
  {
    name: 'file-writer',
    description: 'Write file contents',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' },
        content: { type: 'string', description: 'Content to write' },
      },
      required: ['path', 'content'],
    },
  },
];

export const sampleResources = [
  {
    uri: 'file:///test.txt',
    name: 'Test File',
    description: 'A test file',
    mimeType: 'text/plain',
  },
  {
    uri: 'https://example.com/data',
    name: 'Example Data',
    description: 'Example data resource',
    mimeType: 'application/json',
  },
];

export const samplePrompts = [
  {
    name: 'code-review',
    description: 'Review code for best practices',
    arguments: [
      {
        name: 'code',
        description: 'Code to review',
        required: true,
      },
      {
        name: 'language',
        description: 'Programming language',
        required: false,
      },
    ],
  },
];

export const testUsers = [
  { id: '1', name: 'Alice', email: 'alice@example.com' },
  { id: '2', name: 'Bob', email: 'bob@example.com' },
  { id: '3', name: 'Charlie', email: 'charlie@example.com' },
];

export const testProjects = [
  { id: 'proj-1', name: 'Project Alpha', status: 'active' },
  { id: 'proj-2', name: 'Project Beta', status: 'pending' },
  { id: 'proj-3', name: 'Project Gamma', status: 'completed' },
];
