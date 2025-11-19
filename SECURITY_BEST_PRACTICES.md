# MCP Security Best Practices

Comprehensive security guide for configuring and using MCP servers safely.

## Table of Contents

- [Overview](#overview)
- [Credential Management](#credential-management)
- [Configuration Security](#configuration-security)
- [Access Control](#access-control)
- [Network Security](#network-security)
- [Monitoring and Auditing](#monitoring-and-auditing)
- [Incident Response](#incident-response)
- [Compliance](#compliance)

## Overview

MCP servers provide powerful capabilities but require careful security configuration. This guide covers essential security practices to protect your systems and data.

### Security Principles

1. **Least Privilege** - Grant minimum necessary permissions
2. **Defense in Depth** - Multiple layers of security
3. **Zero Trust** - Verify everything, trust nothing
4. **Fail Secure** - Default to secure settings
5. **Privacy by Design** - Build in privacy from the start

## Credential Management

### Never Hardcode Secrets

**Bad:**
```json
{
  "github": {
    "env": {
      "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_1234567890abcdefghijklmnop"
    }
  }
}
```

**Good:**
```json
{
  "github": {
    "env": {
      "GITHUB_PERSONAL_ACCESS_TOKEN": "${GITHUB_TOKEN}"
    }
  }
}
```

### Environment Variable Best Practices

#### 1. Use .env Files

```bash
# .env - Never commit this!
GITHUB_TOKEN=ghp_actual_token_here
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=actual_secret_here
```

**Important:** Add to `.gitignore`:
```gitignore
.env
.env.local
.env.*.local
*.secret
*.key
credentials.json
```

#### 2. Separate Development and Production

```bash
# .env.development
DATABASE_URL=postgresql://localhost:5432/dev_db
DEBUG_MODE=true

# .env.production
DATABASE_URL=postgresql://prod-server:5432/prod_db
DEBUG_MODE=false
```

Load appropriate file:
```bash
# Development
cp .env.development .env

# Production
cp .env.production .env
```

#### 3. Use Secret Management Tools

**HashiCorp Vault:**
```bash
# Store secret
vault kv put secret/mcp github_token=ghp_...

# Retrieve secret
export GITHUB_TOKEN=$(vault kv get -field=github_token secret/mcp)
```

**AWS Secrets Manager:**
```bash
# Store secret
aws secretsmanager create-secret \
  --name mcp/github_token \
  --secret-string ghp_...

# Retrieve secret
export GITHUB_TOKEN=$(aws secretsmanager get-secret-value \
  --secret-id mcp/github_token \
  --query SecretString \
  --output text)
```

**1Password CLI:**
```bash
# Store in 1Password vault
# Then retrieve:
export GITHUB_TOKEN=$(op read "op://vault/mcp/github_token")
```

**macOS Keychain:**
```bash
# Store secret
security add-generic-password \
  -a $USER \
  -s mcp_github_token \
  -w ghp_...

# Retrieve secret
export GITHUB_TOKEN=$(security find-generic-password \
  -a $USER \
  -s mcp_github_token \
  -w)
```

### API Key Security

#### Create Keys with Minimal Permissions

**GitHub:**
- Only select required scopes
- Use fine-grained tokens when available
- Set expiration dates (90 days max recommended)

```
Required scopes only:
✓ repo (if you need repository access)
✓ read:org (if you need organization data)
✗ admin:org (usually not needed)
✗ delete_repo (never needed for MCP)
```

**AWS:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::my-bucket/*"
    }
  ]
}
```

#### Rotate Credentials Regularly

**Recommended Schedule:**
- API keys: Every 90 days
- Database passwords: Every 90 days
- Service account keys: Every 60 days
- Development tokens: Every 30 days

**Automation:**
```bash
#!/bin/bash
# rotate-credentials.sh

# Check credential age
CREATED=$(date -d "$(git log -1 --format=%ai .env.example)" +%s)
NOW=$(date +%s)
AGE_DAYS=$(( ($NOW - $CREATED) / 86400 ))

if [ $AGE_DAYS -gt 90 ]; then
  echo "WARNING: Credentials are $AGE_DAYS days old. Please rotate."
  exit 1
fi
```

#### Monitor for Exposed Secrets

**Use git-secrets:**
```bash
# Install
brew install git-secrets  # macOS
# or
sudo apt-get install git-secrets  # Linux

# Setup
git secrets --install
git secrets --register-aws

# Scan
git secrets --scan
```

**Use TruffleHog:**
```bash
# Install
pip install trufflehog

# Scan repository
trufflehog git https://github.com/user/repo

# Scan local files
trufflehog filesystem /path/to/project
```

**GitHub Secret Scanning:**
- Enable in repository settings
- Review detected secrets immediately
- Rotate compromised credentials

## Configuration Security

### Validate All Configurations

```bash
# Before using any configuration
node validate-mcp-config.js .claude/mcp_config.json

# Automated in CI/CD
npm test # or your test command that includes validation
```

### Limit Filesystem Access

**Bad:**
```json
{
  "filesystem": {
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "/"]
  }
}
```

**Good:**
```json
{
  "filesystem": {
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "${HOME}/projects/current-project",
      "${HOME}/documents/project-docs"
    ]
  }
}
```

**Best:**
```json
{
  "filesystem": {
    "args": [
      "-y",
      "@modelcontextprotocol/server-filesystem",
      "${PROJECT_ROOT}/src",
      "${PROJECT_ROOT}/docs"
    ],
    "description": "Read-only access to source and documentation"
  }
}
```

### Restrict Command Execution

**Allowed commands:**
```json
{
  "security": {
    "allowedCommands": [
      "npx",
      "node",
      "python3"
    ]
  }
}
```

**Never allow:**
- `bash`, `sh`, `zsh` - Shell access
- `sudo` - Privilege escalation
- `rm`, `dd` - Destructive commands
- `curl`, `wget` (use fetch server instead)

### Encrypt Sensitive Configuration

```bash
# Using GPG
gpg --encrypt --recipient your@email.com mcp_config.json

# Using OpenSSL
openssl enc -aes-256-cbc -salt \
  -in mcp_config.json \
  -out mcp_config.json.enc

# Decrypt when needed
openssl enc -aes-256-cbc -d \
  -in mcp_config.json.enc \
  -out mcp_config.json
```

## Access Control

### Database Access

#### Use Read-Only Accounts When Possible

```sql
-- PostgreSQL: Create read-only user
CREATE USER mcp_readonly WITH PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE mydb TO mcp_readonly;
GRANT USAGE ON SCHEMA public TO mcp_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO mcp_readonly;
```

#### Limit Database Access

```sql
-- PostgreSQL: Restrict to specific tables
GRANT SELECT ON users, products TO mcp_readonly;
REVOKE SELECT ON sensitive_data FROM mcp_readonly;
```

#### Use Connection Pooling

```json
{
  "postgres": {
    "args": [
      "-y",
      "@modelcontextprotocol/server-postgres",
      "${POSTGRES_CONNECTION_STRING}?pool_min=1&pool_max=5"
    ]
  }
}
```

### GitHub/GitLab Access

#### Use Fine-Grained Tokens

**GitHub Fine-Grained PAT:**
- Repository access: Only repositories needed
- Permissions: Minimum required
- Expiration: 90 days maximum

#### Restrict Repository Access

```json
{
  "github": {
    "env": {
      "GITHUB_PERSONAL_ACCESS_TOKEN": "${GITHUB_TOKEN}",
      "GITHUB_REPOS_ALLOWED": "user/repo1,user/repo2"
    }
  }
}
```

### Cloud Provider Access

#### AWS IAM Best Practices

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::my-bucket",
        "arn:aws:s3:::my-bucket/*"
      ],
      "Condition": {
        "IpAddress": {
          "aws:SourceIp": "your.ip.address/32"
        }
      }
    }
  ]
}
```

#### Use Temporary Credentials

```bash
# AWS STS assume role
aws sts assume-role \
  --role-arn arn:aws:iam::123456789012:role/mcp-role \
  --role-session-name mcp-session

# Set temporary credentials
export AWS_ACCESS_KEY_ID=temp_key
export AWS_SECRET_ACCESS_KEY=temp_secret
export AWS_SESSION_TOKEN=temp_token
```

## Network Security

### Use TLS/SSL

Always use encrypted connections:

```bash
# PostgreSQL with SSL
postgresql://user:pass@host:5432/db?sslmode=require

# MySQL with SSL
mysql://user:pass@host:3306/db?ssl=true

# Redis with TLS
rediss://user:pass@host:6380
```

### Firewall Rules

**Allow only necessary traffic:**
```bash
# UFW (Ubuntu)
sudo ufw allow from your.ip.address to any port 5432 proto tcp
sudo ufw deny 5432

# iptables
iptables -A INPUT -p tcp -s your.ip.address --dport 5432 -j ACCEPT
iptables -A INPUT -p tcp --dport 5432 -j DROP
```

### VPN for Remote Access

Use VPN when accessing cloud resources:

```bash
# OpenVPN
sudo openvpn --config client.ovpn

# WireGuard
sudo wg-quick up wg0
```

### Network Segmentation

Separate environments:
- Development: `10.0.1.0/24`
- Staging: `10.0.2.0/24`
- Production: `10.0.3.0/24`

## Monitoring and Auditing

### Enable Logging

**MCP Server Logs:**
```json
{
  "mcp": {
    "logLevel": "info",
    "logFile": "/var/log/mcp/servers.log"
  }
}
```

**Rotate Logs:**
```bash
# /etc/logrotate.d/mcp
/var/log/mcp/*.log {
    daily
    rotate 7
    compress
    delaycompress
    notifempty
    create 0640 user group
}
```

### Monitor Access Patterns

**GitHub:**
- Review audit log regularly
- Check for unusual repository access
- Monitor token usage

**AWS:**
```bash
# Enable CloudTrail
aws cloudtrail create-trail \
  --name mcp-audit \
  --s3-bucket-name audit-logs

# Monitor API calls
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=Username,AttributeValue=mcp-user
```

**Database:**
```sql
-- PostgreSQL: Enable connection logging
ALTER SYSTEM SET log_connections = 'on';
ALTER SYSTEM SET log_disconnections = 'on';
SELECT pg_reload_conf();

-- Review connections
SELECT * FROM pg_stat_activity;
```

### Set Up Alerts

**Failed Authentication:**
```bash
# Monitor auth failures
tail -f /var/log/auth.log | grep "Failed password"
```

**Unusual API Usage:**
```python
# Example: Monitor GitHub API rate limit
import requests

response = requests.get(
    'https://api.github.com/rate_limit',
    headers={'Authorization': f'token {token}'}
)

remaining = response.json()['rate']['remaining']
if remaining < 100:
    send_alert('GitHub API rate limit low')
```

### Regular Security Audits

**Monthly:**
- Review access logs
- Check for unused credentials
- Verify permission levels

**Quarterly:**
- Rotate all credentials
- Review and update security policies
- Test incident response procedures

**Annually:**
- Full security assessment
- Penetration testing
- Compliance review

## Incident Response

### Compromised Credentials

**Immediate Actions:**

1. **Revoke compromised credentials**
   ```bash
   # GitHub: Delete token immediately
   # AWS: Deactivate access key
   aws iam update-access-key \
     --access-key-id AKIA... \
     --status Inactive
   ```

2. **Review access logs**
   ```bash
   # Check what was accessed
   grep "compromised-key" /var/log/auth.log
   ```

3. **Generate new credentials**
   ```bash
   # Create new token/key
   # Update .env file
   # Restart services
   ```

4. **Notify team**
   - Document the incident
   - Inform affected parties
   - Update security procedures

### Data Breach Response

1. **Contain the breach**
   - Disable affected accounts
   - Block suspicious IP addresses
   - Isolate compromised systems

2. **Assess impact**
   - What data was accessed?
   - How many users affected?
   - What systems compromised?

3. **Eradicate threat**
   - Remove malware/backdoors
   - Patch vulnerabilities
   - Update security controls

4. **Recover**
   - Restore from backups
   - Verify system integrity
   - Monitor for re-infection

5. **Post-incident review**
   - Document timeline
   - Identify root cause
   - Implement preventive measures

## Compliance

### GDPR Compliance

**Data Minimization:**
```json
{
  "postgres": {
    "description": "Only access required user data columns",
    "env": {
      "ALLOWED_COLUMNS": "id,email,created_at"
    }
  }
}
```

**Right to Deletion:**
- Implement data deletion procedures
- Document data retention policies
- Provide user data export

### SOC 2 Compliance

**Access Controls:**
- Unique credentials per user
- Regular access reviews
- Audit logging enabled

**Change Management:**
- Version control for configurations
- Review and approval process
- Rollback procedures

### HIPAA Compliance

**Encryption:**
- Data at rest: AES-256
- Data in transit: TLS 1.3
- Key management: HSM or KMS

**Audit Controls:**
- Log all data access
- Retain logs for 6 years
- Regular audit reviews

## Security Checklist

### Configuration Review

- [ ] No hardcoded secrets
- [ ] Environment variables used for all sensitive data
- [ ] Minimal filesystem access granted
- [ ] Read-only database access where possible
- [ ] API keys have minimal required scopes
- [ ] Configuration validated successfully
- [ ] Encryption enabled for sensitive data
- [ ] Logging enabled for all servers

### Access Control

- [ ] Unique credentials per environment
- [ ] Separate dev/prod credentials
- [ ] Two-factor authentication enabled
- [ ] Regular credential rotation scheduled
- [ ] Unused credentials removed
- [ ] Access reviews scheduled
- [ ] Principle of least privilege applied

### Monitoring

- [ ] Logging configured
- [ ] Log rotation enabled
- [ ] Alerts set up for failures
- [ ] Access patterns monitored
- [ ] Regular security audits scheduled
- [ ] Incident response plan documented
- [ ] Security metrics tracked

### Compliance

- [ ] Data retention policy documented
- [ ] Privacy policy updated
- [ ] Compliance requirements identified
- [ ] Audit procedures established
- [ ] Training materials created
- [ ] Regulatory requirements met

## Additional Resources

### Tools

- **Secret Scanning:** git-secrets, TruffleHog, GitGuardian
- **Vulnerability Scanning:** Snyk, Dependabot, OWASP Dependency-Check
- **Security Monitoring:** Falco, OSSEC, Wazuh
- **Compliance:** Vanta, Drata, Strike Graph

### Documentation

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [Cloud Security Alliance](https://cloudsecurityalliance.org/)

### Training

- [SANS Security Training](https://www.sans.org/)
- [Offensive Security](https://www.offensive-security.com/)
- [Cloud Security Certifications](https://www.isc2.org/Certifications/CCSP)

## Support

For security issues:
- **Security team:** security@yourcompany.com
- **Incident response:** incident@yourcompany.com
- **Bug bounty:** https://yourcompany.com/security
