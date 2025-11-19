# MCP Servers Docker Setup

Complete Docker containerization for Model Context Protocol (MCP) servers with production-ready configurations, Kubernetes support, and automated deployment scripts.

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Directory Structure](#directory-structure)
- [Docker Images](#docker-images)
- [Deployment Options](#deployment-options)
- [Configuration](#configuration)
- [Automation Scripts](#automation-scripts)
- [Kubernetes](#kubernetes)
- [Monitoring & Health Checks](#monitoring--health-checks)
- [Security](#security)
- [Troubleshooting](#troubleshooting)

## Overview

This Docker setup provides:

- **Multi-stage builds** for minimal image sizes
- **Production-optimized** images with security best practices
- **Development environment** with hot-reload and debugging
- **Docker Compose** configurations for local development and production
- **Kubernetes manifests** and Helm charts for cloud deployment
- **Automation scripts** for building, deploying, and managing containers
- **Health checks** and monitoring integration
- **Security hardening** with non-root users and minimal dependencies

## Quick Start

### Prerequisites

- Docker 20.10+
- Docker Compose 2.0+
- (Optional) Kubernetes 1.20+
- (Optional) Helm 3.0+

### Local Development with Docker Compose

```bash
# 1. Copy environment variables
cp .env.example .env

# 2. Edit .env with your configuration
vim .env

# 3. Start development environment
docker-compose -f docker-compose.dev.yml up -d

# 4. View logs
docker-compose -f docker-compose.dev.yml logs -f

# 5. Access services
# - Filesystem server: http://localhost:3001
# - Database server: http://localhost:3002
# - API server: http://localhost:3003
# - Adminer (DB UI): http://localhost:8080
# - Mailhog: http://localhost:8025
```

### Production Deployment

```bash
# 1. Build all images
../scripts/docker/build-all.sh --production

# 2. Deploy with Docker Compose
docker-compose up -d

# Or deploy to Kubernetes
../scripts/docker/deploy.sh --k8s --env production
```

## Directory Structure

```
.
├── docker/
│   ├── Dockerfile.base           # Base image for all servers
│   ├── Dockerfile.development    # Development environment
│   ├── Dockerfile.production     # Production-optimized image
│   ├── docker-compose.yml        # Production compose file
│   ├── docker-compose.dev.yml    # Development compose file
│   ├── nginx/                    # Nginx reverse proxy config
│   │   ├── nginx.conf
│   │   └── conf.d/
│   │       └── mcp-servers.conf
│   ├── scripts/
│   │   └── health-check.sh       # Container health check script
│   └── .env.example              # Environment variables template
├── kubernetes/
│   ├── deployment.yaml           # Kubernetes deployments
│   ├── service.yaml              # Service definitions
│   ├── configmap.yaml            # Configuration management
│   ├── secrets.yaml.template     # Secrets template
│   ├── ingress.yaml              # Ingress configuration
│   ├── namespace.yaml            # Namespace and RBAC
│   ├── pvc.yaml                  # Persistent volume claims
│   └── helm/                     # Helm chart
│       └── mcp-servers/
│           ├── Chart.yaml
│           ├── values.yaml
│           └── templates/
├── scripts/docker/
│   ├── build-all.sh              # Build all containers
│   ├── push-all.sh               # Push to registry
│   ├── deploy.sh                 # Deploy containers
│   ├── health-check.sh           # Health checking
│   └── cleanup.sh                # Cleanup resources
├── src/
│   ├── filesystem/
│   │   └── Dockerfile
│   ├── database/
│   │   └── Dockerfile
│   └── api/
│       └── Dockerfile
└── .dockerignore                 # Docker ignore file
```

## Docker Images

### Base Image (`Dockerfile.base`)

Provides common foundation for all MCP servers:
- Node.js 20 Alpine Linux
- Security updates and minimal dependencies
- Non-root user (UID 1001)
- Tini init system for proper signal handling
- Health check support

### Development Image (`Dockerfile.development`)

Enhanced development environment:
- Development tools (git, vim, curl)
- Hot-reload with nodemon
- TypeScript support (ts-node)
- Debugging on port 9229
- Source code mounting
- Development utilities (Adminer, Mailhog)

### Production Image (`Dockerfile.production`)

Optimized for production:
- Multi-stage build for minimal size
- Production dependencies only
- Built TypeScript output
- Security hardening
- Resource limits
- Health checks

## Deployment Options

### 1. Docker Compose (Local/Single Host)

**Development:**
```bash
docker-compose -f docker-compose.dev.yml up -d
```

**Production:**
```bash
docker-compose up -d
```

**Stop services:**
```bash
docker-compose down
```

**View logs:**
```bash
docker-compose logs -f [service-name]
```

### 2. Kubernetes (Cluster)

**Using kubectl:**
```bash
# Deploy all resources
kubectl apply -f kubernetes/

# Check status
kubectl get all -n mcp-servers

# View logs
kubectl logs -f -l component=mcp-server -n mcp-servers
```

**Using Helm:**
```bash
# Install
helm install mcp-servers kubernetes/helm/mcp-servers \
  --namespace mcp-servers \
  --create-namespace

# Upgrade
helm upgrade mcp-servers kubernetes/helm/mcp-servers \
  --namespace mcp-servers

# Uninstall
helm uninstall mcp-servers -n mcp-servers
```

### 3. Automated Deployment Script

```bash
# Docker Compose deployment
scripts/docker/deploy.sh --compose --env production

# Kubernetes deployment
scripts/docker/deploy.sh --k8s --namespace mcp-servers

# Helm deployment
scripts/docker/deploy.sh --helm --namespace mcp-servers
```

## Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Application
NODE_ENV=production
LOG_LEVEL=info

# Database
DB_HOST=postgres
DB_PORT=5432
DB_NAME=mcp
DB_USER=mcp
DB_PASSWORD=<secure-password>

# API
API_KEY=<your-api-key>
RATE_LIMIT=100
```

### Kubernetes Secrets

Create secrets from template:

```bash
# Copy template
cp kubernetes/secrets.yaml.template kubernetes/secrets.yaml

# Edit with your values
vim kubernetes/secrets.yaml

# Apply
kubectl apply -f kubernetes/secrets.yaml -n mcp-servers
```

**Never commit secrets.yaml to version control!**

### ConfigMaps

Edit `kubernetes/configmap.yaml` for application configuration:

```yaml
data:
  log_level: "info"
  rate_limit: "100"
  # Add more configuration
```

## Automation Scripts

### Build All Images

```bash
scripts/docker/build-all.sh [OPTIONS]

Options:
  --production          Build production images (default)
  --development, --dev  Build development images
  --push                Push images to registry
  --version VERSION     Tag images with version
  --registry REGISTRY   Docker registry URL
  --org ORG             Organization/repository name
```

Examples:
```bash
# Build production images
scripts/docker/build-all.sh --production

# Build and push with version
scripts/docker/build-all.sh --production --push --version 1.0.0

# Build development images
scripts/docker/build-all.sh --development
```

### Push to Registry

```bash
scripts/docker/push-all.sh [OPTIONS]

Options:
  --registry REGISTRY   Docker registry URL
  --org ORG             Organization name
  --version VERSION     Image version to push
```

Example:
```bash
scripts/docker/push-all.sh \
  --registry ghcr.io \
  --org myorg \
  --version 1.0.0
```

### Health Checks

```bash
scripts/docker/health-check.sh [OPTIONS]

Options:
  --compose             Check Docker Compose services
  --k8s, --kubernetes   Check Kubernetes pods
  --namespace NS        Kubernetes namespace
  --timeout SECONDS     Health check timeout
```

Examples:
```bash
# Check Docker Compose
scripts/docker/health-check.sh --compose

# Check Kubernetes
scripts/docker/health-check.sh --k8s --namespace mcp-servers
```

### Cleanup

```bash
scripts/docker/cleanup.sh [OPTIONS]

Options:
  --all                 Clean everything (default)
  --images              Clean images only
  --containers          Clean containers only
  --volumes             Clean volumes only
  --force, -f           Skip confirmation
```

Examples:
```bash
# Clean everything with confirmation
scripts/docker/cleanup.sh --all

# Force clean images
scripts/docker/cleanup.sh --images --force
```

## Kubernetes

### Architecture

The Kubernetes deployment includes:

- **Deployments**: Rolling updates with zero downtime
- **Services**: ClusterIP, LoadBalancer, and Headless services
- **ConfigMaps**: Application configuration
- **Secrets**: Sensitive data management
- **Ingress**: External access with TLS
- **PVC**: Persistent storage
- **HPA**: Horizontal Pod Autoscaling
- **Network Policies**: Security controls
- **RBAC**: Role-based access control

### Helm Chart

Custom Helm chart with:
- Configurable replicas and resources
- Auto-scaling support
- Multiple server types
- Ingress with TLS
- Monitoring integration
- Network policies

**Values customization:**

```yaml
# values.yaml
replicaCount: 3

resources:
  limits:
    cpu: 1000m
    memory: 1Gi
  requests:
    cpu: 200m
    memory: 256Mi

autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 10
```

## Monitoring & Health Checks

### Docker Health Checks

All containers include health checks:

```yaml
healthcheck:
  test: ["CMD", "/usr/local/bin/health-check"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

### Kubernetes Probes

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 3000
  initialDelaySeconds: 30
  periodSeconds: 10

readinessProbe:
  httpGet:
    path: /health
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 5
```

### Prometheus Integration

Pods are annotated for Prometheus scraping:

```yaml
annotations:
  prometheus.io/scrape: "true"
  prometheus.io/port: "3000"
  prometheus.io/path: "/metrics"
```

## Security

### Best Practices Implemented

1. **Non-root user**: All containers run as UID 1001
2. **Minimal base images**: Alpine Linux for small attack surface
3. **Security updates**: Latest packages and security patches
4. **Read-only root filesystem**: Where possible
5. **Dropped capabilities**: Minimal Linux capabilities
6. **Secrets management**: External secrets, never in images
7. **Network policies**: Kubernetes network segmentation
8. **RBAC**: Least privilege access
9. **Resource limits**: CPU and memory constraints
10. **Image scanning**: Regular vulnerability scanning recommended

### Security Checklist

- [ ] Update secrets in `secrets.yaml`
- [ ] Enable TLS/SSL for ingress
- [ ] Configure network policies
- [ ] Set resource limits
- [ ] Enable pod security policies
- [ ] Regular image updates
- [ ] Vulnerability scanning
- [ ] Audit logging
- [ ] Backup strategy

## Troubleshooting

### Common Issues

**Issue: Container fails to start**
```bash
# Check logs
docker-compose logs [service-name]
# or
kubectl logs [pod-name] -n mcp-servers

# Check events
kubectl describe pod [pod-name] -n mcp-servers
```

**Issue: Health checks failing**
```bash
# Test health endpoint manually
curl http://localhost:3000/health

# Check health check script
docker exec [container-id] /usr/local/bin/health-check
```

**Issue: Database connection failed**
```bash
# Verify database is running
docker-compose ps postgres
# or
kubectl get pods -n mcp-servers | grep postgres

# Check connectivity
docker exec [app-container] nc -zv postgres 5432
```

**Issue: Permission denied**
```bash
# Check file ownership
ls -la /app

# Verify user ID
id

# Should be running as UID 1001
```

### Debug Mode

Enable debug logging:

```bash
# Docker Compose
docker-compose up -d
docker-compose exec [service] sh
export DEBUG=mcp:*
export LOG_LEVEL=debug

# Kubernetes
kubectl exec -it [pod-name] -n mcp-servers -- sh
```

### Logs

**Docker Compose:**
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f mcp-filesystem

# Last 100 lines
docker-compose logs --tail=100 mcp-api
```

**Kubernetes:**
```bash
# All pods
kubectl logs -f -l component=mcp-server -n mcp-servers

# Specific pod
kubectl logs -f [pod-name] -n mcp-servers

# Previous container
kubectl logs --previous [pod-name] -n mcp-servers
```

## Performance Tuning

### Resource Limits

Adjust in `docker-compose.yml` or Helm `values.yaml`:

```yaml
resources:
  limits:
    cpus: '2'
    memory: 4G
  reservations:
    cpus: '1'
    memory: 2G
```

### Node.js Optimization

Environment variables:
```bash
NODE_OPTIONS="--max-old-space-size=2048"
UV_THREADPOOL_SIZE=4
```

### Database Connection Pooling

```bash
DB_POOL_MIN=2
DB_POOL_MAX=10
```

## Contributing

When adding new MCP servers:

1. Create server directory in `src/[server-name]/`
2. Add `Dockerfile` in server directory
3. Update `docker-compose.yml` with new service
4. Update `kubernetes/deployment.yaml`
5. Update Helm chart `values.yaml`
6. Test build and deployment
7. Update this documentation

## License

See main repository LICENSE file.

## Support

For issues and questions:
- GitHub Issues: [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers)
- Documentation: [MCP Docs](https://modelcontextprotocol.io)
