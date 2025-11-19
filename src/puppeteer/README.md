# Puppeteer MCP Server

MCP server for browser automation using Puppeteer, enabling web scraping, testing, and interaction.

## Features

- **Page Navigation**: Navigate to URLs with configurable launch options
- **Screenshots**: Capture full page or element-specific screenshots
- **Element Interaction**: Click, fill forms, select options, and hover over elements
- **JavaScript Execution**: Run custom scripts in the browser context
- **Console Logging**: Access browser console logs as resources

## Tools

### puppeteer_navigate
Navigate to a URL.

**Parameters:**
- `url` (required): URL to navigate to
- `launchOptions` (optional): Puppeteer launch options
- `allowDangerous` (optional): Allow dangerous launch options (default: false)

### puppeteer_screenshot
Take a screenshot of the current page or specific element.

**Parameters:**
- `name` (required): Name for the screenshot
- `selector` (optional): CSS selector for element to screenshot
- `width` (optional): Width in pixels (default: 800)
- `height` (optional): Height in pixels (default: 600)
- `encoded` (optional): Return as base64 data URI (default: false)

### puppeteer_click
Click an element on the page.

**Parameters:**
- `selector` (required): CSS selector for element to click

### puppeteer_fill
Fill out an input field.

**Parameters:**
- `selector` (required): CSS selector for input field
- `value` (required): Value to fill

### puppeteer_select
Select an option in a select element.

**Parameters:**
- `selector` (required): CSS selector for select element
- `value` (required): Value to select

### puppeteer_hover
Hover over an element.

**Parameters:**
- `selector` (required): CSS selector for element to hover

### puppeteer_evaluate
Execute JavaScript in the browser console.

**Parameters:**
- `script` (required): JavaScript code to execute

## Resources

- `console://logs`: Browser console logs
- `screenshot://{name}`: Captured screenshots

## Setup

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "puppeteer": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-puppeteer"]
    }
  }
}
```

## Environment Variables

- `PUPPETEER_LAUNCH_OPTIONS`: JSON string of default launch options
- `ALLOW_DANGEROUS`: Set to "true" to allow dangerous browser arguments
- `DOCKER_CONTAINER`: Set to "true" when running in Docker

## License

MIT
