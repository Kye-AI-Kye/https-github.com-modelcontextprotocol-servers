#!/bin/bash
# Deploy MCP servers using Docker Compose or Kubernetes
# Usage: ./deploy.sh [--compose|--k8s] [--env ENV] [--namespace NS]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
DEPLOY_METHOD="compose"
ENVIRONMENT="production"
NAMESPACE="mcp-servers"
COMPOSE_FILE="docker-compose.yml"

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --compose)
            DEPLOY_METHOD="compose"
            shift
            ;;
        --k8s|--kubernetes)
            DEPLOY_METHOD="k8s"
            shift
            ;;
        --helm)
            DEPLOY_METHOD="helm"
            shift
            ;;
        --env)
            ENVIRONMENT="$2"
            shift 2
            ;;
        --namespace)
            NAMESPACE="$2"
            shift 2
            ;;
        *)
            echo "Unknown option: $1"
            echo "Usage: $0 [--compose|--k8s|--helm] [--env ENV] [--namespace NS]"
            exit 1
            ;;
    esac
done

# Set compose file based on environment
if [[ "$ENVIRONMENT" == "development" ]]; then
    COMPOSE_FILE="docker-compose.dev.yml"
fi

echo -e "${GREEN}Deploying MCP Servers${NC}"
echo "====================="
echo "Method: $DEPLOY_METHOD"
echo "Environment: $ENVIRONMENT"
echo "Namespace: $NAMESPACE"
echo ""

# Function to deploy with Docker Compose
deploy_compose() {
    echo -e "${BLUE}Deploying with Docker Compose...${NC}"

    cd "$PROJECT_ROOT/docker"

    # Check if compose file exists
    if [[ ! -f "$COMPOSE_FILE" ]]; then
        echo -e "${RED}Compose file not found: $COMPOSE_FILE${NC}"
        exit 1
    fi

    # Load environment variables
    if [[ -f .env ]]; then
        echo -e "${YELLOW}Loading environment variables...${NC}"
        export $(cat .env | grep -v '^#' | xargs)
    fi

    # Pull latest images
    echo -e "${YELLOW}Pulling latest images...${NC}"
    docker-compose -f "$COMPOSE_FILE" pull

    # Deploy services
    echo -e "${YELLOW}Starting services...${NC}"
    docker-compose -f "$COMPOSE_FILE" up -d

    # Show status
    echo ""
    echo -e "${GREEN}Services started:${NC}"
    docker-compose -f "$COMPOSE_FILE" ps

    echo ""
    echo -e "${GREEN}Deployment complete!${NC}"
    echo -e "${YELLOW}View logs:${NC} docker-compose -f $COMPOSE_FILE logs -f"
    echo -e "${YELLOW}Stop services:${NC} docker-compose -f $COMPOSE_FILE down"
}

# Function to deploy with Kubernetes
deploy_k8s() {
    echo -e "${BLUE}Deploying with Kubernetes...${NC}"

    # Check kubectl
    if ! command -v kubectl &> /dev/null; then
        echo -e "${RED}kubectl not found${NC}"
        exit 1
    fi

    cd "$PROJECT_ROOT/kubernetes"

    # Create namespace
    echo -e "${YELLOW}Creating namespace...${NC}"
    kubectl apply -f namespace.yaml

    # Apply configurations
    echo -e "${YELLOW}Applying configurations...${NC}"
    kubectl apply -f configmap.yaml -n "$NAMESPACE"

    # Apply secrets (you should create secrets.yaml from template first)
    if [[ -f secrets.yaml ]]; then
        kubectl apply -f secrets.yaml -n "$NAMESPACE"
    else
        echo -e "${YELLOW}Warning: secrets.yaml not found. Please create it from secrets.yaml.template${NC}"
    fi

    # Apply PVCs
    echo -e "${YELLOW}Creating persistent volumes...${NC}"
    kubectl apply -f pvc.yaml -n "$NAMESPACE"

    # Deploy services
    echo -e "${YELLOW}Deploying services...${NC}"
    kubectl apply -f deployment.yaml -n "$NAMESPACE"
    kubectl apply -f service.yaml -n "$NAMESPACE"

    # Deploy ingress
    if [[ -f ingress.yaml ]]; then
        echo -e "${YELLOW}Deploying ingress...${NC}"
        kubectl apply -f ingress.yaml -n "$NAMESPACE"
    fi

    # Wait for deployments
    echo -e "${YELLOW}Waiting for deployments to be ready...${NC}"
    kubectl wait --for=condition=available --timeout=300s \
        deployment --all -n "$NAMESPACE"

    # Show status
    echo ""
    echo -e "${GREEN}Deployments:${NC}"
    kubectl get deployments -n "$NAMESPACE"

    echo ""
    echo -e "${GREEN}Pods:${NC}"
    kubectl get pods -n "$NAMESPACE"

    echo ""
    echo -e "${GREEN}Services:${NC}"
    kubectl get services -n "$NAMESPACE"

    echo ""
    echo -e "${GREEN}Deployment complete!${NC}"
    echo -e "${YELLOW}View logs:${NC} kubectl logs -f -l component=mcp-server -n $NAMESPACE"
    echo -e "${YELLOW}View pods:${NC} kubectl get pods -n $NAMESPACE"
}

# Function to deploy with Helm
deploy_helm() {
    echo -e "${BLUE}Deploying with Helm...${NC}"

    # Check helm
    if ! command -v helm &> /dev/null; then
        echo -e "${RED}helm not found${NC}"
        exit 1
    fi

    cd "$PROJECT_ROOT/kubernetes/helm/mcp-servers"

    # Create namespace
    kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

    # Install or upgrade
    echo -e "${YELLOW}Installing/upgrading Helm release...${NC}"
    helm upgrade --install mcp-servers . \
        --namespace "$NAMESPACE" \
        --create-namespace \
        --wait \
        --timeout 10m \
        --values values.yaml

    # Show status
    echo ""
    echo -e "${GREEN}Helm release status:${NC}"
    helm status mcp-servers -n "$NAMESPACE"

    echo ""
    echo -e "${GREEN}Deployment complete!${NC}"
    echo -e "${YELLOW}View pods:${NC} kubectl get pods -n $NAMESPACE"
    echo -e "${YELLOW}Uninstall:${NC} helm uninstall mcp-servers -n $NAMESPACE"
}

# Deploy based on method
case $DEPLOY_METHOD in
    compose)
        deploy_compose
        ;;
    k8s)
        deploy_k8s
        ;;
    helm)
        deploy_helm
        ;;
    *)
        echo -e "${RED}Unknown deployment method: $DEPLOY_METHOD${NC}"
        exit 1
        ;;
esac

exit 0
