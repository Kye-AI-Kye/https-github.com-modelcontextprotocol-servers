import * as fs from 'fs-extra';
import * as path from 'path';
import { MCP_HOME } from '../cli';

export interface ServerInfo {
  name: string;
  displayName: string;
  description: string;
  version: string;
  repository: string;
  installType: 'git' | 'npm';
  path?: string;
  defaultEnabled: boolean;
  requiresConfig: boolean;
  requiredEnv?: string[];
  tags?: string[];
  capabilities?: string[];
}

export interface Registry {
  version: string;
  lastUpdated: string;
  servers: ServerInfo[];
  categories?: Record<string, string[]>;
}

let cachedRegistry: Registry | null = null;

export async function getRegistry(): Promise<Registry> {
  if (cachedRegistry) {
    return cachedRegistry;
  }

  const registryPath = path.join(MCP_HOME, 'global-mcp-registry.json');

  if (!await fs.pathExists(registryPath)) {
    throw new Error(`Registry not found at ${registryPath}. Please run global installation first.`);
  }

  const registry = await fs.readJson(registryPath);
  cachedRegistry = registry;
  return registry;
}

export async function getAllServers(): Promise<ServerInfo[]> {
  const registry = await getRegistry();
  return registry.servers;
}

export async function getServerInfo(serverName: string): Promise<ServerInfo | null> {
  const servers = await getAllServers();
  return servers.find(s => s.name === serverName) || null;
}

export async function searchServers(query: string): Promise<ServerInfo[]> {
  const servers = await getAllServers();
  const lowerQuery = query.toLowerCase();

  return servers.filter(server => {
    const nameMatch = server.name.toLowerCase().includes(lowerQuery);
    const descMatch = server.description.toLowerCase().includes(lowerQuery);
    const tagMatch = server.tags?.some(tag => tag.toLowerCase().includes(lowerQuery));

    return nameMatch || descMatch || tagMatch;
  });
}

export async function getServersByCategory(category: string): Promise<ServerInfo[]> {
  const registry = await getRegistry();

  if (!registry.categories || !registry.categories[category]) {
    return [];
  }

  const serverNames = registry.categories[category];
  const allServers = await getAllServers();

  return allServers.filter(s => serverNames.includes(s.name));
}

export async function updateRegistry(newRegistry: Registry): Promise<void> {
  const registryPath = path.join(MCP_HOME, 'global-mcp-registry.json');
  await fs.writeJson(registryPath, newRegistry, { spaces: 2 });
  cachedRegistry = null; // Clear cache
}
