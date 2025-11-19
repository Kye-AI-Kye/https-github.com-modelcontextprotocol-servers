# AI Assistant MCP Server

A comprehensive Model Context Protocol (MCP) server for enhanced AI assistance with multi-model support (Claude, GPT, Gemini), conversation management, and context handling.

## Features

- **Multi-Model Support**: Interact with Claude, GPT, and Gemini models
- **Conversation Management**: Create and manage multi-turn conversations
- **Context Management**: Add and manage context information for prompts
- **Model Comparison**: Compare responses from multiple AI models simultaneously
- **Token Usage Tracking**: Monitor token consumption across models
- **Persistent Conversations**: Maintain conversation history

## Installation

```bash
npm install
npm run build
```

## Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Configure your API keys:

```env
# Anthropic (Claude) Configuration
ANTHROPIC_API_KEY=your-anthropic-api-key

# OpenAI (GPT) Configuration
OPENAI_API_KEY=your-openai-api-key

# Google (Gemini) Configuration
GOOGLE_API_KEY=your-google-api-key
```

### Getting API Keys

**Anthropic (Claude)**:
1. Visit https://console.anthropic.com/
2. Sign up or log in
3. Go to API Keys section
4. Generate a new API key

**OpenAI (GPT)**:
1. Visit https://platform.openai.com/
2. Sign up or log in
3. Go to API Keys
4. Create new secret key

**Google (Gemini)**:
1. Visit https://makersuite.google.com/app/apikey
2. Sign in with Google account
3. Create API key

## Usage

Start the server:

```bash
npm start
```

Or in development mode:

```bash
npm run dev
```

## Available Tools

### Chat Operations

#### `chat`
Send a single message to an AI model and get a response.

**Parameters**:
- `message` (string, required): The message to send
- `provider` (string, required): AI model provider (`claude`, `gpt`, `gemini`)
- `model` (string, optional): Specific model name
- `temperature` (number, optional): Temperature for response generation (0-2, default: 1.0)
- `maxTokens` (number, optional): Maximum tokens in response (default: 4096)
- `useContext` (boolean, optional): Include global context in the prompt (default: false)

**Example**:
```json
{
  "message": "Explain quantum computing in simple terms",
  "provider": "claude",
  "temperature": 0.7,
  "maxTokens": 2000
}
```

**Response**:
```json
{
  "success": true,
  "response": {
    "content": "Quantum computing is...",
    "model": "claude-3-5-sonnet-20241022",
    "usage": {
      "promptTokens": 15,
      "completionTokens": 250,
      "totalTokens": 265
    },
    "timestamp": "2024-01-15T12:00:00.000Z"
  }
}
```

**Available Models**:
- **Claude**: `claude-3-5-sonnet-20241022`, `claude-3-opus-20240229`, `claude-3-haiku-20240307`
- **GPT**: `gpt-4-turbo-preview`, `gpt-4`, `gpt-3.5-turbo`
- **Gemini**: `gemini-pro`, `gemini-pro-vision`

### Conversation Management

#### `create_conversation`
Create a new conversation thread.

**Parameters**:
- `title` (string, required): Conversation title
- `model` (string, optional): Default model for this conversation

**Example**:
```json
{
  "title": "Project Planning Discussion",
  "model": "claude-3-5-sonnet-20241022"
}
```

#### `continue_conversation`
Continue an existing conversation with a new message.

**Parameters**:
- `conversationId` (string, required): Conversation ID
- `message` (string, required): The message to send
- `provider` (string, required): AI model provider
- `model` (string, optional): Model name (uses conversation default if not provided)
- `temperature` (number, optional): Temperature (default: 1.0)

**Example**:
```json
{
  "conversationId": "conv-1234567890",
  "message": "What are the next steps?",
  "provider": "claude"
}
```

#### `get_conversation`
Get conversation details and message history.

**Parameters**:
- `conversationId` (string, required): Conversation ID

**Returns**:
```json
{
  "success": true,
  "conversation": {
    "id": "conv-1234567890",
    "title": "Project Planning",
    "messages": [
      {
        "role": "user",
        "content": "Let's plan our project",
        "timestamp": "2024-01-15T12:00:00.000Z"
      },
      {
        "role": "assistant",
        "content": "I'd be happy to help...",
        "timestamp": "2024-01-15T12:00:05.000Z",
        "model": "claude-3-5-sonnet-20241022"
      }
    ],
    "model": "claude-3-5-sonnet-20241022",
    "createdAt": "2024-01-15T12:00:00.000Z",
    "updatedAt": "2024-01-15T12:00:05.000Z"
  }
}
```

#### `list_conversations`
List all conversations.

**Returns**:
```json
{
  "success": true,
  "conversations": [
    {
      "id": "conv-1234567890",
      "title": "Project Planning",
      "model": "claude-3-5-sonnet-20241022",
      "messageCount": 4,
      "createdAt": "2024-01-15T12:00:00.000Z",
      "updatedAt": "2024-01-15T12:30:00.000Z"
    }
  ],
  "count": 1
}
```

#### `delete_conversation`
Delete a conversation.

**Parameters**:
- `conversationId` (string, required): Conversation ID

#### `clear_conversation_history`
Clear all messages from a conversation.

**Parameters**:
- `conversationId` (string, required): Conversation ID

### Context Management

#### `add_context`
Add context information that can be included in prompts.

**Parameters**:
- `key` (string, required): Context key/identifier
- `value` (string, required): Context value/data
- `type` (string, optional): Context type (`file`, `data`, `instruction`, `reference`)
- `priority` (number, optional): Priority (1-10, higher is more important, default: 5)

**Example**:
```json
{
  "key": "project-requirements",
  "value": "Build a REST API with authentication and rate limiting",
  "type": "instruction",
  "priority": 9
}
```

**Context Types**:
- **file**: File contents or file-related information
- **data**: General data or facts
- **instruction**: Instructions or requirements
- **reference**: Reference materials or documentation

#### `get_context`
Get a specific context item.

**Parameters**:
- `key` (string, required): Context key

#### `list_context`
List all context items.

**Returns**:
```json
{
  "success": true,
  "contexts": [
    {
      "key": "tech-stack",
      "value": "Node.js, TypeScript, PostgreSQL",
      "type": "data",
      "priority": 7,
      "timestamp": "2024-01-15T12:00:00.000Z"
    }
  ],
  "count": 1
}
```

#### `remove_context`
Remove a context item.

**Parameters**:
- `key` (string, required): Context key

#### `clear_context`
Clear all context items.

### Model Comparison

#### `compare_models`
Send the same prompt to multiple AI models and compare responses.

**Parameters**:
- `message` (string, required): The message to send
- `providers` (array, required): List of providers to compare (`claude`, `gpt`, `gemini`)
- `useContext` (boolean, optional): Include global context (default: false)

**Example**:
```json
{
  "message": "What is the best way to implement authentication?",
  "providers": ["claude", "gpt", "gemini"]
}
```

**Response**:
```json
{
  "success": true,
  "comparison": [
    {
      "provider": "claude",
      "content": "For authentication, I recommend...",
      "model": "claude-3-5-sonnet-20241022",
      "usage": { "totalTokens": 250 }
    },
    {
      "provider": "gpt",
      "content": "The best approach for authentication is...",
      "model": "gpt-4-turbo-preview",
      "usage": { "totalTokens": 280 }
    },
    {
      "provider": "gemini",
      "content": "When implementing authentication...",
      "model": "gemini-pro",
      "usage": { "totalTokens": 0 }
    }
  ]
}
```

## Usage Examples

### Simple Chat

```json
{
  "tool": "chat",
  "arguments": {
    "message": "Write a function to calculate fibonacci numbers",
    "provider": "claude",
    "temperature": 0.5
  }
}
```

### Multi-Turn Conversation

1. **Create conversation**:
   ```json
   {
     "tool": "create_conversation",
     "arguments": {
       "title": "Code Review Session"
     }
   }
   ```

2. **Continue conversation**:
   ```json
   {
     "tool": "continue_conversation",
     "arguments": {
       "conversationId": "conv-123",
       "message": "Review this code for potential issues",
       "provider": "claude"
     }
   }
   ```

3. **Get conversation history**:
   ```json
   {
     "tool": "get_conversation",
     "arguments": {
       "conversationId": "conv-123"
     }
   }
   ```

### Using Context

1. **Add context**:
   ```json
   {
     "tool": "add_context",
     "arguments": {
       "key": "codebase-info",
       "value": "Using React 18 with TypeScript and Vite",
       "type": "data",
       "priority": 8
     }
   }
   ```

2. **Chat with context**:
   ```json
   {
     "tool": "chat",
     "arguments": {
       "message": "How should I structure my components?",
       "provider": "claude",
       "useContext": true
     }
   }
   ```

### Compare Models

```json
{
  "tool": "compare_models",
  "arguments": {
    "message": "Explain the difference between REST and GraphQL",
    "providers": ["claude", "gpt", "gemini"]
  }
}
```

## Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Architecture

The server is built using:
- **MCP SDK**: Official Model Context Protocol SDK
- **Anthropic SDK**: Claude API client
- **OpenAI SDK**: GPT API client
- **Google Generative AI**: Gemini API client
- **TypeScript**: Full type safety

## Token Usage and Costs

Different models have different pricing:

**Claude** (per 1M tokens):
- Input: $3.00 (Sonnet), $15.00 (Opus)
- Output: $15.00 (Sonnet), $75.00 (Opus)

**GPT** (per 1M tokens):
- Input: $10.00 (GPT-4), $1.00 (GPT-3.5)
- Output: $30.00 (GPT-4), $2.00 (GPT-3.5)

**Gemini**:
- Free tier available with rate limits
- Pay-as-you-go pricing for higher usage

The server tracks token usage in responses for cost monitoring.

## Best Practices

1. **Context Management**: Keep context focused and relevant
2. **Model Selection**: Choose models based on task complexity
   - Simple tasks: GPT-3.5, Claude Haiku
   - Complex reasoning: GPT-4, Claude Opus
   - Balanced: Claude Sonnet, GPT-4 Turbo
3. **Temperature**: Use lower temperatures (0.3-0.7) for factual responses, higher (0.8-1.5) for creative tasks
4. **Conversation Length**: Monitor conversation length to avoid token limits
5. **Error Handling**: Always check for errors in responses

## Production Considerations

For production deployment:

1. **Rate Limiting**: Implement rate limiting to control API costs
2. **Caching**: Cache common responses to reduce API calls
3. **Database**: Store conversations in a persistent database
4. **Authentication**: Add user authentication and authorization
5. **Monitoring**: Track API usage and costs
6. **Fallbacks**: Implement fallback models if primary model fails
7. **Streaming**: Consider implementing streaming for long responses

## Limitations

- Conversations stored in memory (use database for production)
- No streaming support (responses wait for completion)
- Limited error retry logic
- Token usage not tracked for Gemini (API limitation)
- Context limited to simple key-value pairs

## Future Enhancements

- [ ] Add streaming response support
- [ ] Implement persistent storage (PostgreSQL, MongoDB)
- [ ] Add conversation search functionality
- [ ] Support for images and multi-modal inputs
- [ ] Automatic context summarization for long conversations
- [ ] Cost tracking and budget alerts
- [ ] Support for more AI models (Llama, Mistral, etc.)
- [ ] Conversation branching and version control
- [ ] Prompt templates and presets

## License

MIT
