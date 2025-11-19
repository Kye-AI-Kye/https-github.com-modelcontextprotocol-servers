/**
 * Git Server - Basic Usage Example
 */

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
require('dotenv').config();

class GitMCPClient {
  async connect() {
    this.transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-git'],
    });

    this.client = new Client(
      { name: 'git-example-client', version: '1.0.0' },
      { capabilities: {} }
    );

    await this.client.connect(this.transport);
    console.log('✓ Connected to git server');
    return this;
  }

  async getStatus(repoPath) {
    const result = await this.client.callTool({
      name: 'git_status',
      arguments: { repo_path: repoPath },
    });
    return result.content[0].text;
  }

  async commit(repoPath, message) {
    const result = await this.client.callTool({
      name: 'git_commit',
      arguments: { repo_path: repoPath, message: message },
    });
    return result.content[0].text;
  }

  async log(repoPath, limit = 10) {
    const result = await this.client.callTool({
      name: 'git_log',
      arguments: { repo_path: repoPath, limit: limit },
    });
    return JSON.parse(result.content[0].text);
  }

  async diff(repoPath) {
    const result = await this.client.callTool({
      name: 'git_diff',
      arguments: { repo_path: repoPath },
    });
    return result.content[0].text;
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
    }
  }
}

async function main() {
  const client = new GitMCPClient();
  const repoPath = process.env.GIT_REPO_PATH || process.cwd();

  try {
    await client.connect();

    console.log('\n--- Git Status ---');
    const status = await client.getStatus(repoPath);
    console.log(status);

    console.log('\n--- Git Log ---');
    const log = await client.log(repoPath, 5);
    console.log(log);

    console.log('\n--- Git Diff ---');
    const diff = await client.diff(repoPath);
    console.log(diff);

  } catch (error) {
    console.error('Example failed:', error);
    process.exit(1);
  } finally {
    await client.disconnect();
  }
}

if (require.main === module) {
  main();
}

module.exports = { GitMCPClient };
