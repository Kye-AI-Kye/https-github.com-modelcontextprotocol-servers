import WebSocket from 'ws';
import { EventEmitter } from 'events';

export interface MCPRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: any;
}

export interface MCPResponse {
  jsonrpc: '2.0';
  id: number | string;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface MCPNotification {
  jsonrpc: '2.0';
  method: string;
  params?: any;
}

export interface MCPTestClientOptions {
  url?: string;
  timeout?: number;
  retries?: number;
  headers?: Record<string, string>;
}

/**
 * MCP Test Client for testing MCP servers
 */
export class MCPTestClient extends EventEmitter {
  private ws?: WebSocket;
  private requestId = 0;
  private pendingRequests = new Map<number | string, {
    resolve: (value: any) => void;
    reject: (error: Error) => void;
    timeout: NodeJS.Timeout;
  }>();
  private options: Required<MCPTestClientOptions>;
  private connected = false;

  constructor(options: MCPTestClientOptions = {}) {
    super();
    this.options = {
      url: options.url || 'ws://localhost:8080',
      timeout: options.timeout || 30000,
      retries: options.retries || 3,
      headers: options.headers || {},
    };
  }

  /**
   * Connect to the MCP server
   */
  async connect(url?: string): Promise<void> {
    const targetUrl = url || this.options.url;

    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(targetUrl, {
        headers: this.options.headers,
      });

      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'));
        this.ws?.close();
      }, this.options.timeout);

      this.ws.on('open', () => {
        clearTimeout(timeout);
        this.connected = true;
        this.emit('connected');
        resolve();
      });

      this.ws.on('message', (data: WebSocket.Data) => {
        this.handleMessage(data.toString());
      });

      this.ws.on('error', (error) => {
        this.emit('error', error);
        reject(error);
      });

      this.ws.on('close', () => {
        this.connected = false;
        this.emit('disconnected');
      });
    });
  }

  /**
   * Disconnect from the MCP server
   */
  async disconnect(): Promise<void> {
    if (this.ws) {
      return new Promise((resolve) => {
        this.ws!.once('close', () => resolve());
        this.ws!.close();
      });
    }
  }

  /**
   * Send a request to the MCP server
   */
  async request(method: string, params?: any): Promise<any> {
    if (!this.connected) {
      throw new Error('Client not connected');
    }

    const id = ++this.requestId;
    const request: MCPRequest = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Request timeout for method: ${method}`));
      }, this.options.timeout);

      this.pendingRequests.set(id, { resolve, reject, timeout });
      this.ws!.send(JSON.stringify(request));
    });
  }

  /**
   * Send a notification to the MCP server
   */
  async notify(method: string, params?: any): Promise<void> {
    if (!this.connected) {
      throw new Error('Client not connected');
    }

    const notification: MCPNotification = {
      jsonrpc: '2.0',
      method,
      params,
    };

    this.ws!.send(JSON.stringify(notification));
  }

  /**
   * Handle incoming messages from the server
   */
  private handleMessage(data: string): void {
    try {
      const message = JSON.parse(data);

      // Handle response
      if (message.id !== undefined) {
        const pending = this.pendingRequests.get(message.id);
        if (pending) {
          clearTimeout(pending.timeout);
          this.pendingRequests.delete(message.id);

          if (message.error) {
            pending.reject(new MCPError(
              message.error.message,
              message.error.code,
              message.error.data
            ));
          } else {
            pending.resolve(message.result);
          }
        }
      }
      // Handle notification
      else if (message.method) {
        this.emit('notification', message);
        this.emit(`notification:${message.method}`, message.params);
      }
    } catch (error) {
      this.emit('error', new Error(`Failed to parse message: ${error}`));
    }
  }

  /**
   * Wait for a specific notification
   */
  async waitForNotification(
    method: string,
    timeout: number = this.options.timeout
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.off(`notification:${method}`, handler);
        reject(new Error(`Timeout waiting for notification: ${method}`));
      }, timeout);

      const handler = (params: any) => {
        clearTimeout(timer);
        resolve(params);
      };

      this.once(`notification:${method}`, handler);
    });
  }

  /**
   * Check if client is connected
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Get the current request ID
   */
  getCurrentRequestId(): number {
    return this.requestId;
  }

  /**
   * Get pending requests count
   */
  getPendingRequestsCount(): number {
    return this.pendingRequests.size;
  }

  /**
   * Helper: Call a tool
   */
  async callTool(name: string, arguments_: any): Promise<any> {
    return this.request('tools/call', { name, arguments: arguments_ });
  }

  /**
   * Helper: List available tools
   */
  async listTools(): Promise<any> {
    return this.request('tools/list');
  }

  /**
   * Helper: Read a resource
   */
  async readResource(uri: string): Promise<any> {
    return this.request('resources/read', { uri });
  }

  /**
   * Helper: List available resources
   */
  async listResources(): Promise<any> {
    return this.request('resources/list');
  }

  /**
   * Helper: Get prompts
   */
  async listPrompts(): Promise<any> {
    return this.request('prompts/list');
  }

  /**
   * Helper: Get a specific prompt
   */
  async getPrompt(name: string, arguments_?: any): Promise<any> {
    return this.request('prompts/get', { name, arguments: arguments_ });
  }

  /**
   * Helper: Initialize the connection
   */
  async initialize(clientInfo: any): Promise<any> {
    return this.request('initialize', clientInfo);
  }

  /**
   * Helper: Send initialized notification
   */
  async initialized(): Promise<void> {
    return this.notify('notifications/initialized');
  }
}

/**
 * Custom MCP Error class
 */
export class MCPError extends Error {
  constructor(
    message: string,
    public code: number,
    public data?: any
  ) {
    super(message);
    this.name = 'MCPError';
    Error.captureStackTrace(this, MCPError);
  }
}

/**
 * MCP Error codes
 */
export enum MCPErrorCode {
  ParseError = -32700,
  InvalidRequest = -32600,
  MethodNotFound = -32601,
  InvalidParams = -32602,
  InternalError = -32603,
  ServerError = -32000,
}
