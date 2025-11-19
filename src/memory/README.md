# Memory MCP Server

MCP server implementing knowledge graph-based persistent memory system.

## Features

- **Knowledge Graph Storage**: Entities, relations, and observations
- **Persistent Storage**: JSONL-formatted file storage
- **Search**: Query entities by name, type, or observations
- **CRUD Operations**: Create, read, update, and delete graph elements

## Tools

### create_entities
Create new entities in the knowledge graph.

**Parameters:**
- `entities` (required): Array of entities with name, entityType, and observations

### create_relations
Create relations between entities.

**Parameters:**
- `relations` (required): Array of relations with from, to, and relationType

### add_observations
Add observations to an existing entity.

**Parameters:**
- `entityName` (required): Name of the entity
- `observations` (required): Array of observation strings

### delete_entities
Delete entities from the knowledge graph.

**Parameters:**
- `entityNames` (required): Array of entity names to delete

### read_graph
Read the entire knowledge graph.

### search_nodes
Search for nodes in the knowledge graph.

**Parameters:**
- `query` (required): Search query string

## Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "memory": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-memory"],
      "env": {
        "MEMORY_FILE_PATH": "./memory.jsonl"
      }
    }
  }
}
```

## Environment Variables

- `MEMORY_FILE_PATH`: Path to the memory file (default: memory.jsonl)

## License

MIT
