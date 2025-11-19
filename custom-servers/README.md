# Custom MCP Servers

A collection of production-ready Model Context Protocol (MCP) servers for various use cases.

## Available Servers

### 1. Project Manager (`project-manager/`)

**Description**: Comprehensive project management with task tracking, milestones, and external integrations.

**Features**:
- Task management with priorities, dependencies, and labels
- Milestone tracking with automatic progress calculation
- Project analytics (completion rates, velocity, etc.)
- Integrations: Jira, Linear, GitHub Issues

**Use Cases**:
- Tracking project tasks and milestones
- Syncing with external project management tools
- Generating project reports and analytics
- Managing team workflows

**Quick Start**:
```bash
cd project-manager
npm install
npm run build
npm start
```

**Documentation**: [project-manager/README.md](./project-manager/README.md)

---

### 2. Code Analyzer (`code-analyzer/`)

**Description**: Static code analysis, complexity metrics, and security vulnerability scanning.

**Features**:
- Code complexity analysis (cyclomatic complexity, maintainability index)
- Security vulnerability scanning (XSS, injection, hardcoded secrets)
- Code quality reports with ESLint integration
- Dependency vulnerability checking
- Project-wide analysis and summaries

**Use Cases**:
- Code review automation
- Security auditing
- Technical debt assessment
- CI/CD quality gates
- Codebase health monitoring

**Quick Start**:
```bash
cd code-analyzer
npm install
npm run build
npm start
```

**Documentation**: [code-analyzer/README.md](./code-analyzer/README.md)

---

### 3. Deployment Automation (`deployment/`)

**Description**: Multi-cloud deployment automation with CI/CD integration.

**Features**:
- **AWS**: EC2, ECS, Lambda, S3 deployment and management
- **Kubernetes**: Pod, deployment, service, and job operations
- **CI/CD**: GitHub Actions, GitLab CI, Jenkins integration
- Unified resource management across cloud providers

**Use Cases**:
- Automated application deployment
- Infrastructure management
- CI/CD pipeline orchestration
- Multi-cloud operations
- Kubernetes cluster management

**Quick Start**:
```bash
cd deployment
npm install
npm run build
npm start
```

**Documentation**: [deployment/README.md](./deployment/README.md)

---

### 4. AI Assistant (`ai-assistant/`)

**Description**: Enhanced AI assistance with multi-model support and context management.

**Features**:
- **Multi-Model**: Claude, GPT, and Gemini support
- Conversation management with history
- Context management for enhanced prompts
- Model comparison tool
- Token usage tracking

**Use Cases**:
- Building AI-powered applications
- Comparing AI model responses
- Multi-turn conversations with context
- AI-assisted development
- Content generation

**Quick Start**:
```bash
cd ai-assistant
npm install
npm run build
npm start
```

**Documentation**: [ai-assistant/README.md](./ai-assistant/README.md)

---

## Installation

Install all servers:

```bash
# Install dependencies for all servers
for dir in project-manager code-analyzer deployment ai-assistant; do
  cd $dir
  npm install
  npm run build
  cd ..
done
```

## Configuration

Each server requires its own configuration. Copy the `.env.example` file in each server directory and configure the necessary credentials.

### Project Manager
```env
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=your-jira-token
LINEAR_API_KEY=your-linear-key
GITHUB_TOKEN=your-github-token
```

### Code Analyzer
No external API keys required. Works out of the box for local code analysis.

### Deployment
```env
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
KUBECONFIG=/path/to/kubeconfig
GITHUB_TOKEN=your-github-token
GITLAB_TOKEN=your-gitlab-token
JENKINS_URL=https://jenkins.example.com
JENKINS_USER=your-username
JENKINS_TOKEN=your-jenkins-token
```

### AI Assistant
```env
ANTHROPIC_API_KEY=your-anthropic-key
OPENAI_API_KEY=your-openai-key
GOOGLE_API_KEY=your-google-key
```

## Testing

Run tests for all servers:

```bash
# Test all servers
for dir in project-manager code-analyzer deployment ai-assistant; do
  echo "Testing $dir..."
  cd $dir
  npm test
  cd ..
done
```

## Architecture

All servers follow the same architecture:

```
server-name/
├── src/
│   └── index.ts          # Main server implementation
├── tests/
│   └── *.test.ts         # Test files
├── dist/                 # Compiled JavaScript (generated)
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── jest.config.js        # Test configuration
├── .env.example          # Environment variables template
└── README.md             # Server documentation
```

## Common Patterns

All servers implement:
- **MCP Protocol**: Full compliance with Model Context Protocol specification
- **TypeScript**: Type-safe implementation with strict mode
- **Error Handling**: Comprehensive error handling with structured responses
- **Testing**: Unit tests with Jest
- **Documentation**: Detailed README with examples

## Integration Examples

### Using with Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "project-manager": {
      "command": "node",
      "args": ["/path/to/custom-servers/project-manager/dist/index.js"]
    },
    "code-analyzer": {
      "command": "node",
      "args": ["/path/to/custom-servers/code-analyzer/dist/index.js"]
    },
    "deployment": {
      "command": "node",
      "args": ["/path/to/custom-servers/deployment/dist/index.js"],
      "env": {
        "AWS_ACCESS_KEY_ID": "your-key",
        "AWS_SECRET_ACCESS_KEY": "your-secret"
      }
    },
    "ai-assistant": {
      "command": "node",
      "args": ["/path/to/custom-servers/ai-assistant/dist/index.js"],
      "env": {
        "ANTHROPIC_API_KEY": "your-key"
      }
    }
  }
}
```

### Using Programmatically

```typescript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// Connect to a server
const transport = new StdioClientTransport({
  command: "node",
  args: ["./custom-servers/project-manager/dist/index.js"],
});

const client = new Client({
  name: "my-app",
  version: "1.0.0",
}, {
  capabilities: {},
});

await client.connect(transport);

// Call a tool
const result = await client.callTool({
  name: "create_task",
  arguments: {
    title: "Implement new feature",
    description: "Add authentication",
    priority: "high",
  },
});
```

## Use Case Scenarios

### Scenario 1: Complete Development Workflow

1. **Code Analysis**: Check code quality and security
   ```typescript
   // Analyze codebase
   code-analyzer.analyze_directory({ directory: "./src" })
   code-analyzer.scan_directory_security({ directory: "./src" })
   ```

2. **Project Management**: Track tasks and milestones
   ```typescript
   // Create tasks from analysis results
   project-manager.create_task({
     title: "Fix security vulnerability",
     priority: "critical"
   })
   ```

3. **Deployment**: Deploy to production
   ```typescript
   // Deploy to Kubernetes
   deployment.k8s_update_deployment({
     name: "api",
     namespace: "production",
     image: "myapp:v2.0"
   })
   ```

4. **AI Assistance**: Get help and documentation
   ```typescript
   // Ask AI for help
   ai-assistant.chat({
     message: "How do I implement rate limiting?",
     provider: "claude"
   })
   ```

### Scenario 2: CI/CD Pipeline Integration

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Analyze Code
        run: |
          node code-analyzer/dist/index.js analyze_directory --directory=./src

  deploy:
    needs: analyze
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Kubernetes
        run: |
          node deployment/dist/index.js k8s_update_deployment \
            --name=api --namespace=production --image=${{ github.sha }}
```

## Performance

All servers are designed for production use with:
- Async/await throughout for non-blocking operations
- Efficient data structures and algorithms
- Minimal dependencies
- Memory-efficient operation
- Fast startup times

## Security

Security considerations:
- **Credentials**: Never commit API keys or secrets
- **Environment Variables**: Use `.env` files (excluded from git)
- **Input Validation**: All inputs validated with Zod schemas
- **Error Messages**: Sanitized to prevent information leakage
- **Dependencies**: Regular security audits with `npm audit`

## Contributing

To add a new custom server:

1. Create a new directory in `custom-servers/`
2. Copy structure from existing servers
3. Implement MCP protocol with required tools
4. Add comprehensive tests
5. Document in README.md

## Troubleshooting

### Server won't start
- Check that all dependencies are installed: `npm install`
- Verify TypeScript is compiled: `npm run build`
- Check for syntax errors in configuration

### Authentication errors
- Verify API keys are correctly set in `.env`
- Check that environment variables are loaded
- Confirm API key has necessary permissions

### Connection issues
- Ensure server is running on stdio
- Check MCP client configuration
- Verify file paths are absolute

## License

MIT

## Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check individual server README files
- Review MCP documentation: https://modelcontextprotocol.io
