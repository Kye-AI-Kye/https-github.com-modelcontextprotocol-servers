#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// Type definitions
interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  model?: string;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  context: Map<string, any>;
  createdAt: string;
  updatedAt: string;
  model: string;
  metadata: Record<string, any>;
}

interface AIResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason?: string;
  timestamp: string;
}

interface ContextItem {
  key: string;
  value: any;
  type: "file" | "data" | "instruction" | "reference";
  priority: number;
  timestamp: string;
}

// In-memory storage
const conversations = new Map<string, Conversation>();
const globalContext = new Map<string, ContextItem>();

// AI Model Clients
class ClaudeClient {
  private client: Anthropic;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY not configured");
    }
    this.client = new Anthropic({ apiKey });
  }

  async generate(
    messages: Array<{ role: string; content: string }>,
    model: string = "claude-3-5-sonnet-20241022",
    maxTokens: number = 4096,
    temperature: number = 1.0
  ): Promise<AIResponse> {
    const systemMessages = messages.filter((m) => m.role === "system");
    const userMessages = messages.filter((m) => m.role !== "system");

    const response = await this.client.messages.create({
      model,
      max_tokens: maxTokens,
      temperature,
      system:
        systemMessages.length > 0
          ? systemMessages.map((m) => m.content).join("\n\n")
          : undefined,
      messages: userMessages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    });

    const content =
      response.content[0].type === "text" ? response.content[0].text : "";

    return {
      content,
      model,
      usage: {
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
        totalTokens: response.usage.input_tokens + response.usage.output_tokens,
      },
      finishReason: response.stop_reason || undefined,
      timestamp: new Date().toISOString(),
    };
  }
}

class GPTClient {
  private client: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY not configured");
    }
    this.client = new OpenAI({ apiKey });
  }

  async generate(
    messages: Array<{ role: string; content: string }>,
    model: string = "gpt-4-turbo-preview",
    maxTokens: number = 4096,
    temperature: number = 1.0
  ): Promise<AIResponse> {
    const response = await this.client.chat.completions.create({
      model,
      messages: messages.map((m) => ({
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      })),
      max_tokens: maxTokens,
      temperature,
    });

    const content = response.choices[0]?.message?.content || "";

    return {
      content,
      model,
      usage: {
        promptTokens: response.usage?.prompt_tokens || 0,
        completionTokens: response.usage?.completion_tokens || 0,
        totalTokens: response.usage?.total_tokens || 0,
      },
      finishReason: response.choices[0]?.finish_reason || undefined,
      timestamp: new Date().toISOString(),
    };
  }
}

class GeminiClient {
  private client: GoogleGenerativeAI;

  constructor() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error("GOOGLE_API_KEY not configured");
    }
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async generate(
    messages: Array<{ role: string; content: string }>,
    model: string = "gemini-pro",
    maxTokens: number = 4096,
    temperature: number = 1.0
  ): Promise<AIResponse> {
    const genModel = this.client.getGenerativeModel({ model });

    // Convert messages to Gemini format
    const history = messages.slice(0, -1).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const lastMessage = messages[messages.length - 1];

    const chat = genModel.startChat({
      history,
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature,
      },
    });

    const result = await chat.sendMessage(lastMessage.content);
    const response = await result.response;
    const content = response.text();

    return {
      content,
      model,
      usage: {
        promptTokens: 0, // Gemini doesn't provide token usage in the same way
        completionTokens: 0,
        totalTokens: 0,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

// Context Manager
class ContextManager {
  static addContext(
    key: string,
    value: any,
    type: ContextItem["type"] = "data",
    priority: number = 5
  ): void {
    globalContext.set(key, {
      key,
      value,
      type,
      priority,
      timestamp: new Date().toISOString(),
    });
  }

  static getContext(key: string): ContextItem | undefined {
    return globalContext.get(key);
  }

  static getAllContext(): ContextItem[] {
    return Array.from(globalContext.values()).sort(
      (a, b) => b.priority - a.priority
    );
  }

  static removeContext(key: string): boolean {
    return globalContext.delete(key);
  }

  static clearContext(): void {
    globalContext.clear();
  }

  static formatContextForPrompt(): string {
    const contexts = this.getAllContext();
    if (contexts.length === 0) return "";

    let formatted = "**Context Information:**\n\n";
    contexts.forEach((ctx) => {
      formatted += `**${ctx.key}** (${ctx.type}, priority: ${ctx.priority}):\n`;
      formatted += `${
        typeof ctx.value === "object"
          ? JSON.stringify(ctx.value, null, 2)
          : ctx.value
      }\n\n`;
    });

    return formatted;
  }
}

// Conversation Manager
class ConversationManager {
  static createConversation(
    title: string,
    model: string = "claude-3-5-sonnet-20241022"
  ): Conversation {
    const id = `conv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date().toISOString();

    const conversation: Conversation = {
      id,
      title,
      messages: [],
      context: new Map(),
      createdAt: now,
      updatedAt: now,
      model,
      metadata: {},
    };

    conversations.set(id, conversation);
    return conversation;
  }

  static getConversation(id: string): Conversation | undefined {
    return conversations.get(id);
  }

  static addMessage(
    conversationId: string,
    role: Message["role"],
    content: string,
    model?: string
  ): void {
    const conversation = conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    conversation.messages.push({
      role,
      content,
      timestamp: new Date().toISOString(),
      model,
    });

    conversation.updatedAt = new Date().toISOString();
  }

  static getMessages(conversationId: string): Message[] {
    const conversation = conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }
    return conversation.messages;
  }

  static listConversations(): Conversation[] {
    return Array.from(conversations.values()).sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  static deleteConversation(id: string): boolean {
    return conversations.delete(id);
  }

  static clearHistory(conversationId: string): void {
    const conversation = conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }
    conversation.messages = [];
    conversation.updatedAt = new Date().toISOString();
  }
}

// Model factory
function getModelClient(
  provider: "claude" | "gpt" | "gemini"
): ClaudeClient | GPTClient | GeminiClient {
  switch (provider) {
    case "claude":
      return new ClaudeClient();
    case "gpt":
      return new GPTClient();
    case "gemini":
      return new GeminiClient();
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

// MCP Server setup
const server = new Server(
  {
    name: "ai-assistant",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const tools: Tool[] = [
  {
    name: "chat",
    description: "Send a message to an AI model and get a response",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string", description: "The message to send" },
        provider: {
          type: "string",
          enum: ["claude", "gpt", "gemini"],
          description: "AI model provider",
        },
        model: {
          type: "string",
          description: "Specific model name (optional)",
        },
        temperature: {
          type: "number",
          description: "Temperature for response generation (0-2, default: 1.0)",
        },
        maxTokens: {
          type: "number",
          description: "Maximum tokens in response (default: 4096)",
        },
        useContext: {
          type: "boolean",
          description: "Include global context in the prompt (default: false)",
        },
      },
      required: ["message", "provider"],
    },
  },
  {
    name: "create_conversation",
    description: "Create a new conversation thread",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Conversation title" },
        model: {
          type: "string",
          description: "Default model for this conversation (optional)",
        },
      },
      required: ["title"],
    },
  },
  {
    name: "continue_conversation",
    description: "Continue an existing conversation with a new message",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "Conversation ID",
        },
        message: { type: "string", description: "The message to send" },
        provider: {
          type: "string",
          enum: ["claude", "gpt", "gemini"],
          description: "AI model provider",
        },
        model: {
          type: "string",
          description: "Model name (optional, uses conversation default)",
        },
        temperature: {
          type: "number",
          description: "Temperature (default: 1.0)",
        },
      },
      required: ["conversationId", "message", "provider"],
    },
  },
  {
    name: "get_conversation",
    description: "Get conversation details and message history",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "Conversation ID",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "list_conversations",
    description: "List all conversations",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "delete_conversation",
    description: "Delete a conversation",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "Conversation ID",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "clear_conversation_history",
    description: "Clear all messages from a conversation",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "Conversation ID",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "add_context",
    description: "Add context information that can be included in prompts",
    inputSchema: {
      type: "object",
      properties: {
        key: { type: "string", description: "Context key/identifier" },
        value: { type: "string", description: "Context value/data" },
        type: {
          type: "string",
          enum: ["file", "data", "instruction", "reference"],
          description: "Context type",
        },
        priority: {
          type: "number",
          description: "Priority (1-10, higher is more important, default: 5)",
        },
      },
      required: ["key", "value"],
    },
  },
  {
    name: "get_context",
    description: "Get a specific context item",
    inputSchema: {
      type: "object",
      properties: {
        key: { type: "string", description: "Context key" },
      },
      required: ["key"],
    },
  },
  {
    name: "list_context",
    description: "List all context items",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "remove_context",
    description: "Remove a context item",
    inputSchema: {
      type: "object",
      properties: {
        key: { type: "string", description: "Context key" },
      },
      required: ["key"],
    },
  },
  {
    name: "clear_context",
    description: "Clear all context items",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "compare_models",
    description: "Send the same prompt to multiple AI models and compare responses",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string", description: "The message to send" },
        providers: {
          type: "array",
          items: {
            type: "string",
            enum: ["claude", "gpt", "gemini"],
          },
          description: "List of providers to compare",
        },
        useContext: {
          type: "boolean",
          description: "Include global context (default: false)",
        },
      },
      required: ["message", "providers"],
    },
  },
];

// Request handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "chat": {
        const client = getModelClient(args.provider as any);
        const messages: Array<{ role: string; content: string }> = [];

        if (args.useContext) {
          const contextStr = ContextManager.formatContextForPrompt();
          if (contextStr) {
            messages.push({
              role: "system",
              content: contextStr,
            });
          }
        }

        messages.push({
          role: "user",
          content: args.message as string,
        });

        const response = await client.generate(
          messages,
          args.model as string | undefined,
          (args.maxTokens as number) || 4096,
          (args.temperature as number) || 1.0
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, response }, null, 2),
            },
          ],
        };
      }

      case "create_conversation": {
        const conversation = ConversationManager.createConversation(
          args.title as string,
          args.model as string | undefined
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  conversation: {
                    id: conversation.id,
                    title: conversation.title,
                    model: conversation.model,
                    createdAt: conversation.createdAt,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "continue_conversation": {
        const conversation = ConversationManager.getConversation(
          args.conversationId as string
        );
        if (!conversation) {
          throw new Error("Conversation not found");
        }

        // Add user message
        ConversationManager.addMessage(
          args.conversationId as string,
          "user",
          args.message as string
        );

        // Get AI response
        const client = getModelClient(args.provider as any);
        const messages = conversation.messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const response = await client.generate(
          messages,
          (args.model as string) || conversation.model,
          4096,
          (args.temperature as number) || 1.0
        );

        // Add assistant response
        ConversationManager.addMessage(
          args.conversationId as string,
          "assistant",
          response.content,
          response.model
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, response }, null, 2),
            },
          ],
        };
      }

      case "get_conversation": {
        const conversation = ConversationManager.getConversation(
          args.conversationId as string
        );
        if (!conversation) {
          throw new Error("Conversation not found");
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  conversation: {
                    ...conversation,
                    context: Array.from(conversation.context.entries()),
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_conversations": {
        const convList = ConversationManager.listConversations().map((c) => ({
          id: c.id,
          title: c.title,
          model: c.model,
          messageCount: c.messages.length,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        }));

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, conversations: convList, count: convList.length },
                null,
                2
              ),
            },
          ],
        };
      }

      case "delete_conversation": {
        const deleted = ConversationManager.deleteConversation(
          args.conversationId as string
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: deleted,
                  message: deleted
                    ? "Conversation deleted"
                    : "Conversation not found",
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "clear_conversation_history": {
        ConversationManager.clearHistory(args.conversationId as string);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, message: "Conversation history cleared" },
                null,
                2
              ),
            },
          ],
        };
      }

      case "add_context": {
        ContextManager.addContext(
          args.key as string,
          args.value,
          (args.type as ContextItem["type"]) || "data",
          (args.priority as number) || 5
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, message: "Context added" },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_context": {
        const context = ContextManager.getContext(args.key as string);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, context: context || null },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_context": {
        const contexts = ContextManager.getAllContext();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, contexts, count: contexts.length },
                null,
                2
              ),
            },
          ],
        };
      }

      case "remove_context": {
        const removed = ContextManager.removeContext(args.key as string);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: removed,
                  message: removed ? "Context removed" : "Context not found",
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "clear_context": {
        ContextManager.clearContext();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, message: "All context cleared" },
                null,
                2
              ),
            },
          ],
        };
      }

      case "compare_models": {
        const providers = args.providers as Array<"claude" | "gpt" | "gemini">;
        const message = args.message as string;
        const messages: Array<{ role: string; content: string }> = [];

        if (args.useContext) {
          const contextStr = ContextManager.formatContextForPrompt();
          if (contextStr) {
            messages.push({
              role: "system",
              content: contextStr,
            });
          }
        }

        messages.push({
          role: "user",
          content: message,
        });

        const responses = await Promise.allSettled(
          providers.map(async (provider) => {
            const client = getModelClient(provider);
            const response = await client.generate(messages);
            return { provider, ...response };
          })
        );

        const results = responses.map((r, i) => {
          if (r.status === "fulfilled") {
            return r.value;
          } else {
            return {
              provider: providers[i],
              error: r.reason.message,
            };
          }
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, comparison: results },
                null,
                2
              ),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Unknown tool: ${name}` }),
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
          }),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("AI Assistant MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
