"""MCP server for fetching web content."""

import asyncio
import os
from typing import Optional

import httpx
from bs4 import BeautifulSoup
from markdownify import markdownify
from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import Tool, TextContent


app = Server("fetch-server")

USER_AGENT = os.getenv("USER_AGENT", "Mozilla/5.0 (compatible; MCP-Fetch/1.0)")
PROXY_URL = os.getenv("PROXY_URL")


@app.list_tools()
async def list_tools() -> list[Tool]:
    """List available tools."""
    return [
        Tool(
            name="fetch",
            description="Fetches a URL from the internet and extracts its contents as markdown.",
            inputSchema={
                "type": "object",
                "properties": {
                    "url": {
                        "type": "string",
                        "description": "URL to fetch",
                    },
                    "max_length": {
                        "type": "integer",
                        "description": "Maximum length of content to return",
                    },
                    "start_index": {
                        "type": "integer",
                        "description": "Start index for content slice",
                    },
                    "raw": {
                        "type": "boolean",
                        "description": "Get raw content instead of markdown",
                    },
                },
                "required": ["url"],
            },
        )
    ]


@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[TextContent]:
    """Handle tool calls."""
    if name != "fetch":
        raise ValueError(f"Unknown tool: {name}")

    url = arguments["url"]
    max_length = arguments.get("max_length")
    start_index = arguments.get("start_index", 0)
    raw = arguments.get("raw", False)

    try:
        async with httpx.AsyncClient(
            follow_redirects=True,
            headers={"User-Agent": USER_AGENT},
            proxies=PROXY_URL,
        ) as client:
            response = await client.get(url)
            response.raise_for_status()

            if raw:
                content = response.text
            else:
                soup = BeautifulSoup(response.text, "html.parser")
                # Remove script and style elements
                for script in soup(["script", "style"]):
                    script.decompose()
                content = markdownify(str(soup))

            if max_length:
                content = content[start_index : start_index + max_length]
            elif start_index:
                content = content[start_index:]

            return [TextContent(type="text", text=content)]

    except Exception as e:
        return [TextContent(type="text", text=f"Error fetching URL: {str(e)}")]


async def main():
    """Run the server."""
    async with stdio_server() as (read_stream, write_stream):
        await app.run(read_stream, write_stream, app.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
