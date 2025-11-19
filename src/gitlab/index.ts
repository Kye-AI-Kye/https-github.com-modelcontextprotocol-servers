#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const GITLAB_PERSONAL_ACCESS_TOKEN = process.env.GITLAB_PERSONAL_ACCESS_TOKEN;
const GITLAB_API_URL = process.env.GITLAB_API_URL || "https://gitlab.com/api/v4";

if (!GITLAB_PERSONAL_ACCESS_TOKEN) {
  console.error("GITLAB_PERSONAL_ACCESS_TOKEN environment variable is required");
  process.exit(1);
}

const server = new Server(
  {
    name: "example-servers/gitlab",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_projects",
        description: "Search for GitLab projects",
        inputSchema: {
          type: "object",
          properties: {
            search: { type: "string", description: "Search query" },
          },
          required: ["search"],
        },
      },
      {
        name: "create_issue",
        description: "Create a new issue in a GitLab project",
        inputSchema: {
          type: "object",
          properties: {
            project_id: { type: "string", description: "Project ID" },
            title: { type: "string", description: "Issue title" },
            description: { type: "string", description: "Issue description" },
          },
          required: ["project_id", "title"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    // Placeholder implementation - would need full GitLab API integration
    return {
      content: [{ type: "text", text: `Tool ${name} called with args: ${JSON.stringify(args)}` }],
      isError: false,
    };
  } catch (error) {
    return {
      content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
      isError: true,
    };
  }
});

async function runServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GitLab MCP Server running on stdio");
}

runServer().catch(console.error);
