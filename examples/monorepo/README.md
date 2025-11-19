# Monorepo with Copilot + MCP

This example demonstrates how to configure MCP for monorepo projects with multiple packages.

## Overview

Monorepos present unique challenges:
- Multiple packages with different contexts
- Shared dependencies and types
- Cross-package refactoring
- Package-specific MCP servers

This example shows how to configure MCP to handle these scenarios.

## Structure

```
monorepo/
├── packages/
│   ├── api/              # Backend API
│   │   ├── .vscode/
│   │   │   └── settings.json
│   │   └── src/
│   ├── web/              # Frontend web app
│   │   ├── .vscode/
│   │   │   └── settings.json
│   │   └── src/
│   ├── mobile/           # Mobile app
│   │   └── src/
│   └── shared/           # Shared utilities
│       └── src/
├── .vscode/
│   └── settings.json     # Root workspace settings
└── package.json          # Root package.json
```

## Configuration

### Root Workspace Settings

`.vscode/settings.json`:

```json
{
  "github.copilot.advanced": {
    "mcp.enabled": true,
    "mcp.servers": {
      "filesystem": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"],
        "description": "Workspace-wide file access"
      },
      "git": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-git", "${workspaceFolder}"],
        "description": "Git operations for monorepo"
      }
    }
  }
}
```

### Package-Specific Settings

`packages/api/.vscode/settings.json`:

```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "database": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-postgres"],
        "env": {
          "POSTGRES_CONNECTION": "${env:DATABASE_URL}"
        },
        "description": "API database access"
      },
      "api-spec": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-openapi", "./openapi.json"],
        "description": "API specification"
      }
    }
  }
}
```

`packages/web/.vscode/settings.json`:

```json
{
  "github.copilot.advanced": {
    "mcp.servers": {
      "api-client": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-openapi", "../api/openapi.json"],
        "description": "Frontend API client spec"
      },
      "components": {
        "command": "node",
        "args": ["./mcp-component-server.js"],
        "description": "React component registry"
      }
    }
  }
}
```

## Features

### Cross-Package Awareness

Copilot can see and reference code across packages:

```typescript
// In packages/web/src/hooks/useUser.ts
// Copilot knows about packages/shared/src/types/User.ts

import { User } from '@monorepo/shared';

export function useUser(id: string): User | null {
  // Copilot suggests using the shared User type
}
```

### Shared Types

```typescript
// In packages/shared/src/types/User.ts
export interface User {
  id: string;
  email: string;
  name: string;
}

// Copilot uses this across all packages
```

### API Contract Sharing

```typescript
// In packages/api/src/routes/users.ts
// API implementation

// In packages/web/src/api/users.ts
// Copilot generates client matching the API
// because both reference the same OpenAPI spec
```

## Workflows

### Adding a New Feature Across Packages

1. **Define shared types**:
```
// Copilot Chat in packages/shared:
"Create a Post type with fields: id, title, content, authorId, createdAt"
```

2. **Create API endpoint**:
```
// Copilot Chat in packages/api:
"Create a POST /posts endpoint using the Post type from @monorepo/shared"
```

3. **Create frontend component**:
```
// Copilot Chat in packages/web:
"Create a CreatePost component that calls the POST /posts API endpoint"
```

4. **Update database**:
```
// Copilot Chat in packages/api:
"Create a migration for the posts table matching the Post type"
```

### Refactoring Across Packages

```
// Copilot Chat at workspace root:
"Rename User.username to User.email across all packages, updating:
- Type definitions in @monorepo/shared
- Database schema in packages/api
- API endpoints in packages/api
- Frontend components in packages/web"
```

## Example Prompts

### Type Consistency

```
Ensure the User type is consistent across all packages
```

```
Find all places where the Post interface is used and verify they match the shared type
```

### Cross-Package Imports

```
Update all packages to use the shared Logger utility instead of console.log
```

```
Replace local User type definitions with imports from @monorepo/shared
```

### API Contract Validation

```
Verify that the web app's API client matches the actual API implementation
```

```
List all API endpoints used in the frontend that aren't in the OpenAPI spec
```

## Package-Specific MCP Servers

### Custom Component Server (Frontend)

Create a custom MCP server that indexes React components:

```typescript
// packages/web/mcp-component-server.js
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

const server = new Server({ name: 'component-registry' });

server.setRequestHandler('resources/list', async () => ({
  resources: [
    {
      uri: 'component://Button',
      name: 'Button Component',
      description: 'Primary button component with variants',
    },
    // ... more components
  ],
}));
```

Usage:
```
// Copilot Chat:
"Create a form using the Button component from the registry"
```

### Custom Database Server (Backend)

Create a custom MCP server for database migrations:

```typescript
// packages/api/mcp-migration-server.js
server.setRequestHandler('tools/list', async () => ({
  tools: [
    {
      name: 'generate_migration',
      description: 'Generate a new database migration',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
        },
      },
    },
  ],
}));
```

Usage:
```
// Copilot Chat:
"@mcp migration generate_migration with name='add_posts_table'"
```

## Best Practices

### 1. Use Workspace References

Always use workspace references for shared code:

```typescript
// ✅ Good
import { User } from '@monorepo/shared';

// ❌ Bad
import { User } from '../../shared/src/types/User';
```

### 2. Centralize Configuration

Put common MCP servers in root workspace settings.

### 3. Package-Specific Servers

Only add package-specific MCP servers when needed.

### 4. Keep Types in Shared Package

```typescript
// packages/shared/src/types/index.ts
export * from './User';
export * from './Post';
export * from './Comment';
```

### 5. Consistent OpenAPI Spec

Use a single source of truth for API specs:

```
packages/api/openapi.json  # Source of truth
packages/web/             # References ../api/openapi.json
packages/mobile/          # References ../api/openapi.json
```

## Testing

### Cross-Package Tests

```typescript
// packages/web/src/__tests__/integration.test.ts
import { User } from '@monorepo/shared';
import { createUser } from '@monorepo/api/test-utils';

test('user creation flow', async () => {
  const user = await createUser({ email: 'test@example.com' });
  // Test uses shared types and API utilities
});
```

### Copilot Prompts for Tests

```
Generate integration tests that verify the frontend works with the API
```

```
Create E2E tests for the user registration flow across all packages
```

## Troubleshooting

### MCP Not Finding Cross-Package Code

**Issue**: Copilot suggests incorrect imports

**Fix**:
1. Check workspace configuration
2. Verify TypeScript path mappings
3. Ensure filesystem MCP server has workspace root access
4. Restart VS Code

### Performance Issues

**Issue**: Slow suggestions in large monorepo

**Fix**:
1. Use package-specific MCP servers
2. Exclude node_modules and dist folders
3. Enable caching
4. Limit concurrent MCP servers

### Type Mismatches

**Issue**: Shared types not in sync

**Fix**:
1. Use TypeScript project references
2. Set up build watchers
3. Use Copilot to verify consistency:
   ```
   Find all definitions of the User type and check if they match
   ```

## Resources

- [Turborepo](https://turbo.build/)
- [Nx](https://nx.dev/)
- [pnpm Workspaces](https://pnpm.io/workspaces)
- [MCP Multi-Workspace Guide](../docs/github-copilot-integration.md)
