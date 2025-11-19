# Database Development Prompts

Example prompts to use with GitHub Copilot when working with databases and MCP.

## Basic Queries

### Get User by ID
```
Create a function to get a user by ID using the users table
```

**Expected:** Copilot generates code using actual column names from your database schema.

### List Active Users
```
Create a function to list all active users ordered by creation date
```

**Expected:** Copilot uses `is_active` column and `created_at` from your schema.

### Search Users
```
Create a function to search users by username or email with pagination
```

**Expected:** Copilot generates query with LIMIT/OFFSET using correct column names.

## Complex Queries

### User with Posts
```
Create a function to get a user with all their published posts
```

**Expected:** Copilot generates JOIN query using foreign keys from your schema.

### Post with Comments Count
```
Create a function to get posts with comment count and author information
```

**Expected:** Copilot generates complex JOIN with aggregation.

### Recent Activity
```
Create a function to get recent user activity (posts and comments) in the last 30 days
```

**Expected:** Copilot generates UNION or complex JOIN with date filtering.

## Data Models

### User Model
```
Create a TypeScript interface for the User model based on the users table
```

**Expected:** Copilot generates interface matching your database schema exactly.

### Post Model with Relations
```
Create a TypeScript interface for Post with relations to User and Comments
```

**Expected:** Copilot creates proper type relationships.

## Migrations

### Add Email Verification
```
Create a migration to add email_verified and verification_token columns to users table
```

**Expected:** Copilot generates ALTER TABLE statements.

### Add Indexes
```
Create a migration to add indexes for better query performance on users and posts tables
```

**Expected:** Copilot suggests indexes based on common query patterns.

### Add Soft Deletes
```
Add soft delete functionality to posts table (deleted_at column)
```

**Expected:** Copilot adds column and explains how to modify queries.

## CRUD Operations

### Create User
```
Create a function to insert a new user with validation
```

**Expected:** Copilot validates required fields from schema and handles errors.

### Update User
```
Create a function to update user information with partial updates
```

**Expected:** Copilot generates UPDATE with proper WHERE clause.

### Delete User
```
Create a function to delete a user and all their posts and comments (cascade)
```

**Expected:** Copilot handles foreign key constraints properly.

## Advanced Features

### Transaction Example
```
Create a function to create a post with initial comment in a transaction
```

**Expected:** Copilot wraps operations in BEGIN/COMMIT.

### Bulk Insert
```
Create a function to bulk insert users from an array
```

**Expected:** Copilot uses efficient bulk insert pattern.

### Database Backup
```
Create a function to export all users to JSON
```

**Expected:** Copilot queries data and serializes properly.

## MCP-Specific Commands

### Show Schema
```
@mcp sqlite show schema for users table
```

**Expected:** Bridge queries MCP server and returns schema information.

### List Tables
```
@mcp sqlite list all tables
```

**Expected:** Lists all tables in the database.

### Execute Query
```
@mcp sqlite execute "SELECT COUNT(*) FROM users WHERE is_active = 1"
```

**Expected:** Executes query via MCP and returns results.

## Testing

### Generate Test Data
```
Create a function to generate 100 test users with realistic data
```

**Expected:** Copilot creates function using actual column names.

### Test Query
```
Create a Jest test for the getUserById function
```

**Expected:** Copilot creates test with proper mocking.

## Best Practices

When using these prompts:

1. **Be specific about table names**: "using the users table" helps Copilot find the right schema
2. **Mention relationships**: "with their posts" tells Copilot to include JOINs
3. **Specify constraints**: "with validation" or "in a transaction" adds proper error handling
4. **Ask for types**: "Create TypeScript interface" ensures type safety
5. **Request examples**: "with example usage" gets you documentation too

## Tips

- Copilot sees your actual database schema via MCP
- It knows column names, types, and foreign keys
- It can suggest indexes and optimizations
- Use `@mcp` commands for direct database interaction
- Restart VS Code if schema changes aren't reflected
