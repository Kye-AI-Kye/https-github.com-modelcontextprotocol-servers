#!/usr/bin/env node

/**
 * MCP Bridge - Main Entry Point
 *
 * This service acts as a bridge between GitHub Copilot and MCP servers,
 * enabling Copilot to leverage external context from various sources.
 */

import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer, Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import winston from 'winston';
import NodeCache from 'node-cache';
import path from 'path';
import fs from 'fs';

import { CopilotAdapter } from './copilot-adapter';
import { MCPClient } from './mcp-client';

// Load environment variables
dotenv.config();

// Configuration interface
interface BridgeConfig {
  port: number;
  host: string;
  logLevel: string;
  cacheEnabled: boolean;
  cacheTTL: number;
  maxConcurrentRequests: number;
  timeout: number;
  corsOrigins: string[];
  authentication: {
    enabled: boolean;
    method: 'oauth' | 'apikey' | 'mtls';
  };
}

// Default configuration
const defaultConfig: BridgeConfig = {
  port: parseInt(process.env.BRIDGE_PORT || '3000', 10),
  host: process.env.BRIDGE_HOST || 'localhost',
  logLevel: process.env.LOG_LEVEL || 'info',
  cacheEnabled: process.env.CACHE_ENABLED !== 'false',
  cacheTTL: parseInt(process.env.CACHE_TTL || '300', 10),
  maxConcurrentRequests: parseInt(process.env.MAX_CONCURRENT_REQUESTS || '5', 10),
  timeout: parseInt(process.env.TIMEOUT || '30000', 10),
  corsOrigins: (process.env.CORS_ORIGINS || '*').split(','),
  authentication: {
    enabled: process.env.AUTH_ENABLED === 'true',
    method: (process.env.AUTH_METHOD as 'oauth' | 'apikey' | 'mtls') || 'apikey',
  },
};

// Logger setup
const logger = winston.createLogger({
  level: defaultConfig.logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new winston.transports.File({
      filename: path.join(process.cwd(), '.mcp-bridge', 'logs', 'error.log'),
      level: 'error',
    }),
    new winston.transports.File({
      filename: path.join(process.cwd(), '.mcp-bridge', 'logs', 'combined.log'),
    }),
  ],
});

/**
 * Main Bridge Service Class
 */
class MCPBridgeService {
  private app: Express;
  private httpServer: HttpServer;
  private wsServer: WebSocketServer;
  private cache: NodeCache;
  private copilotAdapter: CopilotAdapter;
  private mcpClient: MCPClient;
  private config: BridgeConfig;
  private startTime: Date;

  constructor(config: BridgeConfig) {
    this.config = config;
    this.app = express();
    this.httpServer = createServer(this.app);
    this.wsServer = new WebSocketServer({ server: this.httpServer });
    this.cache = new NodeCache({
      stdTTL: config.cacheTTL,
      checkperiod: 60,
      useClones: false,
    });
    this.copilotAdapter = new CopilotAdapter(logger);
    this.mcpClient = new MCPClient(logger, this.cache);
    this.startTime = new Date();

    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
    this.ensureDirectories();
  }

  /**
   * Ensure required directories exist
   */
  private ensureDirectories(): void {
    const dirs = [
      path.join(process.cwd(), '.mcp-bridge'),
      path.join(process.cwd(), '.mcp-bridge', 'logs'),
      path.join(process.cwd(), '.mcp-bridge', 'cache'),
      path.join(process.cwd(), '.mcp-bridge', 'temp'),
    ];

    dirs.forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        logger.info(`Created directory: ${dir}`);
      }
    });
  }

  /**
   * Setup Express middleware
   */
  private setupMiddleware(): void {
    // CORS
    this.app.use(
      cors({
        origin: this.config.corsOrigins,
        credentials: true,
      })
    );

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));

    // Request logging
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        logger.info({
          method: req.method,
          path: req.path,
          status: res.statusCode,
          duration: `${duration}ms`,
        });
      });
      next();
    });

    // Error handling
    this.app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
      logger.error('Express error:', err);
      res.status(500).json({
        error: 'Internal Server Error',
        message: err.message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
      });
    });
  }

  /**
   * Setup API routes
   */
  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req: Request, res: Response) => {
      const uptime = Date.now() - this.startTime.getTime();
      res.json({
        status: 'healthy',
        uptime,
        timestamp: new Date().toISOString(),
        version: require('../package.json').version,
        servers: this.mcpClient.getServerStatus(),
      });
    });

    // List MCP servers
    this.app.get('/servers', async (req: Request, res: Response) => {
      try {
        const servers = await this.mcpClient.listServers();
        res.json({ servers });
      } catch (error) {
        logger.error('Error listing servers:', error);
        res.status(500).json({ error: 'Failed to list servers' });
      }
    });

    // Query MCP servers
    this.app.post('/query', async (req: Request, res: Response) => {
      try {
        const { query, servers, options } = req.body;

        if (!query) {
          return res.status(400).json({ error: 'Query is required' });
        }

        const cacheKey = `query:${JSON.stringify({ query, servers })}`;

        // Check cache
        if (this.config.cacheEnabled) {
          const cached = this.cache.get(cacheKey);
          if (cached) {
            logger.info('Cache hit for query:', query);
            return res.json({ ...cached, cached: true });
          }
        }

        const startTime = Date.now();
        const results = await this.mcpClient.query(query, servers, options);
        const executionTime = Date.now() - startTime;

        const response = {
          results,
          executionTime,
          serversQueried: servers || this.mcpClient.getActiveServers(),
          timestamp: new Date().toISOString(),
        };

        // Cache the response
        if (this.config.cacheEnabled) {
          this.cache.set(cacheKey, response);
        }

        res.json(response);
      } catch (error) {
        logger.error('Error executing query:', error);
        res.status(500).json({
          error: 'Query execution failed',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Get resources from MCP server
    this.app.get('/resources/:server', async (req: Request, res: Response) => {
      try {
        const { server } = req.params;
        const resources = await this.mcpClient.getResources(server);
        res.json({ server, resources });
      } catch (error) {
        logger.error('Error getting resources:', error);
        res.status(500).json({ error: 'Failed to get resources' });
      }
    });

    // List tools from MCP server
    this.app.get('/tools/:server', async (req: Request, res: Response) => {
      try {
        const { server } = req.params;
        const tools = await this.mcpClient.getTools(server);
        res.json({ server, tools });
      } catch (error) {
        logger.error('Error getting tools:', error);
        res.status(500).json({ error: 'Failed to get tools' });
      }
    });

    // Execute tool
    this.app.post('/tools/:server/:tool', async (req: Request, res: Response) => {
      try {
        const { server, tool } = req.params;
        const { arguments: args } = req.body;
        const result = await this.mcpClient.executeTool(server, tool, args);
        res.json({ server, tool, result });
      } catch (error) {
        logger.error('Error executing tool:', error);
        res.status(500).json({ error: 'Tool execution failed' });
      }
    });

    // Copilot integration endpoint
    this.app.post('/copilot/completions', async (req: Request, res: Response) => {
      try {
        const completion = await this.copilotAdapter.handleCompletion(
          req.body,
          this.mcpClient
        );
        res.json(completion);
      } catch (error) {
        logger.error('Error handling Copilot completion:', error);
        res.status(500).json({ error: 'Completion failed' });
      }
    });

    // Cache management
    this.app.post('/cache/clear', (req: Request, res: Response) => {
      this.cache.flushAll();
      logger.info('Cache cleared');
      res.json({ message: 'Cache cleared successfully' });
    });

    this.app.get('/cache/stats', (req: Request, res: Response) => {
      const stats = this.cache.getStats();
      res.json(stats);
    });

    // Configuration
    this.app.get('/config', (req: Request, res: Response) => {
      // Don't expose sensitive data
      const safeConfig = { ...this.config };
      res.json(safeConfig);
    });
  }

  /**
   * Setup WebSocket server for real-time updates
   */
  private setupWebSocket(): void {
    this.wsServer.on('connection', (ws: WebSocket) => {
      logger.info('WebSocket client connected');

      ws.on('message', async (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          logger.debug('WebSocket message received:', data);

          switch (data.type) {
            case 'query':
              const results = await this.mcpClient.query(data.query, data.servers);
              ws.send(JSON.stringify({ type: 'results', data: results }));
              break;

            case 'subscribe':
              // Subscribe to server events
              this.mcpClient.subscribe(data.server, (event) => {
                ws.send(JSON.stringify({ type: 'event', data: event }));
              });
              break;

            default:
              ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
          }
        } catch (error) {
          logger.error('WebSocket error:', error);
          ws.send(JSON.stringify({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unknown error'
          }));
        }
      });

      ws.on('close', () => {
        logger.info('WebSocket client disconnected');
      });

      ws.on('error', (error) => {
        logger.error('WebSocket error:', error);
      });
    });
  }

  /**
   * Start the bridge service
   */
  async start(): Promise<void> {
    try {
      // Initialize MCP client
      await this.mcpClient.initialize();

      // Start HTTP server
      this.httpServer.listen(this.config.port, this.config.host, () => {
        logger.info(`MCP Bridge started on http://${this.config.host}:${this.config.port}`);
        logger.info(`WebSocket server ready on ws://${this.config.host}:${this.config.port}`);
        logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
      });

      // Graceful shutdown
      process.on('SIGTERM', () => this.shutdown());
      process.on('SIGINT', () => this.shutdown());
    } catch (error) {
      logger.error('Failed to start bridge:', error);
      process.exit(1);
    }
  }

  /**
   * Shutdown the bridge service
   */
  async shutdown(): Promise<void> {
    logger.info('Shutting down MCP Bridge...');

    // Close WebSocket connections
    this.wsServer.clients.forEach((client) => {
      client.close();
    });

    // Close HTTP server
    this.httpServer.close(() => {
      logger.info('HTTP server closed');
    });

    // Disconnect MCP clients
    await this.mcpClient.disconnect();

    // Clear cache
    this.cache.close();

    logger.info('MCP Bridge shutdown complete');
    process.exit(0);
  }
}

// Start the service if run directly
if (require.main === module) {
  const bridge = new MCPBridgeService(defaultConfig);
  bridge.start().catch((error) => {
    logger.error('Fatal error:', error);
    process.exit(1);
  });
}

export { MCPBridgeService, BridgeConfig };
