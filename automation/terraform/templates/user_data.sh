#!/bin/bash

##############################################################################
# MCP Servers - EC2 User Data Script
# Environment: ${environment}
# Project: ${project}
##############################################################################

set -e

# Update system
apt-get update
apt-get upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Install Docker
apt-get install -y \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Install additional tools
apt-get install -y \
    git \
    vim \
    htop \
    curl \
    wget \
    unzip

# Configure CloudWatch agent (optional)
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
dpkg -i -E ./amazon-cloudwatch-agent.deb

# Create application directory
mkdir -p /opt/mcp-servers
cd /opt/mcp-servers

# Clone repository (if public) or prepare for deployment
# git clone <repository-url> .

# Set environment variables
cat > /etc/profile.d/mcp-servers.sh <<'EOF'
export MCP_ENVIRONMENT="${environment}"
export MCP_PROJECT="${project}"
export NODE_ENV=production
EOF

# Create systemd service
cat > /etc/systemd/system/mcp-server.service <<'EOF'
[Unit]
Description=MCP Server
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/mcp-servers
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

# Enable and start service
systemctl daemon-reload
# systemctl enable mcp-server
# systemctl start mcp-server

echo "MCP Servers user data script completed"
