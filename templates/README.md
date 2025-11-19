# MCP Project Templates

Ready-to-use project templates with MCP integration.

## Available Templates

### 1. VS Code Workspace Template
Pre-configured VS Code workspace with MCP settings.

**Use when:** Starting a new MCP-enabled project in VS Code

### 2. Project Starter
Minimal project template with basic MCP setup.

**Use when:** Quick prototyping or learning MCP

### 3. Monorepo Template
Multi-package repository with shared MCP configuration.

**Use when:** Building multiple related projects

### 4. Express API Template
REST API with MCP integration.

**Use when:** Building backend services

### 5. Next.js App Template
Full-stack Next.js application with MCP.

**Use when:** Building modern web applications

### 6. Python Project Template
Python project with MCP bindings.

**Use when:** Building Python applications with MCP

### 7. Rust Project Template
Rust project with MCP integration.

**Use when:** Building high-performance systems

## Usage

### Clone a Template

```bash
# Using degit
npx degit path/to/template my-project

# Or manually copy
cp -r templates/project-starter my-project
cd my-project
npm install
```

### Initialize New Project

```bash
# Using create script
npm create mcp-project@latest

# Select template interactively
? Select template: (Use arrow keys)
❯ Project Starter
  Express API
  Next.js App
  Python Project
  Rust Project
```

## Template Structure

Each template includes:

```
template/
├── README.md              # Setup instructions
├── package.json           # Dependencies
├── .env.example          # Environment variables
├── .mcp/                 # MCP configuration
│   └── config.json
├── src/                  # Source code
├── tests/                # Test files
├── .gitignore           # Git ignore rules
└── docs/                # Documentation
```

## Customization

After creating from template:

1. Update package.json with your project details
2. Configure .env from .env.example
3. Customize .mcp/config.json for your MCP servers
4. Install dependencies: `npm install`
5. Start development: `npm run dev`

## Best Practices

- Always use environment variables for sensitive data
- Configure MCP servers per project needs
- Set up Git hooks for code quality
- Include comprehensive tests
- Document MCP integration points

## Contributing

To add a new template:

1. Create directory in `templates/`
2. Include all essential files
3. Add README with clear instructions
4. Test the template works standalone
5. Update this README

## Support

For issues or questions about templates, see the main documentation.
