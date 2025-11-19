# Project Manager MCP Server

A comprehensive Model Context Protocol (MCP) server for project management with support for task tracking, milestones, dependencies, and integrations with popular project management platforms.

## Features

- **Task Management**: Create, update, and track tasks with priorities, dependencies, and labels
- **Milestone Tracking**: Organize tasks into milestones with automatic progress calculation
- **Project Analytics**: Get insights on completion rates, velocity, and task statistics
- **External Integrations**:
  - **Jira**: Fetch and create issues using JQL queries
  - **Linear**: Manage issues across teams
  - **GitHub Issues**: Track and create repository issues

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

Configure your integration credentials:

```env
# Jira Configuration
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=your-jira-api-token

# Linear Configuration
LINEAR_API_KEY=your-linear-api-key

# GitHub Configuration
GITHUB_TOKEN=your-github-token
```

### Getting API Credentials

**Jira**:
1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Create an API token
3. Use your Atlassian account email and the generated token

**Linear**:
1. Go to Settings > API > Personal API keys
2. Create a new API key

**GitHub**:
1. Go to Settings > Developer settings > Personal access tokens
2. Generate a new token with `repo` scope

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

### Task Management

#### `create_task`
Create a new task with title, description, priority, and optional dependencies.

**Parameters**:
- `title` (string, required): Task title
- `description` (string, required): Task description
- `priority` (string, required): Task priority (low, medium, high, critical)
- `assignee` (string, optional): Task assignee
- `dueDate` (string, optional): Due date in ISO format
- `dependencies` (array, optional): Array of task IDs this task depends on
- `labels` (array, optional): Task labels

**Example**:
```json
{
  "title": "Implement authentication",
  "description": "Add OAuth2 authentication to the API",
  "priority": "high",
  "assignee": "john@example.com",
  "dueDate": "2024-12-31T23:59:59Z",
  "labels": ["backend", "security"]
}
```

#### `update_task`
Update an existing task's status, priority, assignee, or due date.

**Parameters**:
- `id` (string, required): Task ID
- `status` (string, optional): New status (todo, in_progress, done, blocked)
- `priority` (string, optional): New priority
- `assignee` (string, optional): New assignee
- `dueDate` (string, optional): New due date

#### `get_task`
Get detailed information about a specific task.

**Parameters**:
- `id` (string, required): Task ID

#### `list_tasks`
List all tasks with optional filtering.

**Parameters**:
- `status` (string, optional): Filter by status
- `assignee` (string, optional): Filter by assignee
- `priority` (string, optional): Filter by priority

### Milestone Management

#### `create_milestone`
Create a new milestone to group related tasks.

**Parameters**:
- `title` (string, required): Milestone title
- `description` (string, required): Milestone description
- `dueDate` (string, required): Due date in ISO format
- `tasks` (array, optional): Array of task IDs in this milestone

#### `get_milestone`
Get detailed information about a specific milestone.

**Parameters**:
- `id` (string, required): Milestone ID

#### `list_milestones`
List all milestones with their progress and status.

### Analytics

#### `get_analytics`
Get comprehensive project analytics.

**Returns**:
- `totalTasks`: Total number of tasks
- `completedTasks`: Number of completed tasks
- `inProgressTasks`: Number of tasks in progress
- `blockedTasks`: Number of blocked tasks
- `overdueTasks`: Number of overdue tasks
- `completionRate`: Percentage of completed tasks
- `averageCompletionTime`: Average time to complete tasks (in days)
- `velocityPerWeek`: Number of tasks completed in the last week

### Jira Integration

#### `jira_get_issues`
Fetch issues from Jira using JQL queries.

**Parameters**:
- `jql` (string, required): JQL query string

**Example**:
```json
{
  "jql": "project = PROJ AND status = 'In Progress'"
}
```

#### `jira_create_issue`
Create a new issue in Jira.

**Parameters**:
- `projectKey` (string, required): Jira project key
- `summary` (string, required): Issue summary
- `description` (string, required): Issue description

### Linear Integration

#### `linear_get_issues`
Get issues from a Linear team.

**Parameters**:
- `teamId` (string, required): Linear team ID

#### `linear_create_issue`
Create a new issue in Linear.

**Parameters**:
- `teamId` (string, required): Linear team ID
- `title` (string, required): Issue title
- `description` (string, required): Issue description

### GitHub Integration

#### `github_get_issues`
Get issues from a GitHub repository.

**Parameters**:
- `owner` (string, required): Repository owner
- `repo` (string, required): Repository name

#### `github_create_issue`
Create a new issue in a GitHub repository.

**Parameters**:
- `owner` (string, required): Repository owner
- `repo` (string, required): Repository name
- `title` (string, required): Issue title
- `body` (string, required): Issue body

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
- **TypeScript**: Type-safe implementation
- **Axios**: HTTP client for external API calls
- **Zod**: Schema validation
- **Jest**: Testing framework

## Development

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Run in development mode
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

## Error Handling

The server includes comprehensive error handling for:
- Missing or invalid configuration
- Network errors with external services
- Invalid task/milestone IDs
- Malformed requests

All errors are returned in a structured format:

```json
{
  "success": false,
  "error": "Error message here"
}
```

## Production Considerations

For production deployment:

1. **Database**: Replace in-memory storage with a persistent database (PostgreSQL, MongoDB, etc.)
2. **Authentication**: Add authentication and authorization
3. **Rate Limiting**: Implement rate limiting for external API calls
4. **Caching**: Cache frequently accessed data
5. **Logging**: Add structured logging with tools like Winston or Pino
6. **Monitoring**: Set up monitoring and alerting
7. **Environment Variables**: Use proper secret management

## License

MIT
