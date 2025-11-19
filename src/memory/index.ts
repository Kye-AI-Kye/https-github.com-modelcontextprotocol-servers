#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs/promises";
import * as path from "path";

const MEMORY_FILE = process.env.MEMORY_FILE_PATH || "memory.jsonl";

interface Entity {
  name: string;
  entityType: string;
  observations: string[];
}

interface Relation {
  from: string;
  to: string;
  relationType: string;
}

interface KnowledgeGraph {
  entities: Entity[];
  relations: Relation[];
}

class KnowledgeGraphManager {
  private graph: KnowledgeGraph = { entities: [], relations: [] };
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async load(): Promise<void> {
    try {
      const data = await fs.readFile(this.filePath, "utf-8");
      const lines = data.trim().split("\n");

      for (const line of lines) {
        if (!line.trim()) continue;
        const entry = JSON.parse(line);

        if (entry.entities) {
          this.graph.entities = entry.entities;
        }
        if (entry.relations) {
          this.graph.relations = entry.relations;
        }
      }
    } catch (error) {
      // File doesn't exist or is empty, start with empty graph
      this.graph = { entities: [], relations: [] };
    }
  }

  async save(): Promise<void> {
    const line = JSON.stringify(this.graph) + "\n";
    await fs.writeFile(this.filePath, line, "utf-8");
  }

  createEntities(entities: Entity[]): void {
    for (const entity of entities) {
      const existing = this.graph.entities.find(e => e.name === entity.name);
      if (!existing) {
        this.graph.entities.push(entity);
      }
    }
  }

  createRelations(relations: Relation[]): void {
    for (const relation of relations) {
      const existing = this.graph.relations.find(
        r => r.from === relation.from && r.to === relation.to && r.relationType === relation.relationType
      );
      if (!existing) {
        this.graph.relations.push(relation);
      }
    }
  }

  addObservations(entityName: string, observations: string[]): void {
    const entity = this.graph.entities.find(e => e.name === entityName);
    if (entity) {
      entity.observations.push(...observations);
    }
  }

  deleteEntities(entityNames: string[]): void {
    this.graph.entities = this.graph.entities.filter(e => !entityNames.includes(e.name));
    this.graph.relations = this.graph.relations.filter(
      r => !entityNames.includes(r.from) && !entityNames.includes(r.to)
    );
  }

  readGraph(): KnowledgeGraph {
    return this.graph;
  }

  searchNodes(query: string): Entity[] {
    const lowerQuery = query.toLowerCase();
    return this.graph.entities.filter(entity =>
      entity.name.toLowerCase().includes(lowerQuery) ||
      entity.entityType.toLowerCase().includes(lowerQuery) ||
      entity.observations.some(obs => obs.toLowerCase().includes(lowerQuery))
    );
  }
}

const kgManager = new KnowledgeGraphManager(MEMORY_FILE);

const server = new Server(
  {
    name: "example-servers/memory",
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
        name: "create_entities",
        description: "Create new entities in the knowledge graph",
        inputSchema: {
          type: "object",
          properties: {
            entities: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  entityType: { type: "string" },
                  observations: { type: "array", items: { type: "string" } },
                },
                required: ["name", "entityType", "observations"],
              },
            },
          },
          required: ["entities"],
        },
      },
      {
        name: "create_relations",
        description: "Create relations between entities",
        inputSchema: {
          type: "object",
          properties: {
            relations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  from: { type: "string" },
                  to: { type: "string" },
                  relationType: { type: "string" },
                },
                required: ["from", "to", "relationType"],
              },
            },
          },
          required: ["relations"],
        },
      },
      {
        name: "add_observations",
        description: "Add observations to an existing entity",
        inputSchema: {
          type: "object",
          properties: {
            entityName: { type: "string" },
            observations: { type: "array", items: { type: "string" } },
          },
          required: ["entityName", "observations"],
        },
      },
      {
        name: "delete_entities",
        description: "Delete entities from the knowledge graph",
        inputSchema: {
          type: "object",
          properties: {
            entityNames: { type: "array", items: { type: "string" } },
          },
          required: ["entityNames"],
        },
      },
      {
        name: "read_graph",
        description: "Read the entire knowledge graph",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "search_nodes",
        description: "Search for nodes in the knowledge graph",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string" },
          },
          required: ["query"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    await kgManager.load();

    let result: any;

    switch (name) {
      case "create_entities":
        kgManager.createEntities((args as any).entities);
        await kgManager.save();
        result = { success: true };
        break;

      case "create_relations":
        kgManager.createRelations((args as any).relations);
        await kgManager.save();
        result = { success: true };
        break;

      case "add_observations":
        kgManager.addObservations((args as any).entityName, (args as any).observations);
        await kgManager.save();
        result = { success: true };
        break;

      case "delete_entities":
        kgManager.deleteEntities((args as any).entityNames);
        await kgManager.save();
        result = { success: true };
        break;

      case "read_graph":
        result = kgManager.readGraph();
        break;

      case "search_nodes":
        result = kgManager.searchNodes((args as any).query);
        break;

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
  console.error(`Memory MCP Server running on stdio (file: ${MEMORY_FILE})`);
}

runServer().catch(console.error);
