/**
 * Automated Code Review Workflow
 * Comprehensive PR review using MCP servers
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

interface ReviewResult {
  issues: Array<{
    type: 'error' | 'warning' | 'info';
    message: string;
    file?: string;
    line?: number;
  }>;
  stats: {
    filesChanged: number;
    linesAdded: number;
    linesRemoved: number;
  };
}

class CodeReviewWorkflow {
  private gitClient: Client | null = null;
  private githubClient: Client | null = null;
  private fsClient: Client | null = null;

  async initialize() {
    // Initialize Git
    const gitTransport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-git'],
    });
    this.gitClient = new Client(
      { name: 'review-git', version: '1.0.0' },
      { capabilities: {} }
    );
    await this.gitClient.connect(gitTransport);

    // Initialize GitHub
    const githubTransport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: { GITHUB_TOKEN: process.env.GITHUB_TOKEN },
    });
    this.githubClient = new Client(
      { name: 'review-github', version: '1.0.0' },
      { capabilities: {} }
    );
    await this.githubClient.connect(githubTransport);

    // Initialize Filesystem
    const fsTransport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', process.cwd()],
    });
    this.fsClient = new Client(
      { name: 'review-fs', version: '1.0.0' },
      { capabilities: {} }
    );
    await this.fsClient.connect(fsTransport);

    console.log('✓ Review workflow initialized');
  }

  async reviewPR(owner: string, repo: string, prNumber: number): Promise<ReviewResult> {
    const result: ReviewResult = {
      issues: [],
      stats: { filesChanged: 0, linesAdded: 0, linesRemoved: 0 },
    };

    try {
      // 1. Get diff
      console.log(`\n📋 Analyzing PR #${prNumber}...`);
      const diff = await this.gitClient!.callTool({
        name: 'git_diff',
        arguments: { repo_path: process.cwd() },
      });

      const diffText = diff.content[0].text;

      // 2. Analyze diff
      this.analyzeDiff(diffText, result);

      // 3. Check for common issues
      this.checkCodeQuality(diffText, result);

      // 4. Check for security issues
      this.checkSecurity(diffText, result);

      // 5. Check tests
      await this.checkTests(diffText, result);

      // 6. Check documentation
      await this.checkDocumentation(diffText, result);

      // 7. Post review
      await this.postReview(owner, repo, prNumber, result);

      return result;

    } catch (error) {
      console.error('Review failed:', error);
      throw error;
    }
  }

  private analyzeDiff(diff: string, result: ReviewResult) {
    const lines = diff.split('\n');

    for (const line of lines) {
      if (line.startsWith('+++')) result.stats.filesChanged++;
      if (line.startsWith('+') && !line.startsWith('+++')) result.stats.linesAdded++;
      if (line.startsWith('-') && !line.startsWith('---')) result.stats.linesRemoved++;
    }

    console.log(`  Files changed: ${result.stats.filesChanged}`);
    console.log(`  Lines added: ${result.stats.linesAdded}`);
    console.log(`  Lines removed: ${result.stats.linesRemoved}`);
  }

  private checkCodeQuality(diff: string, result: ReviewResult) {
    console.log('\n🔍 Checking code quality...');

    // Check for console.log
    if (diff.includes('console.log')) {
      result.issues.push({
        type: 'warning',
        message: 'Found console.log statements - remove before merging',
      });
    }

    // Check for TODO/FIXME
    const todoMatch = diff.match(/TODO|FIXME/g);
    if (todoMatch) {
      result.issues.push({
        type: 'info',
        message: `Found ${todoMatch.length} TODO/FIXME comment(s)`,
      });
    }

    // Check for large functions (simplified)
    const functionMatches = diff.match(/function\s+\w+\s*\([^)]*\)\s*{/g);
    if (functionMatches && functionMatches.length > 10) {
      result.issues.push({
        type: 'warning',
        message: 'Many new functions added - consider code organization',
      });
    }

    // Check for hardcoded values
    if (diff.match(/(?:password|apikey|secret)\s*=\s*['"][^'"]+['"]/i)) {
      result.issues.push({
        type: 'error',
        message: 'Potential hardcoded secrets detected',
      });
    }

    console.log(`  Found ${result.issues.length} code quality issues`);
  }

  private checkSecurity(diff: string, result: ReviewResult) {
    console.log('\n🔒 Checking security...');

    // Check for SQL injection risks
    if (diff.match(/execute\s*\(\s*["'`].*\$\{/)) {
      result.issues.push({
        type: 'error',
        message: 'Potential SQL injection vulnerability - use parameterized queries',
      });
    }

    // Check for eval usage
    if (diff.includes('eval(')) {
      result.issues.push({
        type: 'error',
        message: 'Use of eval() detected - security risk',
      });
    }

    // Check for unsafe regex
    if (diff.match(/new\s+RegExp\s*\([^)]*\+/)) {
      result.issues.push({
        type: 'warning',
        message: 'Dynamic regex construction - potential ReDoS vulnerability',
      });
    }
  }

  private async checkTests(diff: string, result: ReviewResult) {
    console.log('\n🧪 Checking tests...');

    // Check if test files are included
    const hasTestChanges = diff.includes('test') || diff.includes('spec');

    if (!hasTestChanges && result.stats.linesAdded > 50) {
      result.issues.push({
        type: 'warning',
        message: 'No test changes detected for significant code changes',
      });
    }

    // Check for test coverage comments
    if (diff.includes('it(') || diff.includes('test(')) {
      result.issues.push({
        type: 'info',
        message: 'Test changes detected - good!',
      });
    }
  }

  private async checkDocumentation(diff: string, result: ReviewResult) {
    console.log('\n📚 Checking documentation...');

    // Check for JSDoc comments
    const hasJSDoc = diff.includes('/**');

    if (!hasJSDoc && result.stats.linesAdded > 100) {
      result.issues.push({
        type: 'info',
        message: 'Consider adding JSDoc comments for new functions',
      });
    }

    // Check for README updates
    if (!diff.includes('README')) {
      result.issues.push({
        type: 'info',
        message: 'Consider updating README if needed',
      });
    }
  }

  private async postReview(
    owner: string,
    repo: string,
    prNumber: number,
    result: ReviewResult
  ) {
    console.log('\n📝 Posting review...');

    const errors = result.issues.filter(i => i.type === 'error');
    const warnings = result.issues.filter(i => i.type === 'warning');
    const infos = result.issues.filter(i => i.type === 'info');

    let comment = '## 🤖 Automated Code Review\n\n';
    comment += `**Statistics:**\n`;
    comment += `- Files changed: ${result.stats.filesChanged}\n`;
    comment += `- Lines added: ${result.stats.linesAdded}\n`;
    comment += `- Lines removed: ${result.stats.linesRemoved}\n\n`;

    if (errors.length > 0) {
      comment += `### ❌ Errors (${errors.length})\n`;
      errors.forEach(e => comment += `- ${e.message}\n`);
      comment += '\n';
    }

    if (warnings.length > 0) {
      comment += `### ⚠️ Warnings (${warnings.length})\n`;
      warnings.forEach(w => comment += `- ${w.message}\n`);
      comment += '\n';
    }

    if (infos.length > 0) {
      comment += `### ℹ️ Info (${infos.length})\n`;
      infos.forEach(i => comment += `- ${i.message}\n`);
      comment += '\n';
    }

    if (result.issues.length === 0) {
      comment += '### ✅ No issues found!\n\n';
      comment += 'Great work! This PR looks good to merge.\n';
    }

    await this.githubClient!.callTool({
      name: 'create_issue_comment',
      arguments: {
        owner,
        repo,
        issue_number: prNumber,
        body: comment,
      },
    });

    console.log('✓ Review posted');
  }

  async cleanup() {
    if (this.gitClient) await this.gitClient.close();
    if (this.githubClient) await this.githubClient.close();
    if (this.fsClient) await this.fsClient.close();
  }
}

// CLI
async function main() {
  const [owner, repo, prNumber] = process.argv.slice(2);

  if (!owner || !repo || !prNumber) {
    console.error('Usage: npm start <owner> <repo> <pr-number>');
    process.exit(1);
  }

  const workflow = new CodeReviewWorkflow();

  try {
    await workflow.initialize();
    const result = await workflow.reviewPR(owner, repo, parseInt(prNumber));

    console.log('\n✓ Review complete!');
    console.log(`Total issues: ${result.issues.length}`);

  } catch (error) {
    console.error('Workflow failed:', error);
    process.exit(1);
  } finally {
    await workflow.cleanup();
  }
}

if (require.main === module) {
  main();
}

export { CodeReviewWorkflow };
