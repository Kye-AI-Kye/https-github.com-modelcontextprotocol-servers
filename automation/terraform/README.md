# Terraform Configuration for MCP Servers

Infrastructure as Code (IaC) configuration for deploying MCP servers to AWS, including VPC, EC2, ECS, Kubernetes, and supporting resources.

## Prerequisites

- [Terraform](https://www.terraform.io/downloads.html) >= 1.5.0
- AWS CLI configured with appropriate credentials
- (Optional) kubectl for Kubernetes deployments
- (Optional) Docker for local testing

## Quick Start

### 1. Initialize Terraform

```bash
cd automation/terraform
terraform init
```

### 2. Create a Variables File

Create `terraform.tfvars`:

```hcl
environment = "dev"
aws_region  = "us-east-1"

# Enable resources you need
create_vpc           = true
create_ec2           = true
instance_count       = 2
create_load_balancer = true

# Optional: S3, ECS, Kubernetes
create_s3_bucket     = false
create_ecs           = false
create_k8s_resources = false
```

### 3. Plan Deployment

```bash
terraform plan -out=tfplan
```

### 4. Apply Configuration

```bash
terraform apply tfplan
```

### 5. View Outputs

```bash
terraform output
terraform output connection_info
```

## Configuration Options

### Deployment Scenarios

#### Scenario 1: Simple EC2 Deployment

```hcl
environment    = "dev"
create_vpc     = true
create_ec2     = true
instance_count = 1
instance_type  = "t3.small"
```

#### Scenario 2: Load Balanced EC2 Cluster

```hcl
environment          = "production"
create_vpc           = true
create_ec2           = true
instance_count       = 3
instance_type        = "t3.medium"
create_load_balancer = true
certificate_arn      = "arn:aws:acm:region:account:certificate/id"
```

#### Scenario 3: ECS Fargate Deployment

```hcl
environment  = "production"
create_vpc   = true
create_ecs   = true
docker_image = "ghcr.io/modelcontextprotocol/servers:latest"
```

#### Scenario 4: Kubernetes Deployment

```hcl
environment          = "production"
create_k8s_resources = true
k8s_replicas         = 5
docker_image         = "ghcr.io/modelcontextprotocol/servers:latest"
```

## Available Variables

### General

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `environment` | Environment name (dev/staging/production) | `dev` | No |
| `aws_region` | AWS region | `us-east-1` | No |
| `repository_url` | Git repository URL | - | No |

### VPC Configuration

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `create_vpc` | Create new VPC | `true` | No |
| `vpc_cidr` | VPC CIDR block | `10.0.0.0/16` | No |
| `public_subnet_cidrs` | Public subnet CIDRs | `["10.0.1.0/24", ...]` | No |
| `private_subnet_cidrs` | Private subnet CIDRs | `["10.0.11.0/24", ...]` | No |

### EC2 Configuration

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `create_ec2` | Create EC2 instances | `false` | No |
| `instance_count` | Number of instances | `1` | No |
| `instance_type` | EC2 instance type | `t3.medium` | No |
| `ami_id` | AMI ID (uses latest Ubuntu if empty) | `""` | No |
| `key_name` | SSH key pair name | `""` | No |

### Load Balancer

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `create_load_balancer` | Create ALB | `false` | No |
| `certificate_arn` | SSL certificate ARN | `""` | No |

### Kubernetes

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `create_k8s_resources` | Create K8s resources | `false` | No |
| `k8s_replicas` | Number of replicas | `3` | No |
| `docker_image` | Docker image | `ghcr.io/...` | No |

See `variables.tf` for complete list.

## Outputs

The configuration provides comprehensive outputs:

- **connection_info**: Connection details for all resources
- **resource_summary**: Summary of created resources
- **estimated_monthly_cost**: Approximate cost estimate
- **next_steps**: Recommended actions after deployment

## Backend Configuration

### S3 Backend (Recommended for Production)

Create `backend.tf`:

```hcl
terraform {
  backend "s3" {
    bucket         = "mcp-servers-terraform-state"
    key            = "mcp-servers/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "mcp-servers-terraform-locks"
  }
}
```

Create S3 bucket and DynamoDB table:

```bash
aws s3 mb s3://mcp-servers-terraform-state
aws s3api put-bucket-versioning \
  --bucket mcp-servers-terraform-state \
  --versioning-configuration Status=Enabled

aws dynamodb create-table \
  --table-name mcp-servers-terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
```

## Common Operations

### Destroy Infrastructure

```bash
terraform destroy
```

### Update Specific Resource

```bash
terraform apply -target=aws_instance.mcp_server
```

### Import Existing Resources

```bash
terraform import aws_instance.mcp_server i-1234567890abcdef0
```

### Format Configuration

```bash
terraform fmt -recursive
```

### Validate Configuration

```bash
terraform validate
```

## State Management

### View State

```bash
terraform show
terraform state list
```

### Move Resources

```bash
terraform state mv aws_instance.old aws_instance.new
```

### Remove Resources from State

```bash
terraform state rm aws_instance.mcp_server
```

## Security Best Practices

1. **Never commit `terraform.tfvars` with sensitive data**
2. **Use AWS Secrets Manager or Parameter Store for secrets**
3. **Enable MFA for AWS account**
4. **Use IAM roles instead of access keys where possible**
5. **Enable encryption for all storage**
6. **Regularly update AMIs and dependencies**
7. **Review security group rules**
8. **Enable CloudTrail and CloudWatch**

## Cost Optimization

1. **Use spot instances for non-production** (set `spot_instances = true`)
2. **Enable auto-scaling** (set `enable_auto_scaling = true`)
3. **Right-size instances** (monitor and adjust `instance_type`)
4. **Use S3 lifecycle policies**
5. **Enable EBS volume optimization**
6. **Review and remove unused resources**

## Troubleshooting

### Common Issues

#### Error: No valid credential sources

```bash
aws configure
# or
export AWS_ACCESS_KEY_ID="..."
export AWS_SECRET_ACCESS_KEY="..."
```

#### Error: Backend initialization required

```bash
terraform init -migrate-state
```

#### Error: Resource already exists

```bash
terraform import <resource_type>.<resource_name> <resource_id>
```

#### State Lock Error

```bash
# Force unlock (use with caution)
terraform force-unlock <lock-id>
```

## Multi-Environment Setup

### Directory Structure

```
terraform/
├── environments/
│   ├── dev/
│   │   └── terraform.tfvars
│   ├── staging/
│   │   └── terraform.tfvars
│   └── production/
│       └── terraform.tfvars
├── main.tf
├── variables.tf
└── outputs.tf
```

### Deploy to Specific Environment

```bash
terraform workspace new dev
terraform workspace select dev
terraform apply -var-file=environments/dev/terraform.tfvars
```

## Advanced Features

### Custom Modules

Create reusable modules in `modules/` directory:

```hcl
module "custom_mcp" {
  source = "./modules/mcp-server"

  environment = var.environment
  # other variables
}
```

### Conditional Resources

Resources are conditionally created based on variables:

```hcl
create_ec2 = var.environment == "production" ? true : false
```

### Remote State Data Sources

Reference other Terraform states:

```hcl
data "terraform_remote_state" "network" {
  backend = "s3"
  config = {
    bucket = "my-terraform-state"
    key    = "network/terraform.tfstate"
    region = "us-east-1"
  }
}
```

## Integration with CI/CD

Example GitHub Actions workflow:

```yaml
- name: Terraform Init
  run: terraform init

- name: Terraform Plan
  run: terraform plan -out=tfplan

- name: Terraform Apply
  if: github.ref == 'refs/heads/main'
  run: terraform apply -auto-approve tfplan
```

## Support and Documentation

- [Terraform Documentation](https://www.terraform.io/docs)
- [AWS Provider Documentation](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [Terraform Best Practices](https://www.terraform-best-practices.com/)

## License

See repository root LICENSE file.
