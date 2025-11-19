# GitHub MCP Server

MCP server for GitHub API integration, enabling repository management, file operations, and issue/PR handling.

## Features

- **File Operations**: Create and update files in repositories
- **Repository Management**: Search, fork, and manage repositories
- **Issues**: Create and manage issues
- **Pull Requests**: Create and manage pull requests
- **Branches**: Create and manage branches

## Tools

### create_or_update_file
Create or update a file in a repository.

**Parameters:**
- `owner` (required): Repository owner
- `repo` (required): Repository name
- `path` (required): File path
- `content` (required): File content
- `message` (required): Commit message
- `branch` (optional): Branch name (default: main)

### search_repositories
Search for GitHub repositories.

**Parameters:**
- `query` (required): Search query

### create_issue
Create a new issue.

**Parameters:**
- `owner` (required): Repository owner
- `repo` (required): Repository name
- `title` (required): Issue title
- `body` (optional): Issue body

### create_pull_request
Create a new pull request.

**Parameters:**
- `owner` (required): Repository owner
- `repo` (required): Repository name
- `title` (required): PR title
- `body` (optional): PR body
- `head` (required): Branch to merge from
- `base` (required): Branch to merge into

### fork_repository
Fork a repository.

**Parameters:**
- `owner` (required): Repository owner
- `repo` (required): Repository name

## Setup

### Prerequisites

1. Generate a GitHub Personal Access Token at https://github.com/settings/tokens
2. Grant appropriate permissions (repo, workflow, etc.)

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "your-token-here"
      }
    }
  }
}
```

## License

MIT
