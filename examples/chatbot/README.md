# AI Chatbot with MCP Integration

An intelligent chatbot that uses MCP servers to access various data sources and perform actions.

## Features

- Natural language understanding
- File system access via MCP
- Database queries via MCP
- GitHub integration via MCP
- Slack integration via MCP
- Context-aware responses
- Multi-turn conversations
- Action execution

## Architecture

```
User Input → AI Model → MCP Servers → Actions
              ↓              ↓           ↓
         Intent      Tool Selection   Execute
         Analysis    & Routing        & Return
```

## Capabilities

The chatbot can:
- Answer questions about files and code
- Query databases
- Create GitHub issues and PRs
- Send Slack messages
- Execute system commands
- Manage projects
- Retrieve documentation

## Quick Start

```bash
npm install
cp .env.example .env
# Add your API keys
npm start
```

## Usage

```javascript
const bot = new MCPChatbot({
  aiProvider: 'anthropic',
  apiKey: process.env.ANTHROPIC_API_KEY,
});

await bot.start();
```

## Example Conversations

**User:** "What files are in the src directory?"
**Bot:** *Uses MCP filesystem to list files*

**User:** "Show me recent commits"
**Bot:** *Uses MCP git to show commit history*

**User:** "Create an issue for this bug"
**Bot:** *Uses MCP GitHub to create issue*

## Configuration

See `.env.example` for required environment variables.
