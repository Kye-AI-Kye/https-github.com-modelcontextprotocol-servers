import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';

export interface GlobalConfig {
  mcpServers?: Record<string, {
    command: string;
    args: string[];
    env: Record<string, string>;
    enabled: boolean;
    requiresConfig?: boolean;
  }>;
  globalSettings?: {
    mcpHome: string;
    logLevel: string;
    autoUpdate: boolean;
  };
}

export function getClaudeConfigPath(): string {
  const platform = os.platform();

  if (platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
  } else if (platform === 'win32') {
    return path.join(process.env.APPDATA || '', 'Claude', 'claude_desktop_config.json');
  } else {
    // Linux and others
    return path.join(os.homedir(), '.config', 'Claude', 'claude_desktop_config.json');
  }
}

export async function getGlobalConfig(): Promise<GlobalConfig> {
  const configPath = getClaudeConfigPath();

  if (!await fs.pathExists(configPath)) {
    // Return empty config if not found
    return {
      mcpServers: {},
      globalSettings: {
        mcpHome: process.env.MCP_HOME || path.join(os.homedir(), '.mcp'),
        logLevel: 'info',
        autoUpdate: false,
      },
    };
  }

  return await fs.readJson(configPath);
}

export async function saveGlobalConfig(config: GlobalConfig): Promise<void> {
  const configPath = getClaudeConfigPath();
  const configDir = path.dirname(configPath);

  // Ensure directory exists
  await fs.ensureDir(configDir);

  // Backup existing config
  if (await fs.pathExists(configPath)) {
    const backupPath = `${configPath}.backup.${Date.now()}`;
    await fs.copy(configPath, backupPath);
  }

  // Save new config
  await fs.writeJson(configPath, config, { spaces: 2 });
}

export async function mergeConfigs(global: GlobalConfig, local: any): Promise<GlobalConfig> {
  const merged = { ...global };

  if (local.servers) {
    Object.keys(local.servers).forEach(serverName => {
      const localServer = local.servers[serverName];

      if (localServer.inheritGlobal && merged.mcpServers?.[serverName]) {
        // Merge with global config
        merged.mcpServers[serverName] = {
          ...merged.mcpServers[serverName],
          ...localServer,
          env: {
            ...merged.mcpServers[serverName].env,
            ...localServer.env,
          },
        };
      } else if (localServer.enabled) {
        // Add new server or override completely
        if (!merged.mcpServers) {
          merged.mcpServers = {};
        }
        merged.mcpServers[serverName] = localServer;
      }
    });
  }

  return merged;
}

export function expandEnvVars(value: string, context?: Record<string, string>): string {
  return value.replace(/\$\{([^}]+)\}/g, (match, varName) => {
    // Check context first
    if (context && context[varName]) {
      return context[varName];
    }

    // Then check environment variables
    if (process.env[varName]) {
      return process.env[varName] || '';
    }

    // Return original if not found
    return match;
  });
}
