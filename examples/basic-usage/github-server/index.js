/**
 * GitHub Server - Basic Usage Example
 */

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
require('dotenv').config();

class GitHubMCPClient {
  async connect() {
    this.transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: {
        ...process.env,
        GITHUB_TOKEN: process.env.GITHUB_TOKEN,
      },
    });

    this.client = new Client(
      { name: 'github-example-client', version: '1.0.0' },
      { capabilities: {} }
    );

    await this.client.connect(this.transport);
    console.log('✓ Connected to GitHub server');
    return this;
  }

  async createIssue(owner, repo, title, body) {
    const result = await this.client.callTool({
      name: 'create_issue',
      arguments: { owner, repo, title, body },
    });
    return JSON.parse(result.content[0].text);
  }

  async listIssues(owner, repo) {
    const result = await this.client.callTool({
      name: 'list_issues',
      arguments: { owner, repo },
    });
    return JSON.parse(result.content[0].text);
  }

  async createPullRequest(owner, repo, title, body, head, base) {
    const result = await this.client.callTool({
      name: 'create_pull_request',
      arguments: { owner, repo, title, body, head, base },
    });
    return JSON.parse(result.content[0].text);
  }

  async searchRepositories(query) {
    const result = await this.client.callTool({
      name: 'search_repositories',
      arguments: { query },
    });
    return JSON.parse(result.content[0].text);
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
    }
  }
}

async function main() {
  const client = new GitHubMCPClient();

  try {
    await client.connect();

    console.log('\n--- Searching Repositories ---');
    const repos = await client.searchRepositories('modelcontextprotocol');
    console.log('Found:', repos.items.slice(0, 3));

    console.log('\n--- Listing Issues ---');
    const issues = await client.listIssues('modelcontextprotocol', 'servers');
    console.log('Issues:', issues.slice(0, 3));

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

module.exports = { GitHubMCPClient };
