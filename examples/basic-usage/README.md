# Basic Usage Examples

This directory contains simple, straightforward examples demonstrating how to use various MCP servers.

## Available Examples

- **filesystem-server/** - Working with file system operations
- **database-server/** - Database queries and operations
- **api-server/** - Making HTTP API calls
- **git-server/** - Git operations and version control
- **slack-server/** - Slack integration
- **github-server/** - GitHub API integration
- **memory-server/** - Persistent memory storage
- **postgres-server/** - PostgreSQL database operations

## Getting Started

Each example directory contains:
- `index.js` or `index.ts` - Main example code
- `package.json` - Dependencies
- `README.md` - Specific instructions
- `.env.example` - Environment configuration template
- `test.js` - Basic tests

## Quick Start

```bash
# Navigate to any example
cd filesystem-server

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
nano .env

# Run the example
npm start

# Run tests
npm test
```

## Common Patterns

All examples demonstrate:
1. MCP server initialization
2. Connection management
3. Error handling
4. Resource cleanup
5. Best practices

## Prerequisites

- Node.js 18+ or Python 3.10+
- MCP SDK installed
- Environment variables configured

## Support

For issues or questions, see the main repository documentation.
