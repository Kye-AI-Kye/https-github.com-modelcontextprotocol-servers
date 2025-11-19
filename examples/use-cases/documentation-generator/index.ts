/**
 * Documentation Generator
 * Automatically generate documentation from code using MCP
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as path from 'path';

class DocumentationGenerator {
  private fsClient: Client | null = null;

  async initialize(projectPath: string) {
    const transport = new StdioClientTransport({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', projectPath],
    });

    this.fsClient = new Client(
      { name: 'docs-generator', version: '1.0.0' },
      { capabilities: {} }
    );

    await this.fsClient.connect(transport);
    console.log('✓ Documentation generator initialized');
  }

  async generateDocs(projectPath: string) {
    console.log('Generating documentation...\n');

    // 1. Generate API docs
    await this.generateAPIDocs(projectPath);

    // 2. Generate README
    await this.generateREADME(projectPath);

    // 3. Generate CHANGELOG
    await this.generateChangelog(projectPath);

    console.log('\n✓ Documentation generated successfully!');
  }

  private async generateAPIDocs(projectPath: string) {
    console.log('📄 Generating API documentation...');

    // Find all source files
    const result = await this.fsClient!.callTool({
      name: 'search_files',
      arguments: {
        path: projectPath,
        pattern: '\\.(ts|js)$',
      },
    });

    const files = JSON.parse(result.content[0].text);

    let apiDocs = '# API Documentation\n\n';
    apiDocs += `Generated on ${new Date().toISOString()}\n\n`;

    // Extract functions and classes from each file
    for (const file of files.slice(0, 10)) { // Limit for example
      const content = await this.readFile(file.path);

      // Simple extraction (in real app, use proper AST parser)
      const functions = this.extractFunctions(content);
      const classes = this.extractClasses(content);

      if (functions.length > 0 || classes.length > 0) {
        apiDocs += `## ${path.basename(file.path)}\n\n`;

        if (classes.length > 0) {
          apiDocs += '### Classes\n\n';
          classes.forEach(cls => {
            apiDocs += `#### ${cls.name}\n\n`;
            apiDocs += `${cls.description || 'No description'}\n\n`;
          });
        }

        if (functions.length > 0) {
          apiDocs += '### Functions\n\n';
          functions.forEach(fn => {
            apiDocs += `#### ${fn.name}\n\n`;
            apiDocs += `${fn.description || 'No description'}\n\n`;
            if (fn.params) {
              apiDocs += '**Parameters:**\n';
              apiDocs += fn.params.map((p: string) => `- \`${p}\``).join('\n');
              apiDocs += '\n\n';
            }
          });
        }
      }
    }

    await this.writeFile(path.join(projectPath, 'docs/API.md'), apiDocs);
    console.log('  ✓ API.md created');
  }

  private async generateREADME(projectPath: string) {
    console.log('📄 Generating README...');

    // Read package.json
    const pkgContent = await this.readFile(path.join(projectPath, 'package.json'));
    const pkg = JSON.parse(pkgContent);

    let readme = `# ${pkg.name}\n\n`;
    readme += `${pkg.description || 'No description'}\n\n`;
    readme += '## Installation\n\n';
    readme += '```bash\n';
    readme += 'npm install\n';
    readme += '```\n\n';
    readme += '## Usage\n\n';
    readme += '```javascript\n';
    readme += `// TODO: Add usage examples\n`;
    readme += '```\n\n';
    readme += '## Scripts\n\n';

    if (pkg.scripts) {
      Object.entries(pkg.scripts).forEach(([name, cmd]) => {
        readme += `- \`npm run ${name}\` - ${cmd}\n`;
      });
    }

    readme += '\n## License\n\n';
    readme += `${pkg.license || 'UNLICENSED'}\n`;

    await this.writeFile(path.join(projectPath, 'README.md'), readme);
    console.log('  ✓ README.md created');
  }

  private async generateChangelog(projectPath: string) {
    console.log('📄 Generating CHANGELOG...');

    let changelog = '# Changelog\n\n';
    changelog += 'All notable changes to this project will be documented in this file.\n\n';
    changelog += `## [Unreleased]\n\n`;
    changelog += `### Added\n`;
    changelog += `- Initial documentation generation\n`;

    await this.writeFile(path.join(projectPath, 'CHANGELOG.md'), changelog);
    console.log('  ✓ CHANGELOG.md created');
  }

  private extractFunctions(code: string) {
    const functions: any[] = [];
    const regex = /(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)/g;
    let match;

    while ((match = regex.exec(code)) !== null) {
      functions.push({
        name: match[1],
        params: match[2].split(',').map(p => p.trim()).filter(Boolean),
      });
    }

    return functions;
  }

  private extractClasses(code: string) {
    const classes: any[] = [];
    const regex = /(?:export\s+)?class\s+(\w+)/g;
    let match;

    while ((match = regex.exec(code)) !== null) {
      classes.push({
        name: match[1],
      });
    }

    return classes;
  }

  private async readFile(filePath: string): Promise<string> {
    const result = await this.fsClient!.callTool({
      name: 'read_file',
      arguments: { path: filePath },
    });
    return result.content[0].text;
  }

  private async writeFile(filePath: string, content: string) {
    await this.fsClient!.callTool({
      name: 'write_file',
      arguments: { path: filePath, content },
    });
  }

  async cleanup() {
    if (this.fsClient) await this.fsClient.close();
  }
}

// CLI
async function main() {
  const projectPath = process.argv[2] || process.cwd();

  const generator = new DocumentationGenerator();

  try {
    await generator.initialize(projectPath);
    await generator.generateDocs(projectPath);
  } catch (error) {
    console.error('Generation failed:', error);
    process.exit(1);
  } finally {
    await generator.cleanup();
  }
}

if (require.main === module) {
  main();
}

export { DocumentationGenerator };
