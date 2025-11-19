# SQLite MCP Server

MCP server for interacting with SQLite databases (reference implementation).

## Features

- Execute read-only SQL queries
- Schema inspection
- Database resource listing

## Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "sqlite": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sqlite", "/path/to/database.db"]
    }
  }
}
```

#### Direct Usage

```bash
npx @modelcontextprotocol/server-sqlite /path/to/database.db
```

## License

MIT

**Note**: This is a reference implementation that requires better-sqlite3 integration for production use.
