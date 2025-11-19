# Filesystem MCP Server

MCP server for secure file system operations with configurable access controls.

## Features

- **Read Files**: Read file contents from allowed directories
- **Write Files**: Write content to files in allowed directories
- **List Directories**: List directory contents
- **Security**: Path-based access control to prevent unauthorized access

## Tools

### read_file
Read contents of a file.

**Parameters:**
- `path` (required): Path to the file

### write_file
Write contents to a file.

**Parameters:**
- `path` (required): Path to the file
- `content` (required): Content to write

### list_directory
List contents of a directory.

**Parameters:**
- `path` (required): Path to the directory

## Usage

#### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/allowed/path1", "/allowed/path2"]
    }
  }
}
```

#### Direct Usage

```bash
npx @modelcontextprotocol/server-filesystem /path/to/allowed/directory
```

## Security

This server restricts file operations to explicitly allowed directories specified as command-line arguments. Attempts to access files outside these directories will be denied.

## License

MIT
