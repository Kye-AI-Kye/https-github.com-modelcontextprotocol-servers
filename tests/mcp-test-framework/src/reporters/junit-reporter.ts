import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { MCPTestRunner, TestResult } from '../test-runner';

export class JUnitReporter {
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
    const duration = (Date.now() - this.startTime) / 1000;
    const xml = this.generateJUnitXML(duration);
    const outputPath = join(this.outputDir, 'junit.xml');

    try {
      mkdirSync(dirname(outputPath), { recursive: true });
      writeFileSync(outputPath, xml, 'utf-8');
    } catch (error) {
      console.error('Failed to write JUnit report:', error);
    }
  }

  private generateJUnitXML(duration: number): string {
    const total = this.results.length;
    const failures = this.results.filter(r => r.status === 'failed').length;
    const skipped = this.results.filter(r => r.status === 'skipped').length;

    const testsuites = this.groupBySuite();
    const testsuiteXML = Object.entries(testsuites)
      .map(([suiteName, tests]) => this.generateTestSuiteXML(suiteName, tests))
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="MCP Test Suite" tests="${total}" failures="${failures}" skipped="${skipped}" time="${duration}">
${testsuiteXML}
</testsuites>`;
  }

  private generateTestSuiteXML(suiteName: string, tests: TestResult[]): string {
    const total = tests.length;
    const failures = tests.filter(r => r.status === 'failed').length;
    const skipped = tests.filter(r => r.status === 'skipped').length;
    const time = tests.reduce((sum, t) => sum + t.duration, 0) / 1000;

    const testcases = tests
      .map(test => this.generateTestCaseXML(test))
      .join('\n');

    return `  <testsuite name="${this.escapeXML(suiteName)}" tests="${total}" failures="${failures}" skipped="${skipped}" time="${time}">
${testcases}
  </testsuite>`;
  }

  private generateTestCaseXML(test: TestResult): string {
    const time = test.duration / 1000;
    const classname = this.escapeXML(test.suite);
    const name = this.escapeXML(test.name);

    let content = '';
    if (test.status === 'failed' && test.error) {
      const message = this.escapeXML(test.error.message || 'Test failed');
      const stacktrace = this.escapeXML(test.error.stack || '');
      content = `\n      <failure message="${message}">${stacktrace}</failure>\n    `;
    } else if (test.status === 'skipped') {
      content = '\n      <skipped/>\n    ';
    }

    return `    <testcase classname="${classname}" name="${name}" time="${time}">${content}</testcase>`;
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

  private escapeXML(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
