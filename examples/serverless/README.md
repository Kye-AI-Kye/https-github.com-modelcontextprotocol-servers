# Serverless Functions with MCP

Deploy MCP-powered serverless functions on AWS Lambda, Vercel, and Cloudflare Workers.

## Platforms

- AWS Lambda
- Vercel Functions
- Cloudflare Workers
- Google Cloud Functions
- Azure Functions

## Features

- On-demand MCP server initialization
- Cold start optimization
- Environment variable management
- Error handling
- Logging and monitoring

## Quick Start

### AWS Lambda
```bash
cd aws-lambda
npm install
npm run deploy
```

### Vercel
```bash
cd vercel
vercel deploy
```

### Cloudflare Workers
```bash
cd cloudflare
wrangler deploy
```

## Example Function

```javascript
export async function handler(event) {
  const mcpClient = await initMCP();
  const result = await mcpClient.callTool({
    name: 'read_file',
    arguments: { path: event.path }
  });
  return { statusCode: 200, body: result };
}
```
