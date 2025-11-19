# Pulumi Infrastructure as Code for MCP Servers

Modern Infrastructure as Code using Pulumi with TypeScript. Supports multiple deployment scenarios across AWS, Kubernetes, and more.

## Prerequisites

- [Pulumi CLI](https://www.pulumi.com/docs/get-started/install/) >= 3.100.0
- [Node.js](https://nodejs.org/) >= 18.0.0
- [TypeScript](https://www.typescriptlang.org/) >= 5.0.0
- AWS CLI configured with credentials
- (Optional) kubectl for Kubernetes deployments

## Quick Start

### 1. Install Pulumi

```bash
# macOS/Linux
curl -fsSL https://get.pulumi.com | sh

# Windows
choco install pulumi

# Or using npm
npm install -g pulumi
```

### 2. Install Dependencies

```bash
cd automation/pulumi
npm install
```

### 3. Create a New Stack

```bash
# Initialize a new stack (e.g., dev, staging, production)
pulumi stack init dev

# Or select existing stack
pulumi stack select dev
```

### 4. Configure Stack

```bash
# Set AWS region
pulumi config set aws:region us-east-1

# Set deployment type (ec2, ecs, or k8s)
pulumi config set deploymentType ec2

# Set instance count
pulumi config set nodeCount 2

# Enable load balancer
pulumi config set enableLoadBalancer true
```

### 5. Preview and Deploy

```bash
# Preview changes
pulumi preview

# Deploy infrastructure
pulumi up

# View stack outputs
pulumi stack output
```

## Configuration

### Stack Configuration

Create a `Pulumi.dev.yaml` file:

```yaml
config:
  aws:region: us-east-1
  mcp-servers-pulumi:deploymentType: ec2
  mcp-servers-pulumi:instanceType: t3.medium
  mcp-servers-pulumi:nodeCount: 2
  mcp-servers-pulumi:appPort: 3000
  mcp-servers-pulumi:enableLoadBalancer: true
  mcp-servers-pulumi:enableAutoScaling: false
  mcp-servers-pulumi:dockerImage: ghcr.io/modelcontextprotocol/servers:latest
```

### Available Configuration Options

| Option | Description | Default | Required |
|--------|-------------|---------|----------|
| `deploymentType` | Deployment type (ec2, ecs, k8s) | `ec2` | No |
| `instanceType` | EC2 instance type | `t3.medium` | No |
| `nodeCount` | Number of instances/replicas | `2` | No |
| `appPort` | Application port | `3000` | No |
| `enableLoadBalancer` | Enable ALB | `false` | No |
| `enableAutoScaling` | Enable auto-scaling | `false` | No |
| `dockerImage` | Docker image to deploy | `ghcr.io/...` | No |

### Set Configuration

```bash
# Interactive mode
pulumi config

# Set individual values
pulumi config set aws:region us-west-2
pulumi config set instanceType t3.large
pulumi config set nodeCount 3

# Set secret values
pulumi config set --secret dbPassword mySecretPassword
```

## Deployment Scenarios

### Scenario 1: Simple EC2 Deployment

```bash
pulumi stack init dev
pulumi config set deploymentType ec2
pulumi config set nodeCount 1
pulumi up
```

### Scenario 2: Load Balanced EC2 Cluster

```bash
pulumi stack init production
pulumi config set deploymentType ec2
pulumi config set nodeCount 3
pulumi config set enableLoadBalancer true
pulumi config set enableAutoScaling true
pulumi up
```

### Scenario 3: ECS Fargate Deployment

```bash
pulumi stack init staging
pulumi config set deploymentType ecs
pulumi config set nodeCount 2
pulumi config set dockerImage ghcr.io/modelcontextprotocol/servers:v1.0.0
pulumi up
```

### Scenario 4: Kubernetes Deployment

```bash
pulumi stack init k8s
pulumi config set deploymentType k8s
pulumi config set nodeCount 5
pulumi up
```

## Stack Management

### List Stacks

```bash
pulumi stack ls
```

### Switch Stacks

```bash
pulumi stack select staging
```

### View Stack Outputs

```bash
# All outputs
pulumi stack output

# Specific output
pulumi stack output loadBalancerUrl
pulumi stack output instancePublicIps
```

### Stack History

```bash
# View update history
pulumi stack history

# View specific update
pulumi stack history <update-number>
```

### Export Stack State

```bash
# Export stack state to JSON
pulumi stack export > stack-backup.json

# Import stack state
pulumi stack import < stack-backup.json
```

## Common Operations

### Update Infrastructure

```bash
# Preview changes
pulumi preview

# Apply changes
pulumi up

# Apply without prompts (CI/CD)
pulumi up --yes
```

### Destroy Infrastructure

```bash
# Preview destroy
pulumi destroy --preview

# Destroy all resources
pulumi destroy

# Destroy without prompts
pulumi destroy --yes
```

### Refresh State

```bash
# Refresh stack state
pulumi refresh
```

### View Resources

```bash
# List all resources
pulumi stack --show-urns

# View resource details
pulumi stack --show-ids
```

## Multi-Stack Workflow

### Development Workflow

```bash
# Create and configure dev stack
pulumi stack init dev
pulumi config set nodeCount 1
pulumi config set instanceType t3.small
pulumi up

# Create and configure staging stack
pulumi stack init staging
pulumi config set nodeCount 2
pulumi config set instanceType t3.medium
pulumi up

# Create and configure production stack
pulumi stack init production
pulumi config set nodeCount 3
pulumi config set instanceType t3.large
pulumi config set enableLoadBalancer true
pulumi up
```

### Stack Promotion

```bash
# Tag production stack
pulumi stack tag set version v1.0.0

# Copy configuration from one stack to another
pulumi config --stack staging get-all > staging-config.json
pulumi stack select production
# Manually apply staging configuration to production
```

## Advanced Features

### Pulumi Automation API

Use Pulumi programmatically:

```typescript
import * as pulumi from "@pulumi/pulumi";
import { LocalWorkspace } from "@pulumi/pulumi/automation";

async function deployStack() {
    const stack = await LocalWorkspace.createOrSelectStack({
        stackName: "dev",
        workDir: "./",
    });

    await stack.setConfig("aws:region", { value: "us-east-1" });
    await stack.up({ onOutput: console.log });
}
```

### Component Resources

Create reusable components:

```typescript
class McpServerComponent extends pulumi.ComponentResource {
    constructor(name: string, args: McpServerArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:mcp:Server", name, {}, opts);

        // Create resources...
    }
}
```

### Transformations

Apply transformations to resources:

```typescript
pulumi.runtime.registerStackTransformation(args => {
    if (args.type === "aws:ec2/instance:Instance") {
        args.props["tags"] = { ...args.props["tags"], ManagedBy: "Pulumi" };
        return { props: args.props, opts: args.opts };
    }
    return undefined;
});
```

## CI/CD Integration

### GitHub Actions

```yaml
name: Deploy with Pulumi

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install dependencies
        run: npm install
        working-directory: automation/pulumi

      - name: Pulumi login
        run: pulumi login
        env:
          PULUMI_ACCESS_TOKEN: ${{ secrets.PULUMI_ACCESS_TOKEN }}

      - name: Pulumi preview
        run: pulumi preview --stack production
        working-directory: automation/pulumi
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}

      - name: Pulumi up
        run: pulumi up --yes --stack production
        working-directory: automation/pulumi
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
```

### GitLab CI

```yaml
deploy:
  image: pulumi/pulumi:latest
  stage: deploy
  script:
    - cd automation/pulumi
    - npm install
    - pulumi login
    - pulumi stack select production
    - pulumi up --yes
  only:
    - main
```

## State Management

### Backend Options

#### Pulumi Cloud (Default)

```bash
pulumi login
```

#### Self-Hosted Backend

```bash
# AWS S3
pulumi login s3://my-pulumi-state-bucket

# Azure Blob Storage
pulumi login azblob://my-container

# Google Cloud Storage
pulumi login gs://my-pulumi-state-bucket

# Local filesystem
pulumi login file://./state
```

### State Encryption

```bash
# Set passphrase for state encryption
export PULUMI_CONFIG_PASSPHRASE="mySecurePassphrase"

# Or use a passphrase file
export PULUMI_CONFIG_PASSPHRASE_FILE="./passphrase.txt"
```

## Testing

### Unit Tests

Create `index.test.ts`:

```typescript
import * as pulumi from "@pulumi/pulumi";

pulumi.runtime.setMocks({
    newResource: function(args: pulumi.runtime.MockResourceArgs): {id: string, state: any} {
        return {
            id: args.inputs.name + "_id",
            state: args.inputs,
        };
    },
    call: function(args: pulumi.runtime.MockCallArgs) {
        return args.inputs;
    },
});

describe("Infrastructure", () => {
    it("should create VPC", async () => {
        const resources = await import("./index");
        // Add assertions
    });
});
```

### Integration Tests

```bash
# Test stack creation
pulumi preview --stack test

# Test deployment
pulumi up --stack test --yes

# Cleanup
pulumi destroy --stack test --yes
```

## Monitoring and Observability

### Stack Outputs

```bash
# Get load balancer URL
pulumi stack output loadBalancerUrl

# Get instance IPs
pulumi stack output instancePublicIps --json
```

### Resource Details

```bash
# View all resources
pulumi stack --show-urns

# Export stack graph
pulumi stack graph stack-graph.dot
```

### Logs

```bash
# View Pulumi logs
pulumi logs

# Follow logs in real-time
pulumi logs --follow
```

## Troubleshooting

### Common Issues

#### State Mismatch

```bash
# Refresh state
pulumi refresh

# Force refresh
pulumi refresh --yes
```

#### Resource Already Exists

```bash
# Import existing resource
pulumi import aws:ec2/instance:Instance myInstance i-1234567890abcdef0
```

#### Stack Locked

```bash
# Cancel pending update
pulumi cancel
```

### Debug Mode

```bash
# Enable debug logging
pulumi up --debug

# Verbose logging
pulumi up -v=9
```

### State Recovery

```bash
# Export current state
pulumi stack export > backup.json

# Restore from backup
pulumi stack import < backup.json

# Manually fix state
pulumi state delete <resource-urn>
```

## Best Practices

1. **Use Stacks**: Separate environments (dev, staging, prod)
2. **Configuration Management**: Use stack-specific config files
3. **Secrets**: Use `--secret` flag for sensitive data
4. **Version Control**: Commit Pulumi files, not state
5. **CI/CD**: Automate deployments
6. **Testing**: Test infrastructure changes
7. **Documentation**: Document stack configurations
8. **Tags**: Apply consistent tagging
9. **Monitoring**: Monitor stack updates
10. **Backup**: Regularly export stack state

## Cost Optimization

### Cost Estimation

Pulumi doesn't provide built-in cost estimation, but you can:

1. Use AWS Cost Calculator
2. Review resources before deployment
3. Enable cost allocation tags
4. Monitor costs in AWS Cost Explorer

### Resource Optimization

```typescript
// Use spot instances for cost savings
const instance = new aws.ec2.Instance("instance", {
    instanceMarketOptions: {
        marketType: "spot",
    },
    // ...
});

// Auto-scaling for dynamic workloads
const asg = new aws.autoscaling.Group("asg", {
    minSize: 1,
    maxSize: 10,
    // ...
});
```

## Support and Resources

- [Pulumi Documentation](https://www.pulumi.com/docs/)
- [Pulumi Examples](https://github.com/pulumi/examples)
- [Pulumi Community Slack](https://slack.pulumi.com/)
- [AWS Provider Docs](https://www.pulumi.com/registry/packages/aws/)

## Comparison with Terraform

| Feature | Pulumi | Terraform |
|---------|--------|-----------|
| Language | TypeScript, Python, Go, .NET | HCL |
| State | Pulumi Service or Self-hosted | Local or Remote |
| Testing | Native unit/integration tests | terratest |
| Loops | Native language constructs | count, for_each |
| Conditionals | if/else statements | count, for_each |
| Modules | npm/pip packages | Terraform modules |

## License

See repository root LICENSE file.
