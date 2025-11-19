import chalk from 'chalk';
import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import { MCP_HOME } from '../cli';
import { getAllServers } from '../utils/registry';
import { findRepositoryRoot, getRepositoryConfig } from '../utils/repository';
import { getGlobalConfig } from '../utils/config';

export async function statusCommand(options: any) {
  const verbose = options.verbose || false;

  console.log(chalk.bold.blue('\nMCP Status\n'));

  // Check MCP Home
  await checkMcpHome();

  // Check global configuration
  await checkGlobalConfig(verbose);

  // Check repository configuration
  await checkRepositoryConfig(verbose);

  // Check installed servers
  await checkInstalledServers(verbose);

  console.log('');
}

async function checkMcpHome() {
  console.log(chalk.bold('MCP Home:'));
  console.log(`  Location: ${MCP_HOME}`);

  const exists = await fs.pathExists(MCP_HOME);
  if (exists) {
    console.log(chalk.green(`  Status: ${chalk.green('✓')} Initialized`));

    const directories = ['servers', 'configs', 'logs'];
    for (const dir of directories) {
      const dirPath = path.join(MCP_HOME, dir);
      const dirExists = await fs.pathExists(dirPath);
      console.log(`  ${dir}/: ${dirExists ? chalk.green('✓') : chalk.red('✗')}`);
    }
  } else {
    console.log(chalk.red(`  Status: ${chalk.red('✗')} Not initialized`));
    console.log(chalk.yellow(`  Run: cd global-mcp-setup && ./install.sh`));
  }
  console.log('');
}

async function checkGlobalConfig(verbose: boolean) {
  console.log(chalk.bold('Global Configuration:'));

  try {
    const config = await getGlobalConfig();
    console.log(chalk.green(`  Status: ${chalk.green('✓')} Found`));

    if (config.mcpServers) {
      const servers = Object.keys(config.mcpServers);
      const enabled = servers.filter(s => config.mcpServers[s].enabled !== false);
      console.log(`  Servers: ${servers.length} configured (${enabled.length} enabled)`);

      if (verbose) {
        enabled.forEach(server => {
          console.log(chalk.green(`    ✓ ${server}`));
        });
      }
    } else {
      console.log(chalk.yellow('  No servers configured'));
    }
  } catch (error) {
    console.log(chalk.red(`  Status: ${chalk.red('✗')} Not found`));
  }
  console.log('');
}

async function checkRepositoryConfig(verbose: boolean) {
  console.log(chalk.bold('Repository Configuration:'));

  try {
    const repoRoot = await findRepositoryRoot();
    console.log(`  Location: ${repoRoot}`);

    const config = await getRepositoryConfig(repoRoot);
    console.log(chalk.green(`  Status: ${chalk.green('✓')} Configured`));

    if (config.servers) {
      const servers = Object.keys(config.servers);
      const enabled = servers.filter(s => config.servers[s].enabled === true);
      console.log(`  Servers: ${servers.length} configured (${enabled.length} enabled)`);

      if (verbose) {
        enabled.forEach(server => {
          console.log(chalk.green(`    ✓ ${server}`));
        });
      }
    } else {
      console.log(chalk.yellow('  No servers configured'));
    }
  } catch (error) {
    console.log(chalk.yellow(`  Status: Not in a repository or not configured`));
    console.log(chalk.gray(`  Run "mcp init" to initialize MCP in this repository`));
  }
  console.log('');
}

async function checkInstalledServers(verbose: boolean) {
  console.log(chalk.bold('Installed Servers:'));

  const serversDir = path.join(MCP_HOME, 'servers');
  if (!await fs.pathExists(serversDir)) {
    console.log(chalk.yellow('  No servers installed'));
    return;
  }

  const installedDirs = await fs.readdir(serversDir);
  const allServers = await getAllServers();

  console.log(`  Total: ${installedDirs.length} servers installed`);

  if (verbose) {
    for (const dir of installedDirs) {
      const serverDir = path.join(serversDir, dir);
      const stat = await fs.stat(serverDir);

      if (stat.isDirectory()) {
        const serverInfo = allServers.find(s => s.name === dir);
        const hasPackageJson = await fs.pathExists(path.join(serverDir, 'package.json'));
        const hasDist = await fs.pathExists(path.join(serverDir, 'dist'));

        console.log(`  ${chalk.bold(dir)}:`);
        if (serverInfo) {
          console.log(chalk.gray(`    Version: ${serverInfo.version}`));
        }
        console.log(chalk.gray(`    Type: ${hasPackageJson ? 'Node.js' : 'Unknown'}`));
        console.log(chalk.gray(`    Built: ${hasDist ? chalk.green('Yes') : chalk.yellow('No')}`));
      }
    }
  }
}
