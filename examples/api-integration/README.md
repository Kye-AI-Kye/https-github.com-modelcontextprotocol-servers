# API Integration with Copilot + MCP

This example demonstrates how to use GitHub Copilot with API MCP servers for enhanced API development.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Add your OpenAPI specification:
```bash
cp openapi.example.json openapi.json
# Edit openapi.json with your API spec
```

3. Configure the API MCP server in `.vscode/settings.json`:
```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "api": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-openapi", "./openapi.json"]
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

### OpenAPI-Aware Code Generation

Copilot can see your OpenAPI spec and generate type-safe API clients:

```typescript
// Just start typing - Copilot knows your API endpoints!
async function fetchUser(userId: string) {
  // Copilot suggests correct endpoint, method, and parameters
}
```

### Type-Safe Requests

Generate API calls that match your OpenAPI specification:

```typescript
// Copilot Chat: "Create a function to fetch all users with pagination"
// Result uses actual API spec with correct parameters
```

### Response Validation

Get help with request/response validation:

```typescript
// Copilot Chat: "Add Zod validation for the User API response"
```

## Example Workflows

See `prompts.md` for example Copilot prompts.

## Example API

The example includes a sample OpenAPI spec for a REST API with:

### Endpoints

- `GET /users` - List users
- `GET /users/{id}` - Get user by ID
- `POST /users` - Create user
- `PUT /users/{id}` - Update user
- `DELETE /users/{id}` - Delete user
- `GET /users/{id}/posts` - Get user's posts

### Authentication

- Bearer token authentication
- API key authentication

### Response Models

- User
- Post
- Error
- PaginatedResponse

## Files

- `openapi.json` - OpenAPI specification
- `client.ts` - Generated API client
- `types.ts` - TypeScript types from spec
- `validation.ts` - Request/response validation
- `prompts.md` - Example Copilot prompts

## OpenAPI Spec

The example uses OpenAPI 3.0 format:

```json
{
  "openapi": "3.0.0",
  "info": {
    "title": "Example API",
    "version": "1.0.0"
  },
  "paths": {
    "/users": {
      "get": {
        "summary": "List users",
        "parameters": [...],
        "responses": {...}
      }
    }
  }
}
```

Copilot will use this spec to:
- Suggest correct endpoints
- Provide parameter completion
- Generate proper types
- Add error handling
