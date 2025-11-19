# API Integration Prompts

Example prompts to use with GitHub Copilot when working with APIs and MCP.

## Basic API Calls

### Fetch User
```
Create a function to fetch a user by ID from the API
```

**Expected:** Copilot uses the correct endpoint from your OpenAPI spec.

### List Resources
```
Create a function to list all users with pagination support
```

**Expected:** Copilot includes query parameters from your API spec.

### Search
```
Create a function to search users by name with filtering
```

**Expected:** Copilot uses correct query parameters and response types.

## CRUD Operations

### Create Resource
```
Create a function to create a new user with validation
```

**Expected:** Copilot generates POST request with correct request body schema.

### Update Resource
```
Create a function to update a user with partial updates (PATCH)
```

**Expected:** Copilot uses PATCH method and correct schema.

### Delete Resource
```
Create a function to delete a user by ID with confirmation
```

**Expected:** Copilot generates DELETE request with proper error handling.

## Type Generation

### Generate Types
```
Generate TypeScript interfaces for all API response models
```

**Expected:** Copilot creates interfaces matching OpenAPI schemas.

### Request Types
```
Create TypeScript types for API request bodies
```

**Expected:** Copilot generates types for POST/PUT/PATCH requests.

### Enum Types
```
Create TypeScript enums for API status codes and error types
```

**Expected:** Copilot extracts enums from OpenAPI spec.

## Error Handling

### HTTP Error Handler
```
Create an error handler that maps API error responses to custom exceptions
```

**Expected:** Copilot handles different status codes from spec.

### Retry Logic
```
Add retry logic for failed API requests with exponential backoff
```

**Expected:** Copilot implements retry for transient errors.

### Validation Errors
```
Create a function to handle and format API validation errors
```

**Expected:** Copilot parses validation error responses.

## Authentication

### Bearer Token Auth
```
Create an API client with Bearer token authentication
```

**Expected:** Copilot adds Authorization header based on security scheme.

### API Key Auth
```
Add API key authentication to requests
```

**Expected:** Copilot uses correct header/query param from spec.

### Token Refresh
```
Implement automatic token refresh when token expires
```

**Expected:** Copilot handles 401 responses and refreshes token.

## Advanced Features

### File Upload
```
Create a function to upload a file to the API
```

**Expected:** Copilot uses multipart/form-data from spec.

### Streaming Response
```
Create a function to handle streaming API responses
```

**Expected:** Copilot implements proper stream handling.

### Batch Requests
```
Create a function to batch multiple API requests efficiently
```

**Expected:** Copilot uses Promise.all or batch endpoint if available.

## API Client

### Generated Client
```
Generate a complete API client class with all endpoints
```

**Expected:** Copilot creates class with methods for each endpoint.

### Axios Client
```
Create an Axios-based API client with interceptors
```

**Expected:** Copilot sets up interceptors for auth and errors.

### Fetch Client
```
Create a fetch-based API client with type safety
```

**Expected:** Copilot uses native fetch with proper types.

## Validation

### Zod Schemas
```
Generate Zod schemas for API response validation
```

**Expected:** Copilot creates schemas matching OpenAPI spec.

### Runtime Validation
```
Add runtime validation for all API responses
```

**Expected:** Copilot validates responses against schemas.

### Request Validation
```
Validate request parameters before sending to API
```

**Expected:** Copilot checks required fields and types.

## Testing

### Mock API
```
Create mock API responses for testing
```

**Expected:** Copilot generates mocks matching OpenAPI spec.

### Test Coverage
```
Create tests for all API client methods
```

**Expected:** Copilot generates comprehensive test suite.

### Integration Tests
```
Create integration tests that call the real API
```

**Expected:** Copilot sets up test environment with proper cleanup.

## Documentation

### JSDoc Comments
```
Add JSDoc comments to all API client methods
```

**Expected:** Copilot adds comments with parameter descriptions from spec.

### Usage Examples
```
Generate usage examples for the API client
```

**Expected:** Copilot creates practical examples for each endpoint.

## MCP-Specific Commands

### Show Endpoints
```
@mcp api list all endpoints
```

**Expected:** Lists all API endpoints from OpenAPI spec.

### Show Schema
```
@mcp api show schema for User model
```

**Expected:** Displays the User schema definition.

### Validate Request
```
@mcp api validate request for POST /users with body {...}
```

**Expected:** Validates request against OpenAPI spec.

## Best Practices

When using these prompts:

1. **Reference the spec**: "based on the OpenAPI spec" ensures correct implementation
2. **Specify authentication**: Mention auth method if it's in your spec
3. **Request types**: Always ask for TypeScript types for type safety
4. **Include error handling**: Specify how to handle errors
5. **Mention validation**: Ask for request/response validation

## Tips

- Copilot sees your OpenAPI spec via MCP
- It knows endpoints, parameters, and response schemas
- It can generate complete type-safe clients
- Use `@mcp` commands to query the spec directly
- Keep your OpenAPI spec up to date for best results
