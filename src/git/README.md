# Git MCP Server

MCP server for Git repository operations, enabling read and search capabilities.

## Features

- **Repository Status**: Check working tree status
- **Diff Viewing**: See changes in files
- **Commit History**: Browse commit logs
- **Content Viewing**: Show commit or file contents
- **Code Search**: Search for patterns in tracked files

## Tools

### git_status
Get the status of the Git repository.

### git_diff
Show changes in the repository.

**Parameters:**
- `file` (optional): Specific file to diff

### git_log
Show commit history.

**Parameters:**
- `max_count` (optional): Maximum number of commits to show (default: 10)

### git_show
Show commit or file contents.

**Parameters:**
- `revision` (required): Revision to show (commit hash, branch, etc.)

### git_search
Search for patterns in tracked files.

**Parameters:**
- `pattern` (required): Pattern to search for

## Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git", "/path/to/repository"]
    }
  }
}
```

#### Direct Usage

```bash
npx @modelcontextprotocol/server-git /path/to/repository
```

If no path is provided, the current working directory is used.

## License

MIT
