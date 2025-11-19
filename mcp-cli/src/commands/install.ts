import chalk from 'chalk';
import * as fs from 'fs-extra';
import * as path from 'path';
import { execSync } from 'child_process';
import { MCP_HOME } from '../cli';
import { getServerInfo } from '../utils/registry';
import { findRepositoryRoot } from '../utils/repository';

export async function installCommand(servers: string[], options: any) {
  const isGlobal = options.global || false;
  const force = options.force || false;

  console.log(chalk.blue(`\n${isGlobal ? 'Global' : 'Local'} MCP Server Installation\n`));

  if (servers.length === 0) {
    console.log(chalk.yellow('No servers specified. Use "mcp list" to see available servers.'));
    return;
  }

  for (const serverName of servers) {
    await installServer(serverName, isGlobal, force);
  }

  console.log(chalk.green('\n✓ Installation completed\n'));
}

async function installServer(serverName: string, isGlobal: boolean, force: boolean) {
  console.log(chalk.blue(`Installing ${serverName}...`));

  const serverInfo = await getServerInfo(serverName);
  if (!serverInfo) {
    console.error(chalk.red(`  ✗ Server '${serverName}' not found in registry`));
    return;
  }

  const installDir = isGlobal
    ? path.join(MCP_HOME, 'servers', serverName)
    : path.join(await findRepositoryRoot(), '.mcp', 'servers', serverName);

  // Check if already installed
  if (await fs.pathExists(installDir) && !force) {
    console.log(chalk.yellow(`  ⚠ ${serverName} is already installed. Use --force to reinstall.`));
    return;
  }

  // Create installation directory
  await fs.ensureDir(installDir);

  try {
    switch (serverInfo.installType) {
      case 'git':
        await installFromGit(serverInfo, installDir, force);
        break;
      case 'npm':
        await installFromNpm(serverInfo, installDir);
        break;
      default:
        console.error(chalk.red(`  ✗ Unknown install type: ${serverInfo.installType}`));
        return;
    }

    console.log(chalk.green(`  ✓ ${serverName} installed successfully`));

    // Show configuration requirements
    if (serverInfo.requiresConfig) {
      console.log(chalk.yellow(`  ⚠ Configuration required:`));
      if (serverInfo.requiredEnv) {
        serverInfo.requiredEnv.forEach(env => {
          console.log(chalk.gray(`    - ${env}`));
        });
      }
    }
  } catch (error) {
    console.error(chalk.red(`  ✗ Failed to install ${serverName}: ${(error as Error).message}`));
  }
}

async function installFromGit(serverInfo: any, installDir: string, force: boolean) {
  const repoUrl = serverInfo.repository;
  const serverPath = serverInfo.path;

  if (await fs.pathExists(path.join(installDir, '.git'))) {
    // Update existing installation
    console.log(chalk.gray('  Updating from git...'));
    execSync('git pull', { cwd: installDir, stdio: 'inherit' });
  } else {
    // Fresh clone
    console.log(chalk.gray('  Cloning from git...'));

    if (force && await fs.pathExists(installDir)) {
      await fs.remove(installDir);
    }

    // Clone the repository
    const tempDir = path.join(installDir, '..', `${serverInfo.name}-temp`);
    execSync(`git clone --depth 1 ${repoUrl} "${tempDir}"`, { stdio: 'inherit' });

    // If there's a specific path, copy only that
    if (serverPath) {
      const sourcePath = path.join(tempDir, serverPath);
      if (await fs.pathExists(sourcePath)) {
        await fs.copy(sourcePath, installDir);
      } else {
        await fs.copy(tempDir, installDir);
      }
      await fs.remove(tempDir);
    } else {
      await fs.move(tempDir, installDir, { overwrite: true });
    }
  }

  // Install npm dependencies if package.json exists
  const packageJsonPath = path.join(installDir, 'package.json');
  if (await fs.pathExists(packageJsonPath)) {
    console.log(chalk.gray('  Installing dependencies...'));
    execSync('npm install --production', { cwd: installDir, stdio: 'inherit' });

    // Build if there's a build script
    const packageJson = await fs.readJson(packageJsonPath);
    if (packageJson.scripts && packageJson.scripts.build) {
      console.log(chalk.gray('  Building...'));
      execSync('npm run build', { cwd: installDir, stdio: 'inherit' });
    }
  }
}

async function installFromNpm(serverInfo: any, installDir: string) {
  console.log(chalk.gray('  Installing from npm...'));
  const packageName = serverInfo.repository;
  execSync(`npm install ${packageName} --production`, { cwd: installDir, stdio: 'inherit' });
}
