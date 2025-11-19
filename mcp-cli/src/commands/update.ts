import chalk from 'chalk';
import * as fs from 'fs-extra';
import * as path from 'path';
import { execSync } from 'child_process';
import { MCP_HOME } from '../cli';
import { getAllServers, getServerInfo } from '../utils/registry';

export async function updateCommand(servers: string[], options: any) {
  const updateAll = options.all || false;
  const isGlobal = options.global !== false; // Default to global

  console.log(chalk.blue('\nUpdating MCP Servers\n'));

  if (updateAll) {
    const allServers = await getAllServers();
    servers = allServers.map(s => s.name);
  }

  if (servers.length === 0) {
    console.log(chalk.yellow('No servers specified. Use --all to update all servers.'));
    return;
  }

  for (const serverName of servers) {
    await updateServer(serverName, isGlobal);
  }

  console.log(chalk.green('\n✓ Update completed\n'));
}

async function updateServer(serverName: string, isGlobal: boolean) {
  console.log(chalk.blue(`Updating ${serverName}...`));

  const serverInfo = await getServerInfo(serverName);
  if (!serverInfo) {
    console.error(chalk.red(`  ✗ Server '${serverName}' not found in registry`));
    return;
  }

  const serverDir = path.join(MCP_HOME, 'servers', serverName);

  if (!await fs.pathExists(serverDir)) {
    console.log(chalk.yellow(`  ⚠ ${serverName} is not installed. Installing...`));
    const { installCommand } = await import('./install');
    await installCommand([serverName], { global: isGlobal, force: false });
    return;
  }

  try {
    switch (serverInfo.installType) {
      case 'git':
        await updateFromGit(serverDir);
        break;
      case 'npm':
        await updateFromNpm(serverDir, serverInfo);
        break;
      default:
        console.error(chalk.red(`  ✗ Unknown install type: ${serverInfo.installType}`));
        return;
    }

    console.log(chalk.green(`  ✓ ${serverName} updated successfully`));
  } catch (error) {
    console.error(chalk.red(`  ✗ Failed to update ${serverName}: ${(error as Error).message}`));
  }
}

async function updateFromGit(serverDir: string) {
  console.log(chalk.gray('  Pulling latest changes...'));

  // Stash any local changes
  try {
    execSync('git stash', { cwd: serverDir, stdio: 'pipe' });
  } catch (error) {
    // No changes to stash, that's fine
  }

  // Pull latest
  execSync('git pull', { cwd: serverDir, stdio: 'inherit' });

  // Update dependencies if package.json exists
  const packageJsonPath = path.join(serverDir, 'package.json');
  if (await fs.pathExists(packageJsonPath)) {
    console.log(chalk.gray('  Updating dependencies...'));
    execSync('npm install --production', { cwd: serverDir, stdio: 'inherit' });

    // Rebuild if there's a build script
    const packageJson = await fs.readJson(packageJsonPath);
    if (packageJson.scripts && packageJson.scripts.build) {
      console.log(chalk.gray('  Rebuilding...'));
      execSync('npm run build', { cwd: serverDir, stdio: 'inherit' });
    }
  }
}

async function updateFromNpm(serverDir: string, serverInfo: any) {
  console.log(chalk.gray('  Updating from npm...'));
  const packageName = serverInfo.repository;
  execSync(`npm update ${packageName}`, { cwd: serverDir, stdio: 'inherit' });
}
