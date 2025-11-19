# GitLab MCP Server

MCP server for GitLab API integration (reference implementation).

## Features

- Project search
- Issue creation
- Merge request management
- File operations

## Setup

### Prerequisites

1. Generate a GitLab Personal Access Token
2. Set environment variables

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "gitlab": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-gitlab"],
      "env": {
        "GITLAB_PERSONAL_ACCESS_TOKEN": "your-token-here",
        "GITLAB_API_URL": "https://gitlab.com/api/v4"
      }
    }
  }
}
```

## License

MIT

**Note**: This is a reference implementation that requires full GitLab API integration for production use.
