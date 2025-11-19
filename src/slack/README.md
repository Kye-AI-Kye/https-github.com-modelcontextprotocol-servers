# Slack MCP Server

MCP server for integrating with Slack workspaces, enabling channel management, messaging, and user interactions.

## Features

- **Channel Management**: List and access channels
- **Messaging**: Post messages and reply to threads
- **Reactions**: Add emoji reactions to messages
- **Message History**: Retrieve channel messages and thread replies
- **User Management**: List users and get profile information

## Tools

### slack_list_channels
List public or pre-defined channels in the workspace.

**Parameters:**
- `limit` (optional): Maximum number of channels (default 100, max 200)
- `cursor` (optional): Pagination cursor

### slack_post_message
Post a new message to a Slack channel.

**Parameters:**
- `channel_id` (required): Channel ID
- `text` (required): Message text

### slack_reply_to_thread
Reply to a message thread.

**Parameters:**
- `channel_id` (required): Channel ID
- `thread_ts` (required): Parent message timestamp
- `text` (required): Reply text

### slack_add_reaction
Add an emoji reaction to a message.

**Parameters:**
- `channel_id` (required): Channel ID
- `timestamp` (required): Message timestamp
- `reaction` (required): Emoji name (without ::)

### slack_get_channel_history
Get recent messages from a channel.

**Parameters:**
- `channel_id` (required): Channel ID
- `limit` (optional): Number of messages (default 10)

### slack_get_thread_replies
Get all replies in a message thread.

**Parameters:**
- `channel_id` (required): Channel ID
- `thread_ts` (required): Parent message timestamp

### slack_get_users
List all users in the workspace.

**Parameters:**
- `limit` (optional): Maximum number of users (default 100, max 200)
- `cursor` (optional): Pagination cursor

### slack_get_user_profile
Get detailed profile information for a specific user.

**Parameters:**
- `user_id` (required): User ID

## Setup

### Prerequisites

1. Create a Slack App at https://api.slack.com/apps
2. Add OAuth scopes: `channels:read`, `chat:write`, `reactions:write`, `users:read`, `users.profile:read`
3. Install the app to your workspace
4. Get your Bot Token and Team ID

### Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "slack": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-slack"],
      "env": {
        "SLACK_BOT_TOKEN": "xoxb-your-bot-token",
        "SLACK_TEAM_ID": "T1234567890",
        "SLACK_CHANNEL_IDS": "C1234567890,C0987654321"
      }
    }
  }
}
```

### Environment Variables

- `SLACK_BOT_TOKEN` (required): Your Slack bot token
- `SLACK_TEAM_ID` (required): Your Slack team/workspace ID
- `SLACK_CHANNEL_IDS` (optional): Comma-separated list of specific channel IDs to use

## License

MIT
