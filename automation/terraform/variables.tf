##############################################################################
# MCP Servers - Terraform Variables
##############################################################################

##############################################################################
# General Configuration
##############################################################################

variable "environment" {
  description = "Environment name (dev, staging, production)"
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "staging", "production"], var.environment)
    error_message = "Environment must be dev, staging, or production."
  }
}

variable "repository_url" {
  description = "Git repository URL"
  type        = string
  default     = "https://github.com/modelcontextprotocol/servers"
}

##############################################################################
# AWS Configuration
##############################################################################

variable "aws_region" {
  description = "AWS region for resources"
  type        = string
  default     = "us-east-1"
}

variable "availability_zones" {
  description = "List of availability zones"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b", "us-east-1c"]
}

##############################################################################
# VPC Configuration
##############################################################################

variable "create_vpc" {
  description = "Whether to create a new VPC"
  type        = bool
  default     = true
}

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public subnets"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for private subnets"
  type        = list(string)
  default     = ["10.0.11.0/24", "10.0.12.0/24", "10.0.13.0/24"]
}

variable "vpc_id" {
  description = "Existing VPC ID (used if create_vpc is false)"
  type        = string
  default     = ""
}

variable "subnet_id" {
  description = "Existing subnet ID (used if create_vpc is false)"
  type        = string
  default     = ""
}

variable "subnet_ids" {
  description = "List of existing subnet IDs for load balancer"
  type        = list(string)
  default     = []
}

##############################################################################
# Security Configuration
##############################################################################

variable "allowed_cidr_blocks" {
  description = "CIDR blocks allowed to access the servers"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "security_group_ids" {
  description = "Existing security group IDs (used if create_vpc is false)"
  type        = list(string)
  default     = []
}

##############################################################################
# EC2 Configuration
##############################################################################

variable "create_ec2" {
  description = "Whether to create EC2 instances"
  type        = bool
  default     = false
}

variable "instance_count" {
  description = "Number of EC2 instances to create"
  type        = number
  default     = 1

  validation {
    condition     = var.instance_count >= 1 && var.instance_count <= 10
    error_message = "Instance count must be between 1 and 10."
  }
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.medium"
}

variable "ami_id" {
  description = "AMI ID for EC2 instances (uses latest Ubuntu if empty)"
  type        = string
  default     = ""
}

variable "key_name" {
  description = "SSH key pair name"
  type        = string
  default     = ""
}

variable "volume_type" {
  description = "EBS volume type"
  type        = string
  default     = "gp3"

  validation {
    condition     = contains(["gp2", "gp3", "io1", "io2"], var.volume_type)
    error_message = "Volume type must be gp2, gp3, io1, or io2."
  }
}

variable "volume_size" {
  description = "EBS volume size in GB"
  type        = number
  default     = 30

  validation {
    condition     = var.volume_size >= 8 && var.volume_size <= 1000
    error_message = "Volume size must be between 8 and 1000 GB."
  }
}

##############################################################################
# Load Balancer Configuration
##############################################################################

variable "create_load_balancer" {
  description = "Whether to create an Application Load Balancer"
  type        = bool
  default     = false
}

variable "certificate_arn" {
  description = "ARN of SSL certificate for HTTPS listener"
  type        = string
  default     = ""
}

##############################################################################
# ECS Configuration
##############################################################################

variable "create_ecs" {
  description = "Whether to create ECS cluster"
  type        = bool
  default     = false
}

##############################################################################
# Kubernetes Configuration
##############################################################################

variable "create_k8s_resources" {
  description = "Whether to create Kubernetes resources"
  type        = bool
  default     = false
}

variable "kubeconfig_path" {
  description = "Path to kubeconfig file"
  type        = string
  default     = "~/.kube/config"
}

variable "k8s_replicas" {
  description = "Number of Kubernetes pod replicas"
  type        = number
  default     = 3

  validation {
    condition     = var.k8s_replicas >= 1 && var.k8s_replicas <= 20
    error_message = "Replicas must be between 1 and 20."
  }
}

variable "docker_image" {
  description = "Docker image for Kubernetes deployment"
  type        = string
  default     = "ghcr.io/modelcontextprotocol/servers:latest"
}

variable "docker_host" {
  description = "Docker host URL"
  type        = string
  default     = "unix:///var/run/docker.sock"
}

##############################################################################
# Application Configuration
##############################################################################

variable "mcp_server_port" {
  description = "Port for MCP server"
  type        = number
  default     = 3000

  validation {
    condition     = var.mcp_server_port >= 1024 && var.mcp_server_port <= 65535
    error_message = "Port must be between 1024 and 65535."
  }
}

##############################################################################
# Storage Configuration
##############################################################################

variable "create_s3_bucket" {
  description = "Whether to create S3 bucket for storage"
  type        = bool
  default     = false
}

##############################################################################
# Monitoring and Logging
##############################################################################

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 30

  validation {
    condition = contains([
      1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1827, 3653
    ], var.log_retention_days)
    error_message = "Log retention must be a valid CloudWatch retention period."
  }
}

variable "enable_monitoring" {
  description = "Enable detailed monitoring"
  type        = bool
  default     = true
}

variable "enable_cloudwatch_alarms" {
  description = "Enable CloudWatch alarms"
  type        = bool
  default     = true
}

##############################################################################
# Backup Configuration
##############################################################################

variable "enable_backups" {
  description = "Enable automated backups"
  type        = bool
  default     = true
}

variable "backup_retention_days" {
  description = "Number of days to retain backups"
  type        = number
  default     = 7

  validation {
    condition     = var.backup_retention_days >= 1 && var.backup_retention_days <= 35
    error_message = "Backup retention must be between 1 and 35 days."
  }
}

##############################################################################
# Cost Optimization
##############################################################################

variable "enable_auto_scaling" {
  description = "Enable auto-scaling for resources"
  type        = bool
  default     = false
}

variable "min_capacity" {
  description = "Minimum capacity for auto-scaling"
  type        = number
  default     = 1
}

variable "max_capacity" {
  description = "Maximum capacity for auto-scaling"
  type        = number
  default     = 10
}

variable "spot_instances" {
  description = "Use spot instances for cost savings"
  type        = bool
  default     = false
}

##############################################################################
# Tags
##############################################################################

variable "additional_tags" {
  description = "Additional tags to apply to all resources"
  type        = map(string)
  default     = {}
}
