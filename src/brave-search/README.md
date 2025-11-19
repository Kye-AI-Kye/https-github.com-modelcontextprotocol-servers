# Brave Search MCP Server

MCP server implementation for Brave Search API integration, providing web and local search capabilities.

## Features

- **Web Search**: General web queries with pagination support
- **Local Search**: Business and location discovery with automatic fallback to web results

## Tools

### brave_web_search
Performs web searches using Brave Search API.

**Parameters:**
- `query` (required): Search query (max 400 chars, 50 words)
- `count` (optional): Number of results (1-20, default 10)
- `offset` (optional): Pagination offset (max 9, default 0)

### brave_local_search
Searches for local businesses and places.

**Parameters:**
- `query` (required): Local search query (e.g., "pizza near Central Park")
- `count` (optional): Number of results (1-20, default 5)

Returns business information including names, addresses, ratings, phone numbers, and hours.

## Setup

### Get API Key

1. Visit [Brave Search API](https://brave.com/search/api/)
2. Sign up for an account
3. Select a plan (free tier includes 2,000 monthly queries)
4. Get your API key from the dashboard

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-brave-search"],
      "env": {
        "BRAVE_API_KEY": "YOUR_API_KEY_HERE"
      }
    }
  }
}
```

#### Docker

```bash
docker build -t mcp/brave-search -f src/brave-search/Dockerfile .
```

## License

MIT
