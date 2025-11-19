# Database Development with Copilot + MCP

This example demonstrates how to use GitHub Copilot with database MCP servers for enhanced database development.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a SQLite database:
```bash
npm run setup-db
```

3. Configure the database MCP server in `.vscode/settings.json`:
```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "sqlite": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-sqlite", "--db-path", "./example.db"]
      }
    }
  }
}
```

4. Start the MCP bridge:
```bash
cd ../../copilot-mcp-bridge
npm start
```

## Features

### Schema-Aware Code Generation

Copilot can see your database schema and generate type-safe code:

```typescript
// Just start typing - Copilot knows your schema!
async function getUser(id: number) {
  // Copilot suggests correct table/column names from your database
}
```

### Type-Safe Queries

Generate queries that match your actual database structure:

```typescript
// Copilot Chat: "Create a function to get all active users created in the last 7 days"
// Result uses actual column names from your database
```

### Migration Assistance

Get help writing database migrations:

```typescript
// Copilot Chat: "Create a migration to add email_verified column to users table"
```

## Example Workflows

See `prompts.md` for example Copilot prompts.

## Database Schema

The example database includes:

- **users** - User accounts
  - user_id (INTEGER PRIMARY KEY)
  - username (TEXT NOT NULL UNIQUE)
  - email (TEXT NOT NULL UNIQUE)
  - created_at (DATETIME DEFAULT CURRENT_TIMESTAMP)
  - is_active (BOOLEAN DEFAULT 1)

- **posts** - User posts
  - post_id (INTEGER PRIMARY KEY)
  - user_id (INTEGER REFERENCES users)
  - title (TEXT NOT NULL)
  - content (TEXT)
  - published_at (DATETIME)
  - created_at (DATETIME DEFAULT CURRENT_TIMESTAMP)

- **comments** - Post comments
  - comment_id (INTEGER PRIMARY KEY)
  - post_id (INTEGER REFERENCES posts)
  - user_id (INTEGER REFERENCES users)
  - content (TEXT NOT NULL)
  - created_at (DATETIME DEFAULT CURRENT_TIMESTAMP)

## Files

- `setup.sql` - Database schema
- `db.ts` - Database connection utilities
- `models/` - Data models
- `queries/` - Example queries
- `migrations/` - Database migrations
- `prompts.md` - Example Copilot prompts
