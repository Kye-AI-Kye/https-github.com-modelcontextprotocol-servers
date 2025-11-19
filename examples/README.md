# GitHub Copilot + MCP Examples

This directory contains practical examples of using GitHub Copilot with MCP servers.

## Examples

### 1. Database Development
Location: `database-development/`

Learn how to use Copilot with database MCP servers for:
- Type-safe database queries
- Schema-aware code generation
- Migration assistance
- Query optimization

### 2. API Integration
Location: `api-integration/`

Learn how to use Copilot with API MCP servers for:
- OpenAPI spec integration
- Type-safe API clients
- Request/response validation
- Error handling

### 3. Monorepo Setup
Location: `monorepo/`

Learn how to configure MCP for monorepo projects:
- Multi-package context
- Shared dependencies
- Cross-package refactoring
- Workspace-aware suggestions

### 4. Custom Server
Location: `custom-server/`

Learn how to create custom MCP servers:
- Server implementation
- Protocol handling
- Tool registration
- Resource management

## Quick Start

1. Navigate to an example directory:
```bash
cd database-development
```

2. Install dependencies:
```bash
npm install
```

3. Configure MCP servers:
```bash
cp .vscode/settings.example.json .vscode/settings.json
```

4. Start the MCP bridge:
```bash
cd ../copilot-mcp-bridge
npm start
```

5. Open the example in VS Code and start using Copilot!

## Common Prompts

See `prompts.md` in each example directory for curated Copilot prompts specific to that use case.
