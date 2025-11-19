# Deployment Automation MCP Server

A comprehensive Model Context Protocol (MCP) server for automated deployment to AWS, GCP, Azure, and Kubernetes with CI/CD pipeline integration.

## Features

- **AWS Integration**: Deploy and manage EC2, ECS, Lambda, and S3 resources
- **Kubernetes Operations**: Manage pods, deployments, services, and jobs
- **CI/CD Integration**: Trigger pipelines in GitHub Actions, GitLab CI, and Jenkins
- **Multi-Cloud Support**: Unified interface for multiple cloud providers
- **Resource Management**: List, deploy, update, and scale cloud resources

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

Configure your cloud provider credentials:

```env
# AWS Configuration
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1

# Kubernetes Configuration
KUBECONFIG=/path/to/kubeconfig

# GitHub Configuration
GITHUB_TOKEN=your-github-token

# GitLab Configuration
GITLAB_TOKEN=your-gitlab-token
GITLAB_URL=https://gitlab.com

# Jenkins Configuration
JENKINS_URL=https://jenkins.example.com
JENKINS_USER=your-username
JENKINS_TOKEN=your-api-token
```

### Getting Credentials

**AWS**:
1. Create an IAM user in AWS Console
2. Attach necessary policies (EC2, ECS, Lambda, S3)
3. Generate access keys

**Kubernetes**:
1. Use existing kubeconfig from `~/.kube/config`
2. Or specify custom path in `KUBECONFIG` environment variable

**GitHub**:
1. Go to Settings > Developer settings > Personal access tokens
2. Generate token with `repo` and `workflow` scopes

**GitLab**:
1. Go to User Settings > Access Tokens
2. Create token with `api` scope

**Jenkins**:
1. Go to User > Configure > API Token
2. Generate new API token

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

### AWS Tools

#### `aws_list_ec2`
List all EC2 instances in your AWS account.

**Parameters**:
- `region` (string, optional): AWS region (default: us-east-1)

**Returns**:
```json
{
  "instances": [
    {
      "id": "i-1234567890",
      "name": "web-server-1",
      "type": "EC2 Instance",
      "status": "running",
      "region": "us-east-1a",
      "metadata": {
        "instanceType": "t2.micro",
        "publicIp": "54.123.45.67",
        "privateIp": "10.0.1.100"
      }
    }
  ],
  "count": 1
}
```

#### `aws_deploy_ec2`
Deploy a new EC2 instance.

**Parameters**:
- `imageId` (string, required): AMI ID (e.g., "ami-0c55b159cbfafe1f0")
- `instanceType` (string, required): Instance type (e.g., "t2.micro")
- `keyName` (string, optional): SSH key pair name
- `region` (string, optional): AWS region

**Example**:
```json
{
  "imageId": "ami-0c55b159cbfafe1f0",
  "instanceType": "t2.micro",
  "keyName": "my-keypair",
  "region": "us-east-1"
}
```

#### `aws_list_ecs_clusters`
List all ECS clusters.

**Parameters**:
- `region` (string, optional): AWS region

#### `aws_update_ecs_service`
Update an ECS service (trigger new deployment).

**Parameters**:
- `cluster` (string, required): ECS cluster name
- `service` (string, required): ECS service name
- `region` (string, optional): AWS region

**Example**:
```json
{
  "cluster": "production-cluster",
  "service": "api-service",
  "region": "us-east-1"
}
```

#### `aws_list_lambda`
List all Lambda functions.

**Parameters**:
- `region` (string, optional): AWS region

### Kubernetes Tools

#### `k8s_list_pods`
List all pods in a Kubernetes namespace.

**Parameters**:
- `namespace` (string, optional): Kubernetes namespace (default: default)
- `kubeconfigPath` (string, optional): Path to kubeconfig file

**Returns**:
```json
{
  "pods": [
    {
      "id": "abc-123-def",
      "name": "api-deployment-7d9f8b6c5-x7k2m",
      "type": "Pod",
      "status": "Running",
      "metadata": {
        "namespace": "production",
        "labels": {"app": "api"},
        "containers": ["api-container"]
      }
    }
  ],
  "count": 1
}
```

#### `k8s_list_deployments`
List all deployments in a namespace.

**Parameters**:
- `namespace` (string, optional): Kubernetes namespace (default: default)
- `kubeconfigPath` (string, optional): Path to kubeconfig file

#### `k8s_deploy_manifest`
Deploy a Kubernetes resource from a manifest file.

**Parameters**:
- `manifestPath` (string, required): Path to YAML manifest file
- `namespace` (string, optional): Target namespace (default: default)
- `kubeconfigPath` (string, optional): Path to kubeconfig file

**Example**:
```json
{
  "manifestPath": "/path/to/deployment.yaml",
  "namespace": "production"
}
```

**Supported Resources**:
- Deployment
- Service
- Pod
- Job

#### `k8s_update_deployment`
Update a Kubernetes deployment with a new container image.

**Parameters**:
- `name` (string, required): Deployment name
- `namespace` (string, required): Namespace
- `image` (string, required): New container image (e.g., "myapp:v2.0")
- `kubeconfigPath` (string, optional): Path to kubeconfig file

**Example**:
```json
{
  "name": "api-deployment",
  "namespace": "production",
  "image": "myregistry/api:v2.0.1"
}
```

#### `k8s_scale_deployment`
Scale a Kubernetes deployment.

**Parameters**:
- `name` (string, required): Deployment name
- `namespace` (string, required): Namespace
- `replicas` (number, required): Desired number of replicas
- `kubeconfigPath` (string, optional): Path to kubeconfig file

**Example**:
```json
{
  "name": "api-deployment",
  "namespace": "production",
  "replicas": 5
}
```

### CI/CD Tools

#### `cicd_trigger_github_action`
Trigger a GitHub Actions workflow.

**Parameters**:
- `owner` (string, required): Repository owner
- `repo` (string, required): Repository name
- `workflowId` (string, required): Workflow ID or filename (e.g., "deploy.yml")
- `ref` (string, optional): Git ref to run workflow on (default: main)

**Example**:
```json
{
  "owner": "myorg",
  "repo": "myapp",
  "workflowId": "deploy.yml",
  "ref": "main"
}
```

#### `cicd_trigger_gitlab_pipeline`
Trigger a GitLab CI pipeline.

**Parameters**:
- `projectId` (string, required): GitLab project ID
- `ref` (string, optional): Git ref (default: main)

**Example**:
```json
{
  "projectId": "12345",
  "ref": "main"
}
```

#### `cicd_trigger_jenkins_build`
Trigger a Jenkins build job.

**Parameters**:
- `jobName` (string, required): Jenkins job name
- `parameters` (object, optional): Build parameters

**Example**:
```json
{
  "jobName": "deploy-production",
  "parameters": {
    "ENVIRONMENT": "production",
    "VERSION": "1.2.3"
  }
}
```

## Deployment Workflows

### Example: Deploy to Kubernetes

1. **List current deployments**:
   ```json
   {
     "tool": "k8s_list_deployments",
     "arguments": {
       "namespace": "production"
     }
   }
   ```

2. **Update deployment with new image**:
   ```json
   {
     "tool": "k8s_update_deployment",
     "arguments": {
       "name": "api-deployment",
       "namespace": "production",
       "image": "myregistry/api:v2.0"
     }
   }
   ```

3. **Scale deployment**:
   ```json
   {
     "tool": "k8s_scale_deployment",
     "arguments": {
       "name": "api-deployment",
       "namespace": "production",
       "replicas": 5
     }
   }
   ```

### Example: AWS ECS Deployment

1. **List ECS clusters**:
   ```json
   {
     "tool": "aws_list_ecs_clusters",
     "arguments": {
       "region": "us-east-1"
     }
   }
   ```

2. **Update ECS service**:
   ```json
   {
     "tool": "aws_update_ecs_service",
     "arguments": {
       "cluster": "production",
       "service": "api-service",
       "region": "us-east-1"
     }
   }
   ```

### Example: CI/CD Pipeline

1. **Trigger GitHub Actions**:
   ```json
   {
     "tool": "cicd_trigger_github_action",
     "arguments": {
       "owner": "myorg",
       "repo": "myapp",
       "workflowId": "deploy.yml"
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
- **AWS SDK v3**: AWS service clients (EC2, ECS, Lambda, S3)
- **Kubernetes Client**: Official Kubernetes JavaScript client
- **Axios**: HTTP client for CI/CD integrations
- **YAML**: Parse Kubernetes manifests

## Error Handling

All tools return structured error responses:

```json
{
  "id": "",
  "status": "failed",
  "provider": "aws",
  "service": "EC2",
  "message": "Error message here",
  "timestamp": "2024-01-15T12:00:00.000Z"
}
```

## Security Best Practices

1. **Credentials**: Never commit credentials to version control
2. **IAM Roles**: Use IAM roles for EC2 instances instead of access keys
3. **RBAC**: Use Kubernetes RBAC to limit permissions
4. **Least Privilege**: Grant minimum required permissions
5. **Rotation**: Regularly rotate access keys and tokens
6. **Secrets**: Use AWS Secrets Manager, Kubernetes Secrets, or similar

## Production Considerations

For production deployment:

1. **Authentication**: Implement proper authentication and authorization
2. **Audit Logging**: Log all deployment operations
3. **Rate Limiting**: Prevent API abuse
4. **Monitoring**: Track deployment success/failure rates
5. **Rollback**: Implement automatic rollback on failure
6. **Blue-Green**: Support blue-green deployment strategies
7. **Canary**: Implement canary deployments
8. **Health Checks**: Monitor service health after deployment

## Advanced Features

### Blue-Green Deployments

For zero-downtime deployments, implement blue-green strategy:

1. Deploy new version (green)
2. Run health checks
3. Switch traffic to green
4. Keep blue as rollback option

### Canary Deployments

Gradually roll out changes:

1. Deploy to small percentage of instances
2. Monitor metrics
3. Gradually increase percentage
4. Rollback if issues detected

### Multi-Region Deployments

Deploy to multiple regions:

```javascript
const regions = ['us-east-1', 'us-west-2', 'eu-west-1'];
for (const region of regions) {
  await deployToRegion(region);
}
```

## Limitations

- AWS GCP and Azure integrations are partially implemented (AWS is most complete)
- No built-in rollback automation (manual rollback required)
- Limited support for complex Kubernetes resources (CRDs, etc.)
- No built-in deployment strategies (blue-green, canary)

## Future Enhancements

- [ ] Complete GCP and Azure integrations
- [ ] Automatic rollback on deployment failure
- [ ] Support for Terraform/Pulumi
- [ ] Deployment approval workflows
- [ ] Integration with monitoring tools (DataDog, New Relic)
- [ ] Cost estimation before deployment
- [ ] Deployment templates and blueprints

## License

MIT
