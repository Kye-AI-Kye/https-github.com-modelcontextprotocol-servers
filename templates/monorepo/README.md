# Monorepo Template with MCP

Turborepo-based monorepo template with shared MCP configuration.

## Structure

```
monorepo/
├── apps/
│   ├── web/              # Next.js app
│   ├── api/              # Express API
│   └── docs/             # Documentation site
├── packages/
│   ├── ui/               # Shared UI components
│   ├── mcp-client/       # Shared MCP client
│   ├── config/           # Shared configs
│   └── tsconfig/         # Shared TS configs
├── .mcp/
│   └── config.json       # Shared MCP config
├── turbo.json            # Turborepo config
└── package.json
```

## Features

- Turborepo for fast builds
- Shared MCP configuration
- Shared TypeScript configs
- Shared UI components
- Workspace dependencies
- Unified testing
- Consistent tooling

## Quick Start

```bash
npm install
npm run dev
```

## Scripts

```bash
npm run dev         # Start all apps
npm run build       # Build all packages
npm test           # Test all packages
npm run lint       # Lint all packages
```

## Adding New Package

```bash
cd packages
mkdir new-package
cd new-package
npm init -y
```

## MCP Configuration

Shared in `.mcp/config.json`, used by all apps and packages.

## Benefits

- Single source of truth for MCP
- Code sharing across apps
- Faster builds with caching
- Simplified dependency management
- Consistent developer experience
