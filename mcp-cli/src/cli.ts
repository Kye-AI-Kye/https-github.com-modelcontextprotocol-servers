#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { installCommand } from './commands/install';
import { listCommand } from './commands/list';
import { enableCommand } from './commands/enable';
import { disableCommand } from './commands/disable';
import { updateCommand } from './commands/update';
import { statusCommand } from './commands/status';
import { configCommand } from './commands/config';
import * as path from 'path';
import * as os from 'os';

// Version from package.json
const packageJson = require('../package.json');

// MCP Home directory
export const MCP_HOME = process.env.MCP_HOME || path.join(os.homedir(), '.mcp');

const program = new Command();

program
  .name('mcp-cli')
  .description('CLI tool for managing MCP servers across repositories')
  .version(packageJson.version);

// Install command
program
  .command('install [servers...]')
  .description('Install one or more MCP servers')
  .option('-g, --global', 'Install globally')
  .option('-f, --force', 'Force reinstall even if already installed')
  .action(installCommand);

// List command
program
  .command('list')
  .alias('ls')
  .description('List available and installed MCP servers')
  .option('-a, --all', 'Show all servers including disabled ones')
  .option('-e, --enabled', 'Show only enabled servers')
  .option('-g, --global', 'Show global servers')
  .option('-l, --local', 'Show local/repository servers')
  .action(listCommand);

// Enable command
program
  .command('enable <servers...>')
  .description('Enable one or more MCP servers')
  .option('-g, --global', 'Enable globally')
  .action(enableCommand);

// Disable command
program
  .command('disable <servers...>')
  .description('Disable one or more MCP servers')
  .option('-g, --global', 'Disable globally')
  .action(disableCommand);

// Update command
program
  .command('update [servers...]')
  .description('Update MCP servers to latest version')
  .option('-a, --all', 'Update all servers')
  .option('-g, --global', 'Update global servers')
  .action(updateCommand);

// Status command
program
  .command('status')
  .description('Show status of MCP installation and servers')
  .option('-v, --verbose', 'Show detailed status')
  .action(statusCommand);

// Config command
program
  .command('config')
  .description('Manage MCP configuration')
  .option('-s, --show', 'Show current configuration')
  .option('-e, --edit', 'Edit configuration')
  .option('-g, --global', 'Manage global configuration')
  .action(configCommand);

// Info command
program
  .command('info <server>')
  .description('Show detailed information about a server')
  .action(async (server: string) => {
    const { getServerInfo } = await import('./utils/registry');
    const info = await getServerInfo(server);

    if (!info) {
      console.error(chalk.red(`Server '${server}' not found`));
      process.exit(1);
    }

    console.log(chalk.bold.blue(`\n${info.displayName}`));
    console.log(chalk.gray('─'.repeat(50)));
    console.log(`${chalk.bold('Name:')} ${info.name}`);
    console.log(`${chalk.bold('Description:')} ${info.description}`);
    console.log(`${chalk.bold('Version:')} ${info.version}`);
    console.log(`${chalk.bold('Repository:')} ${info.repository}`);
    console.log(`${chalk.bold('Install Type:')} ${info.installType}`);
    console.log(`${chalk.bold('Default Enabled:')} ${info.defaultEnabled ? chalk.green('Yes') : chalk.yellow('No')}`);
    console.log(`${chalk.bold('Requires Config:')} ${info.requiresConfig ? chalk.yellow('Yes') : chalk.green('No')}`);

    if (info.requiredEnv && info.requiredEnv.length > 0) {
      console.log(`${chalk.bold('Required Env:')} ${info.requiredEnv.join(', ')}`);
    }

    if (info.tags && info.tags.length > 0) {
      console.log(`${chalk.bold('Tags:')} ${info.tags.join(', ')}`);
    }

    if (info.capabilities && info.capabilities.length > 0) {
      console.log(`${chalk.bold('Capabilities:')} ${info.capabilities.join(', ')}`);
    }

    console.log('');
  });

// Search command
program
  .command('search <query>')
  .description('Search for MCP servers')
  .action(async (query: string) => {
    const { searchServers } = await import('./utils/registry');
    const results = await searchServers(query);

    if (results.length === 0) {
      console.log(chalk.yellow(`No servers found matching '${query}'`));
      return;
    }

    console.log(chalk.bold.blue(`\nSearch results for '${query}':\n`));

    results.forEach(server => {
      console.log(chalk.bold(server.displayName));
      console.log(chalk.gray(`  ${server.description}`));
      console.log(chalk.gray(`  Tags: ${server.tags?.join(', ') || 'none'}`));
      console.log('');
    });
  });

// Init command
program
  .command('init')
  .description('Initialize MCP in current repository')
  .option('-f, --force', 'Force initialization even if already initialized')
  .action(async (options) => {
    const { initRepository } = await import('./utils/repository');

    try {
      await initRepository(process.cwd(), options.force);
      console.log(chalk.green('\n✓ MCP initialized successfully\n'));
      console.log(chalk.gray('Next steps:'));
      console.log(chalk.gray('  1. Review .mcp/servers.json'));
      console.log(chalk.gray('  2. Enable servers: mcp enable <server>'));
      console.log(chalk.gray('  3. Configure environment variables in .mcp/local.json\n'));
    } catch (error) {
      console.error(chalk.red(`\n✗ Failed to initialize MCP: ${(error as Error).message}\n`));
      process.exit(1);
    }
  });

// Error handling
program.exitOverride();

try {
  program.parse(process.argv);
} catch (error: any) {
  if (error.code === 'commander.help') {
    // Help was displayed, exit normally
    process.exit(0);
  } else if (error.code === 'commander.version') {
    // Version was displayed, exit normally
    process.exit(0);
  } else {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

// If no command provided, show help
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
