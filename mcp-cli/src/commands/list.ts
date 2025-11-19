import chalk from 'chalk';
import { table } from 'table';
import { getAllServers, getServerInfo } from '../utils/registry';
import { getRepositoryConfig, findRepositoryRoot } from '../utils/repository';
import { getGlobalConfig } from '../utils/config';

export async function listCommand(options: any) {
  const showAll = options.all || false;
  const showEnabled = options.enabled || false;
  const showGlobal = options.global || false;
  const showLocal = options.local || false;

  console.log(chalk.bold.blue('\nMCP Servers\n'));

  const servers = await getAllServers();
  let repoConfig = null;
  let globalConfig = null;

  try {
    const repoRoot = await findRepositoryRoot();
    repoConfig = await getRepositoryConfig(repoRoot);
  } catch (error) {
    // Not in a repository, that's okay
  }

  try {
    globalConfig = await getGlobalConfig();
  } catch (error) {
    // Global config not found
  }

  // Prepare table data
  const data: string[][] = [
    [
      chalk.bold('Name'),
      chalk.bold('Status'),
      chalk.bold('Scope'),
      chalk.bold('Description'),
      chalk.bold('Config'),
    ],
  ];

  for (const server of servers) {
    let isEnabled = false;
    let scope = 'Available';

    // Check global status
    if (globalConfig?.mcpServers?.[server.name]) {
      isEnabled = globalConfig.mcpServers[server.name].enabled !== false;
      scope = 'Global';
    }

    // Check repository status (overrides global)
    if (repoConfig?.servers?.[server.name]) {
      isEnabled = repoConfig.servers[server.name].enabled === true;
      scope = 'Repository';
    }

    // Apply filters
    if (showEnabled && !isEnabled) continue;
    if (showGlobal && scope !== 'Global') continue;
    if (showLocal && scope !== 'Repository') continue;
    if (!showAll && !isEnabled && scope === 'Available') continue;

    const statusIcon = isEnabled ? chalk.green('●') : chalk.gray('○');
    const status = isEnabled ? chalk.green('Enabled') : chalk.gray('Disabled');
    const configStatus = server.requiresConfig
      ? chalk.yellow('Required')
      : chalk.gray('Optional');

    data.push([
      chalk.bold(server.name),
      `${statusIcon} ${status}`,
      scope === 'Global' ? chalk.blue(scope) : scope === 'Repository' ? chalk.cyan(scope) : chalk.gray(scope),
      server.description.length > 50
        ? server.description.substring(0, 47) + '...'
        : server.description,
      configStatus,
    ]);
  }

  if (data.length === 1) {
    console.log(chalk.yellow('No servers found matching the criteria.'));
    console.log(chalk.gray('\nTry running without filters or use "mcp list --all"\n'));
    return;
  }

  console.log(table(data, {
    border: {
      topBody: '─',
      topJoin: '┬',
      topLeft: '┌',
      topRight: '┐',
      bottomBody: '─',
      bottomJoin: '┴',
      bottomLeft: '└',
      bottomRight: '┘',
      bodyLeft: '│',
      bodyRight: '│',
      bodyJoin: '│',
      joinBody: '─',
      joinLeft: '├',
      joinRight: '┤',
      joinJoin: '┼',
    },
  }));

  // Show summary
  const enabledCount = data.slice(1).filter(row => row[1].includes('Enabled')).length;
  const totalCount = data.length - 1;

  console.log(chalk.gray(`Total: ${totalCount} servers (${enabledCount} enabled)\n`));

  // Show legend
  console.log(chalk.gray('Legend:'));
  console.log(chalk.gray(`  ${chalk.green('●')} Enabled  ${chalk.gray('○')} Disabled`));
  console.log(chalk.gray(`  ${chalk.blue('Global')} - Enabled globally`));
  console.log(chalk.gray(`  ${chalk.cyan('Repository')} - Enabled in current repository`));
  console.log(chalk.gray(`  ${chalk.gray('Available')} - Available but not enabled\n`));
}
