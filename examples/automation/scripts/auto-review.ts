/**
 * Automated Code Review Script
 * Reviews code changes using MCP Git and GitHub
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function autoReview(prNumber: number) {
  // Initialize Git MCP
  const gitTransport = new StdioClientTransport({
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-git'],
  });

  const gitClient = new Client(
    { name: 'auto-review-git', version: '1.0.0' },
    { capabilities: {} }
  );

  await gitClient.connect(gitTransport);

  // Initialize GitHub MCP
  const githubTransport = new StdioClientTransport({
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: { GITHUB_TOKEN: process.env.GITHUB_TOKEN },
  });

  const githubClient = new Client(
    { name: 'auto-review-github', version: '1.0.0' },
    { capabilities: {} }
  );

  await githubClient.connect(githubTransport);

  try {
    // Get PR details
    console.log(`Reviewing PR #${prNumber}...`);

    // Get diff
    const diff = await gitClient.callTool({
      name: 'git_diff',
      arguments: { repo_path: process.cwd() },
    });

    // Analyze changes
    const issues: string[] = [];

    // Check for common issues
    const diffText = diff.content[0].text;

    if (diffText.includes('console.log')) {
      issues.push('Found console.log statements');
    }

    if (diffText.includes('TODO')) {
      issues.push('Found TODO comments');
    }

    if (!diffText.includes('test')) {
      issues.push('No tests found for changes');
    }

    // Post review comment
    if (issues.length > 0) {
      const comment = `## Automated Code Review\n\n` +
        `Found ${issues.length} issue(s):\n\n` +
        issues.map(i => `- ${i}`).join('\n');

      await githubClient.callTool({
        name: 'create_issue_comment',
        arguments: {
          owner: 'your-org',
          repo: 'your-repo',
          issue_number: prNumber,
          body: comment,
        },
      });

      console.log('✓ Posted review comments');
    } else {
      console.log('✓ No issues found');
    }

  } finally {
    await gitClient.close();
    await githubClient.close();
  }
}

// CLI
const prNumber = parseInt(process.argv[2] || '0');
if (!prNumber) {
  console.error('Usage: npm run review -- <pr-number>');
  process.exit(1);
}

autoReview(prNumber).catch(console.error);
