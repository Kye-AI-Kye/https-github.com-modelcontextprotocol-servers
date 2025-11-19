# MCP Configuration Examples

Pre-built MCP server configurations for different use cases.

## Available Configurations

### 1. Minimal Configuration (`minimal-config.json`)

**Best for:**
- Getting started with MCP
- Simple projects
- Learning the basics
- Minimal dependencies

**Included Servers:**
- **filesystem** - Basic file access
- **memory** - Persistent memory
- **fetch** - HTTP requests

**Setup:**
```bash
cp minimal-config.json ~/.config/claude/mcp_config.json
```

**No API keys required!** This configuration works out of the box.

---

### 2. Developer Configuration (`developer-config.json`)

**Best for:**
- Full-stack development
- Web application projects
- Team collaboration
- CI/CD workflows

**Included Servers:**
- **filesystem** - Comprehensive file access
- **github** - GitHub integration
- **gitlab** - GitLab integration
- **postgres** - PostgreSQL database
- **sqlite** - SQLite database
- **docker** - Container management
- **sentry** - Error tracking
- **slack** - Team communication
- **brave-search** - Web search
- **puppeteer** - Browser automation
- **memory** - Knowledge persistence
- **sequential-thinking** - Enhanced reasoning
- **fetch** - API interactions

**Required Environment Variables:**
```bash
GITHUB_TOKEN=ghp_...
GITLAB_TOKEN=glpat-...
GITLAB_API_URL=https://gitlab.com/api/v4
POSTGRES_CONNECTION_STRING=postgresql://...
SQLITE_DB_PATH=/path/to/db.sqlite
SENTRY_AUTH_TOKEN=sntrys_...
SENTRY_ORG=your-org
SLACK_BOT_TOKEN=xoxb-...
SLACK_TEAM_ID=T...
BRAVE_API_KEY=BSA_...
```

**Setup:**
```bash
# 1. Copy configuration
cp developer-config.json ~/.config/claude/mcp_config.json

# 2. Set up environment variables
cp ../.env.example ../.env
nano ../.env  # Add your credentials

# 3. Validate configuration
node ../validate-mcp-config.js ~/.config/claude/mcp_config.json
```

---

### 3. Data Science Configuration (`data-science-config.json`)

**Best for:**
- Data analysis
- Machine learning projects
- Research work
- Data pipeline development

**Included Servers:**
- **filesystem** - Access to data directories
- **postgres** - Data warehousing
- **sqlite** - Local databases
- **google-drive** - Dataset storage
- **aws** - S3 for large datasets
- **brave-search** - Research
- **fetch** - API data collection
- **puppeteer** - Web scraping
- **memory** - Experiment tracking
- **sequential-thinking** - Analysis reasoning
- **github** - Version control

**Required Environment Variables:**
```bash
POSTGRES_CONNECTION_STRING=postgresql://...
SQLITE_DB_PATH=/path/to/data.db
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=...
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
BRAVE_API_KEY=BSA_...
GITHUB_TOKEN=ghp_...
```

**Setup:**
```bash
# 1. Create data directories
mkdir -p ~/data ~/notebooks ~/datasets ~/models

# 2. Copy configuration
cp data-science-config.json ~/.config/claude/mcp_config.json

# 3. Configure credentials
cp ../.env.example ../.env
nano ../.env

# 4. Validate
python ../validate-mcp-config.py ~/.config/claude/mcp_config.json
```

**Recommended Directory Structure:**
```
~/
├── data/           # Raw data files
├── notebooks/      # Jupyter notebooks
├── datasets/       # Processed datasets
├── models/         # Trained models
└── experiments/    # Experiment results
```

---

### 4. DevOps Configuration (`devops-config.json`)

**Best for:**
- Infrastructure management
- Cloud operations
- CI/CD pipelines
- System administration

**Included Servers:**
- **filesystem** - Infrastructure as Code files
- **docker** - Container orchestration
- **kubernetes** - Cluster management
- **aws** - Cloud infrastructure
- **github** - CI/CD pipelines
- **gitlab** - GitLab pipelines
- **postgres** - Database administration
- **sentry** - Monitoring
- **slack** - Team notifications
- **memory** - Infrastructure knowledge
- **fetch** - API health checks
- **sequential-thinking** - Problem solving

**Required Environment Variables:**
```bash
KUBECONFIG=/path/to/.kube/config
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
GITHUB_TOKEN=ghp_...
GITLAB_TOKEN=glpat-...
GITLAB_API_URL=https://gitlab.com/api/v4
POSTGRES_CONNECTION_STRING=postgresql://...
SENTRY_AUTH_TOKEN=sntrys_...
SENTRY_ORG=your-org
SLACK_BOT_TOKEN=xoxb-...
SLACK_TEAM_ID=T...
```

**Setup:**
```bash
# 1. Create infrastructure directories
mkdir -p ~/infrastructure ~/terraform ~/ansible

# 2. Copy configuration
cp devops-config.json ~/.config/claude/mcp_config.json

# 3. Configure credentials
cp ../.env.example ../.env
nano ../.env

# 4. Validate
node ../validate-mcp-config.js ~/.config/claude/mcp_config.json
```

**Infrastructure Directory Structure:**
```
~/infrastructure/
├── terraform/      # Terraform configs
├── ansible/        # Ansible playbooks
├── kubernetes/     # K8s manifests
├── docker/         # Dockerfiles
└── scripts/        # Automation scripts
```

---

## Customizing Configurations

### Add a Server

1. Edit your configuration file
2. Add server definition:
```json
{
  "mcpServers": {
    "existing-server": { ... },
    "new-server": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-name"],
      "description": "What this server does",
      "env": {
        "API_KEY": "${MY_API_KEY}"
      }
    }
  }
}
```
3. Add required environment variables to `.env`
4. Validate: `node ../validate-mcp-config.js your-config.json`

### Remove a Server

Simply delete the server's entire configuration block.

### Modify Server Settings

1. Edit the server's configuration
2. Common modifications:
   - Change filesystem paths
   - Update environment variable names
   - Adjust command arguments
3. Re-validate after changes

## Environment Variable Management

### Method 1: .env File (Recommended)

```bash
# Create .env in project root
cp ../.env.example ../.env

# Edit with your values
nano ../.env

# Source before using
source ../.env
```

### Method 2: Shell RC File

```bash
# Add to ~/.bashrc or ~/.zshrc
echo 'export GITHUB_TOKEN=ghp_...' >> ~/.bashrc
source ~/.bashrc
```

### Method 3: Secret Manager

**Using pass (Unix password manager):**
```bash
# Store secret
pass insert mcp/github_token

# Retrieve in config
export GITHUB_TOKEN=$(pass show mcp/github_token)
```

**Using 1Password CLI:**
```bash
export GITHUB_TOKEN=$(op read "op://vault/item/field")
```

## Platform-Specific Setup

### macOS

```bash
# Claude Desktop config location
~/.config/claude/mcp_config.json

# Or use Claude's default location
~/Library/Application Support/Claude/mcp_config.json
```

### Linux

```bash
# Standard location
~/.config/claude/mcp_config.json

# Alternative location
~/.claude/mcp_config.json
```

### Windows

```powershell
# AppData location
%APPDATA%\Claude\mcp_config.json

# Or
C:\Users\YourName\AppData\Roaming\Claude\mcp_config.json
```

### VS Code Extension

```bash
# Copy to workspace
cp developer-config.json .vscode/mcp_settings.json

# Or use VS Code settings UI
# Preferences > Settings > Search "MCP" > Edit in settings.json
```

## Validation

Always validate configurations before use:

```bash
# Node.js validator
node ../validate-mcp-config.js your-config.json

# Python validator
python ../validate-mcp-config.py your-config.json

# Check specific config
node ../validate-mcp-config.js minimal-config.json
```

## Testing Configurations

### Test Individual Server

```bash
# Test filesystem server
npx -y @modelcontextprotocol/server-filesystem /tmp

# Test GitHub server (requires token)
GITHUB_PERSONAL_ACCESS_TOKEN=$GITHUB_TOKEN \
  npx -y @modelcontextprotocol/server-github
```

### Test Full Configuration

1. Copy config to Claude directory
2. Restart Claude
3. Check Claude's logs for errors
4. Try using each server's capabilities

## Common Issues

### Server Won't Start

**Problem:** Server command not found
**Solution:** Ensure Node.js is installed and `npx` is in PATH

**Problem:** Missing environment variable
**Solution:** Check `.env` file and ensure variables are exported

**Problem:** Permission denied
**Solution:** Check file/directory permissions

### Invalid Configuration

**Problem:** JSON syntax error
**Solution:** Use a JSON validator or linter

**Problem:** Missing required field
**Solution:** Check example configs for required fields

**Problem:** Invalid path
**Solution:** Use absolute paths or proper environment variables

### Authentication Errors

**Problem:** Invalid API key
**Solution:** Regenerate API key and update `.env`

**Problem:** Insufficient permissions
**Solution:** Grant required scopes/permissions

**Problem:** Token expired
**Solution:** Create new token

## Security Checklist

Before deploying your configuration:

- [ ] All secrets use environment variable substitution
- [ ] `.env` file is in `.gitignore`
- [ ] API keys have minimum required permissions
- [ ] Filesystem access is limited to necessary directories
- [ ] Two-factor authentication enabled on all accounts
- [ ] Configuration validated successfully
- [ ] Credentials not committed to version control
- [ ] Separate dev/prod credentials configured
- [ ] Regular credential rotation scheduled
- [ ] Access logs monitoring enabled

## Support

### Documentation
- Main guide: `../MCP_CONFIGURATION_GUIDE.md`
- Security guide: `../SECURITY_BEST_PRACTICES.md`
- Environment template: `../.env.example`

### Tools
- Validator (Node.js): `../validate-mcp-config.js`
- Validator (Python): `../validate-mcp-config.py`

### Community
- GitHub Issues
- Discord Community
- Stack Overflow (tag: mcp)

## Contributing

Have a useful configuration? Share it!

1. Create your config in this directory
2. Document required environment variables
3. Add security considerations
4. Include use case description
5. Submit pull request

## License

These configuration examples are provided as-is for use with MCP servers.
