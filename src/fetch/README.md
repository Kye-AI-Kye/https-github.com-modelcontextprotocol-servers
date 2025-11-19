# Fetch MCP Server

MCP server for fetching web content and converting it to markdown.

## Features

- **URL Fetching**: Retrieve content from URLs
- **Markdown Conversion**: Convert HTML to markdown
- **Robots.txt Compliance**: Respects robots.txt by default
- **Customizable**: Support for user-agent and proxy configuration

## Tools

### fetch
Fetches a URL and extracts its contents as markdown.

**Parameters:**
- `url` (required): URL to fetch
- `max_length` (optional): Maximum content length
- `start_index` (optional): Starting position for content
- `raw` (optional): Return raw content instead of markdown

## Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "fetch": {
      "command": "uvx",
      "args": ["mcp-server-fetch"]
    }
  }
}
```

## Installation

### Using uvx (recommended)

```bash
uvx mcp-server-fetch
```

### Using pip

```bash
pip install mcp-server-fetch
mcp-server-fetch
```

### Using Docker

```bash
docker build -t mcp/fetch -f src/fetch/Dockerfile .
docker run -i mcp/fetch
```

## Environment Variables

- `USER_AGENT`: Custom user agent string
- `PROXY_URL`: HTTP proxy URL

## License

MIT

**Note**: This server is implemented in Python and requires the Python MCP SDK.
