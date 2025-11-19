import chalk from 'chalk';
import { MCPTestRunner, TestResult } from '../test-runner';

export class ConsoleReporter {
  private startTime: number = 0;
  private suiteStartTime: number = 0;

  constructor(runner: MCPTestRunner, private outputDir?: string) {
    runner.on('runStart', this.onRunStart.bind(this));
    runner.on('runEnd', this.onRunEnd.bind(this));
    runner.on('suiteStart', this.onSuiteStart.bind(this));
    runner.on('suiteEnd', this.onSuiteEnd.bind(this));
    runner.on('testStart', this.onTestStart.bind(this));
    runner.on('testEnd', this.onTestEnd.bind(this));
  }

  private onRunStart(data: { suites: number }): void {
    this.startTime = Date.now();
    console.log(chalk.bold.blue('\n🚀 MCP Test Runner\n'));
    console.log(chalk.gray(`Running ${data.suites} test suite(s)...\n`));
  }

  private onRunEnd(data: { results: TestResult[] }): void {
    const duration = Date.now() - this.startTime;
    const passed = data.results.filter(r => r.status === 'passed').length;
    const failed = data.results.filter(r => r.status === 'failed').length;
    const skipped = data.results.filter(r => r.status === 'skipped').length;
    const total = data.results.length;

    console.log(chalk.bold('\n📊 Test Summary\n'));
    console.log(chalk.gray('─'.repeat(50)));

    if (passed > 0) {
      console.log(chalk.green(`✓ Passed:  ${passed}/${total}`));
    }
    if (failed > 0) {
      console.log(chalk.red(`✗ Failed:  ${failed}/${total}`));
    }
    if (skipped > 0) {
      console.log(chalk.yellow(`○ Skipped: ${skipped}/${total}`));
    }

    console.log(chalk.gray('─'.repeat(50)));
    console.log(chalk.gray(`Time: ${this.formatDuration(duration)}\n`));

    // Show failed tests
    if (failed > 0) {
      console.log(chalk.bold.red('\n❌ Failed Tests:\n'));
      data.results
        .filter(r => r.status === 'failed')
        .forEach(result => {
          console.log(chalk.red(`  ✗ ${result.suite} > ${result.name}`));
          if (result.error) {
            console.log(chalk.gray(`    ${result.error.message}`));
            if (result.error.stack) {
              const stackLines = result.error.stack.split('\n').slice(1, 4);
              stackLines.forEach(line => {
                console.log(chalk.gray(`    ${line.trim()}`));
              });
            }
          }
          console.log();
        });
    }

    // Final status
    if (failed === 0) {
      console.log(chalk.bold.green('✨ All tests passed!\n'));
    } else {
      console.log(chalk.bold.red(`💥 ${failed} test(s) failed\n`));
    }
  }

  private onSuiteStart(data: { suite: string }): void {
    this.suiteStartTime = Date.now();
    console.log(chalk.bold.white(`\n📦 ${data.suite}`));
  }

  private onSuiteEnd(data: { suite: string }): void {
    const duration = Date.now() - this.suiteStartTime;
    console.log(chalk.gray(`   (${this.formatDuration(duration)})`));
  }

  private onTestStart(data: { suite: string; test: string }): void {
    // Can be used for verbose mode
  }

  private onTestEnd(result: TestResult): void {
    const icon = this.getStatusIcon(result.status);
    const color = this.getStatusColor(result.status);
    const duration = this.formatDuration(result.duration);

    console.log(
      color(`  ${icon} ${result.name}`) +
      chalk.gray(` (${duration})`)
    );

    if (result.status === 'failed' && result.error) {
      console.log(chalk.red(`     ${result.error.message}`));
    }
  }

  private getStatusIcon(status: string): string {
    switch (status) {
      case 'passed':
        return '✓';
      case 'failed':
        return '✗';
      case 'skipped':
        return '○';
      default:
        return '?';
    }
  }

  private getStatusColor(status: string): typeof chalk {
    switch (status) {
      case 'passed':
        return chalk.green;
      case 'failed':
        return chalk.red;
      case 'skipped':
        return chalk.yellow;
      default:
        return chalk.gray;
    }
  }

  private formatDuration(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    }
    return `${(ms / 1000).toFixed(2)}s`;
  }
}
