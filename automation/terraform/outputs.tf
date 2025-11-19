##############################################################################
# MCP Servers - Terraform Outputs
##############################################################################

##############################################################################
# VPC Outputs
##############################################################################

output "vpc_id" {
  description = "ID of the VPC"
  value       = var.create_vpc ? module.vpc[0].vpc_id : var.vpc_id
}

output "vpc_cidr_block" {
  description = "CIDR block of the VPC"
  value       = var.create_vpc ? module.vpc[0].vpc_cidr_block : null
}

output "public_subnet_ids" {
  description = "IDs of public subnets"
  value       = var.create_vpc ? module.vpc[0].public_subnets : []
}

output "private_subnet_ids" {
  description = "IDs of private subnets"
  value       = var.create_vpc ? module.vpc[0].private_subnets : []
}

output "nat_gateway_ids" {
  description = "IDs of NAT gateways"
  value       = var.create_vpc ? module.vpc[0].natgw_ids : []
}

##############################################################################
# Security Group Outputs
##############################################################################

output "security_group_id" {
  description = "ID of the security group"
  value       = var.create_vpc ? aws_security_group.mcp_servers[0].id : null
}

output "security_group_name" {
  description = "Name of the security group"
  value       = var.create_vpc ? aws_security_group.mcp_servers[0].name : null
}

##############################################################################
# EC2 Outputs
##############################################################################

output "instance_ids" {
  description = "IDs of EC2 instances"
  value       = var.create_ec2 ? aws_instance.mcp_server[*].id : []
}

output "instance_public_ips" {
  description = "Public IP addresses of EC2 instances"
  value       = var.create_ec2 ? aws_instance.mcp_server[*].public_ip : []
}

output "instance_private_ips" {
  description = "Private IP addresses of EC2 instances"
  value       = var.create_ec2 ? aws_instance.mcp_server[*].private_ip : []
}

output "instance_public_dns" {
  description = "Public DNS names of EC2 instances"
  value       = var.create_ec2 ? aws_instance.mcp_server[*].public_dns : []
}

##############################################################################
# Load Balancer Outputs
##############################################################################

output "load_balancer_arn" {
  description = "ARN of the load balancer"
  value       = var.create_load_balancer ? aws_lb.mcp_servers[0].arn : null
}

output "load_balancer_dns_name" {
  description = "DNS name of the load balancer"
  value       = var.create_load_balancer ? aws_lb.mcp_servers[0].dns_name : null
}

output "load_balancer_zone_id" {
  description = "Zone ID of the load balancer"
  value       = var.create_load_balancer ? aws_lb.mcp_servers[0].zone_id : null
}

output "target_group_arn" {
  description = "ARN of the target group"
  value       = var.create_load_balancer ? aws_lb_target_group.mcp_servers[0].arn : null
}

output "load_balancer_url" {
  description = "URL of the load balancer"
  value       = var.create_load_balancer ? "http://${aws_lb.mcp_servers[0].dns_name}" : null
}

##############################################################################
# ECS Outputs
##############################################################################

output "ecs_cluster_id" {
  description = "ID of the ECS cluster"
  value       = var.create_ecs ? aws_ecs_cluster.mcp_servers[0].id : null
}

output "ecs_cluster_arn" {
  description = "ARN of the ECS cluster"
  value       = var.create_ecs ? aws_ecs_cluster.mcp_servers[0].arn : null
}

output "ecs_cluster_name" {
  description = "Name of the ECS cluster"
  value       = var.create_ecs ? aws_ecs_cluster.mcp_servers[0].name : null
}

##############################################################################
# CloudWatch Outputs
##############################################################################

output "cloudwatch_log_group_name" {
  description = "Name of the CloudWatch log group"
  value       = aws_cloudwatch_log_group.mcp_servers.name
}

output "cloudwatch_log_group_arn" {
  description = "ARN of the CloudWatch log group"
  value       = aws_cloudwatch_log_group.mcp_servers.arn
}

##############################################################################
# S3 Outputs
##############################################################################

output "s3_bucket_id" {
  description = "ID of the S3 bucket"
  value       = var.create_s3_bucket ? aws_s3_bucket.mcp_storage[0].id : null
}

output "s3_bucket_arn" {
  description = "ARN of the S3 bucket"
  value       = var.create_s3_bucket ? aws_s3_bucket.mcp_storage[0].arn : null
}

output "s3_bucket_domain_name" {
  description = "Domain name of the S3 bucket"
  value       = var.create_s3_bucket ? aws_s3_bucket.mcp_storage[0].bucket_domain_name : null
}

##############################################################################
# Kubernetes Outputs
##############################################################################

output "k8s_namespace" {
  description = "Kubernetes namespace"
  value       = var.create_k8s_resources ? kubernetes_namespace.mcp_servers[0].metadata[0].name : null
}

output "k8s_service_name" {
  description = "Kubernetes service name"
  value       = var.create_k8s_resources ? kubernetes_service.mcp_server[0].metadata[0].name : null
}

output "k8s_deployment_name" {
  description = "Kubernetes deployment name"
  value       = var.create_k8s_resources ? kubernetes_deployment.mcp_server[0].metadata[0].name : null
}

output "k8s_service_load_balancer_ip" {
  description = "Load balancer IP for Kubernetes service"
  value       = var.create_k8s_resources ? try(kubernetes_service.mcp_server[0].status[0].load_balancer[0].ingress[0].ip, null) : null
}

##############################################################################
# Connection Information
##############################################################################

output "connection_info" {
  description = "Connection information for MCP servers"
  value = {
    environment = var.environment
    region      = var.aws_region

    ec2_instances = var.create_ec2 ? [
      for i, instance in aws_instance.mcp_server : {
        id         = instance.id
        public_ip  = instance.public_ip
        private_ip = instance.private_ip
        dns        = instance.public_dns
        ssh        = "ssh -i ~/.ssh/${var.key_name}.pem ubuntu@${instance.public_ip}"
      }
    ] : []

    load_balancer = var.create_load_balancer ? {
      url = "http://${aws_lb.mcp_servers[0].dns_name}"
      dns = aws_lb.mcp_servers[0].dns_name
    } : null

    kubernetes = var.create_k8s_resources ? {
      namespace  = kubernetes_namespace.mcp_servers[0].metadata[0].name
      service    = kubernetes_service.mcp_server[0].metadata[0].name
      deployment = kubernetes_deployment.mcp_server[0].metadata[0].name
    } : null
  }
}

##############################################################################
# Resource Summary
##############################################################################

output "resource_summary" {
  description = "Summary of created resources"
  value = {
    vpc_created          = var.create_vpc
    ec2_created          = var.create_ec2
    ec2_count            = var.create_ec2 ? var.instance_count : 0
    load_balancer_created = var.create_load_balancer
    ecs_created          = var.create_ecs
    s3_created           = var.create_s3_bucket
    k8s_created          = var.create_k8s_resources
    environment          = var.environment
  }
}

##############################################################################
# Cost Estimation
##############################################################################

output "estimated_monthly_cost" {
  description = "Estimated monthly cost (approximate)"
  value = {
    note = "These are rough estimates. Actual costs may vary."

    ec2_instances = var.create_ec2 ? format(
      "$%.2f - $%.2f per month for %d %s instance(s)",
      var.instance_count * 30,
      var.instance_count * 100,
      var.instance_count,
      var.instance_type
    ) : "Not created"

    load_balancer = var.create_load_balancer ? "$16.20 - $30.00 per month (base + data transfer)" : "Not created"

    s3_storage = var.create_s3_bucket ? "$0.023 per GB per month (standard storage)" : "Not created"

    data_transfer = "Varies based on usage"
  }
}

##############################################################################
# Next Steps
##############################################################################

output "next_steps" {
  description = "Recommended next steps after deployment"
  value = [
    "1. Review connection_info output for access details",
    "2. Configure DNS records if using load balancer",
    "3. Set up SSL certificate for HTTPS (update certificate_arn variable)",
    "4. Configure monitoring and alerting",
    "5. Review security group rules and adjust as needed",
    "6. Set up backup schedules",
    "7. Configure auto-scaling if needed",
    "8. Review and optimize costs",
  ]
}
