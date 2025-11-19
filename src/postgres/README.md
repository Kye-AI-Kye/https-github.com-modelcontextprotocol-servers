# PostgreSQL MCP Server

MCP server for interacting with PostgreSQL databases through read-only queries.

## Features

- **Database Schema Inspection**: List and examine table schemas
- **Read-Only Queries**: Execute safe SQL queries with transaction protection
- **Resource Discovery**: Automatic enumeration of database tables

## Tools

### query
Executes a read-only SQL query against the PostgreSQL database.

**Parameters:**
- `sql` (required): SQL query to execute (SELECT statements only)

Returns query results as JSON.

## Resources

The server exposes each database table schema as a resource:
- URI format: `postgres://host/database/table_name/schema`
- Contains column names and data types

## Setup

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgresql://username:password@localhost/dbname"
      ]
    }
  }
}
```

Replace the connection string with your PostgreSQL database URL.

#### Direct Usage

```bash
npx @modelcontextprotocol/server-postgres postgresql://username:password@localhost/dbname
```

## Security

This server runs all queries in READ ONLY transactions to prevent data modification. However:
- Ensure the database user has minimal necessary permissions
- Validate that only trusted clients can access the server
- Be aware that SELECT queries can still expose sensitive data

## License

MIT
