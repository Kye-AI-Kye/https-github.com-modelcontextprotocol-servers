/**
 * Data Pipeline with MCP
 * Extract, Transform, Load data using MCP servers
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as csv from 'csv-parser';
import { createReadStream } from 'fs';
import { Transform } from 'stream';

interface PipelineConfig {
  sourcePath: string;
  databaseUrl: string;
  batchSize: number;
  transformations?: Array<(data: any) => any>;
}

class DataPipeline {
  private fsClient: Client | null = null;
  private dbClient: Client | null = null;
  private config: PipelineConfig;
  private stats = {
    processed: 0,
    errors: 0,
    startTime: 0,
    endTime: 0,
  };

  constructor(config: PipelineConfig) {
    this.config = config;
  }

  async initialize() {
    // Initialize filesystem client
    const fsTransport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', this.config.sourcePath],
    });

    this.fsClient = new Client(
      { name: 'pipeline-fs', version: '1.0.0' },
      { capabilities: {} }
    );
    await this.fsClient.connect(fsTransport);

    // Initialize database client
    const dbTransport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-postgres', this.config.databaseUrl],
    });

    this.dbClient = new Client(
      { name: 'pipeline-db', version: '1.0.0' },
      { capabilities: {} }
    );
    await this.dbClient.connect(dbTransport);

    console.log('✓ Pipeline initialized');
  }

  async extract(filename: string): Promise<any[]> {
    if (!this.fsClient) throw new Error('Filesystem client not initialized');

    console.log(`Extracting data from ${filename}...`);

    const result = await this.fsClient.callTool({
      name: 'read_file',
      arguments: { path: filename },
    });

    const content = result.content[0].text;

    // Parse based on file type
    if (filename.endsWith('.json')) {
      return JSON.parse(content);
    } else if (filename.endsWith('.csv')) {
      return this.parseCSV(content);
    }

    throw new Error('Unsupported file format');
  }

  private parseCSV(content: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const results: any[] = [];
      const lines = content.split('\n');

      if (lines.length === 0) {
        return resolve([]);
      }

      const headers = lines[0].split(',');

      for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim()) {
          const values = lines[i].split(',');
          const obj: any = {};
          headers.forEach((header, index) => {
            obj[header.trim()] = values[index]?.trim();
          });
          results.push(obj);
        }
      }

      resolve(results);
    });
  }

  transform(data: any[]): any[] {
    console.log(`Transforming ${data.length} records...`);

    const transformations = this.config.transformations || [
      // Default transformations
      (record: any) => {
        // Clean empty strings
        Object.keys(record).forEach(key => {
          if (record[key] === '') record[key] = null;
        });
        return record;
      },
      (record: any) => {
        // Add timestamp
        record.processed_at = new Date().toISOString();
        return record;
      },
    ];

    let transformed = data;
    for (const fn of transformations) {
      transformed = transformed.map(fn);
    }

    return transformed;
  }

  async load(tableName: string, data: any[]): Promise<void> {
    if (!this.dbClient) throw new Error('Database client not initialized');

    console.log(`Loading ${data.length} records into ${tableName}...`);

    const batchSize = this.config.batchSize;
    const batches = Math.ceil(data.length / batchSize);

    for (let i = 0; i < batches; i++) {
      const batch = data.slice(i * batchSize, (i + 1) * batchSize);

      try {
        // Generate insert query
        const columns = Object.keys(batch[0]);
        const placeholders = batch.map((_, idx) => {
          const start = idx * columns.length;
          return `(${columns.map((_, i) => `$${start + i + 1}`).join(',')})`;
        }).join(',');

        const values = batch.flatMap(record => columns.map(col => record[col]));

        const query = `
          INSERT INTO ${tableName} (${columns.join(',')})
          VALUES ${placeholders}
          ON CONFLICT DO NOTHING
        `;

        await this.dbClient.callTool({
          name: 'query',
          arguments: { sql: query, params: values },
        });

        this.stats.processed += batch.length;
        console.log(`  Batch ${i + 1}/${batches} completed (${this.stats.processed} total)`);
      } catch (error) {
        console.error(`  Batch ${i + 1} failed:`, error);
        this.stats.errors += batch.length;
      }
    }
  }

  async run(filename: string, tableName: string) {
    this.stats.startTime = Date.now();

    try {
      await this.initialize();

      // Extract
      const rawData = await this.extract(filename);
      console.log(`✓ Extracted ${rawData.length} records`);

      // Transform
      const transformedData = this.transform(rawData);
      console.log(`✓ Transformed ${transformedData.length} records`);

      // Load
      await this.load(tableName, transformedData);
      console.log(`✓ Loaded ${this.stats.processed} records`);

      this.stats.endTime = Date.now();
      this.printStats();

    } catch (error) {
      console.error('Pipeline failed:', error);
      throw error;
    } finally {
      await this.cleanup();
    }
  }

  private printStats() {
    const duration = (this.stats.endTime - this.stats.startTime) / 1000;
    const recordsPerSecond = Math.round(this.stats.processed / duration);

    console.log('\n=== Pipeline Statistics ===');
    console.log(`Total processed: ${this.stats.processed}`);
    console.log(`Errors: ${this.stats.errors}`);
    console.log(`Duration: ${duration.toFixed(2)}s`);
    console.log(`Throughput: ${recordsPerSecond} records/s`);
  }

  async cleanup() {
    if (this.fsClient) await this.fsClient.close();
    if (this.dbClient) await this.dbClient.close();
    console.log('✓ Cleanup complete');
  }
}

// Example usage
async function main() {
  const pipeline = new DataPipeline({
    sourcePath: process.env.DATA_SOURCE_PATH || './data',
    databaseUrl: process.env.DATABASE_URL || 'postgresql://localhost:5432/pipeline',
    batchSize: 1000,
    transformations: [
      // Custom transformation: convert strings to lowercase
      (record) => {
        if (record.email) record.email = record.email.toLowerCase();
        return record;
      },
      // Custom validation
      (record) => {
        if (!record.id) throw new Error('Missing ID');
        return record;
      },
    ],
  });

  await pipeline.run('data/users.csv', 'users');
}

if (require.main === module) {
  main().catch(console.error);
}

export { DataPipeline };
