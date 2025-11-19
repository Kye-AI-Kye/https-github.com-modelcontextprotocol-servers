import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { MCPTestRunner, TestResult } from '../test-runner';

export class HTMLReporter {
  private results: TestResult[] = [];
  private startTime: number = 0;

  constructor(
    private runner: MCPTestRunner,
    private outputDir: string = './test-results'
  ) {
    runner.on('runStart', this.onRunStart.bind(this));
    runner.on('runEnd', this.onRunEnd.bind(this));
    runner.on('testEnd', this.onTestEnd.bind(this));
  }

  private onRunStart(): void {
    this.startTime = Date.now();
    this.results = [];
  }

  private onTestEnd(result: TestResult): void {
    this.results.push(result);
  }

  private onRunEnd(): void {
    const html = this.generateHTML();
    const outputPath = join(this.outputDir, 'test-report.html');

    try {
      mkdirSync(dirname(outputPath), { recursive: true });
      writeFileSync(outputPath, html, 'utf-8');
    } catch (error) {
      console.error('Failed to write HTML report:', error);
    }
  }

  private generateHTML(): string {
    const duration = Date.now() - this.startTime;
    const passed = this.results.filter(r => r.status === 'passed').length;
    const failed = this.results.filter(r => r.status === 'failed').length;
    const skipped = this.results.filter(r => r.status === 'skipped').length;
    const total = this.results.length;

    const suites = this.groupBySuite();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MCP Test Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; background: #f5f5f5; padding: 20px; }
    .container { max-width: 1200px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px 8px 0 0; }
    .header h1 { font-size: 28px; margin-bottom: 10px; }
    .header p { opacity: 0.9; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; padding: 30px; border-bottom: 1px solid #e0e0e0; }
    .stat { text-align: center; }
    .stat-value { font-size: 36px; font-weight: bold; margin-bottom: 5px; }
    .stat-label { color: #666; font-size: 14px; }
    .passed { color: #4caf50; }
    .failed { color: #f44336; }
    .skipped { color: #ff9800; }
    .suite { margin: 20px; padding: 20px; background: #fafafa; border-radius: 4px; }
    .suite-name { font-size: 20px; font-weight: bold; margin-bottom: 15px; color: #333; }
    .test { padding: 12px; margin: 8px 0; background: white; border-left: 4px solid #ddd; border-radius: 4px; }
    .test.passed { border-left-color: #4caf50; }
    .test.failed { border-left-color: #f44336; }
    .test.skipped { border-left-color: #ff9800; }
    .test-name { font-weight: 500; margin-bottom: 4px; }
    .test-duration { color: #666; font-size: 12px; }
    .test-error { margin-top: 10px; padding: 10px; background: #ffebee; border-radius: 4px; color: #c62828; font-family: monospace; font-size: 12px; white-space: pre-wrap; }
    .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🧪 MCP Test Report</h1>
      <p>Generated on ${new Date().toLocaleString()}</p>
    </div>

    <div class="summary">
      <div class="stat">
        <div class="stat-value">${total}</div>
        <div class="stat-label">Total Tests</div>
      </div>
      <div class="stat">
        <div class="stat-value passed">${passed}</div>
        <div class="stat-label">Passed</div>
      </div>
      <div class="stat">
        <div class="stat-value failed">${failed}</div>
        <div class="stat-label">Failed</div>
      </div>
      <div class="stat">
        <div class="stat-value skipped">${skipped}</div>
        <div class="stat-label">Skipped</div>
      </div>
      <div class="stat">
        <div class="stat-value">${this.formatDuration(duration)}</div>
        <div class="stat-label">Duration</div>
      </div>
    </div>

    ${Object.entries(suites).map(([suiteName, tests]) => this.generateSuiteHTML(suiteName, tests)).join('\n')}

    <div class="footer">
      <p>MCP Test Framework - Generated with ❤️</p>
    </div>
  </div>
</body>
</html>`;
  }

  private generateSuiteHTML(suiteName: string, tests: TestResult[]): string {
    return `
    <div class="suite">
      <div class="suite-name">📦 ${this.escapeHTML(suiteName)}</div>
      ${tests.map(test => this.generateTestHTML(test)).join('\n')}
    </div>`;
  }

  private generateTestHTML(test: TestResult): string {
    const icon = test.status === 'passed' ? '✓' : test.status === 'failed' ? '✗' : '○';
    const errorHTML = test.error ? `<div class="test-error">${this.escapeHTML(test.error.message)}\n${this.escapeHTML(test.error.stack || '')}</div>` : '';

    return `
      <div class="test ${test.status}">
        <div class="test-name">${icon} ${this.escapeHTML(test.name)}</div>
        <div class="test-duration">${this.formatDuration(test.duration)}</div>
        ${errorHTML}
      </div>`;
  }

  private groupBySuite(): Record<string, TestResult[]> {
    const suites: Record<string, TestResult[]> = {};

    for (const result of this.results) {
      if (!suites[result.suite]) {
        suites[result.suite] = [];
      }
      suites[result.suite].push(result);
    }

    return suites;
  }

  private formatDuration(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    }
    return `${(ms / 1000).toFixed(2)}s`;
  }

  private escapeHTML(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
