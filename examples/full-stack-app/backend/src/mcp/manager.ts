/**
 * MCP Manager - Manages all MCP server connections
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export class MCPManager {
  private clients: Map<string, Client> = new Map();
  private transports: Map<string, StdioClientTransport> = new Map();

  async initialize() {
    await Promise.all([
      this.initializeFilesystem(),
      this.initializeDatabase(),
      this.initializeGitHub(),
      this.initializeGit(),
    ]);
  }

  private async initializeFilesystem() {
    const allowedDirs = process.env.MCP_FILESYSTEM_ALLOWED_DIRS?.split(',') || [process.cwd()];

    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', ...allowedDirs],
    });

    const client = new Client(
      { name: 'fullstack-app-filesystem', version: '1.0.0' },
      { capabilities: {} }
    );

    await client.connect(transport);

    this.clients.set('filesystem', client);
    this.transports.set('filesystem', transport);
    console.log('✓ Filesystem MCP connected');
  }

  private async initializeDatabase() {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      console.warn('⚠ DATABASE_URL not set, skipping database MCP');
      return;
    }

    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-postgres', dbUrl],
    });

    const client = new Client(
      { name: 'fullstack-app-database', version: '1.0.0' },
      { capabilities: {} }
    );

    await client.connect(transport);

    this.clients.set('database', client);
    this.transports.set('database', transport);
    console.log('✓ Database MCP connected');
  }

  private async initializeGitHub() {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      console.warn('⚠ GITHUB_TOKEN not set, skipping GitHub MCP');
      return;
    }

    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: {
        ...process.env,
        GITHUB_TOKEN: token,
      },
    });

    const client = new Client(
      { name: 'fullstack-app-github', version: '1.0.0' },
      { capabilities: {} }
    );

    await client.connect(transport);

    this.clients.set('github', client);
    this.transports.set('github', transport);
    console.log('✓ GitHub MCP connected');
  }

  private async initializeGit() {
    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-git'],
    });

    const client = new Client(
      { name: 'fullstack-app-git', version: '1.0.0' },
      { capabilities: {} }
    );

    await client.connect(transport);

    this.clients.set('git', client);
    this.transports.set('git', transport);
    console.log('✓ Git MCP connected');
  }

  getClient(name: string): Client | undefined {
    return this.clients.get(name);
  }

  async disconnect() {
    for (const [name, client] of this.clients) {
      try {
        await client.close();
        console.log(`✓ Disconnected ${name} MCP`);
      } catch (error) {
        console.error(`Error disconnecting ${name}:`, error);
      }
    }
    this.clients.clear();
    this.transports.clear();
  }
}
