#!/usr/bin/env node

/**
 * MCP Configuration Validator
 *
 * Validates MCP server configuration files for correctness and security.
 *
 * Usage:
 *   node validate-mcp-config.js [config-file-path]
 *   node validate-mcp-config.js .claude/mcp_config.json
 *
 * Exit codes:
 *   0 - Configuration is valid
 *   1 - Configuration has errors
 *   2 - File not found or invalid JSON
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

class ConfigValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.info = [];
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = {
      error: `${colors.red}[ERROR]${colors.reset}`,
      warning: `${colors.yellow}[WARN]${colors.reset}`,
      info: `${colors.cyan}[INFO]${colors.reset}`,
      success: `${colors.green}[OK]${colors.reset}`,
    }[type] || '[INFO]';

    console.log(`${prefix} ${message}`);

    if (type === 'error') this.errors.push(message);
    if (type === 'warning') this.warnings.push(message);
    if (type === 'info') this.info.push(message);
  }

  validateFileExists(filePath) {
    if (!fs.existsSync(filePath)) {
      this.log(`Configuration file not found: ${filePath}`, 'error');
      return false;
    }
    this.log(`Configuration file found: ${filePath}`, 'success');
    return true;
  }

  validateJSON(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const config = JSON.parse(content);
      this.log('JSON syntax is valid', 'success');
      return config;
    } catch (error) {
      this.log(`Invalid JSON: ${error.message}`, 'error');
      return null;
    }
  }

  validateStructure(config) {
    this.log('Validating configuration structure...', 'info');

    if (!config.mcpServers && !config.mcp) {
      this.log('Missing required "mcpServers" or "mcp" root object', 'error');
      return false;
    }

    const servers = config.mcpServers || config.mcp?.servers || {};

    if (Object.keys(servers).length === 0) {
      this.log('No MCP servers configured', 'warning');
      return true;
    }

    this.log(`Found ${Object.keys(servers).length} server(s) configured`, 'success');
    return true;
  }

  validateServer(name, serverConfig) {
    this.log(`\nValidating server: ${colors.blue}${name}${colors.reset}`, 'info');

    // Check required fields
    if (!serverConfig.command) {
      this.log(`  Missing required "command" field for server "${name}"`, 'error');
      return false;
    }

    if (!serverConfig.args || !Array.isArray(serverConfig.args)) {
      this.log(`  Missing or invalid "args" field for server "${name}"`, 'error');
      return false;
    }

    // Check command type
    const allowedCommands = ['npx', 'node', 'python', 'python3', 'uvx'];
    if (!allowedCommands.includes(serverConfig.command)) {
      this.log(`  Potentially unsafe command "${serverConfig.command}" for server "${name}"`, 'warning');
    }

    // Check for environment variables
    if (serverConfig.env && Object.keys(serverConfig.env).length > 0) {
      this.log(`  Environment variables configured: ${Object.keys(serverConfig.env).length}`, 'info');

      // Check for hardcoded secrets
      for (const [key, value] of Object.entries(serverConfig.env)) {
        if (value && typeof value === 'string' && !value.startsWith('${')) {
          if (this.looksLikeSecret(value)) {
            this.log(`  Possible hardcoded secret in "${key}" - use environment variable substitution`, 'warning');
          }
        }
      }
    }

    // Check args for potential issues
    serverConfig.args.forEach((arg, index) => {
      if (typeof arg === 'string' && arg.includes('${') && arg.includes('}')) {
        this.log(`  Environment variable substitution found in arg[${index}]: ${arg}`, 'info');
      }
    });

    this.log(`  Server "${name}" configuration is valid`, 'success');
    return true;
  }

  looksLikeSecret(value) {
    // Check if value looks like a secret (API key, token, password)
    const secretPatterns = [
      /^[A-Za-z0-9+/]{32,}={0,2}$/, // Base64
      /^[0-9a-f]{32,}$/i, // Hex
      /^[A-Z0-9_]{20,}$/i, // API keys
      /^ghp_[A-Za-z0-9]{36,}$/, // GitHub token
      /^glpat-[A-Za-z0-9_-]{20,}$/, // GitLab token
      /^xoxb-[A-Za-z0-9-]{50,}$/, // Slack token
      /^sk-[A-Za-z0-9]{32,}$/, // OpenAI/Anthropic key pattern
    ];

    return secretPatterns.some(pattern => pattern.test(value));
  }

  validateEnvVars(config) {
    this.log('\nChecking for required environment variables...', 'info');

    const servers = config.mcpServers || config.mcp?.servers || {};
    const requiredEnvVars = new Set();

    // Extract all environment variable references
    JSON.stringify(servers).match(/\$\{([^}]+)\}/g)?.forEach(match => {
      const varName = match.slice(2, -1);
      requiredEnvVars.add(varName);
    });

    if (requiredEnvVars.size > 0) {
      this.log(`  Found ${requiredEnvVars.size} environment variable reference(s)`, 'info');

      requiredEnvVars.forEach(varName => {
        if (!process.env[varName]) {
          this.log(`  Environment variable not set: ${varName}`, 'warning');
        } else {
          this.log(`  Environment variable set: ${varName}`, 'success');
        }
      });
    } else {
      this.log('  No environment variable substitutions found', 'info');
    }
  }

  validateSecurity(config) {
    this.log('\nPerforming security checks...', 'info');

    const configStr = JSON.stringify(config, null, 2);

    // Check for common secrets in config
    if (configStr.match(/password\s*[:=]\s*["'][^"']+["']/i)) {
      this.log('  Found potential hardcoded password', 'warning');
    }

    if (configStr.match(/api[_-]?key\s*[:=]\s*["'][^"']+["']/i)) {
      this.log('  Found potential hardcoded API key', 'warning');
    }

    if (configStr.match(/secret\s*[:=]\s*["'][^"']+["']/i)) {
      this.log('  Found potential hardcoded secret', 'warning');
    }

    // Check for absolute paths that might be sensitive
    if (configStr.match(/\/home\/[^/]+\/\.ssh/)) {
      this.log('  Found reference to SSH directory - ensure this is intended', 'warning');
    }

    this.log('  Security check completed', 'success');
  }

  validate(filePath) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`${colors.cyan}MCP Configuration Validator${colors.reset}`);
    console.log(`${'='.repeat(70)}\n`);

    // Step 1: Check file exists
    if (!this.validateFileExists(filePath)) {
      return false;
    }

    // Step 2: Validate JSON syntax
    const config = this.validateJSON(filePath);
    if (!config) {
      return false;
    }

    // Step 3: Validate structure
    if (!this.validateStructure(config)) {
      return false;
    }

    // Step 4: Validate each server
    const servers = config.mcpServers || config.mcp?.servers || {};
    let allServersValid = true;

    for (const [name, serverConfig] of Object.entries(servers)) {
      if (!this.validateServer(name, serverConfig)) {
        allServersValid = false;
      }
    }

    // Step 5: Check environment variables
    this.validateEnvVars(config);

    // Step 6: Security validation
    this.validateSecurity(config);

    // Print summary
    this.printSummary();

    return allServersValid && this.errors.length === 0;
  }

  printSummary() {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`${colors.cyan}Validation Summary${colors.reset}`);
    console.log(`${'='.repeat(70)}\n`);

    console.log(`${colors.red}Errors:${colors.reset}   ${this.errors.length}`);
    console.log(`${colors.yellow}Warnings:${colors.reset} ${this.warnings.length}`);
    console.log(`${colors.cyan}Info:${colors.reset}     ${this.info.length}\n`);

    if (this.errors.length === 0) {
      console.log(`${colors.green}✓ Configuration is valid!${colors.reset}\n`);
    } else {
      console.log(`${colors.red}✗ Configuration has errors - please fix them${colors.reset}\n`);
    }
  }
}

// Main execution
function main() {
  const args = process.argv.slice(2);
  const configPath = args[0] || '.claude/mcp_config.json';

  const validator = new ConfigValidator();
  const isValid = validator.validate(configPath);

  process.exit(isValid ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = ConfigValidator;
