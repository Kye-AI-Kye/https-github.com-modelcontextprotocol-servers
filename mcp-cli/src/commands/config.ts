import chalk from 'chalk';
import { execSync } from 'child_process';
import * as path from 'path';
import * as os from 'os';
import { MCP_HOME } from '../cli';
import { getGlobalConfig } from '../utils/config';
import { findRepositoryRoot, getRepositoryConfig } from '../utils/repository';

export async function configCommand(options: any) {
  const show = options.show || false;
  const edit = options.edit || false;
  const isGlobal = options.global || false;

  if (!show && !edit) {
    // Default to showing config
    await showConfig(isGlobal);
  } else if (show) {
    await showConfig(isGlobal);
  } else if (edit) {
    await editConfig(isGlobal);
  }
}

async function showConfig(isGlobal: boolean) {
  console.log(chalk.bold.blue(`\n${isGlobal ? 'Global' : 'Repository'} Configuration\n`));

  try {
    if (isGlobal) {
      const config = await getGlobalConfig();
      console.log(JSON.stringify(config, null, 2));
    } else {
      const repoRoot = await findRepositoryRoot();
      const config = await getRepositoryConfig(repoRoot);
      console.log(JSON.stringify(config, null, 2));
    }
  } catch (error) {
    console.error(chalk.red(`\nFailed to load configuration: ${(error as Error).message}\n`));
  }
}

async function editConfig(isGlobal: boolean) {
  console.log(chalk.blue(`\nOpening ${isGlobal ? 'global' : 'repository'} configuration...\n`));

  let configPath: string;

  try {
    if (isGlobal) {
      // Determine Claude Desktop config location based on platform
      const platform = os.platform();
      let claudeConfigDir: string;

      if (platform === 'darwin') {
        claudeConfigDir = path.join(os.homedir(), 'Library', 'Application Support', 'Claude');
      } else if (platform === 'win32') {
        claudeConfigDir = path.join(process.env.APPDATA || '', 'Claude');
      } else {
        claudeConfigDir = path.join(os.homedir(), '.config', 'Claude');
      }

      configPath = path.join(claudeConfigDir, 'claude_desktop_config.json');
    } else {
      const repoRoot = await findRepositoryRoot();
      configPath = path.join(repoRoot, '.mcp', 'servers.json');
    }

    // Determine editor
    const editor = process.env.EDITOR || process.env.VISUAL || 'nano';

    console.log(chalk.gray(`Opening: ${configPath}`));
    console.log(chalk.gray(`Editor: ${editor}\n`));

    // Open in editor
    execSync(`${editor} "${configPath}"`, { stdio: 'inherit' });

    console.log(chalk.green('\n✓ Configuration saved\n'));
    console.log(chalk.yellow('Note: Restart Claude Desktop for changes to take effect\n'));
  } catch (error) {
    console.error(chalk.red(`\nFailed to edit configuration: ${(error as Error).message}\n`));
  }
}
