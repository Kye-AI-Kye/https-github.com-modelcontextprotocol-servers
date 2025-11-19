#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

const args = process.argv.slice(2);
const repositoryPath = args[0] || process.cwd();

const server = new Server(
  {
    name: "example-servers/git",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

async function runGitCommand(command: string): Promise<string> {
  try {
    const { stdout, stderr } = await execAsync(`git ${command}`, {
      cwd: repositoryPath,
    });
    return stdout + stderr;
  } catch (error: any) {
    throw new Error(`Git command failed: ${error.message}`);
  }
}

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "git_status",
        description: "Get the status of the Git repository",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "git_diff",
        description: "Show changes in the repository",
        inputSchema: {
          type: "object",
          properties: {
            file: { type: "string", description: "Specific file to diff (optional)" },
          },
        },
      },
      {
        name: "git_log",
        description: "Show commit history",
        inputSchema: {
          type: "object",
          properties: {
            max_count: { type: "number", description: "Maximum number of commits to show" },
          },
        },
      },
      {
        name: "git_show",
        description: "Show commit or file contents",
        inputSchema: {
          type: "object",
          properties: {
            revision: { type: "string", description: "Revision to show (commit hash, branch, etc.)" },
          },
          required: ["revision"],
        },
      },
      {
        name: "git_search",
        description: "Search for patterns in tracked files",
        inputSchema: {
          type: "object",
          properties: {
            pattern: { type: "string", description: "Pattern to search for" },
          },
          required: ["pattern"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    let result: string;

    switch (name) {
      case "git_status":
        result = await runGitCommand("status");
        break;

      case "git_diff":
        const file = (args as any)?.file;
        result = await runGitCommand(file ? `diff ${file}` : "diff");
        break;

      case "git_log":
        const maxCount = (args as any)?.max_count || 10;
        result = await runGitCommand(`log -n ${maxCount} --pretty=format:"%H %an %ad %s" --date=short`);
        break;

      case "git_show":
        const revision = (args as any)?.revision;
        result = await runGitCommand(`show ${revision}`);
        break;

      case "git_search":
        const pattern = (args as any)?.pattern;
        result = await runGitCommand(`grep -n "${pattern}"`);
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [{ type: "text", text: result }],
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
  console.error(`Git MCP Server running on stdio (repository: ${repositoryPath})`);
}

runServer().catch(console.error);
