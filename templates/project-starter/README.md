# MCP Project Starter Template

A minimal TypeScript/Node.js project template with MCP integration.

## Quick Start

```bash
# Clone this template
cp -r templates/project-starter my-project
cd my-project

# Install dependencies
npm install

# Configure environment
cp .env.example .env

# Start development
npm run dev
```

## What's Included

- TypeScript setup
- MCP SDK pre-configured
- Basic project structure
- Example MCP client code
- Testing with Jest
- Linting with ESLint
- Formatting with Prettier
- Git hooks with Husky
- VS Code settings

## Project Structure

```
project-starter/
├── src/
│   ├── index.ts          # Entry point
│   ├── mcp/
│   │   └── client.ts     # MCP client setup
│   └── utils/
│       └── logger.ts     # Logging utilities
├── tests/
│   └── index.test.ts     # Tests
├── .mcp/
│   └── config.json       # MCP configuration
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Run production build
- `npm test` - Run tests
- `npm run lint` - Lint code
- `npm run format` - Format code

## MCP Configuration

Edit `.mcp/config.json` to configure your MCP servers:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "./data"]
    }
  }
}
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
NODE_ENV=development
LOG_LEVEL=info
MCP_FILESYSTEM_PATH=/path/to/data
```

## Next Steps

1. Update package.json with your project details
2. Configure MCP servers in `.mcp/config.json`
3. Add your application logic in `src/`
4. Write tests in `tests/`
5. Update this README

## Learn More

- [MCP Documentation](https://modelcontextprotocol.io)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
