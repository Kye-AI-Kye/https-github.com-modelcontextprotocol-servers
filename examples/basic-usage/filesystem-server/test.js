/**
 * Tests for Filesystem Server Example
 */

const { FilesystemMCPClient } = require('./index');
const fs = require('fs').promises;
const path = require('path');

describe('FilesystemMCPClient', () => {
  let client;
  const testDir = path.join(__dirname, 'test-data');

  beforeAll(async () => {
    // Create test directory
    await fs.mkdir(testDir, { recursive: true });

    client = new FilesystemMCPClient({
      allowedDirectories: [testDir]
    });
    await client.connect();
  });

  afterAll(async () => {
    await client.disconnect();
    // Cleanup test directory
    await fs.rm(testDir, { recursive: true, force: true });
  });

  test('should connect to filesystem server', () => {
    expect(client.client).toBeDefined();
  });

  test('should write and read a file', async () => {
    const testFile = path.join(testDir, 'test.txt');
    const content = 'Hello, MCP!';

    await client.writeFile(testFile, content);
    const readContent = await client.readFile(testFile);

    expect(readContent).toBe(content);
  });

  test('should list directory contents', async () => {
    const files = await client.listDirectory(testDir);
    expect(Array.isArray(files)).toBe(true);
  });

  test('should create directory', async () => {
    const newDir = path.join(testDir, 'new-dir');
    await client.createDirectory(newDir);

    const stat = await fs.stat(newDir);
    expect(stat.isDirectory()).toBe(true);
  });

  test('should get file info', async () => {
    const testFile = path.join(testDir, 'info-test.txt');
    await client.writeFile(testFile, 'test content');

    const info = await client.getFileInfo(testFile);
    expect(info).toHaveProperty('size');
    expect(info).toHaveProperty('modified');
  });

  test('should handle errors for non-existent files', async () => {
    await expect(
      client.readFile(path.join(testDir, 'nonexistent.txt'))
    ).rejects.toThrow();
  });
});
