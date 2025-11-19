/**
 * File Routes - Handles file operations using MCP Filesystem
 */

import { Router, Request, Response } from 'express';
import { MCPManager } from '../mcp/manager';

const router = Router();

// List files
router.get('/', async (req: Request, res: Response) => {
  try {
    const mcpManager: MCPManager = req.app.locals.mcpManager;
    const filesystemClient = mcpManager.getClient('filesystem');

    if (!filesystemClient) {
      return res.status(503).json({ error: 'Filesystem service unavailable' });
    }

    const result = await filesystemClient.callTool({
      name: 'list_directory',
      arguments: {
        path: req.query.path || '.',
      },
    });

    const files = JSON.parse(result.content[0].text);
    res.json({ files });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Read file
router.get('/:path(*)', async (req: Request, res: Response) => {
  try {
    const mcpManager: MCPManager = req.app.locals.mcpManager;
    const filesystemClient = mcpManager.getClient('filesystem');

    if (!filesystemClient) {
      return res.status(503).json({ error: 'Filesystem service unavailable' });
    }

    const result = await filesystemClient.callTool({
      name: 'read_file',
      arguments: {
        path: req.params.path,
      },
    });

    const content = result.content[0].text;
    res.json({ content });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Write file
router.post('/', async (req: Request, res: Response) => {
  try {
    const { path, content } = req.body;

    const mcpManager: MCPManager = req.app.locals.mcpManager;
    const filesystemClient = mcpManager.getClient('filesystem');

    if (!filesystemClient) {
      return res.status(503).json({ error: 'Filesystem service unavailable' });
    }

    await filesystemClient.callTool({
      name: 'write_file',
      arguments: { path, content },
    });

    res.json({ success: true, message: 'File written successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Search files
router.post('/search', async (req: Request, res: Response) => {
  try {
    const { path, pattern } = req.body;

    const mcpManager: MCPManager = req.app.locals.mcpManager;
    const filesystemClient = mcpManager.getClient('filesystem');

    if (!filesystemClient) {
      return res.status(503).json({ error: 'Filesystem service unavailable' });
    }

    const result = await filesystemClient.callTool({
      name: 'search_files',
      arguments: { path, pattern },
    });

    const results = JSON.parse(result.content[0].text);
    res.json({ results });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
