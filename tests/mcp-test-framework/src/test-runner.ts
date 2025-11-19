import { EventEmitter } from 'events';
import { MCPTestClient } from './mcp-test-client';
import { ConsoleReporter } from './reporters/console-reporter';
import { JUnitReporter } from './reporters/junit-reporter';
import { HTMLReporter } from './reporters/html-reporter';

export interface TestSuite {
  name: string;
  description?: string;
  tests: TestCase[];
  beforeAll?: () => Promise<void> | void;
  afterAll?: () => Promise<void> | void;
  beforeEach?: () => Promise<void> | void;
  afterEach?: () => Promise<void> | void;
}

export interface TestCase {
  name: string;
  description?: string;
  fn: (client: MCPTestClient) => Promise<void> | void;
  timeout?: number;
  skip?: boolean;
  only?: boolean;
  tags?: string[];
}

export interface TestResult {
  name: string;
  suite: string;
  status: 'passed' | 'failed' | 'skipped';
  duration: number;
  error?: Error;
  tags?: string[];
}

export interface TestRunnerOptions {
  timeout?: number;
  bail?: boolean;
  parallel?: boolean;
  maxWorkers?: number;
  reporters?: Array<'console' | 'junit' | 'html' | 'json'>;
  outputDir?: string;
  tags?: string[];
}

export class MCPTestRunner extends EventEmitter {
  private suites: TestSuite[] = [];
  private results: TestResult[] = [];
  private options: TestRunnerOptions;
  private reporters: any[] = [];

  constructor(options: TestRunnerOptions = {}) {
    super();
    this.options = {
      timeout: 30000,
      bail: false,
      parallel: false,
      maxWorkers: 1,
      reporters: ['console'],
      outputDir: './test-results',
      ...options,
    };

    this.initializeReporters();
  }

  private initializeReporters(): void {
    const reporterMap = {
      console: ConsoleReporter,
      junit: JUnitReporter,
      html: HTMLReporter,
    };

    this.options.reporters?.forEach((reporterName) => {
      const Reporter = reporterMap[reporterName as keyof typeof reporterMap];
      if (Reporter) {
        this.reporters.push(new Reporter(this, this.options.outputDir));
      }
    });
  }

  addSuite(suite: TestSuite): void {
    this.suites.push(suite);
  }

  async run(): Promise<boolean> {
    this.emit('runStart', { suites: this.suites.length });

    for (const suite of this.suites) {
      await this.runSuite(suite);

      if (this.options.bail && this.results.some(r => r.status === 'failed')) {
        break;
      }
    }

    this.emit('runEnd', { results: this.results });

    const hasFailures = this.results.some(r => r.status === 'failed');
    return !hasFailures;
  }

  private async runSuite(suite: TestSuite): Promise<void> {
    this.emit('suiteStart', { suite: suite.name });

    try {
      if (suite.beforeAll) {
        await suite.beforeAll();
      }

      for (const test of suite.tests) {
        if (test.skip) {
          this.results.push({
            name: test.name,
            suite: suite.name,
            status: 'skipped',
            duration: 0,
            tags: test.tags,
          });
          continue;
        }

        await this.runTest(suite, test);
      }

      if (suite.afterAll) {
        await suite.afterAll();
      }
    } catch (error) {
      this.emit('suiteError', { suite: suite.name, error });
    }

    this.emit('suiteEnd', { suite: suite.name });
  }

  private async runTest(suite: TestSuite, test: TestCase): Promise<void> {
    const client = new MCPTestClient();
    this.emit('testStart', { suite: suite.name, test: test.name });

    const startTime = Date.now();
    let result: TestResult = {
      name: test.name,
      suite: suite.name,
      status: 'passed',
      duration: 0,
      tags: test.tags,
    };

    try {
      if (suite.beforeEach) {
        await suite.beforeEach();
      }

      const timeout = test.timeout || this.options.timeout || 30000;
      await this.withTimeout(test.fn(client), timeout);

      result.status = 'passed';
    } catch (error) {
      result.status = 'failed';
      result.error = error as Error;
    } finally {
      result.duration = Date.now() - startTime;

      try {
        if (suite.afterEach) {
          await suite.afterEach();
        }
        await client.disconnect();
      } catch (error) {
        console.error('Cleanup error:', error);
      }
    }

    this.results.push(result);
    this.emit('testEnd', result);
  }

  private async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(
          () => reject(new Error(`Test timeout after ${timeoutMs}ms`)),
          timeoutMs
        )
      ),
    ]);
  }

  getResults(): TestResult[] {
    return this.results;
  }

  getSummary() {
    const total = this.results.length;
    const passed = this.results.filter(r => r.status === 'passed').length;
    const failed = this.results.filter(r => r.status === 'failed').length;
    const skipped = this.results.filter(r => r.status === 'skipped').length;
    const duration = this.results.reduce((sum, r) => sum + r.duration, 0);

    return { total, passed, failed, skipped, duration };
  }
}

// Helper functions for defining tests
export function describe(name: string, fn: () => void): TestSuite {
  const suite: TestSuite = {
    name,
    tests: [],
  };

  // Create a context for collecting tests
  const context = {
    beforeAll: (fn: () => Promise<void> | void) => {
      suite.beforeAll = fn;
    },
    afterAll: (fn: () => Promise<void> | void) => {
      suite.afterAll = fn;
    },
    beforeEach: (fn: () => Promise<void> | void) => {
      suite.beforeEach = fn;
    },
    afterEach: (fn: () => Promise<void> | void) => {
      suite.afterEach = fn;
    },
    it: (name: string, fn: (client: MCPTestClient) => Promise<void> | void, options?: Partial<TestCase>) => {
      suite.tests.push({
        name,
        fn,
        ...options,
      });
    },
    test: (name: string, fn: (client: MCPTestClient) => Promise<void> | void, options?: Partial<TestCase>) => {
      suite.tests.push({
        name,
        fn,
        ...options,
      });
    },
  };

  // Inject context and run suite definition
  const originalGlobal = global as any;
  const backup = {
    beforeAll: originalGlobal.beforeAll,
    afterAll: originalGlobal.afterAll,
    beforeEach: originalGlobal.beforeEach,
    afterEach: originalGlobal.afterEach,
    it: originalGlobal.it,
    test: originalGlobal.test,
  };

  Object.assign(originalGlobal, context);
  fn();
  Object.assign(originalGlobal, backup);

  return suite;
}
