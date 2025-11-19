import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    // Test environment
    environment: 'node',

    // Global test setup
    globals: true,
    setupFiles: ['./tests/test-utils/vitest-setup.ts'],

    // Test file patterns
    include: [
      'tests/unit/**/*.{test,spec}.ts',
      'tests/integration/**/*.{test,spec}.ts',
    ],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.{idea,git,cache,output,temp}/**',
    ],

    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      include: [
        'custom-servers/**/*.ts',
        'mcp-cli/**/*.ts',
      ],
      exclude: [
        '**/*.d.ts',
        '**/node_modules/**',
        '**/dist/**',
        '**/coverage/**',
        '**/__tests__/**',
        '**/test-utils/**',
      ],

      // 90%+ coverage thresholds
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
      },

      // Additional coverage options
      all: true,
      skipFull: false,
    },

    // Reporters
    reporters: ['verbose', 'json', 'html'],
    outputFile: {
      json: './coverage/vitest-results.json',
      html: './coverage/vitest-report.html',
    },

    // Performance
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: false,
        minThreads: 1,
        maxThreads: 4,
      },
    },

    // Timeouts
    testTimeout: 30000,
    hookTimeout: 30000,

    // Snapshot testing
    resolveSnapshotPath: (testPath, snapExtension) => {
      return path.join(
        path.dirname(testPath),
        '__snapshots__',
        path.basename(testPath) + snapExtension
      );
    },

    // Mock handling
    clearMocks: true,
    mockReset: true,
    restoreMocks: true,

    // Watch mode
    watch: false,
    isolate: true,

    // Benchmark configuration
    benchmark: {
      include: ['tests/performance/**/*.bench.ts'],
      reporters: ['verbose', 'json'],
      outputFile: './coverage/benchmark-results.json',
    },
  },

  // Path resolution
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
      '@tests': path.resolve(__dirname, './tests'),
      '@mocks': path.resolve(__dirname, './tests/mocks'),
      '@fixtures': path.resolve(__dirname, './tests/fixtures'),
      '@utils': path.resolve(__dirname, './tests/test-utils'),
    },
  },
});
