# Ansible Configuration Management for MCP Servers

Ansible playbooks and roles for automated deployment and configuration management of MCP servers across multiple environments.

## Prerequisites

- [Ansible](https://docs.ansible.com/ansible/latest/installation_guide/index.html) >= 2.14
- SSH access to target servers
- Python 3.8+ on target servers
- Sudo privileges on target servers

## Quick Start

### 1. Install Ansible

```bash
# On Ubuntu/Debian
sudo apt update
sudo apt install ansible

# On macOS
brew install ansible

# Using pip
pip install ansible
```

### 2. Configure Inventory

Edit `inventory.yml` to add your servers:

```yaml
production:
  hosts:
    prod-server-01:
      ansible_host: your-server-ip
      ansible_user: ubuntu
      ansible_ssh_private_key_file: ~/.ssh/your-key.pem
```

### 3. Test Connection

```bash
ansible -i inventory.yml production -m ping
```

### 4. Deploy Application

```bash
ansible-playbook -i inventory.yml playbook.yml --limit production
```

## Playbook Structure

```
ansible/
├── playbook.yml              # Main deployment playbook
├── inventory.yml             # Server inventory
├── templates/                # Jinja2 templates
│   ├── systemd.service.j2   # Systemd service configuration
│   ├── nginx.conf.j2        # Nginx reverse proxy config
│   ├── env.j2               # Environment variables
│   ├── config.json.j2       # Application configuration
│   └── logrotate.j2         # Log rotation config
└── README.md                # This file
```

## Inventory Management

### Environment Structure

The inventory is organized by environments:

- **dev**: Development servers
- **staging**: Staging/QA servers
- **production**: Production servers

### Adding a New Server

```yaml
production:
  hosts:
    new-server:
      ansible_host: 10.0.1.100
      ansible_user: ubuntu
      ansible_ssh_private_key_file: ~/.ssh/prod-key.pem
```

### Dynamic Inventory

For cloud providers, use dynamic inventory:

```bash
# AWS
ansible-playbook -i aws_ec2.yml playbook.yml

# Azure
ansible-playbook -i azure_rm.yml playbook.yml

# GCP
ansible-playbook -i gcp_compute.yml playbook.yml
```

## Deployment Options

### Deploy to Specific Environment

```bash
# Development
ansible-playbook -i inventory.yml playbook.yml --limit dev

# Staging
ansible-playbook -i inventory.yml playbook.yml --limit staging

# Production
ansible-playbook -i inventory.yml playbook.yml --limit production
```

### Deploy to Specific Server

```bash
ansible-playbook -i inventory.yml playbook.yml --limit prod-server-01
```

### Deploy with Custom Variables

```bash
ansible-playbook -i inventory.yml playbook.yml \
  --extra-vars "git_branch=feature/new-feature" \
  --extra-vars "deploy_environment=staging"
```

### Dry Run (Check Mode)

```bash
ansible-playbook -i inventory.yml playbook.yml --check --diff
```

## Common Tasks

### Deploy New Version

```bash
ansible-playbook -i inventory.yml playbook.yml \
  --limit production \
  --extra-vars "git_branch=v1.2.3"
```

### Rollback to Previous Version

```bash
ansible-playbook -i inventory.yml playbook.yml \
  --tags rollback \
  --limit production \
  --extra-vars "rollback_version=v1.2.2"
```

### Update Configuration Only

```bash
ansible-playbook -i inventory.yml playbook.yml \
  --tags config \
  --limit production
```

### Restart Application

```bash
ansible production -i inventory.yml \
  -m systemd \
  -a "name=mcp-servers state=restarted" \
  --become
```

### Check Application Status

```bash
ansible production -i inventory.yml \
  -m systemd \
  -a "name=mcp-servers" \
  --become
```

### View Logs

```bash
ansible production -i inventory.yml \
  -m shell \
  -a "journalctl -u mcp-servers -n 100" \
  --become
```

## Configuration Variables

### Application Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `project_name` | Project name | `mcp-servers` |
| `project_dir` | Installation directory | `/opt/mcp-servers` |
| `app_user` | Application user | `ubuntu` |
| `app_port` | Application port | `3000` |
| `node_version` | Node.js version | `20.x` |

### Deployment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `deploy_environment` | Environment name | `production` |
| `git_repository` | Git repository URL | - |
| `git_branch` | Git branch to deploy | `main` |
| `run_build` | Run build step | `true` |

### Feature Flags

| Variable | Description | Default |
|----------|-------------|---------|
| `use_nginx` | Use Nginx reverse proxy | `false` |
| `enable_monitoring` | Enable monitoring | `true` |
| `enable_logging` | Enable logging | `true` |
| `enable_firewall` | Configure UFW firewall | `true` |

## Templates

### Systemd Service (`systemd.service.j2`)

Creates a systemd service for the application with:
- Automatic restart on failure
- Security hardening
- Resource limits
- Logging configuration

### Nginx Configuration (`nginx.conf.j2`)

Configures Nginx as a reverse proxy with:
- SSL/TLS support
- Rate limiting
- Gzip compression
- Security headers
- Health check endpoint

### Environment File (`env.j2`)

Generates `.env` file with:
- Application configuration
- Database connections
- API keys
- Feature flags

## Security

### SSH Key Management

Store SSH keys securely:

```bash
# Set correct permissions
chmod 600 ~/.ssh/your-key.pem

# Test connection
ssh -i ~/.ssh/your-key.pem ubuntu@your-server
```

### Vault for Secrets

Use Ansible Vault for sensitive data:

```bash
# Create encrypted file
ansible-vault create secrets.yml

# Edit encrypted file
ansible-vault edit secrets.yml

# Run playbook with vault
ansible-playbook -i inventory.yml playbook.yml --ask-vault-pass
```

Example `secrets.yml`:

```yaml
database_password: "secret123"
api_key: "key-xyz"
```

### Firewall Configuration

The playbook automatically configures UFW:
- Denies all incoming by default
- Allows SSH (port 22)
- Allows application port
- Allows custom ports as needed

## Monitoring and Logging

### View Application Logs

```bash
# Real-time logs
ansible production -i inventory.yml \
  -m shell \
  -a "journalctl -u mcp-servers -f" \
  --become

# Last 100 lines
ansible production -i inventory.yml \
  -m shell \
  -a "journalctl -u mcp-servers -n 100" \
  --become
```

### Check Service Status

```bash
ansible production -i inventory.yml \
  -m systemd \
  -a "name=mcp-servers" \
  --become
```

### Health Check

```bash
ansible production -i inventory.yml \
  -m uri \
  -a "url=http://localhost:3000/health"
```

## Advanced Usage

### Custom Roles

Create custom roles in `roles/` directory:

```
roles/
├── common/
│   └── tasks/
│       └── main.yml
├── nginx/
│   └── tasks/
│       └── main.yml
└── monitoring/
    └── tasks/
        └── main.yml
```

### Parallel Execution

```bash
# Run on 10 hosts in parallel
ansible-playbook -i inventory.yml playbook.yml -f 10

# Serial execution (one at a time)
ansible-playbook -i inventory.yml playbook.yml --serial 1
```

### Tags

Run specific parts of the playbook:

```bash
# Only deploy application code
ansible-playbook -i inventory.yml playbook.yml --tags deploy

# Skip certain tasks
ansible-playbook -i inventory.yml playbook.yml --skip-tags firewall
```

### Handlers

Handlers are triggered when configuration changes:
- `Reload systemd` - Reloads systemd configuration
- `Restart application` - Restarts the application service
- `Reload nginx` - Reloads Nginx configuration

## Troubleshooting

### Connection Issues

```bash
# Test connectivity
ansible -i inventory.yml all -m ping

# Verbose output
ansible-playbook -i inventory.yml playbook.yml -vvv

# Test SSH connection
ssh -i ~/.ssh/your-key.pem -v ubuntu@your-server
```

### Permission Issues

```bash
# Check sudo access
ansible production -i inventory.yml -m shell -a "sudo whoami"

# Run with specific user
ansible-playbook -i inventory.yml playbook.yml --user=ubuntu
```

### Debug Mode

```bash
# Enable debug mode
ANSIBLE_DEBUG=1 ansible-playbook -i inventory.yml playbook.yml
```

## Best Practices

1. **Version Control**: Keep inventory and playbooks in git
2. **Idempotency**: Ensure playbooks can run multiple times safely
3. **Testing**: Test in dev/staging before production
4. **Backups**: Always backup before major changes
5. **Documentation**: Document custom variables and configurations
6. **Security**: Use Ansible Vault for secrets
7. **Monitoring**: Enable logging and monitoring
8. **Rollback Plan**: Always have a rollback strategy

## Integration with CI/CD

### GitHub Actions

```yaml
- name: Deploy with Ansible
  run: |
    ansible-playbook -i inventory.yml playbook.yml \
      --limit production \
      --extra-vars "git_branch=${{ github.ref }}"
```

### GitLab CI

```yaml
deploy:
  stage: deploy
  script:
    - ansible-playbook -i inventory.yml playbook.yml --limit production
  only:
    - main
```

## Support

- [Ansible Documentation](https://docs.ansible.com/)
- [Ansible Galaxy](https://galaxy.ansible.com/) - Reusable roles
- [Ansible Best Practices](https://docs.ansible.com/ansible/latest/user_guide/playbooks_best_practices.html)

## License

See repository root LICENSE file.
