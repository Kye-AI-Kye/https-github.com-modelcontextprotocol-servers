import chalk from 'chalk';
import { getServerInfo } from '../utils/registry';
import { findRepositoryRoot, getRepositoryConfig, saveRepositoryConfig } from '../utils/repository';
import { getGlobalConfig, saveGlobalConfig } from '../utils/config';

export async function disableCommand(servers: string[], options: any) {
  const isGlobal = options.global || false;

  console.log(chalk.blue(`\nDisabling servers ${isGlobal ? 'globally' : 'in repository'}...\n`));

  for (const serverName of servers) {
    await disableServer(serverName, isGlobal);
  }

  console.log(chalk.green('\n✓ Servers disabled successfully\n'));
}

async function disableServer(serverName: string, isGlobal: boolean) {
  console.log(chalk.blue(`Disabling ${serverName}...`));

  const serverInfo = await getServerInfo(serverName);
  if (!serverInfo) {
    console.error(chalk.red(`  ✗ Server '${serverName}' not found in registry`));
    return;
  }

  try {
    if (isGlobal) {
      await disableGlobalServer(serverName);
    } else {
      await disableRepositoryServer(serverName);
    }

    console.log(chalk.green(`  ✓ ${serverName} disabled`));
  } catch (error) {
    console.error(chalk.red(`  ✗ Failed to disable ${serverName}: ${(error as Error).message}`));
  }
}

async function disableGlobalServer(serverName: string) {
  const config = await getGlobalConfig();

  if (!config.mcpServers || !config.mcpServers[serverName]) {
    console.log(chalk.yellow(`  ⚠ ${serverName} is not configured globally`));
    return;
  }

  config.mcpServers[serverName].enabled = false;
  await saveGlobalConfig(config);
}

async function disableRepositoryServer(serverName: string) {
  const repoRoot = await findRepositoryRoot();
  const config = await getRepositoryConfig(repoRoot);

  if (!config.servers || !config.servers[serverName]) {
    console.log(chalk.yellow(`  ⚠ ${serverName} is not configured in this repository`));
    return;
  }

  config.servers[serverName].enabled = false;
  await saveRepositoryConfig(repoRoot, config);
}
