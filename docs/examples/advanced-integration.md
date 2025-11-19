# Advanced Integration Examples

Complex, real-world integration patterns using MCP servers.

## Example 1: Full-Stack Development Environment

### Setup

Complete development environment with multiple integrated servers.

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://localhost:5432/dev_db"
      }
    },
    "docker": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-docker"]
    }
  }
}
```

### Workflow: Feature Development

```
You: "I need to add a user profile page.
      1. Check the database schema
      2. Create the necessary API endpoints
      3. Create the React component
      4. Write tests
      5. Create a PR"

AI: Let me help you build this feature step by step.

[Step 1: Check database schema]
AI uses Postgres server to query schema:
"The users table has: id, email, name, avatar_url, bio, created_at"

[Step 2: Create API endpoint]
AI uses Filesystem server to create:
- src/api/users/profile.ts
- Implements GET /api/users/:id/profile
- Adds input validation
- Handles errors

[Step 3: Create React component]
AI uses Filesystem server to create:
- src/components/UserProfile.tsx
- Implements profile display
- Adds loading states
- Handles errors

[Step 4: Write tests]
AI uses Filesystem server to create:
- src/api/users/profile.test.ts
- src/components/UserProfile.test.tsx
- Comprehensive test coverage

[Step 5: Create PR]
AI uses Git server to:
- Stage changes
- Create commit with descriptive message
- Push to new branch

AI uses GitHub server to:
- Create pull request
- Add description with implementation details
- Add labels

Result: Complete feature implementation with PR ready for review!
```

## Example 2: Automated Code Review System

### Setup

```json
{
  "mcpServers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

### Workflow: Comprehensive PR Review

```
You: "Review PR #42 comprehensively"

AI: Starting comprehensive review of PR #42...

[Phase 1: Gather Context]
1. Uses GitHub server to get PR details
   - Fetches diff
   - Reads description
   - Checks linked issues

2. Uses Git server to:
   - Check branch status
   - Compare with base branch
   - Identify affected files

[Phase 2: Code Analysis]
3. Uses Filesystem server to read affected files
   - Analyzes code quality
   - Checks for patterns
   - Reviews architecture

4. Uses Fetch server to:
   - Check documentation for used libraries
   - Verify best practices
   - Look up security advisories

[Phase 3: Review]
Analyzes:
✓ Code quality and style
✓ Security vulnerabilities
✓ Performance implications
✓ Test coverage
✓ Documentation completeness
✓ Breaking changes

[Phase 4: Feedback]
5. Uses GitHub server to:
   - Post review comments on specific lines
   - Add overall review summary
   - Suggest improvements
   - Request changes or approve

Review Summary:
- 2 security issues found (details in comments)
- 3 performance optimizations suggested
- 1 breaking change identified
- Test coverage: 85% (good!)
- Documentation: Needs API docs
```

## Example 3: Data Pipeline Automation

### Setup

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "${env:DATABASE_URL}"
      }
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/data"]
    },
    "aws": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-aws"],
      "env": {
        "AWS_ACCESS_KEY_ID": "${env:AWS_ACCESS_KEY_ID}",
        "AWS_SECRET_ACCESS_KEY": "${env:AWS_SECRET_ACCESS_KEY}"
      }
    }
  }
}
```

### Workflow: ETL Process

```
You: "Run the daily ETL process:
      1. Fetch data from API
      2. Transform and validate
      3. Load into database
      4. Generate report
      5. Upload to S3"

AI: Starting ETL process...

[Step 1: Extract]
Uses Fetch server to:
- GET https://api.example.com/data/daily
- Paginate through all results
- Save raw data to /data/raw/2024-01-15.json

[Step 2: Transform]
Uses Filesystem server to:
- Read raw data
- Apply transformations:
  * Parse dates
  * Normalize formats
  * Deduplicate records
  * Validate data quality
- Save transformed data to /data/processed/2024-01-15.json

Data Quality Check:
- Total records: 10,523
- Valid records: 10,498
- Invalid records: 25 (saved to errors.log)
- Duplicates removed: 47

[Step 3: Load]
Uses Postgres server to:
- BEGIN TRANSACTION
- Truncate staging table
- COPY transformed data
- Run validation queries
- Merge into production table
- COMMIT

Database Status:
- Rows inserted: 10,498
- Rows updated: 2,341
- Rows deleted: 15
- Total rows: 50,234

[Step 4: Generate Report]
Uses Postgres server to run analytics:
- Daily summary statistics
- Trend analysis
- Anomaly detection

Creates report:
📊 Daily Data Summary - 2024-01-15
- New users: 523
- Total revenue: $45,234
- Average order value: $86.42
- Churn rate: 2.3% (↓0.5% from yesterday)

[Step 5: Upload Results]
Uses AWS server to:
- Upload report to S3: s3://reports/daily/2024-01-15.pdf
- Upload processed data to S3: s3://data/processed/2024-01-15.parquet
- Set appropriate permissions

✅ ETL Process Complete!
All data processed and archived successfully.
```

## Example 4: Multi-Environment Deployment

### Setup

```json
{
  "mcpServers": {
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    },
    "docker": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-docker"]
    },
    "kubernetes": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-kubernetes"],
      "env": {
        "KUBECONFIG": "${env:KUBECONFIG}"
      }
    },
    "aws": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-aws"]
    }
  }
}
```

### Workflow: Production Deployment

```
You: "Deploy the latest changes to production:
      1. Run all tests
      2. Build Docker image
      3. Push to registry
      4. Update Kubernetes deployment
      5. Verify deployment
      6. Rollback if issues"

AI: Starting production deployment workflow...

[Pre-Deployment Checks]
1. Uses Git server to:
   - Verify on main branch
   - Check for uncommitted changes
   - Confirm latest pull from origin

2. Uses GitHub server to:
   - Check CI/CD status
   - Verify all checks passed
   - Confirm no open security alerts

[Build Phase]
3. Uses Docker server to:
   - Build image: myapp:v2.4.0
   - Tag image: myapp:latest
   - Run security scan
   - Push to registry: registry.example.com/myapp:v2.4.0

Security Scan Results:
✓ No critical vulnerabilities
⚠ 2 medium-severity issues (non-blocking)
✓ Image size: 245MB
✓ All layers cached

[Deployment Phase]
4. Uses Kubernetes server to:
   - Update deployment manifest
   - Apply rolling update
   - Set: image=registry.example.com/myapp:v2.4.0
   - Strategy: RollingUpdate (maxSurge: 1, maxUnavailable: 0)

Deployment Progress:
[████████░░] 80% - 4/5 pods updated
[██████████] 100% - All pods healthy

[Verification Phase]
5. Uses Kubernetes server to:
   - Check pod status (all running)
   - Verify readiness probes (all passing)
   - Check resource usage (normal)

6. Uses Fetch server to:
   - GET https://api.example.com/health
   - Verify response: {"status": "healthy", "version": "2.4.0"}
   - Run smoke tests

Smoke Test Results:
✓ Health check: PASSED
✓ Authentication: PASSED
✓ API endpoints: PASSED
✓ Database connection: PASSED
✓ Cache connection: PASSED

[Post-Deployment]
7. Uses GitHub server to:
   - Create release tag: v2.4.0
   - Generate release notes
   - Post deployment notification

✅ Deployment Successful!
Version 2.4.0 is now live in production.
```

## Example 5: Automated Documentation Generation

### Setup

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
    },
    "git": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-git"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    }
  }
}
```

### Workflow: Generate Complete Documentation

```
You: "Generate comprehensive documentation for the entire project"

AI: Generating documentation suite...

[Phase 1: Code Analysis]
1. Uses Filesystem server to:
   - Scan all source files
   - Identify public APIs
   - Extract JSDoc comments
   - Analyze function signatures
   - Map dependencies

Found:
- 45 modules
- 234 public functions
- 18 classes
- 12 interfaces

[Phase 2: API Documentation]
2. Creates docs/api-reference.md:
   - Groups functions by module
   - Includes signatures, parameters, returns
   - Adds usage examples
   - Links related functions

[Phase 3: Architecture Documentation]
3. Uses Git server to:
   - Analyze commit history
   - Identify major components
   - Track evolution of architecture

4. Creates docs/architecture.md:
   - System overview diagram (ASCII)
   - Component descriptions
   - Data flow diagrams
   - Design patterns used

[Phase 4: User Guides]
5. Analyzes entry points and common patterns
6. Creates docs/guides/:
   - getting-started.md
   - installation.md
   - configuration.md
   - common-tasks.md
   - troubleshooting.md

[Phase 5: Examples]
7. Extracts and formats code examples
8. Creates docs/examples/:
   - basic-usage.ts
   - advanced-usage.ts
   - integration-examples.ts

[Phase 6: README]
9. Generates comprehensive README.md:
   - Project description
   - Features list
   - Quick start
   - Documentation links
   - Contributing guidelines
   - License

[Phase 7: Commit Documentation]
10. Uses Git server to:
    - Create branch: docs/auto-generated
    - Stage all documentation
    - Commit with detailed message

11. Uses GitHub server to:
    - Create PR for documentation
    - Add "documentation" label
    - Request review

✅ Documentation Generated!
Created comprehensive documentation suite:
- 1 README.md
- 1 API reference (3,450 lines)
- 1 Architecture guide
- 5 User guides
- 3 Example files
- Pull request #127 created for review
```

## Example 6: Intelligent Monitoring and Alerting

### Setup

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "${env:MONITORING_DB_URL}"
      }
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch"]
    },
    "slack": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-slack"],
      "env": {
        "SLACK_BOT_TOKEN": "${env:SLACK_BOT_TOKEN}"
      }
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${env:GITHUB_TOKEN}"
      }
    }
  }
}
```

### Workflow: System Health Check

```
You: "Run a comprehensive system health check and alert if issues found"

AI: Running system health analysis...

[Phase 1: Data Collection]
1. Uses Postgres server to query metrics:
   - Application errors (last 24h)
   - Response times
   - Database connection pool
   - Active users
   - Resource usage

2. Uses Fetch server to check:
   - API endpoint health
   - External service status
   - SSL certificate expiry
   - DNS resolution

[Phase 2: Analysis]
Analyzes collected data:

Application Metrics:
✓ Error rate: 0.02% (normal)
⚠ Response time: 850ms average (slow - threshold: 500ms)
✓ Database connections: 45/100 (healthy)
✓ Active users: 1,234 (normal)

Infrastructure:
✓ API health: All endpoints responding
⚠ External API (payments): Elevated latency (2.5s avg)
✓ SSL certificates: Valid (expires in 45 days)
✓ DNS: All records resolving correctly

Anomaly Detection:
🔴 ALERT: Response time increased 45% in last hour
🔴 ALERT: Payment API latency 3x normal

[Phase 3: Root Cause Analysis]
3. Uses Postgres server to query logs:
   - Identifies slow queries
   - Checks for N+1 query patterns
   - Analyzes error patterns

Found Issues:
1. Database query in /api/users/list taking 600ms (unoptimized)
2. External payment API experiencing issues (confirmed via status page)

[Phase 4: Alert and Remediation]
4. Uses Slack server to post alert:
   ```
   🔴 System Health Alert

   Issues Detected:
   - Slow response times (850ms avg, +45% from baseline)
   - Payment API latency (2.5s, 3x normal)

   Root Causes:
   1. Unoptimized query in /api/users/list
   2. External payment service degradation

   Recommended Actions:
   1. Add database index on users.created_at
   2. Enable query caching for user list
   3. Monitor payment provider status page

   Triggered at: 2024-01-15 14:23:45 UTC
   ```

5. Uses GitHub server to:
   - Create issue for database optimization
   - Add priority label
   - Assign to backend team
   - Link to related metrics dashboard

✅ Health Check Complete!
Alerts sent, issues created, monitoring continues...
```

## Best Practices for Advanced Integration

### 1. Error Handling

```typescript
try {
  // Complex multi-server operation
  const data = await server1.fetch();
  await server2.process(data);
  await server3.save(result);
} catch (error) {
  // Graceful degradation
  console.error('Operation failed:', error);
  // Rollback if needed
  await cleanup();
  // Alert appropriate parties
  await notifyTeam(error);
}
```

### 2. State Management

Keep track of multi-step operations:

```typescript
const workflow = {
  step: 1,
  totalSteps: 5,
  status: 'in-progress',
  results: {}
};

// Update and persist state between steps
workflow.results.step1 = await executeStep1();
workflow.step = 2;
```

### 3. Idempotency

Make operations safe to retry:

```typescript
// Check if operation already completed
if (await hasBeenProcessed(id)) {
  return getCachedResult(id);
}

// Process and cache result
const result = await process(data);
await cacheResult(id, result);
return result;
```

### 4. Monitoring and Logging

```typescript
console.error('[INFO] Starting workflow:', workflowId);
console.error('[INFO] Step 1/5: Fetching data...');
console.error('[INFO] Step 1 complete:', summary);
// ... continue logging
```

## Next Steps

- Review [Real-World Use Cases](real-world-use-cases.md)
- Watch [Video Tutorials](video-tutorials.md)
- Read [Best Practices](../best-practices.md)
- Explore [Architecture](../architecture.md)
