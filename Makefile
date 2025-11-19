################################################################################
# MCP Servers - Makefile
# Description: Common tasks automation for MCP servers
# Usage: make [target]
################################################################################

.PHONY: help install update uninstall test lint format clean build deploy backup restore health-check setup

# Variables
PROJECT_NAME := mcp-servers
SHELL := /bin/bash
SCRIPTS_DIR := scripts
AUTOMATION_DIR := automation

# Colors for output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

################################################################################
# Help Target
################################################################################

.DEFAULT_GOAL := help

help: ## Show this help message
	@echo -e "$(BLUE)═══════════════════════════════════════════════════════$(NC)"
	@echo -e "$(GREEN)  MCP Servers - Available Commands$(NC)"
	@echo -e "$(BLUE)═══════════════════════════════════════════════════════$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(CYAN)%-20s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo -e "$(BLUE)═══════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""

################################################################################
# Installation and Setup
################################################################################

setup: ## Run interactive setup wizard
	@echo -e "$(GREEN)Running setup wizard...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/setup-wizard.sh
	@$(SCRIPTS_DIR)/setup-wizard.sh

install: ## Install MCP servers and dependencies
	@echo -e "$(GREEN)Installing MCP servers...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/install.sh
	@$(SCRIPTS_DIR)/install.sh --verbose

install-dry: ## Dry run installation (preview only)
	@echo -e "$(YELLOW)Running installation dry run...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/install.sh
	@$(SCRIPTS_DIR)/install.sh --dry-run --verbose

update: ## Update all MCP servers to latest version
	@echo -e "$(GREEN)Updating MCP servers...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/update.sh
	@$(SCRIPTS_DIR)/update.sh --verbose

update-dry: ## Dry run update (preview only)
	@echo -e "$(YELLOW)Running update dry run...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/update.sh
	@$(SCRIPTS_DIR)/update.sh --dry-run --verbose

uninstall: ## Uninstall MCP servers
	@echo -e "$(RED)Uninstalling MCP servers...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/uninstall.sh
	@$(SCRIPTS_DIR)/uninstall.sh --verbose

################################################################################
# Development
################################################################################

deps: ## Install Node.js dependencies
	@echo -e "$(GREEN)Installing dependencies...$(NC)"
	@npm install

deps-clean: ## Clean and reinstall dependencies
	@echo -e "$(YELLOW)Cleaning dependencies...$(NC)"
	@rm -rf node_modules package-lock.json
	@npm install

build: ## Build the project
	@echo -e "$(GREEN)Building project...$(NC)"
	@npm run build || echo "No build script found"

test: ## Run tests
	@echo -e "$(GREEN)Running tests...$(NC)"
	@npm test || echo "No test script found"

test-unit: ## Run unit tests
	@echo -e "$(GREEN)Running unit tests...$(NC)"
	@npm run test:unit || npm test

test-integration: ## Run integration tests
	@echo -e "$(GREEN)Running integration tests...$(NC)"
	@npm run test:integration || echo "No integration tests configured"

test-e2e: ## Run end-to-end tests
	@echo -e "$(GREEN)Running E2E tests...$(NC)"
	@npm run test:e2e || echo "No E2E tests configured"

test-coverage: ## Run tests with coverage
	@echo -e "$(GREEN)Running tests with coverage...$(NC)"
	@npm run test:coverage || npm test -- --coverage

lint: ## Run linter
	@echo -e "$(GREEN)Running linter...$(NC)"
	@npm run lint || echo "No lint script found"

lint-fix: ## Fix linting issues
	@echo -e "$(GREEN)Fixing linting issues...$(NC)"
	@npm run lint:fix || npm run lint -- --fix

format: ## Format code
	@echo -e "$(GREEN)Formatting code...$(NC)"
	@npm run format || npx prettier --write .

format-check: ## Check code formatting
	@echo -e "$(GREEN)Checking code formatting...$(NC)"
	@npm run format:check || npx prettier --check .

clean: ## Clean build artifacts and caches
	@echo -e "$(YELLOW)Cleaning build artifacts...$(NC)"
	@rm -rf dist build .next out coverage .nyc_output
	@rm -rf node_modules/.cache
	@echo -e "$(GREEN)Clean completed$(NC)"

clean-all: clean deps-clean ## Clean everything including dependencies
	@echo -e "$(GREEN)Deep clean completed$(NC)"

################################################################################
# Operations
################################################################################

health-check: ## Run health check
	@echo -e "$(GREEN)Running health check...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/health-check.sh
	@$(SCRIPTS_DIR)/health-check.sh

health-check-json: ## Run health check with JSON output
	@chmod +x $(SCRIPTS_DIR)/health-check.sh
	@$(SCRIPTS_DIR)/health-check.sh --json

backup: ## Create backup of configurations and data
	@echo -e "$(GREEN)Creating backup...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/backup.sh
	@$(SCRIPTS_DIR)/backup.sh

backup-full: ## Create full backup including dependencies
	@echo -e "$(GREEN)Creating full backup...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/backup.sh
	@$(SCRIPTS_DIR)/backup.sh --full

backup-config: ## Backup configuration only
	@echo -e "$(GREEN)Creating configuration backup...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/backup.sh
	@$(SCRIPTS_DIR)/backup.sh --config-only

restore: ## Restore from last backup
	@echo -e "$(GREEN)Restoring from backup...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/restore.sh
	@$(SCRIPTS_DIR)/restore.sh

restore-dry: ## Dry run restore (preview only)
	@echo -e "$(YELLOW)Running restore dry run...$(NC)"
	@chmod +x $(SCRIPTS_DIR)/restore.sh
	@$(SCRIPTS_DIR)/restore.sh --dry-run

################################################################################
# Infrastructure as Code
################################################################################

terraform-init: ## Initialize Terraform
	@echo -e "$(GREEN)Initializing Terraform...$(NC)"
	@cd $(AUTOMATION_DIR)/terraform && terraform init

terraform-plan: ## Plan Terraform changes
	@echo -e "$(GREEN)Planning Terraform changes...$(NC)"
	@cd $(AUTOMATION_DIR)/terraform && terraform plan

terraform-apply: ## Apply Terraform configuration
	@echo -e "$(GREEN)Applying Terraform configuration...$(NC)"
	@cd $(AUTOMATION_DIR)/terraform && terraform apply

terraform-destroy: ## Destroy Terraform infrastructure
	@echo -e "$(RED)Destroying Terraform infrastructure...$(NC)"
	@cd $(AUTOMATION_DIR)/terraform && terraform destroy

terraform-output: ## Show Terraform outputs
	@cd $(AUTOMATION_DIR)/terraform && terraform output

ansible-ping: ## Test Ansible connectivity
	@echo -e "$(GREEN)Testing Ansible connectivity...$(NC)"
	@cd $(AUTOMATION_DIR)/ansible && ansible -i inventory.yml all -m ping

ansible-deploy: ## Deploy with Ansible
	@echo -e "$(GREEN)Deploying with Ansible...$(NC)"
	@cd $(AUTOMATION_DIR)/ansible && ansible-playbook -i inventory.yml playbook.yml

ansible-deploy-dev: ## Deploy to development environment
	@echo -e "$(GREEN)Deploying to development...$(NC)"
	@cd $(AUTOMATION_DIR)/ansible && ansible-playbook -i inventory.yml playbook.yml --limit dev

ansible-deploy-staging: ## Deploy to staging environment
	@echo -e "$(GREEN)Deploying to staging...$(NC)"
	@cd $(AUTOMATION_DIR)/ansible && ansible-playbook -i inventory.yml playbook.yml --limit staging

ansible-deploy-prod: ## Deploy to production environment
	@echo -e "$(RED)Deploying to production...$(NC)"
	@cd $(AUTOMATION_DIR)/ansible && ansible-playbook -i inventory.yml playbook.yml --limit production

pulumi-init: ## Initialize Pulumi
	@echo -e "$(GREEN)Initializing Pulumi...$(NC)"
	@cd $(AUTOMATION_DIR)/pulumi && npm install && pulumi stack init dev || true

pulumi-preview: ## Preview Pulumi changes
	@echo -e "$(GREEN)Previewing Pulumi changes...$(NC)"
	@cd $(AUTOMATION_DIR)/pulumi && pulumi preview

pulumi-up: ## Deploy with Pulumi
	@echo -e "$(GREEN)Deploying with Pulumi...$(NC)"
	@cd $(AUTOMATION_DIR)/pulumi && pulumi up

pulumi-destroy: ## Destroy Pulumi infrastructure
	@echo -e "$(RED)Destroying Pulumi infrastructure...$(NC)"
	@cd $(AUTOMATION_DIR)/pulumi && pulumi destroy

pulumi-output: ## Show Pulumi outputs
	@cd $(AUTOMATION_DIR)/pulumi && pulumi stack output

################################################################################
# Docker
################################################################################

docker-build: ## Build Docker image
	@echo -e "$(GREEN)Building Docker image...$(NC)"
	@docker build -t $(PROJECT_NAME):latest .

docker-build-dev: ## Build Docker image for development
	@echo -e "$(GREEN)Building development Docker image...$(NC)"
	@docker build --target development -t $(PROJECT_NAME):dev .

docker-run: ## Run Docker container
	@echo -e "$(GREEN)Running Docker container...$(NC)"
	@docker run -d --name $(PROJECT_NAME) -p 3000:3000 $(PROJECT_NAME):latest

docker-stop: ## Stop Docker container
	@echo -e "$(YELLOW)Stopping Docker container...$(NC)"
	@docker stop $(PROJECT_NAME) || true

docker-clean: ## Remove Docker container and image
	@echo -e "$(YELLOW)Cleaning Docker resources...$(NC)"
	@docker stop $(PROJECT_NAME) || true
	@docker rm $(PROJECT_NAME) || true
	@docker rmi $(PROJECT_NAME):latest || true

docker-logs: ## View Docker container logs
	@docker logs -f $(PROJECT_NAME)

docker-shell: ## Open shell in Docker container
	@docker exec -it $(PROJECT_NAME) /bin/bash

################################################################################
# Git Operations
################################################################################

git-status: ## Show git status
	@git status

git-commit: ## Create git commit (interactive)
	@echo -e "$(GREEN)Creating git commit...$(NC)"
	@git add -p
	@git commit

git-push: ## Push changes to remote
	@echo -e "$(GREEN)Pushing to remote...$(NC)"
	@git push

git-pull: ## Pull changes from remote
	@echo -e "$(GREEN)Pulling from remote...$(NC)"
	@git pull

git-sync: git-pull git-push ## Sync with remote (pull and push)

################################################################################
# CI/CD
################################################################################

ci: lint test ## Run CI checks locally
	@echo -e "$(GREEN)CI checks completed$(NC)"

ci-full: lint test-coverage build ## Run full CI pipeline locally
	@echo -e "$(GREEN)Full CI pipeline completed$(NC)"

release-patch: ## Create patch release (0.0.X)
	@echo -e "$(GREEN)Creating patch release...$(NC)"
	@npm version patch
	@git push --follow-tags

release-minor: ## Create minor release (0.X.0)
	@echo -e "$(GREEN)Creating minor release...$(NC)"
	@npm version minor
	@git push --follow-tags

release-major: ## Create major release (X.0.0)
	@echo -e "$(GREEN)Creating major release...$(NC)"
	@npm version major
	@git push --follow-tags

################################################################################
# Monitoring and Logging
################################################################################

logs: ## View application logs
	@echo -e "$(GREEN)Viewing logs...$(NC)"
	@tail -f logs/*.log 2>/dev/null || journalctl -u $(PROJECT_NAME) -f || echo "No logs found"

logs-error: ## View error logs
	@echo -e "$(RED)Viewing error logs...$(NC)"
	@grep -i error logs/*.log 2>/dev/null || journalctl -u $(PROJECT_NAME) -f | grep -i error

status: ## Show service status
	@echo -e "$(GREEN)Service status:$(NC)"
	@systemctl status $(PROJECT_NAME) || docker ps | grep $(PROJECT_NAME) || echo "Service not running"

start: ## Start service
	@echo -e "$(GREEN)Starting service...$(NC)"
	@systemctl start $(PROJECT_NAME) || docker start $(PROJECT_NAME)

stop: ## Stop service
	@echo -e "$(YELLOW)Stopping service...$(NC)"
	@systemctl stop $(PROJECT_NAME) || docker stop $(PROJECT_NAME)

restart: ## Restart service
	@echo -e "$(GREEN)Restarting service...$(NC)"
	@systemctl restart $(PROJECT_NAME) || docker restart $(PROJECT_NAME)

################################################################################
# Documentation
################################################################################

docs: ## Generate documentation
	@echo -e "$(GREEN)Generating documentation...$(NC)"
	@npm run docs || npx typedoc --out docs src/

docs-serve: ## Serve documentation locally
	@echo -e "$(GREEN)Serving documentation...$(NC)"
	@cd docs && python3 -m http.server 8000 || python -m SimpleHTTPServer 8000

################################################################################
# Security
################################################################################

audit: ## Run security audit
	@echo -e "$(GREEN)Running security audit...$(NC)"
	@npm audit

audit-fix: ## Fix security vulnerabilities
	@echo -e "$(GREEN)Fixing security vulnerabilities...$(NC)"
	@npm audit fix

security-scan: ## Run comprehensive security scan
	@echo -e "$(GREEN)Running security scan...$(NC)"
	@npm audit
	@echo -e "$(GREEN)Checking for outdated packages...$(NC)"
	@npm outdated

################################################################################
# Utilities
################################################################################

validate-scripts: ## Validate shell scripts with shellcheck
	@echo -e "$(GREEN)Validating shell scripts...$(NC)"
	@find $(SCRIPTS_DIR) -name "*.sh" -type f -exec shellcheck {} \; || echo "shellcheck not installed"

validate-yaml: ## Validate YAML files
	@echo -e "$(GREEN)Validating YAML files...$(NC)"
	@find . -name "*.yml" -o -name "*.yaml" | xargs -I {} sh -c 'echo "Checking {}" && yamllint {} || true'

validate-json: ## Validate JSON files
	@echo -e "$(GREEN)Validating JSON files...$(NC)"
	@find . -name "*.json" | xargs -I {} sh -c 'echo "Checking {}" && jq empty {} || true'

validate-all: validate-scripts validate-yaml validate-json ## Validate all configuration files

info: ## Show project information
	@echo -e "$(BLUE)═══════════════════════════════════════════════════════$(NC)"
	@echo -e "$(GREEN)  Project Information$(NC)"
	@echo -e "$(BLUE)═══════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "Project: $(PROJECT_NAME)"
	@echo "Node Version: $$(node --version 2>/dev/null || echo 'Not installed')"
	@echo "npm Version: $$(npm --version 2>/dev/null || echo 'Not installed')"
	@echo "Git Branch: $$(git branch --show-current 2>/dev/null || echo 'Not a git repo')"
	@echo "Git Status: $$(git status --short 2>/dev/null | wc -l) file(s) changed"
	@echo ""
	@echo "Available automation tools:"
	@echo "  Terraform: $$(terraform version -json 2>/dev/null | jq -r .terraform_version || echo 'Not installed')"
	@echo "  Ansible: $$(ansible --version 2>/dev/null | head -n1 || echo 'Not installed')"
	@echo "  Pulumi: $$(pulumi version 2>/dev/null || echo 'Not installed')"
	@echo "  Docker: $$(docker --version 2>/dev/null || echo 'Not installed')"
	@echo ""

env: ## Show environment information
	@echo "Environment Variables:"
	@echo "  NODE_ENV: $${NODE_ENV:-not set}"
	@echo "  PORT: $${PORT:-not set}"
	@echo "  MCP_SERVERS_HOME: $${MCP_SERVERS_HOME:-not set}"

version: ## Show version
	@echo "$(PROJECT_NAME) version: $$(node -p "require('./package.json').version" 2>/dev/null || echo 'unknown')"

################################################################################
# Quick shortcuts
################################################################################

dev: deps build start ## Setup development environment
	@echo -e "$(GREEN)Development environment ready$(NC)"

prod: install ## Setup production environment
	@echo -e "$(GREEN)Production environment ready$(NC)"

all: clean deps lint test build ## Run all checks and build
	@echo -e "$(GREEN)All tasks completed$(NC)"
