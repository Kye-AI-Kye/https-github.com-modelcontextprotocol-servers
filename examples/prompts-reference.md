# Copilot + MCP Prompts Reference

A comprehensive guide to using GitHub Copilot with MCP servers.

## General Principles

### Be Specific About Context

❌ Bad: "Create a function"
✅ Good: "Create a function to fetch users from the database"

❌ Bad: "Add error handling"
✅ Good: "Add error handling following the pattern in src/utils/errors.ts"

### Mention Data Sources

When you want Copilot to use specific MCP context:

- "...using the users table from the database"
- "...based on the API spec"
- "...following the pattern in [filename]"
- "...with types from the schema"

### Use @mcp Commands

For explicit MCP interactions in Copilot Chat:

```
@mcp [server] [action] [parameters]
```

Examples:
```
@mcp filesystem list files matching "*.ts"
@mcp database show schema for users
@mcp git show recent commits
@mcp api list endpoints
```

## File System Operations

### Finding Files

```
Find all TypeScript files that import the UserService
```

```
Show me all configuration files in the project
```

```
List all test files for the authentication module
```

### Reading Files

```
What does the README say about installation?
```

```
Show me the implementation of the Database class
```

```
What environment variables are used in the config files?
```

### Code Navigation

```
Find all usages of the getCurrentUser function
```

```
Show me all components that use the useAuth hook
```

```
Find where the API_KEY environment variable is used
```

## Database Operations

### Schema Queries

```
Show me the schema for the users table
```

```
What are all the tables in the database?
```

```
What indexes exist on the posts table?
```

### Query Generation

```
Create a query to find all active users created in the last 30 days
```

```
Generate a query to get users with their post count
```

```
Write a query to find posts with more than 10 comments
```

### Type Generation

```
Generate TypeScript interfaces for all database tables
```

```
Create a Zod schema for the User model matching the database schema
```

```
Generate type-safe query builders for the database
```

## API Development

### Client Generation

```
Generate a type-safe API client for all endpoints
```

```
Create an Axios client with authentication and error handling
```

```
Generate fetch wrappers for all API endpoints
```

### Type Generation

```
Generate TypeScript types from the OpenAPI spec
```

```
Create Zod schemas for API request validation
```

```
Generate enum types for API response status codes
```

### Error Handling

```
Create an error handler for API responses following the error schema
```

```
Add retry logic for failed API requests
```

```
Generate error types from the API spec
```

## Git Operations

### History

```
Show me the last 10 commits
```

```
What files were changed in the last commit?
```

```
Show commits by [author] in the last month
```

### Status

```
What files are currently modified?
```

```
Show me uncommitted changes in the auth module
```

```
What branches exist in this repository?
```

### Analysis

```
Find when the getUserById function was last modified
```

```
Show the git blame for this line
```

```
What was changed in commit abc123?
```

## Code Generation

### Functions

```
Create a function to validate email addresses with comprehensive tests
```

```
Generate a debounce function with TypeScript types
```

```
Create a memoization utility with cache invalidation
```

### Components (React)

```
Create a UserProfile component that fetches data from the API
```

```
Generate a form component for creating users with validation
```

```
Create a data table component with sorting and pagination
```

### Tests

```
Generate tests for the UserService class
```

```
Create integration tests for the authentication flow
```

```
Generate mock data for testing the User model
```

## Refactoring

### Code Improvements

```
Refactor this function to use async/await instead of promises
```

```
Extract common logic into a reusable utility function
```

```
Convert this component to use hooks instead of class methods
```

### Type Safety

```
Add TypeScript types to this JavaScript file
```

```
Make this function type-safe using generics
```

```
Add runtime validation using Zod
```

### Performance

```
Optimize this database query for better performance
```

```
Add caching to this API call
```

```
Refactor this loop to be more efficient
```

## Documentation

### Code Comments

```
Add JSDoc comments to all exported functions
```

```
Generate documentation for this API endpoint
```

```
Create usage examples for this utility class
```

### README

```
Generate a README for this module based on the code
```

```
Create setup instructions for the development environment
```

```
Document all environment variables used in the project
```

## Complex Workflows

### Feature Development

```
Create a complete user registration feature including:
- Database migration for users table
- API endpoint for registration
- Validation and error handling
- Unit and integration tests
```

### Bug Fixing

```
The login function is failing for users with special characters in their email.
Find the issue and fix it, then add tests to prevent regression.
```

### Migration

```
Migrate this component from JavaScript to TypeScript with proper types
from the database schema and API spec
```

## MCP-Specific Commands

### Server Management

```
@mcp status
```
Check which MCP servers are connected

```
@mcp restart filesystem
```
Restart the filesystem MCP server

```
@mcp list
```
List all configured MCP servers

### Direct Queries

```
@mcp filesystem search "UserService" in src/
```
Search for files containing "UserService"

```
@mcp database execute "SELECT COUNT(*) FROM users"
```
Execute a database query

```
@mcp git log --oneline -10
```
Show git log

### Resource Access

```
@mcp filesystem read src/config/database.ts
```
Read a specific file

```
@mcp database schema users
```
Get table schema

```
@mcp api endpoint GET /users/{id}
```
Get API endpoint details

## Context Enhancement

### Before and After

**Before MCP:**
```
// Copilot: "Create a function to get a user"
async function getUser(id) {
  // Generic implementation without knowledge of actual database
}
```

**After MCP:**
```
// Copilot: "Create a function to get a user"
async function getUser(id: number): Promise<User> {
  // Copilot knows actual database schema via MCP
  const result = await db.query(
    'SELECT user_id, username, email, created_at, is_active FROM users WHERE user_id = $1',
    [id]
  );
  return result.rows[0];
}
```

### Real Examples

**Database-aware:**
```typescript
// Prompt: "Create a function to get users with their posts"
// Copilot generates JOIN using actual foreign keys from schema

async function getUsersWithPosts(): Promise<UserWithPosts[]> {
  return db.query(`
    SELECT
      u.user_id, u.username, u.email,
      json_agg(
        json_build_object(
          'post_id', p.post_id,
          'title', p.title,
          'content', p.content,
          'published_at', p.published_at
        )
      ) as posts
    FROM users u
    LEFT JOIN posts p ON u.user_id = p.user_id
    GROUP BY u.user_id, u.username, u.email
  `);
}
```

**API-aware:**
```typescript
// Prompt: "Create a function to search users"
// Copilot uses actual API endpoint and parameters from OpenAPI spec

async function searchUsers(query: string, page = 1, limit = 20): Promise<PaginatedUsers> {
  const response = await fetch(
    `https://api.example.com/v1/users/search?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
    {
      headers: {
        'Authorization': `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (!response.ok) {
    throw new ApiError(response.status, await response.text());
  }

  return response.json();
}
```

## Tips and Tricks

### 1. Restart VS Code

If Copilot isn't picking up new MCP context:
- Check bridge status: `http://localhost:3000/health`
- Restart VS Code
- Clear MCP cache

### 2. Be Explicit

Mention the data source explicitly:
- "from the database" → Uses database MCP server
- "using the API" → Uses API spec MCP server
- "in the codebase" → Uses filesystem MCP server

### 3. Use Chat for Complex Tasks

For multi-step operations, use Copilot Chat instead of inline suggestions.

### 4. Verify Context

Ask Copilot to show what it knows:
```
What tables are in the database?
What API endpoints are available?
What files are in the src/ directory?
```

### 5. Iterate

If the first suggestion isn't perfect:
```
Modify the previous function to include error handling
Add pagination to that query
Make it type-safe with Zod
```

## Troubleshooting

### Copilot Not Using MCP Context

**Check:**
1. Bridge is running: `curl http://localhost:3000/health`
2. Servers are connected: `curl http://localhost:3000/servers`
3. VS Code settings have `mcp.enabled: true`
4. MCP servers are not erroring (check logs)

**Fix:**
1. Restart the bridge: `npm restart`
2. Restart VS Code
3. Check MCP server configurations
4. Clear cache: `curl -X POST http://localhost:3000/cache/clear`

### Wrong Suggestions

**If Copilot suggests wrong column names:**
- Database schema might be cached
- Restart bridge to reload schema
- Check database MCP server is connected

**If Copilot suggests wrong API endpoints:**
- OpenAPI spec might be outdated
- Update the spec file
- Restart bridge to reload spec

### Performance Issues

**If suggestions are slow:**
- Check bridge logs for slow MCP servers
- Disable unused MCP servers
- Increase cache TTL
- Reduce number of concurrent servers

## Resources

- [Full Documentation](../docs/github-copilot-integration.md)
- [MCP Specification](https://spec.modelcontextprotocol.io/)
- [Example Workflows](./database-development/prompts.md)
- [API Examples](./api-integration/prompts.md)
