/**
 * Database Server - Basic Usage Example
 * Demonstrates PostgreSQL operations using MCP
 */

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
require('dotenv').config();

class DatabaseMCPClient {
  constructor(config = {}) {
    this.connectionString = config.connectionString || process.env.DATABASE_URL;
    this.client = null;
    this.transport = null;
  }

  async connect() {
    try {
      this.transport = new StdioClientTransport({
        command: 'npx',
        args: [
          '-y',
          '@modelcontextprotocol/server-postgres',
          this.connectionString
        ],
      });

      this.client = new Client(
        {
          name: 'database-example-client',
          version: '1.0.0',
        },
        {
          capabilities: {},
        }
      );

      await this.client.connect(this.transport);
      console.log('✓ Connected to database server');
      return this;
    } catch (error) {
      console.error('Failed to connect:', error);
      throw error;
    }
  }

  async query(sql, params = []) {
    try {
      const result = await this.client.callTool({
        name: 'query',
        arguments: {
          sql: sql,
          params: params,
        },
      });
      return JSON.parse(result.content[0].text);
    } catch (error) {
      console.error('Query error:', error);
      throw error;
    }
  }

  async listTables() {
    try {
      const result = await this.client.callTool({
        name: 'list_tables',
        arguments: {},
      });
      return JSON.parse(result.content[0].text);
    } catch (error) {
      console.error('Error listing tables:', error);
      throw error;
    }
  }

  async describeTable(tableName) {
    try {
      const result = await this.client.callTool({
        name: 'describe_table',
        arguments: {
          table_name: tableName,
        },
      });
      return JSON.parse(result.content[0].text);
    } catch (error) {
      console.error('Error describing table:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      console.log('✓ Disconnected from database server');
    }
  }
}

async function main() {
  const client = new DatabaseMCPClient();

  try {
    await client.connect();

    // Example 1: List all tables
    console.log('\n--- Listing tables ---');
    const tables = await client.listTables();
    console.log('Tables:', tables);

    // Example 2: Create a test table
    console.log('\n--- Creating test table ---');
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Example 3: Insert data
    console.log('\n--- Inserting data ---');
    await client.query(
      'INSERT INTO users (name, email) VALUES ($1, $2)',
      ['John Doe', 'john@example.com']
    );

    // Example 4: Query data
    console.log('\n--- Querying data ---');
    const users = await client.query('SELECT * FROM users LIMIT 10');
    console.log('Users:', users);

    // Example 5: Describe table
    console.log('\n--- Describing table ---');
    const schema = await client.describeTable('users');
    console.log('Table schema:', schema);

    console.log('\n✓ All examples completed successfully!');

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

module.exports = { DatabaseMCPClient };
