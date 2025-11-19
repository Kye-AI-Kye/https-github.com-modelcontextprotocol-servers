/**
 * Filesystem Server - Basic Usage Example
 *
 * This example demonstrates how to use the MCP filesystem server
 * to perform common file operations safely and efficiently.
 */

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
const path = require('path');
require('dotenv').config();

class FilesystemMCPClient {
  constructor(config = {}) {
    this.allowedDirectories = config.allowedDirectories || [process.cwd()];
    this.client = null;
    this.transport = null;
  }

  /**
   * Initialize the MCP client and connect to the filesystem server
   */
  async connect() {
    try {
      // Create transport for the filesystem server
      this.transport = new StdioClientTransport({
        command: 'npx',
        args: [
          '-y',
          '@modelcontextprotocol/server-filesystem',
          ...this.allowedDirectories
        ],
      });

      // Create and connect client
      this.client = new Client(
        {
          name: 'filesystem-example-client',
          version: '1.0.0',
        },
        {
          capabilities: {},
        }
      );

      await this.client.connect(this.transport);
      console.log('✓ Connected to filesystem server');

      return this;
    } catch (error) {
      console.error('Failed to connect:', error);
      throw error;
    }
  }

  /**
   * Read file contents
   * @param {string} filePath - Path to the file
   * @returns {Promise<string>} File contents
   */
  async readFile(filePath) {
    try {
      const result = await this.client.callTool({
        name: 'read_file',
        arguments: {
          path: filePath,
        },
      });

      return result.content[0].text;
    } catch (error) {
      console.error(`Error reading file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Write content to a file
   * @param {string} filePath - Path to the file
   * @param {string} content - Content to write
   */
  async writeFile(filePath, content) {
    try {
      await this.client.callTool({
        name: 'write_file',
        arguments: {
          path: filePath,
          content: content,
        },
      });

      console.log(`✓ Wrote to ${filePath}`);
    } catch (error) {
      console.error(`Error writing file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * List directory contents
   * @param {string} dirPath - Path to the directory
   * @returns {Promise<Array>} List of files and directories
   */
  async listDirectory(dirPath) {
    try {
      const result = await this.client.callTool({
        name: 'list_directory',
        arguments: {
          path: dirPath,
        },
      });

      return JSON.parse(result.content[0].text);
    } catch (error) {
      console.error(`Error listing directory ${dirPath}:`, error);
      throw error;
    }
  }

  /**
   * Create a directory
   * @param {string} dirPath - Path to the directory
   */
  async createDirectory(dirPath) {
    try {
      await this.client.callTool({
        name: 'create_directory',
        arguments: {
          path: dirPath,
        },
      });

      console.log(`✓ Created directory ${dirPath}`);
    } catch (error) {
      console.error(`Error creating directory ${dirPath}:`, error);
      throw error;
    }
  }

  /**
   * Search for text in files
   * @param {string} searchPath - Path to search in
   * @param {string} pattern - Search pattern (regex)
   * @returns {Promise<Array>} Search results
   */
  async searchFiles(searchPath, pattern) {
    try {
      const result = await this.client.callTool({
        name: 'search_files',
        arguments: {
          path: searchPath,
          pattern: pattern,
        },
      });

      return JSON.parse(result.content[0].text);
    } catch (error) {
      console.error(`Error searching in ${searchPath}:`, error);
      throw error;
    }
  }

  /**
   * Get file info
   * @param {string} filePath - Path to the file
   * @returns {Promise<Object>} File information
   */
  async getFileInfo(filePath) {
    try {
      const result = await this.client.callTool({
        name: 'get_file_info',
        arguments: {
          path: filePath,
        },
      });

      return JSON.parse(result.content[0].text);
    } catch (error) {
      console.error(`Error getting info for ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Move a file
   * @param {string} source - Source path
   * @param {string} destination - Destination path
   */
  async moveFile(source, destination) {
    try {
      await this.client.callTool({
        name: 'move_file',
        arguments: {
          source: source,
          destination: destination,
        },
      });

      console.log(`✓ Moved ${source} to ${destination}`);
    } catch (error) {
      console.error(`Error moving file:`, error);
      throw error;
    }
  }

  /**
   * Disconnect from the server
   */
  async disconnect() {
    if (this.client) {
      await this.client.close();
      console.log('✓ Disconnected from filesystem server');
    }
  }
}

/**
 * Example usage
 */
async function main() {
  const client = new FilesystemMCPClient({
    allowedDirectories: [
      process.env.ALLOWED_DIR || process.cwd()
    ]
  });

  try {
    // Connect to the server
    await client.connect();

    // Example 1: List directory
    console.log('\n--- Listing current directory ---');
    const files = await client.listDirectory('.');
    console.log('Files:', files);

    // Example 2: Create a test directory
    console.log('\n--- Creating test directory ---');
    const testDir = path.join(process.cwd(), 'test-mcp');
    await client.createDirectory(testDir);

    // Example 3: Write a test file
    console.log('\n--- Writing test file ---');
    const testFile = path.join(testDir, 'hello.txt');
    await client.writeFile(testFile, 'Hello from MCP filesystem server!');

    // Example 4: Read the file back
    console.log('\n--- Reading test file ---');
    const content = await client.readFile(testFile);
    console.log('File content:', content);

    // Example 5: Get file info
    console.log('\n--- Getting file info ---');
    const fileInfo = await client.getFileInfo(testFile);
    console.log('File info:', fileInfo);

    // Example 6: Search for files
    console.log('\n--- Searching for .txt files ---');
    const searchResults = await client.searchFiles('.', '\\.txt$');
    console.log('Search results:', searchResults);

    console.log('\n✓ All examples completed successfully!');

  } catch (error) {
    console.error('Example failed:', error);
    process.exit(1);
  } finally {
    // Always disconnect
    await client.disconnect();
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  main();
}

module.exports = { FilesystemMCPClient };
