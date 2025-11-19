# Filesystem Server - Basic Usage

This example demonstrates basic file system operations using the MCP filesystem server.

## Features Demonstrated

- Reading files
- Writing files
- Listing directories
- Searching file contents
- Creating directories
- Moving/copying files

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env to set allowed directories
```

3. Run the example:
```bash
npm start
```

## Usage

```javascript
const { FilesystemMCPClient } = require('./index');

const client = new FilesystemMCPClient({
  allowedDirectories: ['/path/to/allowed/dir']
});

// Read a file
const content = await client.readFile('/path/to/file.txt');

// Write a file
await client.writeFile('/path/to/output.txt', 'Hello, MCP!');

// List directory
const files = await client.listDirectory('/path/to/dir');
```

## Security Notes

- Only directories specified in `allowedDirectories` can be accessed
- Symbolic links are validated
- Path traversal attacks are prevented
- File permissions are respected

## Testing

Run the test suite:
```bash
npm test
```

## Learn More

- See the [MCP Filesystem Server Documentation](https://modelcontextprotocol.io/docs/servers/filesystem)
- Check out advanced examples in `/examples/full-stack-app`
