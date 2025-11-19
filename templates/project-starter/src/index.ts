/**
 * MCP Project Starter - Entry Point
 */

import dotenv from 'dotenv';
import { MCPClient } from './mcp/client';
import { logger } from './utils/logger';

// Load environment variables
dotenv.config();

async function main() {
  logger.info('Starting MCP Project...');

  try {
    // Initialize MCP client
    const mcpClient = new MCPClient();
    await mcpClient.connect();

    // Your application logic here
    logger.info('Application started successfully');

    // Example: List files using MCP
    const files = await mcpClient.listFiles('.');
    logger.info(`Found ${files.length} files`);

    // Keep the process running
    process.on('SIGINT', async () => {
      logger.info('Shutting down...');
      await mcpClient.disconnect();
      process.exit(0);
    });

  } catch (error) {
    logger.error('Application failed:', error);
    process.exit(1);
  }
}

// Start the application
if (require.main === module) {
  main();
}

export { main };
