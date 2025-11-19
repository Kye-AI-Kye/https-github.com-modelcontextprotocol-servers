/**
 * AI Chatbot with MCP Integration
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import Anthropic from '@anthropic-ai/sdk';
import * as readline from 'readline';

class MCPChatbot {
  private anthropic: Anthropic;
  private mcpClients: Map<string, Client> = new Map();
  private conversationHistory: Array<any> = [];

  constructor(apiKey: string) {
    this.anthropic = new Anthropic({ apiKey });
  }

  async initialize() {
    console.log('Initializing MCP servers...');

    // Initialize filesystem server
    await this.initMCPServer('filesystem', 'npx', [
      '-y',
      '@modelcontextprotocol/server-filesystem',
      process.cwd(),
    ]);

    // Initialize git server
    await this.initMCPServer('git', 'npx', [
      '-y',
      '@modelcontextprotocol/server-git',
    ]);

    // Initialize GitHub server if token available
    if (process.env.GITHUB_TOKEN) {
      await this.initMCPServer(
        'github',
        'npx',
        ['-y', '@modelcontextprotocol/server-github'],
        { GITHUB_TOKEN: process.env.GITHUB_TOKEN }
      );
    }

    console.log('✓ MCP servers ready\n');
  }

  private async initMCPServer(
    name: string,
    command: string,
    args: string[],
    env?: Record<string, string>
  ) {
    const transport = new StdioClientTransport({
      command,
      args,
      env: env ? { ...process.env, ...env } : undefined,
    });

    const client = new Client(
      { name: `chatbot-${name}`, version: '1.0.0' },
      { capabilities: {} }
    );

    await client.connect(transport);
    this.mcpClients.set(name, client);
    console.log(`  ✓ ${name} server connected`);
  }

  async chat(userMessage: string): Promise<string> {
    // Add user message to history
    this.conversationHistory.push({
      role: 'user',
      content: userMessage,
    });

    try {
      // Get available tools from MCP servers
      const tools = await this.getAvailableTools();

      // Call Claude with tools
      const response = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        tools: tools,
        messages: this.conversationHistory,
      });

      // Process tool calls
      if (response.stop_reason === 'tool_use') {
        const toolResults = await this.executeTools(response.content);

        // Continue conversation with tool results
        this.conversationHistory.push({
          role: 'assistant',
          content: response.content,
        });

        this.conversationHistory.push({
          role: 'user',
          content: toolResults,
        });

        // Get final response
        const finalResponse = await this.anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4096,
          messages: this.conversationHistory,
        });

        const assistantMessage = finalResponse.content
          .filter((c: any) => c.type === 'text')
          .map((c: any) => c.text)
          .join('');

        this.conversationHistory.push({
          role: 'assistant',
          content: assistantMessage,
        });

        return assistantMessage;
      } else {
        // Direct text response
        const assistantMessage = response.content
          .filter((c: any) => c.type === 'text')
          .map((c: any) => c.text)
          .join('');

        this.conversationHistory.push({
          role: 'assistant',
          content: assistantMessage,
        });

        return assistantMessage;
      }
    } catch (error) {
      console.error('Chat error:', error);
      return 'Sorry, I encountered an error. Please try again.';
    }
  }

  private async getAvailableTools(): Promise<any[]> {
    const tools: any[] = [];

    // Filesystem tools
    if (this.mcpClients.has('filesystem')) {
      tools.push(
        {
          name: 'read_file',
          description: 'Read contents of a file',
          input_schema: {
            type: 'object',
            properties: {
              path: { type: 'string', description: 'File path' },
            },
            required: ['path'],
          },
        },
        {
          name: 'list_directory',
          description: 'List files in a directory',
          input_schema: {
            type: 'object',
            properties: {
              path: { type: 'string', description: 'Directory path' },
            },
            required: ['path'],
          },
        }
      );
    }

    // Git tools
    if (this.mcpClients.has('git')) {
      tools.push(
        {
          name: 'git_log',
          description: 'Show git commit history',
          input_schema: {
            type: 'object',
            properties: {
              repo_path: { type: 'string', description: 'Repository path' },
              limit: { type: 'number', description: 'Number of commits' },
            },
            required: ['repo_path'],
          },
        },
        {
          name: 'git_status',
          description: 'Show git status',
          input_schema: {
            type: 'object',
            properties: {
              repo_path: { type: 'string', description: 'Repository path' },
            },
            required: ['repo_path'],
          },
        }
      );
    }

    // GitHub tools
    if (this.mcpClients.has('github')) {
      tools.push({
        name: 'create_issue',
        description: 'Create a GitHub issue',
        input_schema: {
          type: 'object',
          properties: {
            owner: { type: 'string' },
            repo: { type: 'string' },
            title: { type: 'string' },
            body: { type: 'string' },
          },
          required: ['owner', 'repo', 'title', 'body'],
        },
      });
    }

    return tools;
  }

  private async executeTools(content: any[]): Promise<any[]> {
    const results: any[] = [];

    for (const block of content) {
      if (block.type === 'tool_use') {
        const { name, input, id } = block;

        try {
          // Determine which MCP server to use
          let serverName = 'filesystem';
          if (name.startsWith('git_')) serverName = 'git';
          if (name.startsWith('github_') || name === 'create_issue')
            serverName = 'github';

          const client = this.mcpClients.get(serverName);
          if (!client) {
            throw new Error(`MCP server ${serverName} not available`);
          }

          const result = await client.callTool({
            name,
            arguments: input,
          });

          results.push({
            type: 'tool_result',
            tool_use_id: id,
            content: result.content[0].text,
          });
        } catch (error: any) {
          results.push({
            type: 'tool_result',
            tool_use_id: id,
            content: `Error: ${error.message}`,
            is_error: true,
          });
        }
      }
    }

    return results;
  }

  async start() {
    await this.initialize();

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log('🤖 MCP Chatbot ready! Type your questions or "exit" to quit.\n');

    const prompt = () => {
      rl.question('You: ', async (input) => {
        const message = input.trim();

        if (message.toLowerCase() === 'exit') {
          console.log('Goodbye!');
          await this.cleanup();
          rl.close();
          process.exit(0);
        }

        if (message) {
          const response = await this.chat(message);
          console.log(`\nBot: ${response}\n`);
        }

        prompt();
      });
    };

    prompt();
  }

  async cleanup() {
    for (const [name, client] of this.mcpClients) {
      await client.close();
      console.log(`✓ Closed ${name} connection`);
    }
  }
}

// Main
async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.error('Error: ANTHROPIC_API_KEY not set');
    process.exit(1);
  }

  const bot = new MCPChatbot(apiKey);
  await bot.start();
}

if (require.main === module) {
  main();
}

export { MCPChatbot };
