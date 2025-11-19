# Google Drive MCP Server

MCP server for interacting with Google Drive (reference implementation).

## Features

- File search
- File reading and export
- Drive resource listing

## Setup

### Prerequisites

1. Set up Google Cloud Project
2. Enable Google Drive API
3. Configure OAuth credentials

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "google-drive": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-gdrive"]
    }
  }
}
```

## License

MIT

**Note**: This is a reference implementation that requires Google OAuth authentication setup for production use.
