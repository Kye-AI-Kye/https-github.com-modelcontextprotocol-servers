# Code Analyzer MCP Server

A comprehensive Model Context Protocol (MCP) server for static code analysis, complexity metrics, security vulnerability scanning, and code quality reporting.

## Features

- **Static Code Analysis**: Analyze code structure, complexity, and maintainability
- **Complexity Metrics**: Calculate cyclomatic complexity and other code metrics
- **Security Scanning**: Detect common security vulnerabilities and anti-patterns
- **Dependency Analysis**: Check for known vulnerabilities in project dependencies
- **Code Quality Reports**: Generate comprehensive quality reports with ESLint integration
- **Project Summaries**: Get holistic views of code quality across entire projects

## Installation

```bash
npm install
npm run build
```

## Usage

Start the server:

```bash
npm start
```

Or in development mode:

```bash
npm run dev
```

## Available Tools

### File Analysis

#### `analyze_file`
Analyze a single file for complexity metrics and code quality.

**Parameters**:
- `filepath` (string, required): Path to the file to analyze

**Returns**:
```json
{
  "file": "/path/to/file.ts",
  "lines": 150,
  "functions": 12,
  "classes": 3,
  "complexity": 25,
  "maintainabilityIndex": 72.5
}
```

**Example**:
```json
{
  "filepath": "/project/src/utils.ts"
}
```

#### `analyze_directory`
Analyze all files in a directory for code metrics.

**Parameters**:
- `directory` (string, required): Path to the directory to analyze
- `pattern` (string, optional): Glob pattern for files to include (default: `**/*.{ts,js}`)

**Returns**:
```json
{
  "summary": {
    "totalFiles": 25,
    "totalLines": 3500,
    "totalFunctions": 180,
    "totalClasses": 42,
    "averageComplexity": 15.2,
    "averageMaintainability": 68.5
  },
  "files": [...]
}
```

### Security Scanning

#### `scan_security`
Scan a file for security vulnerabilities and issues.

**Parameters**:
- `filepath` (string, required): Path to the file to scan

**Returns**:
```json
{
  "issues": [
    {
      "file": "/path/to/file.ts",
      "line": 42,
      "column": 10,
      "severity": "critical",
      "type": "Code Injection",
      "message": "Use of eval() detected",
      "recommendation": "Avoid using eval(). Use safer alternatives..."
    }
  ],
  "summary": {
    "total": 8,
    "critical": 2,
    "high": 3,
    "medium": 2,
    "low": 1
  }
}
```

**Security Patterns Detected**:
- **Code Injection**: `eval()` usage
- **XSS Vulnerabilities**: `innerHTML`, `document.write()`, `dangerouslySetInnerHTML`
- **Hardcoded Credentials**: Passwords, API keys
- **Weak Cryptography**: `Math.random()` for security-sensitive operations
- **Command Injection**: Unsafe `exec()` usage

#### `scan_directory_security`
Scan all files in a directory for security vulnerabilities.

**Parameters**:
- `directory` (string, required): Path to the directory to scan
- `pattern` (string, optional): Glob pattern for files to include

### Code Quality

#### `quality_report`
Generate a comprehensive quality report for a file using ESLint.

**Parameters**:
- `filepath` (string, required): Path to the file to analyze

**Returns**:
```json
{
  "file": "/path/to/file.ts",
  "score": 85,
  "issues": [
    {
      "severity": "warning",
      "message": "Unexpected console statement",
      "line": 15,
      "column": 5,
      "rule": "no-console"
    }
  ],
  "metrics": {...}
}
```

**Quality Score Calculation**:
- Base score: 100
- Each error: -10 points
- Each warning: -2 points

### Dependency Analysis

#### `check_dependencies`
Check project dependencies for known vulnerabilities.

**Parameters**:
- `projectPath` (string, required): Path to the project directory (containing package.json)

**Returns**:
```json
{
  "vulnerabilities": [
    {
      "package": "lodash",
      "version": "^4.17.0",
      "severity": "high",
      "vulnerability": "Prototype Pollution",
      "recommendation": "Update to lodash@4.17.21 or later"
    }
  ],
  "summary": {
    "total": 5,
    "critical": 1,
    "high": 2,
    "medium": 1,
    "low": 1
  }
}
```

### Complexity Analysis

#### `calculate_complexity`
Calculate cyclomatic complexity for a file.

**Parameters**:
- `filepath` (string, required): Path to the file to analyze

**Returns**:
```json
{
  "file": "/path/to/file.ts",
  "complexity": 15,
  "rating": "moderate"
}
```

**Complexity Ratings**:
- 1-10: Low (simple code, easy to maintain)
- 11-20: Moderate (acceptable complexity)
- 21-50: High (consider refactoring)
- 51+: Very High (difficult to maintain, high risk)

### Project Analysis

#### `project_summary`
Generate a comprehensive summary of code quality for an entire project.

**Parameters**:
- `projectPath` (string, required): Path to the project directory
- `pattern` (string, optional): Glob pattern for files to include

**Returns**:
```json
{
  "codeMetrics": {
    "totalFiles": 120,
    "totalLines": 15000,
    "totalFunctions": 800,
    "totalClasses": 95,
    "averageComplexity": 12.5,
    "averageMaintainability": 72.3
  },
  "security": {
    "totalIssues": 25,
    "critical": 3,
    "high": 8,
    "medium": 10,
    "low": 4
  },
  "dependencies": {
    "totalVulnerabilities": 7,
    "critical": 1,
    "high": 3,
    "medium": 2,
    "low": 1
  }
}
```

## Code Metrics Explained

### Cyclomatic Complexity
Measures the number of independent paths through code. Higher complexity indicates more difficult-to-test and maintain code.

**Calculation**:
- Base complexity: 1
- +1 for each: `if`, `else if`, `for`, `while`, `do-while`, `case`, `catch`, `&&`, `||`, `?:`

### Maintainability Index
A composite metric indicating how maintainable code is (0-100 scale, higher is better).

**Formula** (simplified):
```
MI = 171 - 5.2 * ln(V) - 0.23 * CC - 16.2 * ln(LOC)
```
Where:
- V = Halstead Volume
- CC = Cyclomatic Complexity
- LOC = Lines of Code

**Interpretation**:
- 85-100: Excellent maintainability
- 65-85: Good maintainability
- 40-65: Moderate maintainability
- 0-40: Difficult to maintain

### Halstead Volume
Measures the size of the implementation based on the number of operators and operands.

## Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Architecture

The server is built using:
- **MCP SDK**: Official Model Context Protocol SDK
- **TypeScript**: Full type safety and modern JavaScript features
- **TypeScript Compiler API**: For parsing and analyzing TypeScript/JavaScript code
- **ESLint**: Code quality analysis
- **Semver**: Dependency version checking
- **Glob**: File pattern matching

## Example Workflow

1. **Analyze a file**:
   ```json
   {
     "tool": "analyze_file",
     "arguments": {
       "filepath": "./src/index.ts"
     }
   }
   ```

2. **Scan for security issues**:
   ```json
   {
     "tool": "scan_security",
     "arguments": {
       "filepath": "./src/auth.ts"
     }
   }
   ```

3. **Generate project summary**:
   ```json
   {
     "tool": "project_summary",
     "arguments": {
       "projectPath": ".",
       "pattern": "src/**/*.ts"
     }
   }
   ```

4. **Check dependencies**:
   ```json
   {
     "tool": "check_dependencies",
     "arguments": {
       "projectPath": "."
     }
   }
   ```

## Limitations

- Security scanning uses pattern matching and may produce false positives
- Dependency vulnerability database is simplified (use npm audit or Snyk for production)
- Complexity calculations are approximations
- Some advanced TypeScript features may not be fully analyzed

## Production Considerations

For production use, consider:

1. **Enhanced Vulnerability Database**: Integrate with CVE databases or services like Snyk
2. **Caching**: Cache analysis results for large projects
3. **Incremental Analysis**: Only analyze changed files
4. **Custom Rules**: Add project-specific security patterns
5. **Performance**: Parallel processing for large codebases
6. **Reporting**: Export results to various formats (JSON, HTML, PDF)
7. **CI/CD Integration**: Quality gates based on metrics thresholds

## Integration Examples

### GitHub Actions
```yaml
- name: Code Analysis
  run: |
    node code-analyzer.js project_summary --projectPath=. > report.json
    # Fail if critical issues found
    if [ $(jq '.security.critical' report.json) -gt 0 ]; then exit 1; fi
```

### Pre-commit Hook
```bash
#!/bin/sh
FILES=$(git diff --cached --name-only --diff-filter=ACM | grep -E '\.(ts|js)$')
for FILE in $FILES; do
  node code-analyzer.js scan_security --filepath="$FILE"
done
```

## License

MIT
