#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs/promises";
import * as path from "path";

const server = new Server(
  {
    name: "example-servers/filesystem",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

const args = process.argv.slice(2);
const allowedDirectories = args.length > 0 ? args : [process.cwd()];

function isPathAllowed(requestedPath: string): boolean {
  const normalized = path.resolve(requestedPath);
  return allowedDirectories.some(dir => normalized.startsWith(path.resolve(dir)));
}

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "read_file",
        description: "Read contents of a file",
        inputSchema: {
          type: "object",
          properties: {
            path: { type: "string", description: "Path to the file" },
          },
          required: ["path"],
        },
      },
      {
        name: "write_file",
        description: "Write contents to a file",
        inputSchema: {
          type: "object",
          properties: {
            path: { type: "string", description: "Path to the file" },
            content: { type: "string", description: "Content to write" },
          },
          required: ["path", "content"],
        },
      },
      {
        name: "list_directory",
        description: "List contents of a directory",
        inputSchema: {
          type: "object",
          properties: {
            path: { type: "string", description: "Path to the directory" },
          },
          required: ["path"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    if (!args || typeof args !== "object") {
      throw new Error("Invalid arguments");
    }

    const filePath = (args as any).path;

    if (!isPathAllowed(filePath)) {
      throw new Error(`Access denied: path ${filePath} is not in allowed directories`);
    }

    switch (name) {
      case "read_file": {
        const content = await fs.readFile(filePath, "utf-8");
        return {
          content: [{ type: "text", text: content }],
          isError: false,
        };
      }

      case "write_file": {
        await fs.writeFile(filePath, (args as any).content, "utf-8");
        return {
          content: [{ type: "text", text: `Successfully wrote to ${filePath}` }],
          isError: false,
        };
      }

      case "list_directory": {
        const entries = await fs.readdir(filePath, { withFileTypes: true });
        const result = entries.map(entry => `${entry.isDirectory() ? "[DIR]" : "[FILE]"} ${entry.name}`);
        return {
          content: [{ type: "text", text: result.join("\n") }],
          isError: false,
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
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
  console.error(`Filesystem MCP Server running on stdio (allowed: ${allowedDirectories.join(", ")})`);
}

runServer().catch(console.error);
