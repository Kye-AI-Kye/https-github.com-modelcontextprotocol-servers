#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const GITHUB_PERSONAL_ACCESS_TOKEN = process.env.GITHUB_PERSONAL_ACCESS_TOKEN;

if (!GITHUB_PERSONAL_ACCESS_TOKEN) {
  console.error("GITHUB_PERSONAL_ACCESS_TOKEN environment variable is required");
  process.exit(1);
}

const server = new Server(
  {
    name: "github-mcp-server",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

async function githubRequest(endpoint: string, method: string = "GET", body?: any) {
  const url = `https://api.github.com${endpoint}`;
  const headers = {
    "Authorization": `Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}`,
    "Accept": "application/vnd.github.v3+json",
    "Content-Type": "application/json",
    "User-Agent": "mcp-server-github",
  };

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "create_or_update_file",
        description: "Create or update a file in a GitHub repository",
        inputSchema: {
          type: "object",
          properties: {
            owner: { type: "string", description: "Repository owner" },
            repo: { type: "string", description: "Repository name" },
            path: { type: "string", description: "File path" },
            content: { type: "string", description: "File content (will be base64 encoded)" },
            message: { type: "string", description: "Commit message" },
            branch: { type: "string", description: "Branch name (default: main)" },
          },
          required: ["owner", "repo", "path", "content", "message"],
        },
      },
      {
        name: "search_repositories",
        description: "Search for GitHub repositories",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search query" },
          },
          required: ["query"],
        },
      },
      {
        name: "create_issue",
        description: "Create a new issue in a GitHub repository",
        inputSchema: {
          type: "object",
          properties: {
            owner: { type: "string", description: "Repository owner" },
            repo: { type: "string", description: "Repository name" },
            title: { type: "string", description: "Issue title" },
            body: { type: "string", description: "Issue body" },
          },
          required: ["owner", "repo", "title"],
        },
      },
      {
        name: "create_pull_request",
        description: "Create a new pull request in a GitHub repository",
        inputSchema: {
          type: "object",
          properties: {
            owner: { type: "string", description: "Repository owner" },
            repo: { type: "string", description: "Repository name" },
            title: { type: "string", description: "PR title" },
            body: { type: "string", description: "PR body" },
            head: { type: "string", description: "Branch to merge from" },
            base: { type: "string", description: "Branch to merge into" },
          },
          required: ["owner", "repo", "title", "head", "base"],
        },
      },
      {
        name: "fork_repository",
        description: "Fork a GitHub repository",
        inputSchema: {
          type: "object",
          properties: {
            owner: { type: "string", description: "Repository owner" },
            repo: { type: "string", description: "Repository name" },
          },
          required: ["owner", "repo"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    if (!args) {
      throw new Error("No arguments provided");
    }

    let result: any;

    switch (name) {
      case "create_or_update_file": {
        const { owner, repo, path, content, message, branch = "main" } = args as any;
        const encodedContent = Buffer.from(content).toString("base64");

        // Get the current file (if it exists) to get its SHA
        let sha: string | undefined;
        try {
          const fileData = await githubRequest(`/repos/${owner}/${repo}/contents/${path}?ref=${branch}`);
          sha = fileData.sha;
        } catch (error) {
          // File doesn't exist, that's okay
        }

        result = await githubRequest(`/repos/${owner}/${repo}/contents/${path}`, "PUT", {
          message,
          content: encodedContent,
          branch,
          ...(sha && { sha }),
        });
        break;
      }

      case "search_repositories": {
        const { query } = args as any;
        result = await githubRequest(`/search/repositories?q=${encodeURIComponent(query)}`);
        break;
      }

      case "create_issue": {
        const { owner, repo, title, body } = args as any;
        result = await githubRequest(`/repos/${owner}/${repo}/issues`, "POST", {
          title,
          body,
        });
        break;
      }

      case "create_pull_request": {
        const { owner, repo, title, body, head, base } = args as any;
        result = await githubRequest(`/repos/${owner}/${repo}/pulls`, "POST", {
          title,
          body,
          head,
          base,
        });
        break;
      }

      case "fork_repository": {
        const { owner, repo } = args as any;
        result = await githubRequest(`/repos/${owner}/${repo}/forks`, "POST");
        break;
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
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
  console.error("GitHub MCP Server running on stdio");
}

runServer().catch(console.error);
