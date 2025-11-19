import chalk from 'chalk';
import * as fs from 'fs-extra';
import * as path from 'path';
import { MCP_HOME } from '../cli';
import { getServerInfo } from '../utils/registry';
import { findRepositoryRoot, getRepositoryConfig, saveRepositoryConfig } from '../utils/repository';
import { getGlobalConfig, saveGlobalConfig } from '../utils/config';

export async function enableCommand(servers: string[], options: any) {
  const isGlobal = options.global || false;

  console.log(chalk.blue(`\nEnabling servers ${isGlobal ? 'globally' : 'in repository'}...\n`));

  for (const serverName of servers) {
    await enableServer(serverName, isGlobal);
  }

  console.log(chalk.green('\n✓ Servers enabled successfully\n'));
}

async function enableServer(serverName: string, isGlobal: boolean) {
  console.log(chalk.blue(`Enabling ${serverName}...`));

  const serverInfo = await getServerInfo(serverName);
  if (!serverInfo) {
    console.error(chalk.red(`  ✗ Server '${serverName}' not found in registry`));
    return;
  }

  try {
    if (isGlobal) {
      await enableGlobalServer(serverName, serverInfo);
    } else {
      await enableRepositoryServer(serverName, serverInfo);
    }

    console.log(chalk.green(`  ✓ ${serverName} enabled`));

    // Show configuration requirements
    if (serverInfo.requiresConfig) {
      console.log(chalk.yellow(`  ⚠ Configuration required:`));
      if (serverInfo.requiredEnv) {
        serverInfo.requiredEnv.forEach(env => {
          console.log(chalk.gray(`    - ${env}`));
        });
      }
      console.log(chalk.gray(`  Add these to your ${isGlobal ? 'global config' : '.mcp/local.json'}`));
    }
  } catch (error) {
    console.error(chalk.red(`  ✗ Failed to enable ${serverName}: ${(error as Error).message}`));
  }
}

async function enableGlobalServer(serverName: string, serverInfo: any) {
  const config = await getGlobalConfig();

  if (!config.mcpServers) {
    config.mcpServers = {};
  }

  if (!config.mcpServers[serverName]) {
    const serverPath = path.join(MCP_HOME, 'servers', serverName);
    const distPath = path.join(serverPath, 'dist', 'index.js');
    const srcPath = path.join(serverPath, 'src', 'index.js');
    const mainPath = path.join(serverPath, 'index.js');

    let execPath = '';
    if (await fs.pathExists(distPath)) {
      execPath = distPath;
    } else if (await fs.pathExists(srcPath)) {
      execPath = srcPath;
    } else if (await fs.pathExists(mainPath)) {
      execPath = mainPath;
    } else {
      throw new Error(`Could not find entry point for ${serverName}`);
    }

    config.mcpServers[serverName] = {
      command: 'node',
      args: [execPath],
      env: {},
      enabled: true,
    };
  } else {
    config.mcpServers[serverName].enabled = true;
  }

  await saveGlobalConfig(config);
}

async function enableRepositoryServer(serverName: string, serverInfo: any) {
  const repoRoot = await findRepositoryRoot();
  const config = await getRepositoryConfig(repoRoot);

  if (!config.servers) {
    config.servers = {};
  }

  if (!config.servers[serverName]) {
    config.servers[serverName] = {
      enabled: true,
      scope: 'repository',
      env: {},
      args: [],
      inheritGlobal: true,
    };
  } else {
    config.servers[serverName].enabled = true;
  }

  await saveRepositoryConfig(repoRoot, config);
}
