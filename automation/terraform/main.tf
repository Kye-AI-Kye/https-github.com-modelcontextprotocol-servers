##############################################################################
# MCP Servers - Terraform Main Configuration
# Description: Infrastructure as Code for deploying MCP servers
##############################################################################

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.23"
    }
  }

  backend "s3" {
    # Configure backend in terraform.tfvars or via CLI
    # bucket         = "mcp-servers-terraform-state"
    # key            = "mcp-servers/terraform.tfstate"
    # region         = "us-east-1"
    # encrypt        = true
    # dynamodb_table = "mcp-servers-terraform-locks"
  }
}

##############################################################################
# Provider Configuration
##############################################################################

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.common_tags
  }
}

provider "kubernetes" {
  config_path = var.kubeconfig_path
}

provider "docker" {
  host = var.docker_host
}

##############################################################################
# Local Variables
##############################################################################

locals {
  project_name = "mcp-servers"
  environment  = var.environment

  common_tags = {
    Project     = local.project_name
    Environment = local.environment
    ManagedBy   = "terraform"
    Repository  = var.repository_url
  }

  name_prefix = "${local.project_name}-${local.environment}"
}

##############################################################################
# VPC and Networking
##############################################################################

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.0"

  count = var.create_vpc ? 1 : 0

  name = "${local.name_prefix}-vpc"
  cidr = var.vpc_cidr

  azs             = var.availability_zones
  private_subnets = var.private_subnet_cidrs
  public_subnets  = var.public_subnet_cidrs

  enable_nat_gateway = true
  enable_vpn_gateway = false
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = local.common_tags
}

##############################################################################
# Security Groups
##############################################################################

resource "aws_security_group" "mcp_servers" {
  count = var.create_vpc ? 1 : 0

  name_prefix = "${local.name_prefix}-sg"
  description = "Security group for MCP servers"
  vpc_id      = module.vpc[0].vpc_id

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = var.allowed_cidr_blocks
  }

  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = var.allowed_cidr_blocks
  }

  ingress {
    description = "MCP Server"
    from_port   = var.mcp_server_port
    to_port     = var.mcp_server_port
    protocol    = "tcp"
    cidr_blocks = var.allowed_cidr_blocks
  }

  egress {
    description = "All outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-sg"
  })
}

##############################################################################
# EC2 Instances
##############################################################################

resource "aws_instance" "mcp_server" {
  count = var.create_ec2 ? var.instance_count : 0

  ami           = var.ami_id != "" ? var.ami_id : data.aws_ami.ubuntu[0].id
  instance_type = var.instance_type
  key_name      = var.key_name

  subnet_id              = var.create_vpc ? module.vpc[0].public_subnets[count.index % length(module.vpc[0].public_subnets)] : var.subnet_id
  vpc_security_group_ids = var.create_vpc ? [aws_security_group.mcp_servers[0].id] : var.security_group_ids

  user_data = templatefile("${path.module}/templates/user_data.sh", {
    environment = local.environment
    project     = local.project_name
  })

  root_block_device {
    volume_type           = var.volume_type
    volume_size           = var.volume_size
    delete_on_termination = true
    encrypted             = true
  }

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-instance-${count.index + 1}"
  })
}

##############################################################################
# Load Balancer
##############################################################################

resource "aws_lb" "mcp_servers" {
  count = var.create_load_balancer ? 1 : 0

  name               = "${local.name_prefix}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = var.create_vpc ? [aws_security_group.mcp_servers[0].id] : var.security_group_ids
  subnets            = var.create_vpc ? module.vpc[0].public_subnets : var.subnet_ids

  enable_deletion_protection = var.environment == "production"
  enable_http2              = true
  enable_cross_zone_load_balancing = true

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-alb"
  })
}

resource "aws_lb_target_group" "mcp_servers" {
  count = var.create_load_balancer ? 1 : 0

  name     = "${local.name_prefix}-tg"
  port     = var.mcp_server_port
  protocol = "HTTP"
  vpc_id   = var.create_vpc ? module.vpc[0].vpc_id : var.vpc_id

  health_check {
    enabled             = true
    healthy_threshold   = 2
    interval            = 30
    matcher             = "200"
    path                = "/health"
    port                = "traffic-port"
    protocol            = "HTTP"
    timeout             = 5
    unhealthy_threshold = 2
  }

  tags = local.common_tags
}

resource "aws_lb_listener" "http" {
  count = var.create_load_balancer ? 1 : 0

  load_balancer_arn = aws_lb.mcp_servers[0].arn
  port              = "80"
  protocol          = "HTTP"

  default_action {
    type = "redirect"

    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

resource "aws_lb_listener" "https" {
  count = var.create_load_balancer && var.certificate_arn != "" ? 1 : 0

  load_balancer_arn = aws_lb.mcp_servers[0].arn
  port              = "443"
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS-1-2-2017-01"
  certificate_arn   = var.certificate_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.mcp_servers[0].arn
  }
}

##############################################################################
# ECS Cluster (Optional)
##############################################################################

resource "aws_ecs_cluster" "mcp_servers" {
  count = var.create_ecs ? 1 : 0

  name = "${local.name_prefix}-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = local.common_tags
}

resource "aws_ecs_cluster_capacity_providers" "mcp_servers" {
  count = var.create_ecs ? 1 : 0

  cluster_name = aws_ecs_cluster.mcp_servers[0].name

  capacity_providers = ["FARGATE", "FARGATE_SPOT"]

  default_capacity_provider_strategy {
    base              = 1
    weight            = 100
    capacity_provider = "FARGATE"
  }
}

##############################################################################
# CloudWatch Logging
##############################################################################

resource "aws_cloudwatch_log_group" "mcp_servers" {
  name              = "/aws/mcp-servers/${local.environment}"
  retention_in_days = var.log_retention_days

  tags = local.common_tags
}

##############################################################################
# S3 Bucket for Storage
##############################################################################

resource "aws_s3_bucket" "mcp_storage" {
  count = var.create_s3_bucket ? 1 : 0

  bucket = "${local.name_prefix}-storage"

  tags = local.common_tags
}

resource "aws_s3_bucket_versioning" "mcp_storage" {
  count = var.create_s3_bucket ? 1 : 0

  bucket = aws_s3_bucket.mcp_storage[0].id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_encryption" "mcp_storage" {
  count = var.create_s3_bucket ? 1 : 0

  bucket = aws_s3_bucket.mcp_storage[0].id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "mcp_storage" {
  count = var.create_s3_bucket ? 1 : 0

  bucket = aws_s3_bucket.mcp_storage[0].id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

##############################################################################
# Data Sources
##############################################################################

data "aws_ami" "ubuntu" {
  count = var.create_ec2 && var.ami_id == "" ? 1 : 0

  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

##############################################################################
# Kubernetes Resources (Optional)
##############################################################################

resource "kubernetes_namespace" "mcp_servers" {
  count = var.create_k8s_resources ? 1 : 0

  metadata {
    name = local.project_name

    labels = {
      name        = local.project_name
      environment = local.environment
    }
  }
}

resource "kubernetes_deployment" "mcp_server" {
  count = var.create_k8s_resources ? 1 : 0

  metadata {
    name      = "mcp-server"
    namespace = kubernetes_namespace.mcp_servers[0].metadata[0].name

    labels = {
      app = "mcp-server"
    }
  }

  spec {
    replicas = var.k8s_replicas

    selector {
      match_labels = {
        app = "mcp-server"
      }
    }

    template {
      metadata {
        labels = {
          app = "mcp-server"
        }
      }

      spec {
        container {
          image = var.docker_image
          name  = "mcp-server"

          port {
            container_port = var.mcp_server_port
          }

          resources {
            limits = {
              cpu    = "1"
              memory = "1Gi"
            }
            requests = {
              cpu    = "250m"
              memory = "256Mi"
            }
          }

          liveness_probe {
            http_get {
              path = "/health"
              port = var.mcp_server_port
            }
            initial_delay_seconds = 30
            period_seconds        = 10
          }

          readiness_probe {
            http_get {
              path = "/ready"
              port = var.mcp_server_port
            }
            initial_delay_seconds = 10
            period_seconds        = 5
          }
        }
      }
    }
  }
}

resource "kubernetes_service" "mcp_server" {
  count = var.create_k8s_resources ? 1 : 0

  metadata {
    name      = "mcp-server"
    namespace = kubernetes_namespace.mcp_servers[0].metadata[0].name
  }

  spec {
    selector = {
      app = "mcp-server"
    }

    port {
      port        = 80
      target_port = var.mcp_server_port
    }

    type = "LoadBalancer"
  }
}
