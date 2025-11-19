/**
 * AWS Lambda Handler with MCP
 */

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

// Initialize MCP client (reused across warm starts)
let mcpClient = null;

async function initMCP() {
  if (mcpClient) return mcpClient;

  const transport = new StdioClientTransport({
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', '/tmp'],
  });

  mcpClient = new Client(
    { name: 'lambda-mcp', version: '1.0.0' },
    { capabilities: {} }
  );

  await mcpClient.connect(transport);
  return mcpClient;
}

exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event));

  try {
    const client = await initMCP();

    // Parse request
    const body = JSON.parse(event.body || '{}');
    const { action, params } = body;

    let result;

    switch (action) {
      case 'read_file':
        result = await client.callTool({
          name: 'read_file',
          arguments: params,
        });
        break;

      case 'list_directory':
        result = await client.callTool({
          name: 'list_directory',
          arguments: params,
        });
        break;

      default:
        return {
          statusCode: 400,
          body: JSON.stringify({ error: 'Unknown action' }),
        };
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        success: true,
        data: result.content[0].text,
      }),
    };

  } catch (error) {
    console.error('Error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: error.message,
      }),
    };
  }
};
