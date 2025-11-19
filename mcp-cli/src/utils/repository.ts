import * as fs from 'fs-extra';
import * as path from 'path';
import { execSync } from 'child_process';

export interface RepositoryConfig {
  version?: string;
  repository?: {
    name: string;
    type: string;
    root: string;
  };
  mcp?: {
    inheritGlobal: boolean;
    configPriority: string[];
    enabledServers: string[];
    disabledServers: string[];
  };
  settings?: {
    autoDetectServers: boolean;
    loadLocalConfig: boolean;
    logLevel: string;
    logDir: string;
  };
  paths?: {
    workspaceRoot: string;
    mcpConfig: string;
    globalMcp: string;
  };
  servers?: Record<string, any>;
}

export async function findRepositoryRoot(startPath?: string): Promise<string> {
  const cwd = startPath || process.cwd();

  // Try to find .git directory
  let currentDir = cwd;
  while (currentDir !== path.parse(currentDir).root) {
    const gitDir = path.join(currentDir, '.git');
    if (await fs.pathExists(gitDir)) {
      return currentDir;
    }
    currentDir = path.dirname(currentDir);
  }

  // If no .git found, check for .mcp directory
  currentDir = cwd;
  while (currentDir !== path.parse(currentDir).root) {
    const mcpDir = path.join(currentDir, '.mcp');
    if (await fs.pathExists(mcpDir)) {
      return currentDir;
    }
    currentDir = path.dirname(currentDir);
  }

  throw new Error('Not in a repository. Run "mcp init" to initialize MCP in this directory.');
}

export async function getRepositoryConfig(repoRoot: string): Promise<RepositoryConfig> {
  const configPath = path.join(repoRoot, '.mcp', 'servers.json');

  if (!await fs.pathExists(configPath)) {
    throw new Error(`Repository not configured. Run "mcp init" to initialize.`);
  }

  return await fs.readJson(configPath);
}

export async function saveRepositoryConfig(repoRoot: string, config: RepositoryConfig): Promise<void> {
  const configPath = path.join(repoRoot, '.mcp', 'servers.json');
  await fs.writeJson(configPath, config, { spaces: 2 });
}

export async function initRepository(repoRoot: string, force: boolean = false): Promise<void> {
  const mcpDir = path.join(repoRoot, '.mcp');

  if (await fs.pathExists(mcpDir) && !force) {
    throw new Error('MCP already initialized in this repository. Use --force to reinitialize.');
  }

  // Create .mcp directory
  await fs.ensureDir(mcpDir);

  // Copy template files
  const templatesDir = path.join(__dirname, '..', '..', '..', 'per-repo-setup', '.mcp');

  const configTemplate = path.join(templatesDir, 'config.json');
  const serversTemplate = path.join(templatesDir, 'servers.json');

  if (await fs.pathExists(configTemplate)) {
    await fs.copy(configTemplate, path.join(mcpDir, 'config.json'));
  } else {
    // Create default config
    const defaultConfig = {
      version: '1.0.0',
      repository: {
        name: path.basename(repoRoot),
        type: 'auto-detect',
        root: repoRoot,
      },
      mcp: {
        inheritGlobal: true,
        configPriority: ['local', 'repository', 'global'],
        enabledServers: [],
        disabledServers: [],
      },
      settings: {
        autoDetectServers: true,
        loadLocalConfig: true,
        logLevel: 'info',
        logDir: '.mcp/logs',
      },
    };
    await fs.writeJson(path.join(mcpDir, 'config.json'), defaultConfig, { spaces: 2 });
  }

  if (await fs.pathExists(serversTemplate)) {
    await fs.copy(serversTemplate, path.join(mcpDir, 'servers.json'));
  } else {
    // Create default servers config
    const defaultServers = {
      version: '1.0.0',
      servers: {},
    };
    await fs.writeJson(path.join(mcpDir, 'servers.json'), defaultServers, { spaces: 2 });
  }

  // Create .gitignore entries
  const gitignorePath = path.join(repoRoot, '.gitignore');
  const mcpIgnoreEntries = [
    '',
    '# MCP local configuration',
    '.mcp/local.json',
    '.mcp/secrets.json',
    '.mcp/logs/',
  ];

  if (await fs.pathExists(gitignorePath)) {
    const gitignoreContent = await fs.readFile(gitignorePath, 'utf8');
    if (!gitignoreContent.includes('.mcp/local.json')) {
      await fs.appendFile(gitignorePath, '\n' + mcpIgnoreEntries.join('\n') + '\n');
    }
  } else {
    await fs.writeFile(gitignorePath, mcpIgnoreEntries.join('\n') + '\n');
  }

  // Create README
  const readme = `# MCP Configuration

This directory contains MCP (Model Context Protocol) server configuration for this repository.

## Usage

- Enable servers: \`mcp enable <server-name>\`
- Disable servers: \`mcp disable <server-name>\`
- List servers: \`mcp list\`
- Show status: \`mcp status\`

## Configuration Files

- \`config.json\` - Main configuration
- \`servers.json\` - Server definitions
- \`local.json\` - Local overrides (not committed)
- \`secrets.json\` - Secret values (not committed)
`;

  await fs.writeFile(path.join(mcpDir, 'README.md'), readme);
}

export async function detectRepositoryType(repoRoot: string): Promise<string> {
  // Check for various project indicators
  if (await fs.pathExists(path.join(repoRoot, 'package.json'))) {
    return 'nodejs';
  }

  if (
    await fs.pathExists(path.join(repoRoot, 'requirements.txt')) ||
    await fs.pathExists(path.join(repoRoot, 'setup.py')) ||
    await fs.pathExists(path.join(repoRoot, 'pyproject.toml'))
  ) {
    return 'python';
  }

  if (await fs.pathExists(path.join(repoRoot, 'go.mod'))) {
    return 'go';
  }

  if (await fs.pathExists(path.join(repoRoot, 'Cargo.toml'))) {
    return 'rust';
  }

  if (await fs.pathExists(path.join(repoRoot, 'pom.xml')) || await fs.pathExists(path.join(repoRoot, 'build.gradle'))) {
    return 'java';
  }

  return 'unknown';
}
