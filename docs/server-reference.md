# MCP Server Reference

Comprehensive reference for all available Model Context Protocol servers.

## Table of Contents

- [Official Reference Servers](#official-reference-servers)
- [Development & Version Control](#development--version-control)
- [Databases](#databases)
- [Cloud Platforms](#cloud-platforms)
- [Communication & Collaboration](#communication--collaboration)
- [Web & Browser Automation](#web--browser-automation)
- [File & Data Management](#file--data-management)
- [AI & Machine Learning](#ai--machine-learning)
- [Business & Enterprise](#business--enterprise)
- [Community Servers](#community-servers)

## Official Reference Servers

### Everything Server
**Purpose**: Comprehensive reference implementation showcasing all MCP features

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-everything
```

**Configuration**:
```json
{
  "everything": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-everything"]
  }
}
```

**Features**:
- All MCP protocol capabilities
- Example prompts
- Example resources
- Example tools
- Testing and development reference

**Use Cases**: Development, testing, learning MCP protocol

---

### Filesystem Server
**Purpose**: Secure file operations with configurable access controls

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-filesystem
```

**Configuration**:
```json
{
  "filesystem": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "/allowed/directory/path"
    ]
  }
}
```

**Features**:
- Read files and directories
- Write and edit files
- Create and delete files
- Directory listing
- File search
- Access control restrictions

**Tools**:
- `read_file` - Read file contents
- `write_file` - Write to file
- `list_directory` - List directory contents
- `create_directory` - Create new directory
- `move_file` - Move/rename files
- `search_files` - Search for files

**Security**: Restricted to configured directory paths

**Use Cases**: Document management, code editing, file operations

---

### Git Server
**Purpose**: Repository reading, searching, and manipulation

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-git
```

**Configuration**:
```json
{
  "git": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-git"]
  }
}
```

**Features**:
- Repository status and information
- Commit history
- Diff viewing
- Branch operations
- File search in repository
- Blame and log analysis

**Tools**:
- `git_status` - Show repository status
- `git_diff` - View differences
- `git_log` - View commit history
- `git_show` - Show commit details
- `git_search` - Search repository content

**Use Cases**: Code review, repository analysis, version control operations

---

### Memory Server
**Purpose**: Knowledge graph-based persistent memory system

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-memory
```

**Configuration**:
```json
{
  "memory": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-memory"]
  }
}
```

**Features**:
- Store and retrieve information
- Knowledge graph relationships
- Semantic search
- Context persistence across sessions
- Entity and relationship management

**Tools**:
- `store_memory` - Save information
- `retrieve_memory` - Query stored knowledge
- `relate_entities` - Create relationships
- `search_memory` - Semantic search

**Use Cases**: Long-term context, knowledge management, personalization

---

### Fetch Server
**Purpose**: Web content retrieval and conversion optimized for LLM usage

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-fetch
```

**Configuration**:
```json
{
  "fetch": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-fetch"]
  }
}
```

**Features**:
- HTTP/HTTPS requests
- HTML to markdown conversion
- Content extraction
- robots.txt compliance
- User-agent customization

**Tools**:
- `fetch_url` - Retrieve web content
- `fetch_html` - Get raw HTML
- `fetch_markdown` - Get converted markdown

**Use Cases**: Web scraping, content analysis, research

---

### Sequential Thinking Server
**Purpose**: Dynamic problem-solving through reflective thought sequences

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-sequential-thinking
```

**Configuration**:
```json
{
  "sequential-thinking": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"]
  }
}
```

**Features**:
- Step-by-step reasoning
- Thought process tracking
- Decision tree exploration
- Problem decomposition

**Use Cases**: Complex problem solving, planning, analysis

---

### Time Server
**Purpose**: Time and timezone conversion utilities

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-time
```

**Configuration**:
```json
{
  "time": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-time"]
  }
}
```

**Features**:
- Current time in any timezone
- Timezone conversion
- Time calculations
- Date formatting

**Tools**:
- `get_current_time` - Get current time
- `convert_timezone` - Convert between timezones
- `calculate_time_diff` - Calculate time differences

**Use Cases**: Scheduling, international coordination, time tracking

## Development & Version Control

### GitHub Server
**Purpose**: GitHub API integration for repositories, issues, and PRs

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-github
```

**Configuration**:
```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": {
      "GITHUB_TOKEN": "your-token-here"
    }
  }
}
```

**Features**:
- Repository operations
- Issue management
- Pull request operations
- Code search
- Workflow management

**Tools**:
- `create_issue` - Create GitHub issue
- `list_issues` - List repository issues
- `create_pull_request` - Create PR
- `search_code` - Search code
- `get_file_contents` - Read repository files

**Required**: GitHub personal access token

**Use Cases**: Issue tracking, code review, repository management

---

### GitLab Server
**Purpose**: GitLab API integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-gitlab
```

**Configuration**:
```json
{
  "gitlab": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-gitlab"],
    "env": {
      "GITLAB_TOKEN": "your-token-here",
      "GITLAB_URL": "https://gitlab.com"
    }
  }
}
```

**Features**: Similar to GitHub server for GitLab

**Use Cases**: GitLab project management, CI/CD integration

## Databases

### PostgreSQL Server
**Purpose**: PostgreSQL database operations

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-postgres
```

**Configuration**:
```json
{
  "postgres": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-postgres"],
    "env": {
      "DATABASE_URL": "postgresql://user:password@host:port/database"
    }
  }
}
```

**Features**:
- Execute SQL queries
- Schema inspection
- Table management
- Query building assistance

**Tools**:
- `query` - Execute SQL query
- `list_tables` - List database tables
- `describe_table` - Get table schema
- `execute_transaction` - Run transactions

**Security**: Read-only mode available

**Use Cases**: Database queries, data analysis, schema exploration

---

### SQLite Server
**Purpose**: SQLite database operations

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-sqlite
```

**Configuration**:
```json
{
  "sqlite": {
    "command": "npx",
    "args": [
      "-y",
      "@modelcontextprotocol/server-sqlite",
      "--db-path", "/path/to/database.db"
    ]
  }
}
```

**Features**: Similar to PostgreSQL server for SQLite databases

**Use Cases**: Local database operations, embedded databases

---

### MySQL Server
**Purpose**: MySQL/MariaDB database operations

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-mysql
```

**Configuration**:
```json
{
  "mysql": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-mysql"],
    "env": {
      "MYSQL_HOST": "localhost",
      "MYSQL_USER": "user",
      "MYSQL_PASSWORD": "password",
      "MYSQL_DATABASE": "dbname"
    }
  }
}
```

**Use Cases**: MySQL database operations and queries

---

### MongoDB Server
**Purpose**: MongoDB database operations

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-mongodb
```

**Configuration**:
```json
{
  "mongodb": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-mongodb"],
    "env": {
      "MONGODB_URI": "mongodb://localhost:27017/mydb"
    }
  }
}
```

**Features**:
- Document queries
- Collection management
- Aggregation pipelines

**Use Cases**: NoSQL database operations, document queries

## Cloud Platforms

### AWS Server
**Purpose**: AWS service integration (Lambda, ECS, EKS, S3, etc.)

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-aws
```

**Configuration**:
```json
{
  "aws": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-aws"],
    "env": {
      "AWS_ACCESS_KEY_ID": "your-key",
      "AWS_SECRET_ACCESS_KEY": "your-secret",
      "AWS_REGION": "us-east-1"
    }
  }
}
```

**Features**:
- Lambda function management
- ECS/EKS operations
- S3 bucket operations
- CloudWatch logs

**Use Cases**: AWS resource management, serverless operations

---

### Google Cloud Server
**Purpose**: Google Cloud Platform integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-gcp
```

**Configuration**:
```json
{
  "gcp": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-gcp"],
    "env": {
      "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/credentials.json"
    }
  }
}
```

**Features**:
- Cloud Storage operations
- Compute Engine management
- BigQuery queries
- Cloud Functions

**Use Cases**: GCP resource management, data operations

---

### Azure Server
**Purpose**: Microsoft Azure integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-azure
```

**Configuration**:
```json
{
  "azure": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-azure"],
    "env": {
      "AZURE_SUBSCRIPTION_ID": "your-subscription-id",
      "AZURE_TENANT_ID": "your-tenant-id"
    }
  }
}
```

**Use Cases**: Azure resource management, cloud operations

## Communication & Collaboration

### Slack Server
**Purpose**: Slack workspace integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-slack
```

**Configuration**:
```json
{
  "slack": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-slack"],
    "env": {
      "SLACK_BOT_TOKEN": "xoxb-your-token",
      "SLACK_APP_TOKEN": "xapp-your-token"
    }
  }
}
```

**Features**:
- Send messages
- Read channel history
- User management
- File uploads

**Use Cases**: Team communication, notifications, bot operations

---

### Discord Server
**Purpose**: Discord server integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-discord
```

**Configuration**:
```json
{
  "discord": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-discord"],
    "env": {
      "DISCORD_TOKEN": "your-bot-token"
    }
  }
}
```

**Use Cases**: Discord bot operations, community management

---

### Email Server
**Purpose**: Email operations (SMTP/IMAP)

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-email
```

**Configuration**:
```json
{
  "email": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-email"],
    "env": {
      "SMTP_HOST": "smtp.gmail.com",
      "SMTP_USER": "your-email@gmail.com",
      "SMTP_PASSWORD": "your-password"
    }
  }
}
```

**Use Cases**: Email automation, inbox management

## Web & Browser Automation

### Puppeteer Server
**Purpose**: Browser automation and web scraping

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-puppeteer
```

**Configuration**:
```json
{
  "puppeteer": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-puppeteer"]
  }
}
```

**Features**:
- Page navigation
- Screenshot capture
- Form interaction
- JavaScript execution
- PDF generation

**Tools**:
- `navigate` - Navigate to URL
- `screenshot` - Capture screenshot
- `click` - Click element
- `fill_form` - Fill form fields
- `get_content` - Extract page content

**Use Cases**: Web automation, testing, data extraction

---

### Playwright Server
**Purpose**: Cross-browser automation

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-playwright
```

**Features**: Similar to Puppeteer with multi-browser support

**Use Cases**: Cross-browser testing, automation

## File & Data Management

### Google Drive Server
**Purpose**: Google Drive integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-gdrive
```

**Configuration**:
```json
{
  "gdrive": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-gdrive"],
    "env": {
      "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/credentials.json"
    }
  }
}
```

**Features**:
- File upload/download
- Folder management
- Search files
- Share permissions

**Use Cases**: Cloud file management, document collaboration

---

### Dropbox Server
**Purpose**: Dropbox integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-dropbox
```

**Use Cases**: File storage and sharing operations

## Business & Enterprise

### Salesforce Server
**Purpose**: Salesforce CRM integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-salesforce
```

**Configuration**:
```json
{
  "salesforce": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-salesforce"],
    "env": {
      "SALESFORCE_USERNAME": "your-username",
      "SALESFORCE_PASSWORD": "your-password",
      "SALESFORCE_TOKEN": "your-security-token"
    }
  }
}
```

**Use Cases**: CRM operations, sales data analysis

---

### Jira Server
**Purpose**: Atlassian Jira integration

**Installation**:
```bash
npm install -g @modelcontextprotocol/server-jira
```

**Configuration**:
```json
{
  "jira": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-jira"],
    "env": {
      "JIRA_URL": "https://your-domain.atlassian.net",
      "JIRA_EMAIL": "your-email",
      "JIRA_API_TOKEN": "your-token"
    }
  }
}
```

**Use Cases**: Project management, issue tracking

## Community Servers

The MCP community has created hundreds of additional servers. Popular community servers include:

- **Linear** - Linear project management
- **Notion** - Notion workspace integration
- **Airtable** - Airtable base operations
- **Stripe** - Payment processing
- **Twilio** - SMS and communication
- **OpenAI** - OpenAI API integration
- **Anthropic** - Claude API integration
- **HuggingFace** - Model hub integration

See the [Community Servers List](https://github.com/modelcontextprotocol/servers#community-servers) for the full catalog.

## Server Selection Guide

### Choose Based on Your Needs

**For Development:**
- Filesystem, Git, GitHub/GitLab

**For Data Analysis:**
- PostgreSQL, SQLite, MySQL, BigQuery

**For Content Management:**
- Filesystem, Google Drive, Fetch, Puppeteer

**For Communication:**
- Slack, Discord, Email

**For Cloud Operations:**
- AWS, GCP, Azure

**For Business Operations:**
- Salesforce, Jira, Asana

## Next Steps

- [Configuration Guide](configuration.md) - Configure your servers
- [Custom Development](custom-server-development.md) - Build your own
- [Examples](examples/) - See servers in action
- [Best Practices](best-practices.md) - Use servers effectively

## Contributing

Know a server that should be listed? [Submit a PR](https://github.com/modelcontextprotocol/servers) or open an issue!
