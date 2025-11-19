# Basic Usage Examples

Simple, practical examples to get you started with MCP servers.

## Example 1: Reading Local Files

### Goal
Use the Filesystem server to read and analyze files in your project.

### Configuration

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/Users/yourname/projects/myapp"
      ]
    }
  }
}
```

### Example Interactions

**Read a file:**
```
You: "Read the contents of package.json"

AI: [Reads and displays package.json contents]
```

**Analyze code:**
```
You: "What does the main.ts file do?"

AI: [Reads main.ts and explains its purpose]
```

**Find files:**
```
You: "What test files are in this project?"

AI: [Lists all test files with descriptions]
```

**Create files:**
```
You: "Create a new file called README.md with a basic project description"

AI: [Creates README.md with appropriate content]
```

## Example 2: Git Repository Operations

### Goal
Use the Git server to analyze repository history and changes.

### Configuration

```json
{
  "mcpServers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    }
  }
}
```

### Example Interactions

**Check repository status:**
```
You: "What's the current git status?"

AI: On branch main
     Your branch is up to date with 'origin/main'.

     Changes not staged for commit:
       modified:   src/index.ts
```

**View commit history:**
```
You: "Show me the last 5 commits"

AI: [Lists recent commits with messages and authors]
```

**Analyze changes:**
```
You: "What changes were made in the last commit?"

AI: [Shows diff and explains changes]
```

**Find code:**
```
You: "Find all files that import React"

AI: [Searches repository and lists matching files]
```

## Example 3: Web Content Fetching

### Goal
Use the Fetch server to retrieve and analyze web content.

### Configuration

```json
{
  "mcpServers": {
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

### Example Interactions

**Fetch webpage:**
```
You: "Get the content from https://news.ycombinator.com"

AI: [Retrieves and displays Hacker News front page]
```

**Analyze documentation:**
```
You: "Fetch the TypeScript documentation for interfaces and summarize it"

AI: [Gets docs, provides summary]
```

**Compare content:**
```
You: "Compare the pricing pages of GitHub and GitLab"

AI: [Fetches both pages, provides comparison]
```

## Example 4: Database Queries

### Goal
Use the PostgreSQL server to query a database.

### Configuration

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://user:password@localhost:5432/mydb"
      }
    }
  }
}
```

### Example Interactions

**List tables:**
```
You: "What tables are in the database?"

AI: The database contains:
     - users
     - orders
     - products
     - order_items
```

**Query data:**
```
You: "Show me the 10 most recent orders"

AI: [Executes query and displays results]
```

**Analyze schema:**
```
You: "What's the structure of the users table?"

AI: The users table has these columns:
     - id (integer, primary key)
     - email (varchar, unique)
     - name (varchar)
     - created_at (timestamp)
```

**Complex queries:**
```
You: "Find customers who have placed more than 5 orders"

AI: [Writes and executes appropriate SQL query]
```

## Example 5: GitHub Integration

### Goal
Use the GitHub server to manage issues and pull requests.

### Configuration

```json
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "ghp_yourtoken"
      }
    }
  }
}
```

### Example Interactions

**List issues:**
```
You: "Show me open issues in my repository"

AI: [Lists open issues with titles and numbers]
```

**Create issue:**
```
You: "Create an issue titled 'Add dark mode support' with a description"

AI: [Creates issue and confirms]
```

**Review pull request:**
```
You: "What changes are in PR #42?"

AI: [Shows PR diff and explains changes]
```

**Search code:**
```
You: "Find where the authentication logic is implemented"

AI: [Searches and identifies relevant files]
```

## Example 6: Multiple Servers Together

### Goal
Use multiple servers in combination for complex workflows.

### Configuration

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/projects/myapp"]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

### Example Workflow

**Complete feature development:**

```
You: "I need to add user authentication to my app.
      Check what authentication libraries are popular,
      then help me implement it."

AI:
1. [Uses Fetch to research popular auth libraries]
   "I found Passport.js and Auth0 are popular..."

2. [Uses Filesystem to check current code structure]
   "Your app currently has these files..."

3. [Suggests implementation approach]
   "I recommend adding Passport.js. Here's how..."

4. [Uses Filesystem to create new files]
   "I've created auth/passport.ts..."

5. [Uses Git to check status]
   "Changes ready to commit..."
```

**Code review workflow:**

```
You: "Review my latest changes and check if there are any security issues"

AI:
1. [Uses Git to see what changed]
   "You modified authentication.ts..."

2. [Uses Filesystem to read the files]
   [Analyzes code]

3. [Uses Fetch to check best practices]
   "According to OWASP guidelines..."

4. [Provides feedback]
   "I found these potential issues:
    - Password hashing should use bcrypt
    - Add rate limiting to login endpoint"
```

## Example 7: Memory Server for Context

### Goal
Use the Memory server to maintain context across conversations.

### Configuration

```json
{
  "mcpServers": {
    "memory": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-memory"]
    }
  }
}
```

### Example Interactions

**Store preferences:**
```
You: "Remember that I prefer using TypeScript and React for web projects"

AI: [Stores this preference in knowledge graph]
```

**Recall information:**
```
You: "What's my preferred tech stack for web development?"

AI: "Based on what you told me, you prefer TypeScript and React"
```

**Build knowledge:**
```
You: "Remember that the API base URL is https://api.example.com"

AI: [Stores API URL]

[Later conversation]

You: "What's the API endpoint?"

AI: "The API base URL you gave me is https://api.example.com"
```

## Example 8: Time and Scheduling

### Goal
Use the Time server for timezone and scheduling operations.

### Configuration

```json
{
  "mcpServers": {
    "time": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-time"]
    }
  }
}
```

### Example Interactions

**Current time:**
```
You: "What time is it in Tokyo?"

AI: "It's currently 14:30 JST in Tokyo"
```

**Convert timezones:**
```
You: "If it's 3 PM in New York, what time is it in London?"

AI: "3 PM EST in New York is 8 PM GMT in London"
```

**Schedule calculation:**
```
You: "I have a meeting at 9 AM PST. What time should my colleagues in Sydney join?"

AI: "9 AM PST is 3 AM AEDT the next day in Sydney"
```

## Tips for Effective Usage

### 1. Be Specific

**Good:**
```
"Read the authentication.ts file and check if passwords are being hashed"
```

**Poor:**
```
"Check the code"
```

### 2. Chain Operations

```
"Read package.json, identify outdated dependencies,
 then check npm for the latest versions"
```

### 3. Provide Context

```
"I'm working on a React app. Read the App.tsx file and
 suggest how to add dark mode support"
```

### 4. Ask for Explanations

```
"What does this code in utils/crypto.ts do, and are there any security concerns?"
```

### 5. Iterate

```
You: "Find all TODO comments in the codebase"
AI: [Lists TODOs]

You: "Now prioritize them by file importance"
AI: [Analyzes and prioritizes]

You: "Create issues in GitHub for the top 3"
AI: [Creates issues]
```

## Common Patterns

### Code Analysis
```
"Read [file], explain what it does, and suggest improvements"
```

### Documentation
```
"Read all files in src/api/ and generate API documentation"
```

### Debugging
```
"Read the error logs and the related code files to identify the issue"
```

### Refactoring
```
"Analyze [file] and suggest how to refactor it for better maintainability"
```

### Testing
```
"Read [file] and generate unit tests for all exported functions"
```

## Next Steps

- Try [Advanced Integration Examples](advanced-integration.md)
- Explore [Real-World Use Cases](real-world-use-cases.md)
- Watch [Video Tutorials](video-tutorials.md)
- Read [Best Practices](../best-practices.md)

## Additional Examples

Check the official MCP repository for more examples:
- [GitHub Examples](https://github.com/modelcontextprotocol/servers/tree/main/examples)
- [Community Examples](https://github.com/modelcontextprotocol/servers/discussions)
