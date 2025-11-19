#!/usr/bin/env bash

################################################################################
# MCP Servers - Interactive Setup Wizard
# Description: Guided setup for MCP servers deployment
# Usage: ./setup-wizard.sh
################################################################################

set -euo pipefail

# Colors
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly MAGENTA='\033[0;35m'
readonly CYAN='\033[0;36m'
readonly NC='\033[0m' # No Color

# Constants
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly CONFIG_DIR="${HOME}/.config/mcp-servers"
readonly VERSION="1.0.0"

# Configuration storage
declare -A CONFIG

################################################################################
# Display Functions
################################################################################

print_header() {
    clear
    echo -e "${CYAN}"
    cat << "EOF"
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║              MCP SERVERS SETUP WIZARD v1.0.0                ║
║                                                              ║
║        Interactive configuration and deployment tool         ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
}

print_section() {
    echo ""
    echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
    echo -e "${CYAN}$1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
    echo ""
}

print_step() {
    echo -e "${GREEN}▶${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

################################################################################
# Input Functions
################################################################################

prompt_yes_no() {
    local prompt="$1"
    local default="${2:-n}"
    local response

    if [[ "$default" == "y" ]]; then
        prompt="$prompt [Y/n]: "
    else
        prompt="$prompt [y/N]: "
    fi

    while true; do
        read -rp "$(echo -e "${CYAN}?${NC} $prompt")" response
        response=${response:-$default}

        case "$response" in
            [Yy]|[Yy][Ee][Ss])
                return 0
                ;;
            [Nn]|[Nn][Oo])
                return 1
                ;;
            *)
                print_warning "Please answer yes or no."
                ;;
        esac
    done
}

prompt_input() {
    local prompt="$1"
    local default="$2"
    local response

    if [[ -n "$default" ]]; then
        read -rp "$(echo -e "${CYAN}?${NC} $prompt [$default]: ")" response
        response=${response:-$default}
    else
        read -rp "$(echo -e "${CYAN}?${NC} $prompt: ")" response
    fi

    echo "$response"
}

prompt_choice() {
    local prompt="$1"
    shift
    local options=("$@")
    local choice

    echo -e "${CYAN}?${NC} $prompt"
    for i in "${!options[@]}"; do
        echo "  $((i+1)). ${options[$i]}"
    done

    while true; do
        read -rp "$(echo -e "${CYAN}?${NC} Enter choice [1-${#options[@]}]: ")" choice

        if [[ "$choice" =~ ^[0-9]+$ ]] && [ "$choice" -ge 1 ] && [ "$choice" -le "${#options[@]}" ]; then
            echo "${options[$((choice-1))]}"
            return 0
        else
            print_warning "Invalid choice. Please enter a number between 1 and ${#options[@]}."
        fi
    done
}

################################################################################
# Validation Functions
################################################################################

check_command() {
    if command -v "$1" &> /dev/null; then
        print_success "$1 is installed"
        return 0
    else
        print_error "$1 is not installed"
        return 1
    fi
}

check_requirements() {
    print_section "Checking System Requirements"

    local missing=0

    # Essential requirements
    for cmd in git node npm; do
        if ! check_command "$cmd"; then
            ((missing++))
        fi
    done

    # Optional requirements
    print_step "Checking optional tools..."
    for cmd in docker terraform ansible pulumi; do
        check_command "$cmd" || true
    done

    if [[ $missing -gt 0 ]]; then
        echo ""
        print_warning "Some required tools are missing. Please install them before continuing."
        if ! prompt_yes_no "Continue anyway?" "n"; then
            exit 1
        fi
    fi

    echo ""
    print_success "Requirements check completed"
    sleep 2
}

################################################################################
# Configuration Functions
################################################################################

configure_environment() {
    print_section "Environment Configuration"

    CONFIG[environment]=$(prompt_choice "Select deployment environment:" \
        "Development" \
        "Staging" \
        "Production")

    case "${CONFIG[environment]}" in
        "Development")
            CONFIG[environment]="dev"
            CONFIG[node_count]="1"
            ;;
        "Staging")
            CONFIG[environment]="staging"
            CONFIG[node_count]="2"
            ;;
        "Production")
            CONFIG[environment]="production"
            CONFIG[node_count]="3"
            ;;
    esac

    print_info "Environment set to: ${CONFIG[environment]}"
}

configure_deployment_method() {
    print_section "Deployment Method"

    CONFIG[deployment_method]=$(prompt_choice "Select deployment method:" \
        "Local (Direct installation)" \
        "Docker (Containerized)" \
        "Terraform (AWS Infrastructure)" \
        "Ansible (Configuration Management)" \
        "Pulumi (Modern IaC)" \
        "Kubernetes (K8s cluster)")

    case "${CONFIG[deployment_method]}" in
        "Local"*)
            CONFIG[method]="local"
            ;;
        "Docker"*)
            CONFIG[method]="docker"
            configure_docker
            ;;
        "Terraform"*)
            CONFIG[method]="terraform"
            configure_terraform
            ;;
        "Ansible"*)
            CONFIG[method]="ansible"
            configure_ansible
            ;;
        "Pulumi"*)
            CONFIG[method]="pulumi"
            configure_pulumi
            ;;
        "Kubernetes"*)
            CONFIG[method]="kubernetes"
            configure_kubernetes
            ;;
    esac
}

configure_docker() {
    print_section "Docker Configuration"

    CONFIG[docker_image]=$(prompt_input "Docker image" "ghcr.io/modelcontextprotocol/servers:latest")
    CONFIG[container_name]=$(prompt_input "Container name" "mcp-servers")
    CONFIG[port]=$(prompt_input "Host port" "3000")
}

configure_terraform() {
    print_section "Terraform Configuration"

    CONFIG[aws_region]=$(prompt_input "AWS region" "us-east-1")
    CONFIG[instance_type]=$(prompt_input "Instance type" "t3.medium")
    CONFIG[node_count]=$(prompt_input "Number of instances" "${CONFIG[node_count]}")

    if prompt_yes_no "Enable load balancer?" "y"; then
        CONFIG[enable_lb]="true"
    else
        CONFIG[enable_lb]="false"
    fi
}

configure_ansible() {
    print_section "Ansible Configuration"

    CONFIG[inventory_file]=$(prompt_input "Inventory file" "automation/ansible/inventory.yml")
    CONFIG[target_hosts]=$(prompt_input "Target hosts/group" "${CONFIG[environment]}")
    CONFIG[ssh_user]=$(prompt_input "SSH user" "ubuntu")
    CONFIG[ssh_key]=$(prompt_input "SSH key path" "~/.ssh/id_rsa")
}

configure_pulumi() {
    print_section "Pulumi Configuration"

    CONFIG[pulumi_stack]=$(prompt_input "Pulumi stack name" "${CONFIG[environment]}")
    CONFIG[deployment_type]=$(prompt_choice "Select deployment type:" \
        "EC2" \
        "ECS Fargate" \
        "Kubernetes")

    case "${CONFIG[deployment_type]}" in
        "EC2")
            CONFIG[deployment_type]="ec2"
            ;;
        "ECS"*)
            CONFIG[deployment_type]="ecs"
            ;;
        "Kubernetes")
            CONFIG[deployment_type]="k8s"
            ;;
    esac
}

configure_kubernetes() {
    print_section "Kubernetes Configuration"

    CONFIG[namespace]=$(prompt_input "Kubernetes namespace" "mcp-servers")
    CONFIG[replicas]=$(prompt_input "Number of replicas" "3")
    CONFIG[k8s_image]=$(prompt_input "Docker image" "ghcr.io/modelcontextprotocol/servers:latest")
}

configure_features() {
    print_section "Feature Configuration"

    print_step "Optional features:"
    echo ""

    if prompt_yes_no "Enable monitoring?" "y"; then
        CONFIG[enable_monitoring]="true"
    else
        CONFIG[enable_monitoring]="false"
    fi

    if prompt_yes_no "Enable automatic backups?" "y"; then
        CONFIG[enable_backups]="true"
        CONFIG[backup_retention]=$(prompt_input "Backup retention (days)" "7")
    else
        CONFIG[enable_backups]="false"
    fi

    if prompt_yes_no "Enable SSL/TLS?" "n"; then
        CONFIG[enable_ssl]="true"
        CONFIG[domain]=$(prompt_input "Domain name" "mcp.example.com")
    else
        CONFIG[enable_ssl]="false"
    fi
}

################################################################################
# Deployment Functions
################################################################################

deploy_local() {
    print_section "Local Deployment"

    print_step "Running installation script..."
    "${SCRIPT_DIR}/install.sh" --verbose

    print_success "Local installation completed!"
}

deploy_docker() {
    print_section "Docker Deployment"

    print_step "Pulling Docker image..."
    docker pull "${CONFIG[docker_image]}"

    print_step "Running container..."
    docker run -d \
        --name "${CONFIG[container_name]}" \
        -p "${CONFIG[port]}:3000" \
        --restart unless-stopped \
        "${CONFIG[docker_image]}"

    print_success "Docker container started!"
    print_info "Access the application at: http://localhost:${CONFIG[port]}"
}

deploy_terraform() {
    print_section "Terraform Deployment"

    cd "${PROJECT_ROOT}/automation/terraform"

    print_step "Initializing Terraform..."
    terraform init

    print_step "Creating terraform.tfvars..."
    cat > terraform.tfvars <<EOF
environment          = "${CONFIG[environment]}"
aws_region          = "${CONFIG[aws_region]}"
create_vpc          = true
create_ec2          = true
instance_type       = "${CONFIG[instance_type]}"
instance_count      = ${CONFIG[node_count]}
create_load_balancer = ${CONFIG[enable_lb]}
EOF

    print_step "Planning deployment..."
    terraform plan -out=tfplan

    if prompt_yes_no "Apply Terraform configuration?" "y"; then
        terraform apply tfplan
        print_success "Terraform deployment completed!"
    else
        print_info "Terraform plan saved. Run 'terraform apply tfplan' to deploy."
    fi
}

deploy_ansible() {
    print_section "Ansible Deployment"

    cd "${PROJECT_ROOT}/automation/ansible"

    print_step "Testing connection to hosts..."
    ansible -i "${CONFIG[inventory_file]}" "${CONFIG[target_hosts]}" -m ping

    print_step "Running playbook..."
    ansible-playbook -i "${CONFIG[inventory_file]}" \
        playbook.yml \
        --limit "${CONFIG[target_hosts]}" \
        --extra-vars "deploy_environment=${CONFIG[environment]}"

    print_success "Ansible deployment completed!"
}

deploy_pulumi() {
    print_section "Pulumi Deployment"

    cd "${PROJECT_ROOT}/automation/pulumi"

    print_step "Installing dependencies..."
    npm install

    print_step "Initializing Pulumi stack..."
    pulumi stack init "${CONFIG[pulumi_stack]}" || pulumi stack select "${CONFIG[pulumi_stack]}"

    print_step "Configuring stack..."
    pulumi config set aws:region us-east-1
    pulumi config set deploymentType "${CONFIG[deployment_type]}"
    pulumi config set nodeCount "${CONFIG[node_count]}"

    print_step "Previewing deployment..."
    pulumi preview

    if prompt_yes_no "Deploy with Pulumi?" "y"; then
        pulumi up --yes
        print_success "Pulumi deployment completed!"
    else
        print_info "Pulumi preview completed. Run 'pulumi up' to deploy."
    fi
}

deploy_kubernetes() {
    print_section "Kubernetes Deployment"

    print_step "Creating namespace..."
    kubectl create namespace "${CONFIG[namespace]}" --dry-run=client -o yaml | kubectl apply -f -

    print_step "Creating deployment..."
    kubectl create deployment mcp-servers \
        --image="${CONFIG[k8s_image]}" \
        --replicas="${CONFIG[replicas]}" \
        --namespace="${CONFIG[namespace]}"

    print_step "Exposing service..."
    kubectl expose deployment mcp-servers \
        --port=80 \
        --target-port=3000 \
        --type=LoadBalancer \
        --namespace="${CONFIG[namespace]}"

    print_success "Kubernetes deployment completed!"
    print_info "Check service status: kubectl get svc -n ${CONFIG[namespace]}"
}

################################################################################
# Summary and Execution
################################################################################

show_summary() {
    print_section "Configuration Summary"

    echo "Deployment Configuration:"
    echo ""
    printf "%-25s %s\n" "Environment:" "${CONFIG[environment]}"
    printf "%-25s %s\n" "Method:" "${CONFIG[method]}"

    case "${CONFIG[method]}" in
        docker)
            printf "%-25s %s\n" "Image:" "${CONFIG[docker_image]}"
            printf "%-25s %s\n" "Port:" "${CONFIG[port]}"
            ;;
        terraform)
            printf "%-25s %s\n" "AWS Region:" "${CONFIG[aws_region]}"
            printf "%-25s %s\n" "Instance Type:" "${CONFIG[instance_type]}"
            printf "%-25s %s\n" "Instance Count:" "${CONFIG[node_count]}"
            ;;
        ansible)
            printf "%-25s %s\n" "Target Hosts:" "${CONFIG[target_hosts]}"
            printf "%-25s %s\n" "SSH User:" "${CONFIG[ssh_user]}"
            ;;
        pulumi)
            printf "%-25s %s\n" "Stack:" "${CONFIG[pulumi_stack]}"
            printf "%-25s %s\n" "Deployment Type:" "${CONFIG[deployment_type]}"
            ;;
        kubernetes)
            printf "%-25s %s\n" "Namespace:" "${CONFIG[namespace]}"
            printf "%-25s %s\n" "Replicas:" "${CONFIG[replicas]}"
            ;;
    esac

    echo ""
    printf "%-25s %s\n" "Monitoring:" "${CONFIG[enable_monitoring]}"
    printf "%-25s %s\n" "Backups:" "${CONFIG[enable_backups]}"
    printf "%-25s %s\n" "SSL/TLS:" "${CONFIG[enable_ssl]}"
    echo ""
}

execute_deployment() {
    if ! prompt_yes_no "Proceed with deployment?" "y"; then
        print_info "Deployment cancelled."
        exit 0
    fi

    case "${CONFIG[method]}" in
        local)
            deploy_local
            ;;
        docker)
            deploy_docker
            ;;
        terraform)
            deploy_terraform
            ;;
        ansible)
            deploy_ansible
            ;;
        pulumi)
            deploy_pulumi
            ;;
        kubernetes)
            deploy_kubernetes
            ;;
    esac
}

show_next_steps() {
    print_section "Next Steps"

    echo "Deployment completed successfully!"
    echo ""
    echo "Recommended next steps:"
    echo ""
    echo "  1. Run health check:"
    echo "     ${SCRIPT_DIR}/health-check.sh"
    echo ""
    echo "  2. View logs:"
    case "${CONFIG[method]}" in
        docker)
            echo "     docker logs -f ${CONFIG[container_name]}"
            ;;
        kubernetes)
            echo "     kubectl logs -f -n ${CONFIG[namespace]} -l app=mcp-servers"
            ;;
        *)
            echo "     journalctl -u mcp-servers -f"
            ;;
    esac
    echo ""
    echo "  3. Create a backup:"
    echo "     ${SCRIPT_DIR}/backup.sh"
    echo ""
    echo "  4. Review documentation:"
    echo "     README.md"
    echo ""
}

################################################################################
# Main Workflow
################################################################################

main() {
    print_header

    print_info "Welcome to the MCP Servers Setup Wizard!"
    print_info "This wizard will guide you through the setup process."
    echo ""

    if ! prompt_yes_no "Continue with setup?" "y"; then
        print_info "Setup cancelled."
        exit 0
    fi

    # Run setup steps
    check_requirements
    configure_environment
    configure_deployment_method
    configure_features

    # Show summary and execute
    show_summary
    execute_deployment

    # Show next steps
    show_next_steps

    print_success "Setup wizard completed!"
}

# Run main function
main "$@"
