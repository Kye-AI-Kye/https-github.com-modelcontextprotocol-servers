/**
 * MCP Client
 *
 * Manages connections to MCP servers and handles protocol communication.
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { Logger } from 'winston';
import NodeCache from 'node-cache';
import { spawn, ChildProcess } from 'child_process';
import PQueue from 'p-queue';
import fs from 'fs';
import path from 'path';

/**
 * MCP Server configuration
 */
interface MCPServerConfig {
  name: string;
  command: string;
  args: string[];
  env?: Record<string, string>;
  description?: string;
  enabled?: boolean;
}

/**
 * Server connection status
 */
interface ServerConnection {
  name: string;
  client: Client;
  transport: StdioClientTransport;
  process: ChildProcess;
  status: 'connected' | 'disconnected' | 'error';
  lastError?: string;
  capabilities?: any;
}

/**
 * MCP Client for managing server connections
 */
export class MCPClient {
  private logger: Logger;
  private cache: NodeCache;
  private servers: Map<string, ServerConnection>;
  private config: MCPServerConfig[];
  private queue: PQueue;
  private subscribers: Map<string, Set<(event: any) => void>>;

  constructor(logger: Logger, cache: NodeCache) {
    this.logger = logger;
    this.cache = cache;
    this.servers = new Map();
    this.config = [];
    this.queue = new PQueue({ concurrency: 5 });
    this.subscribers = new Map();
  }

  /**
   * Initialize MCP client and connect to configured servers
   */
  async initialize(): Promise<void> {
    this.logger.info('Initializing MCP client...');

    // Load configuration
    await this.loadConfiguration();

    // Connect to servers
    for (const serverConfig of this.config) {
      if (serverConfig.enabled !== false) {
        await this.connectServer(serverConfig);
      }
    }

    this.logger.info(`MCP client initialized with ${this.servers.size} servers`);
  }

  /**
   * Load server configuration from VS Code settings or config file
   */
  private async loadConfiguration(): Promise<void> {
    const configPaths = [
      path.join(process.cwd(), '.vscode', 'settings.json'),
      path.join(process.cwd(), 'mcp-config.json'),
      path.join(process.env.HOME || '~', '.mcp', 'config.json'),
    ];

    for (const configPath of configPaths) {
      if (fs.existsSync(configPath)) {
        try {
          const configContent = fs.readFileSync(configPath, 'utf-8');
          const config = JSON.parse(configContent);

          // Extract MCP server configurations
          let servers: any = {};

          if (config['github.copilot.advanced']?.['mcp.servers']) {
            servers = config['github.copilot.advanced']['mcp.servers'];
          } else if (config.mcp?.servers) {
            servers = config.mcp.servers;
          } else if (config.servers) {
            servers = config.servers;
          }

          // Convert to MCPServerConfig array
          this.config = Object.entries(servers).map(([name, cfg]: [string, any]) => ({
            name,
            command: cfg.command,
            args: cfg.args || [],
            env: cfg.env || {},
            description: cfg.description,
            enabled: cfg.enabled !== false,
          }));

          this.logger.info(`Loaded configuration from ${configPath}`);
          return;
        } catch (error) {
          this.logger.warn(`Failed to load config from ${configPath}:`, error);
        }
      }
    }

    // Default configuration if none found
    this.config = this.getDefaultConfiguration();
    this.logger.info('Using default configuration');
  }

  /**
   * Get default server configuration
   */
  private getDefaultConfiguration(): MCPServerConfig[] {
    return [
      {
        name: 'filesystem',
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-filesystem', process.cwd()],
        description: 'File system access',
        enabled: true,
      },
      {
        name: 'git',
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-git', process.cwd()],
        description: 'Git operations',
        enabled: true,
      },
    ];
  }

  /**
   * Connect to an MCP server
   */
  private async connectServer(config: MCPServerConfig): Promise<void> {
    try {
      this.logger.info(`Connecting to MCP server: ${config.name}`);

      // Spawn server process
      const serverProcess = spawn(config.command, config.args, {
        env: { ...process.env, ...config.env },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      // Create transport
      const transport = new StdioClientTransport({
        command: config.command,
        args: config.args,
        env: config.env,
      });

      // Create client
      const client = new Client(
        {
          name: 'copilot-mcp-bridge',
          version: '1.0.0',
        },
        {
          capabilities: {
            roots: {
              listChanged: true,
            },
            sampling: {},
          },
        }
      );

      // Connect client
      await client.connect(transport);

      // Get server capabilities
      const capabilities = await this.getServerCapabilities(client);

      // Store connection
      this.servers.set(config.name, {
        name: config.name,
        client,
        transport,
        process: serverProcess,
        status: 'connected',
        capabilities,
      });

      this.logger.info(`Connected to ${config.name} server`);

      // Handle process events
      serverProcess.on('error', (error) => {
        this.logger.error(`Server ${config.name} process error:`, error);
        this.handleServerError(config.name, error.message);
      });

      serverProcess.on('exit', (code) => {
        this.logger.warn(`Server ${config.name} process exited with code ${code}`);
        this.handleServerDisconnect(config.name);
      });
    } catch (error) {
      this.logger.error(`Failed to connect to ${config.name}:`, error);
      this.servers.set(config.name, {
        name: config.name,
        client: null as any,
        transport: null as any,
        process: null as any,
        status: 'error',
        lastError: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * Get server capabilities
   */
  private async getServerCapabilities(client: Client): Promise<any> {
    try {
      // Request server info
      const info = await client.request(
        {
          method: 'initialize',
          params: {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: {
              name: 'copilot-mcp-bridge',
              version: '1.0.0',
            },
          },
        },
        { timeout: 5000 }
      );
      return info.capabilities || {};
    } catch (error) {
      this.logger.warn('Could not get server capabilities:', error);
      return {};
    }
  }

  /**
   * Handle server error
   */
  private handleServerError(serverName: string, error: string): void {
    const server = this.servers.get(serverName);
    if (server) {
      server.status = 'error';
      server.lastError = error;

      // Notify subscribers
      this.notifySubscribers(serverName, {
        type: 'error',
        server: serverName,
        error,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Handle server disconnect
   */
  private handleServerDisconnect(serverName: string): void {
    const server = this.servers.get(serverName);
    if (server) {
      server.status = 'disconnected';

      // Notify subscribers
      this.notifySubscribers(serverName, {
        type: 'disconnect',
        server: serverName,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Query MCP servers
   */
  async query(
    query: string,
    serverNames?: string[],
    options?: any
  ): Promise<any[]> {
    const servers = serverNames || this.getActiveServers();
    const results: any[] = [];

    await Promise.all(
      servers.map(async (serverName) => {
        const server = this.servers.get(serverName);
        if (server && server.status === 'connected') {
          try {
            const serverResults = await this.queryServer(server, query, options);
            results.push(...serverResults);
          } catch (error) {
            this.logger.error(`Error querying ${serverName}:`, error);
          }
        }
      })
    );

    return results;
  }

  /**
   * Query a specific server
   */
  private async queryServer(
    server: ServerConnection,
    query: string,
    options?: any
  ): Promise<any[]> {
    // Try to get resources that match the query
    const resources = await this.getResources(server.name);

    // Filter resources based on query
    const filtered = resources.filter((resource: any) => {
      const resourceStr = JSON.stringify(resource).toLowerCase();
      return query.toLowerCase().split(' ').some((term) => resourceStr.includes(term));
    });

    return filtered.slice(0, options?.limit || 10);
  }

  /**
   * Get resources from an MCP server
   */
  async getResources(serverName: string): Promise<any[]> {
    const cacheKey = `resources:${serverName}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached as any[];
    }

    const server = this.servers.get(serverName);
    if (!server || server.status !== 'connected') {
      return [];
    }

    try {
      const response = await server.client.request(
        {
          method: 'resources/list',
          params: {},
        },
        { timeout: 10000 }
      );

      const resources = response.resources || [];
      this.cache.set(cacheKey, resources);
      return resources;
    } catch (error) {
      this.logger.error(`Error getting resources from ${serverName}:`, error);
      return [];
    }
  }

  /**
   * Get tools from an MCP server
   */
  async getTools(serverName: string): Promise<any[]> {
    const cacheKey = `tools:${serverName}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached as any[];
    }

    const server = this.servers.get(serverName);
    if (!server || server.status !== 'connected') {
      return [];
    }

    try {
      const response = await server.client.request(
        {
          method: 'tools/list',
          params: {},
        },
        { timeout: 10000 }
      );

      const tools = response.tools || [];
      this.cache.set(cacheKey, tools);
      return tools;
    } catch (error) {
      this.logger.error(`Error getting tools from ${serverName}:`, error);
      return [];
    }
  }

  /**
   * Execute a tool on an MCP server
   */
  async executeTool(serverName: string, toolName: string, args: any): Promise<any> {
    const server = this.servers.get(serverName);
    if (!server || server.status !== 'connected') {
      throw new Error(`Server ${serverName} is not connected`);
    }

    try {
      const response = await server.client.request(
        {
          method: 'tools/call',
          params: {
            name: toolName,
            arguments: args,
          },
        },
        { timeout: 30000 }
      );

      return response.result;
    } catch (error) {
      this.logger.error(`Error executing tool ${toolName} on ${serverName}:`, error);
      throw error;
    }
  }

  /**
   * Get list of all configured servers
   */
  async listServers(): Promise<any[]> {
    return Array.from(this.servers.values()).map((server) => ({
      name: server.name,
      status: server.status,
      capabilities: server.capabilities,
      lastError: server.lastError,
    }));
  }

  /**
   * Get server status map
   */
  getServerStatus(): Record<string, string> {
    const status: Record<string, string> = {};
    this.servers.forEach((server, name) => {
      status[name] = server.status;
    });
    return status;
  }

  /**
   * Get active server names
   */
  getActiveServers(): string[] {
    return Array.from(this.servers.entries())
      .filter(([_, server]) => server.status === 'connected')
      .map(([name]) => name);
  }

  /**
   * Subscribe to server events
   */
  subscribe(serverName: string, callback: (event: any) => void): void {
    if (!this.subscribers.has(serverName)) {
      this.subscribers.set(serverName, new Set());
    }
    this.subscribers.get(serverName)!.add(callback);
  }

  /**
   * Unsubscribe from server events
   */
  unsubscribe(serverName: string, callback: (event: any) => void): void {
    const callbacks = this.subscribers.get(serverName);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }

  /**
   * Notify subscribers of server events
   */
  private notifySubscribers(serverName: string, event: any): void {
    const callbacks = this.subscribers.get(serverName);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(event);
        } catch (error) {
          this.logger.error('Error in subscriber callback:', error);
        }
      });
    }
  }

  /**
   * Disconnect from all MCP servers
   */
  async disconnect(): Promise<void> {
    this.logger.info('Disconnecting from MCP servers...');

    for (const [name, server] of this.servers.entries()) {
      try {
        if (server.client) {
          await server.client.close();
        }
        if (server.process) {
          server.process.kill();
        }
        this.logger.info(`Disconnected from ${name}`);
      } catch (error) {
        this.logger.error(`Error disconnecting from ${name}:`, error);
      }
    }

    this.servers.clear();
    this.subscribers.clear();
  }

  /**
   * Reconnect to a server
   */
  async reconnectServer(serverName: string): Promise<void> {
    const config = this.config.find((c) => c.name === serverName);
    if (!config) {
      throw new Error(`Server ${serverName} not found in configuration`);
    }

    // Disconnect existing connection
    const existing = this.servers.get(serverName);
    if (existing) {
      try {
        await existing.client.close();
        existing.process.kill();
      } catch (error) {
        this.logger.warn(`Error closing existing connection to ${serverName}:`, error);
      }
      this.servers.delete(serverName);
    }

    // Reconnect
    await this.connectServer(config);
  }
}
