/**
 * MCP Client Configuration
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { logger } from '../utils/logger';

export class MCPClient {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;

  async connect() {
    try {
      const allowedPath = process.env.MCP_FILESYSTEM_PATH || process.cwd();

      this.transport = new StdioClientTransport({
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-filesystem', allowedPath],
      });

      this.client = new Client(
        {
          name: 'mcp-project-starter',
          version: '1.0.0',
        },
        {
          capabilities: {},
        }
      );

      await this.client.connect(this.transport);
      logger.info('MCP client connected');

    } catch (error) {
      logger.error('Failed to connect MCP client:', error);
      throw error;
    }
  }

  async listFiles(path: string): Promise<any[]> {
    if (!this.client) {
      throw new Error('MCP client not connected');
    }

    try {
      const result = await this.client.callTool({
        name: 'list_directory',
        arguments: { path },
      });

      return JSON.parse(result.content[0].text);
    } catch (error) {
      logger.error('Failed to list files:', error);
      throw error;
    }
  }

  async readFile(path: string): Promise<string> {
    if (!this.client) {
      throw new Error('MCP client not connected');
    }

    try {
      const result = await this.client.callTool({
        name: 'read_file',
        arguments: { path },
      });

      return result.content[0].text;
    } catch (error) {
      logger.error('Failed to read file:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      logger.info('MCP client disconnected');
    }
  }
}
