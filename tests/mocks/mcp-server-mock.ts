/**
 * Mock MCP server for testing
 */

import WebSocket from 'ws';
import { EventEmitter } from 'events';

export interface MockServerOptions {
  port?: number;
  responses?: Record<string, any>;
  delays?: Record<string, number>;
}

export class MockMCPServer extends EventEmitter {
  private server?: WebSocket.Server;
  private port: number;
  private responses: Record<string, any>;
  private delays: Record<string, number>;
  private clients: Set<WebSocket> = new Set();

  constructor(options: MockServerOptions = {}) {
    super();
    this.port = options.port || 8080;
    this.responses = options.responses || {};
    this.delays = options.delays || {};
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.server = new WebSocket.Server({ port: this.port });

        this.server.on('listening', () => {
          this.emit('listening');
          resolve();
        });

        this.server.on('connection', (ws: WebSocket) => {
          this.clients.add(ws);
          this.emit('connection', ws);

          ws.on('message', async (data: WebSocket.Data) => {
            await this.handleMessage(ws, data.toString());
          });

          ws.on('close', () => {
            this.clients.delete(ws);
            this.emit('disconnect', ws);
          });

          ws.on('error', (error) => {
            this.emit('error', error);
          });
        });

        this.server.on('error', (error) => {
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      // Close all client connections
      this.clients.forEach((client) => {
        client.close();
      });
      this.clients.clear();

      // Close server
      if (this.server) {
        this.server.close(() => {
          this.emit('closed');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  private async handleMessage(ws: WebSocket, data: string): Promise<void> {
    try {
      const request = JSON.parse(data);
      this.emit('request', request);

      // Apply delay if configured
      const delay = this.delays[request.method] || 0;
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      // Get configured response or generate default
      let response;
      if (this.responses[request.method]) {
        response = {
          jsonrpc: '2.0',
          id: request.id,
          result: this.responses[request.method],
        };
      } else {
        // Default responses for common methods
        response = this.getDefaultResponse(request);
      }

      ws.send(JSON.stringify(response));
      this.emit('response', response);
    } catch (error) {
      this.emit('error', error);
    }
  }

  private getDefaultResponse(request: any): any {
    const defaultResponses: Record<string, any> = {
      initialize: {
        serverInfo: {
          name: 'Mock MCP Server',
          version: '1.0.0',
        },
        capabilities: {
          tools: true,
          resources: true,
          prompts: true,
        },
      },
      'tools/list': {
        tools: [
          {
            name: 'test-tool',
            description: 'A test tool',
            inputSchema: {
              type: 'object',
              properties: {
                input: { type: 'string' },
              },
            },
          },
        ],
      },
      'resources/list': {
        resources: [
          {
            uri: 'test://resource',
            name: 'Test Resource',
            mimeType: 'text/plain',
          },
        ],
      },
      'prompts/list': {
        prompts: [
          {
            name: 'test-prompt',
            description: 'A test prompt',
          },
        ],
      },
    };

    if (defaultResponses[request.method]) {
      return {
        jsonrpc: '2.0',
        id: request.id,
        result: defaultResponses[request.method],
      };
    }

    // Return success for unknown methods
    return {
      jsonrpc: '2.0',
      id: request.id,
      result: { success: true },
    };
  }

  setResponse(method: string, response: any): void {
    this.responses[method] = response;
  }

  setDelay(method: string, delay: number): void {
    this.delays[method] = delay;
  }

  broadcast(notification: any): void {
    const message = JSON.stringify(notification);
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  getClientCount(): number {
    return this.clients.size;
  }
}
