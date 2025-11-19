/**
 * Copilot Adapter
 *
 * Handles interaction with GitHub Copilot, transforming requests and responses
 * between Copilot's format and the MCP protocol.
 */

import { Logger } from 'winston';
import { MCPClient } from './mcp-client';

/**
 * Copilot completion request structure
 */
interface CopilotCompletionRequest {
  prompt: string;
  suffix?: string;
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  n?: number;
  stream?: boolean;
  stop?: string[];
  presence_penalty?: number;
  frequency_penalty?: number;
  context?: {
    files?: Array<{ path: string; content: string }>;
    cursor?: { line: number; character: number };
    language?: string;
    recentEdits?: string[];
  };
}

/**
 * Copilot completion response structure
 */
interface CopilotCompletionResponse {
  id: string;
  choices: Array<{
    text: string;
    index: number;
    finish_reason: string;
    logprobs?: any;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  model: string;
  created: number;
  mcpContext?: {
    serversUsed: string[];
    resourcesAccessed: string[];
    toolsInvoked: string[];
  };
}

/**
 * Context enhancement result
 */
interface EnhancedContext {
  originalPrompt: string;
  enhancedPrompt: string;
  mcpResources: any[];
  relevantFiles: string[];
  databaseSchemas: any[];
  apiSpecs: any[];
  metadata: {
    serversQueried: string[];
    enhancementTime: number;
  };
}

/**
 * Adapter class for GitHub Copilot integration
 */
export class CopilotAdapter {
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  /**
   * Handle a Copilot completion request
   */
  async handleCompletion(
    request: CopilotCompletionRequest,
    mcpClient: MCPClient
  ): Promise<CopilotCompletionResponse> {
    const startTime = Date.now();
    this.logger.info('Processing Copilot completion request');

    try {
      // Enhance the prompt with MCP context
      const enhancedContext = await this.enhanceContext(request, mcpClient);

      // Build the enhanced completion
      const response = await this.buildCompletionResponse(request, enhancedContext);

      const duration = Date.now() - startTime;
      this.logger.info(`Completion processed in ${duration}ms`);

      return response;
    } catch (error) {
      this.logger.error('Error handling Copilot completion:', error);
      throw error;
    }
  }

  /**
   * Enhance context using MCP servers
   */
  private async enhanceContext(
    request: CopilotCompletionRequest,
    mcpClient: MCPClient
  ): Promise<EnhancedContext> {
    const startTime = Date.now();
    const enhancedContext: EnhancedContext = {
      originalPrompt: request.prompt,
      enhancedPrompt: request.prompt,
      mcpResources: [],
      relevantFiles: [],
      databaseSchemas: [],
      apiSpecs: [],
      metadata: {
        serversQueried: [],
        enhancementTime: 0,
      },
    };

    try {
      // Extract intent from the prompt
      const intent = this.analyzeIntent(request.prompt, request.context);

      // Query filesystem server for relevant files
      if (intent.needsFileContext) {
        const fileContext = await this.getFileContext(mcpClient, intent);
        enhancedContext.relevantFiles = fileContext;
        enhancedContext.metadata.serversQueried.push('filesystem');
      }

      // Query database server for schemas
      if (intent.needsDatabaseContext) {
        const dbContext = await this.getDatabaseContext(mcpClient, intent);
        enhancedContext.databaseSchemas = dbContext;
        enhancedContext.metadata.serversQueried.push('database');
      }

      // Query API server for specs
      if (intent.needsApiContext) {
        const apiContext = await this.getApiContext(mcpClient, intent);
        enhancedContext.apiSpecs = apiContext;
        enhancedContext.metadata.serversQueried.push('api');
      }

      // Build enhanced prompt
      enhancedContext.enhancedPrompt = this.buildEnhancedPrompt(
        request.prompt,
        enhancedContext
      );

      enhancedContext.metadata.enhancementTime = Date.now() - startTime;
      return enhancedContext;
    } catch (error) {
      this.logger.error('Error enhancing context:', error);
      return enhancedContext; // Return original prompt if enhancement fails
    }
  }

  /**
   * Analyze the intent of the prompt
   */
  private analyzeIntent(
    prompt: string,
    context?: CopilotCompletionRequest['context']
  ): {
    needsFileContext: boolean;
    needsDatabaseContext: boolean;
    needsApiContext: boolean;
    keywords: string[];
    language?: string;
  } {
    const lowerPrompt = prompt.toLowerCase();

    return {
      needsFileContext:
        /\b(file|import|require|class|function|interface)\b/.test(lowerPrompt) ||
        context?.files !== undefined,
      needsDatabaseContext:
        /\b(database|table|query|select|insert|update|schema|model)\b/.test(lowerPrompt),
      needsApiContext:
        /\b(api|endpoint|request|response|fetch|http|rest|graphql)\b/.test(lowerPrompt),
      keywords: this.extractKeywords(prompt),
      language: context?.language,
    };
  }

  /**
   * Extract keywords from prompt
   */
  private extractKeywords(prompt: string): string[] {
    // Simple keyword extraction - can be enhanced with NLP
    const words = prompt
      .toLowerCase()
      .split(/\s+/)
      .filter((word) => word.length > 3);

    // Remove common words
    const commonWords = new Set([
      'that',
      'this',
      'with',
      'from',
      'have',
      'they',
      'what',
      'when',
      'where',
      'which',
      'will',
      'would',
      'could',
      'should',
    ]);

    return words.filter((word) => !commonWords.has(word));
  }

  /**
   * Get file context from filesystem MCP server
   */
  private async getFileContext(mcpClient: MCPClient, intent: any): Promise<string[]> {
    try {
      const query = intent.keywords.join(' ');
      const results = await mcpClient.query(query, ['filesystem'], {
        limit: 5,
        type: 'files',
      });
      return results.map((r: any) => r.path || r.uri);
    } catch (error) {
      this.logger.error('Error getting file context:', error);
      return [];
    }
  }

  /**
   * Get database context from database MCP server
   */
  private async getDatabaseContext(mcpClient: MCPClient, intent: any): Promise<any[]> {
    try {
      // Get table schemas that match the intent
      const schemas = await mcpClient.getResources('database');
      return schemas.filter((schema: any) => {
        const schemaStr = JSON.stringify(schema).toLowerCase();
        return intent.keywords.some((kw: string) => schemaStr.includes(kw));
      });
    } catch (error) {
      this.logger.error('Error getting database context:', error);
      return [];
    }
  }

  /**
   * Get API context from API MCP server
   */
  private async getApiContext(mcpClient: MCPClient, intent: any): Promise<any[]> {
    try {
      const specs = await mcpClient.getResources('api');
      return specs.filter((spec: any) => {
        const specStr = JSON.stringify(spec).toLowerCase();
        return intent.keywords.some((kw: string) => specStr.includes(kw));
      });
    } catch (error) {
      this.logger.error('Error getting API context:', error);
      return [];
    }
  }

  /**
   * Build enhanced prompt with MCP context
   */
  private buildEnhancedPrompt(originalPrompt: string, context: EnhancedContext): string {
    const parts: string[] = [originalPrompt];

    // Add file context
    if (context.relevantFiles.length > 0) {
      parts.push('\n\n// Relevant files:');
      context.relevantFiles.forEach((file) => {
        parts.push(`// - ${file}`);
      });
    }

    // Add database schema context
    if (context.databaseSchemas.length > 0) {
      parts.push('\n\n// Database schemas:');
      context.databaseSchemas.forEach((schema) => {
        parts.push(`// ${JSON.stringify(schema, null, 2)}`);
      });
    }

    // Add API context
    if (context.apiSpecs.length > 0) {
      parts.push('\n\n// API specifications:');
      context.apiSpecs.forEach((spec) => {
        parts.push(`// ${JSON.stringify(spec, null, 2)}`);
      });
    }

    return parts.join('\n');
  }

  /**
   * Build completion response
   */
  private async buildCompletionResponse(
    request: CopilotCompletionRequest,
    context: EnhancedContext
  ): Promise<CopilotCompletionResponse> {
    // In a real implementation, this would call the actual LLM API
    // For now, we return a mock response that includes the enhanced context

    const completion = {
      id: this.generateId(),
      choices: [
        {
          text: this.generateCompletion(request, context),
          index: 0,
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: this.estimateTokens(context.enhancedPrompt),
        completion_tokens: 100,
        total_tokens: this.estimateTokens(context.enhancedPrompt) + 100,
      },
      model: 'gpt-4-with-mcp',
      created: Math.floor(Date.now() / 1000),
      mcpContext: {
        serversUsed: context.metadata.serversQueried,
        resourcesAccessed: context.relevantFiles,
        toolsInvoked: [],
      },
    };

    return completion;
  }

  /**
   * Generate a completion (mock implementation)
   */
  private generateCompletion(
    request: CopilotCompletionRequest,
    context: EnhancedContext
  ): string {
    // This is a mock - in production, this would call the actual LLM
    const hasContext = context.metadata.serversQueried.length > 0;

    if (hasContext) {
      return `// Enhanced completion with MCP context from: ${context.metadata.serversQueried.join(', ')}\n`;
    }

    return '// Standard completion\n';
  }

  /**
   * Generate a unique ID
   */
  private generateId(): string {
    return `cmpl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Estimate token count (rough approximation)
   */
  private estimateTokens(text: string): number {
    // Rough estimate: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  /**
   * Parse Copilot chat message to extract MCP commands
   */
  parseChatMessage(message: string): {
    originalMessage: string;
    mcpCommands: Array<{ server: string; action: string; params: any }>;
  } {
    const mcpCommandPattern = /@mcp\s+(\w+)\s+(\w+)(?:\s+(.+))?/g;
    const commands: Array<{ server: string; action: string; params: any }> = [];

    let match;
    while ((match = mcpCommandPattern.exec(message)) !== null) {
      commands.push({
        server: match[1],
        action: match[2],
        params: match[3] ? this.parseParams(match[3]) : {},
      });
    }

    return {
      originalMessage: message,
      mcpCommands: commands,
    };
  }

  /**
   * Parse command parameters
   */
  private parseParams(paramString: string): any {
    const params: any = {};
    const paramPattern = /(\w+)="([^"]+)"/g;

    let match;
    while ((match = paramPattern.exec(paramString)) !== null) {
      params[match[1]] = match[2];
    }

    return params;
  }

  /**
   * Format MCP resources for Copilot context
   */
  formatResourcesForCopilot(resources: any[]): string {
    const formatted: string[] = [];

    resources.forEach((resource) => {
      formatted.push(`Resource: ${resource.name || resource.uri}`);
      if (resource.description) {
        formatted.push(`  Description: ${resource.description}`);
      }
      if (resource.mimeType) {
        formatted.push(`  Type: ${resource.mimeType}`);
      }
      if (resource.content) {
        formatted.push(`  Content: ${JSON.stringify(resource.content, null, 2)}`);
      }
      formatted.push('');
    });

    return formatted.join('\n');
  }

  /**
   * Format MCP tools for Copilot context
   */
  formatToolsForCopilot(tools: any[]): string {
    const formatted: string[] = [];

    tools.forEach((tool) => {
      formatted.push(`Tool: ${tool.name}`);
      if (tool.description) {
        formatted.push(`  Description: ${tool.description}`);
      }
      if (tool.inputSchema) {
        formatted.push(`  Input: ${JSON.stringify(tool.inputSchema, null, 2)}`);
      }
      formatted.push('');
    });

    return formatted.join('\n');
  }
}
