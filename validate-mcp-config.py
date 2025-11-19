#!/usr/bin/env python3

"""
MCP Configuration Validator (Python version)

Validates MCP server configuration files for correctness and security.

Usage:
    python validate-mcp-config.py [config-file-path]
    python validate-mcp-config.py .claude/mcp_config.json

Exit codes:
    0 - Configuration is valid
    1 - Configuration has errors
    2 - File not found or invalid JSON
"""

import json
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Any, Set


class Colors:
    """ANSI color codes for terminal output"""
    RESET = '\033[0m'
    RED = '\033[31m'
    GREEN = '\033[32m'
    YELLOW = '\033[33m'
    BLUE = '\033[34m'
    CYAN = '\033[36m'


class ConfigValidator:
    """Validates MCP configuration files"""

    def __init__(self):
        self.errors: List[str] = []
        self.warnings: List[str] = []
        self.info: List[str] = []

    def log(self, message: str, msg_type: str = 'info'):
        """Log a message with appropriate color and type"""
        prefix = {
            'error': f'{Colors.RED}[ERROR]{Colors.RESET}',
            'warning': f'{Colors.YELLOW}[WARN]{Colors.RESET}',
            'info': f'{Colors.CYAN}[INFO]{Colors.RESET}',
            'success': f'{Colors.GREEN}[OK]{Colors.RESET}',
        }.get(msg_type, '[INFO]')

        print(f'{prefix} {message}')

        if msg_type == 'error':
            self.errors.append(message)
        elif msg_type == 'warning':
            self.warnings.append(message)
        elif msg_type == 'info':
            self.info.append(message)

    def validate_file_exists(self, file_path: str) -> bool:
        """Check if configuration file exists"""
        if not Path(file_path).exists():
            self.log(f'Configuration file not found: {file_path}', 'error')
            return False
        self.log(f'Configuration file found: {file_path}', 'success')
        return True

    def validate_json(self, file_path: str) -> Dict[str, Any] | None:
        """Validate JSON syntax"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                config = json.load(f)
            self.log('JSON syntax is valid', 'success')
            return config
        except json.JSONDecodeError as e:
            self.log(f'Invalid JSON: {e}', 'error')
            return None
        except Exception as e:
            self.log(f'Error reading file: {e}', 'error')
            return None

    def validate_structure(self, config: Dict[str, Any]) -> bool:
        """Validate configuration structure"""
        self.log('Validating configuration structure...', 'info')

        if 'mcpServers' not in config and 'mcp' not in config:
            self.log('Missing required "mcpServers" or "mcp" root object', 'error')
            return False

        servers = config.get('mcpServers', {})
        if 'mcp' in config:
            servers = config['mcp'].get('servers', {})

        if not servers:
            self.log('No MCP servers configured', 'warning')
            return True

        self.log(f'Found {len(servers)} server(s) configured', 'success')
        return True

    def validate_server(self, name: str, server_config: Dict[str, Any]) -> bool:
        """Validate individual server configuration"""
        self.log(f'\nValidating server: {Colors.BLUE}{name}{Colors.RESET}', 'info')

        # Check required fields
        if 'command' not in server_config:
            self.log(f'  Missing required "command" field for server "{name}"', 'error')
            return False

        if 'args' not in server_config or not isinstance(server_config['args'], list):
            self.log(f'  Missing or invalid "args" field for server "{name}"', 'error')
            return False

        # Check command type
        allowed_commands = ['npx', 'node', 'python', 'python3', 'uvx']
        if server_config['command'] not in allowed_commands:
            self.log(
                f'  Potentially unsafe command "{server_config["command"]}" for server "{name}"',
                'warning'
            )

        # Check for environment variables
        env = server_config.get('env', {})
        if env:
            self.log(f'  Environment variables configured: {len(env)}', 'info')

            # Check for hardcoded secrets
            for key, value in env.items():
                if value and isinstance(value, str) and not value.startswith('${'):
                    if self.looks_like_secret(value):
                        self.log(
                            f'  Possible hardcoded secret in "{key}" - use environment variable substitution',
                            'warning'
                        )

        # Check args for potential issues
        for index, arg in enumerate(server_config['args']):
            if isinstance(arg, str) and '${' in arg and '}' in arg:
                self.log(f'  Environment variable substitution found in arg[{index}]: {arg}', 'info')

        self.log(f'  Server "{name}" configuration is valid', 'success')
        return True

    @staticmethod
    def looks_like_secret(value: str) -> bool:
        """Check if value looks like a secret"""
        secret_patterns = [
            r'^[A-Za-z0-9+/]{32,}={0,2}$',  # Base64
            r'^[0-9a-f]{32,}$',  # Hex
            r'^[A-Z0-9_]{20,}$',  # API keys
            r'^ghp_[A-Za-z0-9]{36,}$',  # GitHub token
            r'^glpat-[A-Za-z0-9_-]{20,}$',  # GitLab token
            r'^xoxb-[A-Za-z0-9-]{50,}$',  # Slack token
            r'^sk-[A-Za-z0-9]{32,}$',  # OpenAI/Anthropic key pattern
        ]

        return any(re.match(pattern, value, re.IGNORECASE) for pattern in secret_patterns)

    def validate_env_vars(self, config: Dict[str, Any]):
        """Check for required environment variables"""
        self.log('\nChecking for required environment variables...', 'info')

        servers = config.get('mcpServers', {})
        if 'mcp' in config:
            servers = config['mcp'].get('servers', {})

        # Extract all environment variable references
        config_str = json.dumps(servers)
        env_var_pattern = r'\$\{([^}]+)\}'
        required_env_vars: Set[str] = set(re.findall(env_var_pattern, config_str))

        if required_env_vars:
            self.log(f'  Found {len(required_env_vars)} environment variable reference(s)', 'info')

            for var_name in required_env_vars:
                if var_name not in os.environ:
                    self.log(f'  Environment variable not set: {var_name}', 'warning')
                else:
                    self.log(f'  Environment variable set: {var_name}', 'success')
        else:
            self.log('  No environment variable substitutions found', 'info')

    def validate_security(self, config: Dict[str, Any]):
        """Perform security checks"""
        self.log('\nPerforming security checks...', 'info')

        config_str = json.dumps(config, indent=2)

        # Check for common secrets in config
        if re.search(r'password\s*[:=]\s*["\'][^"\']+["\']', config_str, re.IGNORECASE):
            self.log('  Found potential hardcoded password', 'warning')

        if re.search(r'api[_-]?key\s*[:=]\s*["\'][^"\']+["\']', config_str, re.IGNORECASE):
            self.log('  Found potential hardcoded API key', 'warning')

        if re.search(r'secret\s*[:=]\s*["\'][^"\']+["\']', config_str, re.IGNORECASE):
            self.log('  Found potential hardcoded secret', 'warning')

        # Check for absolute paths that might be sensitive
        if re.search(r'/home/[^/]+/\.ssh', config_str):
            self.log('  Found reference to SSH directory - ensure this is intended', 'warning')

        self.log('  Security check completed', 'success')

    def validate(self, file_path: str) -> bool:
        """Main validation function"""
        print(f'\n{"=" * 70}')
        print(f'{Colors.CYAN}MCP Configuration Validator{Colors.RESET}')
        print(f'{"=" * 70}\n')

        # Step 1: Check file exists
        if not self.validate_file_exists(file_path):
            return False

        # Step 2: Validate JSON syntax
        config = self.validate_json(file_path)
        if config is None:
            return False

        # Step 3: Validate structure
        if not self.validate_structure(config):
            return False

        # Step 4: Validate each server
        servers = config.get('mcpServers', {})
        if 'mcp' in config:
            servers = config['mcp'].get('servers', {})

        all_servers_valid = True
        for name, server_config in servers.items():
            if not self.validate_server(name, server_config):
                all_servers_valid = False

        # Step 5: Check environment variables
        self.validate_env_vars(config)

        # Step 6: Security validation
        self.validate_security(config)

        # Print summary
        self.print_summary()

        return all_servers_valid and len(self.errors) == 0

    def print_summary(self):
        """Print validation summary"""
        print(f'\n{"=" * 70}')
        print(f'{Colors.CYAN}Validation Summary{Colors.RESET}')
        print(f'{"=" * 70}\n')

        print(f'{Colors.RED}Errors:{Colors.RESET}   {len(self.errors)}')
        print(f'{Colors.YELLOW}Warnings:{Colors.RESET} {len(self.warnings)}')
        print(f'{Colors.CYAN}Info:{Colors.RESET}     {len(self.info)}\n')

        if not self.errors:
            print(f'{Colors.GREEN}✓ Configuration is valid!{Colors.RESET}\n')
        else:
            print(f'{Colors.RED}✗ Configuration has errors - please fix them{Colors.RESET}\n')


def main():
    """Main entry point"""
    config_path = sys.argv[1] if len(sys.argv) > 1 else '.claude/mcp_config.json'

    validator = ConfigValidator()
    is_valid = validator.validate(config_path)

    sys.exit(0 if is_valid else 1)


if __name__ == '__main__':
    main()
