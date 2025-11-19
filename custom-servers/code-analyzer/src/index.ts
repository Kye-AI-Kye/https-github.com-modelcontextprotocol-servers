#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { ESLint } from "eslint";
import * as ts from "typescript";
import { readFileSync, readdirSync, statSync } from "fs";
import { join, extname } from "path";
import { glob } from "glob";
import * as semver from "semver";

// Type definitions
interface CodeMetrics {
  file: string;
  lines: number;
  functions: number;
  classes: number;
  complexity: number;
  maintainabilityIndex: number;
}

interface SecurityIssue {
  file: string;
  line: number;
  column: number;
  severity: "critical" | "high" | "medium" | "low";
  type: string;
  message: string;
  recommendation: string;
}

interface QualityReport {
  file: string;
  score: number;
  issues: Array<{
    severity: "error" | "warning" | "info";
    message: string;
    line: number;
    column: number;
    rule: string;
  }>;
  metrics: CodeMetrics;
}

interface DependencyVulnerability {
  package: string;
  version: string;
  severity: "critical" | "high" | "medium" | "low";
  vulnerability: string;
  recommendation: string;
}

// Code Analysis Functions
class CodeAnalyzer {
  // Calculate cyclomatic complexity
  static calculateComplexity(sourceCode: string, filename: string): number {
    let complexity = 1;
    const sourceFile = ts.createSourceFile(
      filename,
      sourceCode,
      ts.ScriptTarget.Latest,
      true
    );

    const visit = (node: ts.Node) => {
      switch (node.kind) {
        case ts.SyntaxKind.IfStatement:
        case ts.SyntaxKind.WhileStatement:
        case ts.SyntaxKind.DoStatement:
        case ts.SyntaxKind.ForStatement:
        case ts.SyntaxKind.ForInStatement:
        case ts.SyntaxKind.ForOfStatement:
        case ts.SyntaxKind.CaseClause:
        case ts.SyntaxKind.CatchClause:
        case ts.SyntaxKind.ConditionalExpression:
        case ts.SyntaxKind.BinaryExpression:
          const binaryExpr = node as ts.BinaryExpression;
          if (
            binaryExpr.operatorToken &&
            (binaryExpr.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
              binaryExpr.operatorToken.kind === ts.SyntaxKind.BarBarToken)
          ) {
            complexity++;
          } else if (node.kind !== ts.SyntaxKind.BinaryExpression) {
            complexity++;
          }
          break;
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return complexity;
  }

  // Count functions and classes
  static countStructures(sourceCode: string, filename: string): {
    functions: number;
    classes: number;
  } {
    const sourceFile = ts.createSourceFile(
      filename,
      sourceCode,
      ts.ScriptTarget.Latest,
      true
    );

    let functions = 0;
    let classes = 0;

    const visit = (node: ts.Node) => {
      if (
        ts.isFunctionDeclaration(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isArrowFunction(node) ||
        ts.isFunctionExpression(node)
      ) {
        functions++;
      }
      if (ts.isClassDeclaration(node)) {
        classes++;
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return { functions, classes };
  }

  // Calculate maintainability index (simplified version)
  static calculateMaintainability(
    lines: number,
    complexity: number,
    volume: number
  ): number {
    // Simplified Maintainability Index formula
    const mi =
      171 -
      5.2 * Math.log(volume) -
      0.23 * complexity -
      16.2 * Math.log(lines);
    return Math.max(0, Math.min(100, mi));
  }

  // Calculate Halstead volume (simplified)
  static calculateVolume(sourceCode: string): number {
    const operators = sourceCode.match(/[+\-*/%=<>!&|^~?:]/g) || [];
    const operands = sourceCode.match(/\b\w+\b/g) || [];
    const n1 = new Set(operators).size;
    const n2 = new Set(operands).size;
    const N1 = operators.length;
    const N2 = operands.length;
    const vocabulary = n1 + n2;
    const length = N1 + N2;
    return length * Math.log2(vocabulary || 1);
  }

  // Analyze file metrics
  static analyzeFile(filepath: string): CodeMetrics {
    const sourceCode = readFileSync(filepath, "utf-8");
    const lines = sourceCode.split("\n").length;
    const { functions, classes } = this.countStructures(sourceCode, filepath);
    const complexity = this.calculateComplexity(sourceCode, filepath);
    const volume = this.calculateVolume(sourceCode);
    const maintainabilityIndex = this.calculateMaintainability(
      lines,
      complexity,
      volume
    );

    return {
      file: filepath,
      lines,
      functions,
      classes,
      complexity,
      maintainabilityIndex,
    };
  }

  // Security scanning (pattern-based)
  static scanSecurity(filepath: string): SecurityIssue[] {
    const sourceCode = readFileSync(filepath, "utf-8");
    const lines = sourceCode.split("\n");
    const issues: SecurityIssue[] = [];

    const securityPatterns = [
      {
        pattern: /eval\(/g,
        type: "Code Injection",
        severity: "critical" as const,
        message: "Use of eval() detected",
        recommendation: "Avoid using eval(). Use safer alternatives like JSON.parse() or Function constructor with strict validation.",
      },
      {
        pattern: /innerHTML\s*=/g,
        type: "XSS Vulnerability",
        severity: "high" as const,
        message: "Direct innerHTML assignment detected",
        recommendation: "Use textContent or createElement() to prevent XSS attacks.",
      },
      {
        pattern: /document\.write\(/g,
        type: "XSS Vulnerability",
        severity: "high" as const,
        message: "Use of document.write() detected",
        recommendation: "Use modern DOM manipulation methods instead.",
      },
      {
        pattern: /password\s*=\s*['"]/gi,
        type: "Hardcoded Credentials",
        severity: "critical" as const,
        message: "Hardcoded password detected",
        recommendation: "Use environment variables or secure credential management.",
      },
      {
        pattern: /api[_-]?key\s*=\s*['"]/gi,
        type: "Hardcoded Credentials",
        severity: "high" as const,
        message: "Hardcoded API key detected",
        recommendation: "Use environment variables or secure credential management.",
      },
      {
        pattern: /Math\.random\(\)/g,
        type: "Weak Cryptography",
        severity: "medium" as const,
        message: "Use of Math.random() for potentially sensitive operations",
        recommendation: "Use crypto.randomBytes() for cryptographic operations.",
      },
      {
        pattern: /exec\(/g,
        type: "Command Injection",
        severity: "critical" as const,
        message: "Use of exec() detected",
        recommendation: "Validate and sanitize all inputs. Consider using safer alternatives.",
      },
      {
        pattern: /dangerouslySetInnerHTML/g,
        type: "XSS Vulnerability",
        severity: "high" as const,
        message: "Use of dangerouslySetInnerHTML detected",
        recommendation: "Sanitize HTML content or use safer alternatives.",
      },
    ];

    lines.forEach((line, lineIndex) => {
      securityPatterns.forEach((pattern) => {
        const matches = line.matchAll(pattern.pattern);
        for (const match of matches) {
          issues.push({
            file: filepath,
            line: lineIndex + 1,
            column: match.index || 0,
            severity: pattern.severity,
            type: pattern.type,
            message: pattern.message,
            recommendation: pattern.recommendation,
          });
        }
      });
    });

    return issues;
  }

  // Analyze dependencies for known vulnerabilities
  static async analyzeDependencies(
    projectPath: string
  ): Promise<DependencyVulnerability[]> {
    const vulnerabilities: DependencyVulnerability[] = [];

    try {
      const packageJsonPath = join(projectPath, "package.json");
      const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf-8"));
      const dependencies = {
        ...packageJson.dependencies,
        ...packageJson.devDependencies,
      };

      // Known vulnerable versions (this is a simplified example)
      const knownVulnerabilities: Record<string, Array<{
        versionRange: string;
        severity: "critical" | "high" | "medium" | "low";
        vulnerability: string;
        recommendation: string;
      }>> = {
        lodash: [
          {
            versionRange: "<4.17.21",
            severity: "high",
            vulnerability: "Prototype Pollution",
            recommendation: "Update to lodash@4.17.21 or later",
          },
        ],
        "node-fetch": [
          {
            versionRange: "<2.6.7",
            severity: "high",
            vulnerability: "Information Exposure",
            recommendation: "Update to node-fetch@2.6.7 or later",
          },
        ],
        axios: [
          {
            versionRange: "<0.21.2",
            severity: "medium",
            vulnerability: "SSRF via URL parsing",
            recommendation: "Update to axios@0.21.2 or later",
          },
        ],
      };

      for (const [pkg, version] of Object.entries(dependencies)) {
        const cleanVersion = (version as string).replace(/^[^0-9]*/, "");
        const vulns = knownVulnerabilities[pkg];

        if (vulns) {
          vulns.forEach((vuln) => {
            if (semver.satisfies(cleanVersion, vuln.versionRange)) {
              vulnerabilities.push({
                package: pkg,
                version: version as string,
                severity: vuln.severity,
                vulnerability: vuln.vulnerability,
                recommendation: vuln.recommendation,
              });
            }
          });
        }
      }
    } catch (error) {
      // Package.json not found or invalid
    }

    return vulnerabilities;
  }

  // Run ESLint analysis
  static async runESLint(filepath: string): Promise<QualityReport> {
    const eslint = new ESLint({
      useEslintrc: false,
      overrideConfig: {
        env: {
          es2022: true,
          node: true,
        },
        extends: ["eslint:recommended"],
        parserOptions: {
          ecmaVersion: 2022,
          sourceType: "module",
        },
        rules: {
          "no-unused-vars": "warn",
          "no-undef": "error",
          "no-console": "warn",
          complexity: ["warn", 10],
          "max-depth": ["warn", 4],
          "max-lines-per-function": ["warn", 50],
        },
      },
    });

    const results = await eslint.lintFiles([filepath]);
    const result = results[0];

    const issues = result.messages.map((msg) => ({
      severity: msg.severity === 2 ? ("error" as const) : ("warning" as const),
      message: msg.message,
      line: msg.line,
      column: msg.column,
      rule: msg.ruleId || "unknown",
    }));

    const metrics = this.analyzeFile(filepath);
    const score = Math.max(
      0,
      100 - result.errorCount * 10 - result.warningCount * 2
    );

    return {
      file: filepath,
      score,
      issues,
      metrics,
    };
  }
}

// MCP Server setup
const server = new Server(
  {
    name: "code-analyzer",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const tools: Tool[] = [
  {
    name: "analyze_file",
    description: "Analyze a single file for complexity metrics and code quality",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Path to the file to analyze",
        },
      },
      required: ["filepath"],
    },
  },
  {
    name: "analyze_directory",
    description: "Analyze all files in a directory for code metrics",
    inputSchema: {
      type: "object",
      properties: {
        directory: {
          type: "string",
          description: "Path to the directory to analyze",
        },
        pattern: {
          type: "string",
          description: "Glob pattern for files to include (default: **/*.{ts,js})",
        },
      },
      required: ["directory"],
    },
  },
  {
    name: "scan_security",
    description: "Scan a file for security vulnerabilities and issues",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Path to the file to scan",
        },
      },
      required: ["filepath"],
    },
  },
  {
    name: "scan_directory_security",
    description: "Scan all files in a directory for security vulnerabilities",
    inputSchema: {
      type: "object",
      properties: {
        directory: {
          type: "string",
          description: "Path to the directory to scan",
        },
        pattern: {
          type: "string",
          description: "Glob pattern for files to include (default: **/*.{ts,js})",
        },
      },
      required: ["directory"],
    },
  },
  {
    name: "quality_report",
    description: "Generate a comprehensive quality report for a file",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Path to the file to analyze",
        },
      },
      required: ["filepath"],
    },
  },
  {
    name: "check_dependencies",
    description: "Check project dependencies for known vulnerabilities",
    inputSchema: {
      type: "object",
      properties: {
        projectPath: {
          type: "string",
          description: "Path to the project directory (containing package.json)",
        },
      },
      required: ["projectPath"],
    },
  },
  {
    name: "calculate_complexity",
    description: "Calculate cyclomatic complexity for a file",
    inputSchema: {
      type: "object",
      properties: {
        filepath: {
          type: "string",
          description: "Path to the file to analyze",
        },
      },
      required: ["filepath"],
    },
  },
  {
    name: "project_summary",
    description: "Generate a comprehensive summary of code quality for an entire project",
    inputSchema: {
      type: "object",
      properties: {
        projectPath: {
          type: "string",
          description: "Path to the project directory",
        },
        pattern: {
          type: "string",
          description: "Glob pattern for files to include (default: **/*.{ts,js})",
        },
      },
      required: ["projectPath"],
    },
  },
];

// Request handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "analyze_file": {
        const metrics = CodeAnalyzer.analyzeFile(args.filepath as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, metrics }, null, 2),
            },
          ],
        };
      }

      case "analyze_directory": {
        const pattern = (args.pattern as string) || "**/*.{ts,js,tsx,jsx}";
        const files = await glob(pattern, {
          cwd: args.directory as string,
          absolute: true,
        });

        const results = files.map((file) => {
          try {
            return CodeAnalyzer.analyzeFile(file);
          } catch (error) {
            return null;
          }
        }).filter(Boolean) as CodeMetrics[];

        const summary = {
          totalFiles: results.length,
          totalLines: results.reduce((sum, r) => sum + r.lines, 0),
          totalFunctions: results.reduce((sum, r) => sum + r.functions, 0),
          totalClasses: results.reduce((sum, r) => sum + r.classes, 0),
          averageComplexity:
            results.reduce((sum, r) => sum + r.complexity, 0) / results.length,
          averageMaintainability:
            results.reduce((sum, r) => sum + r.maintainabilityIndex, 0) /
            results.length,
        };

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, summary, files: results },
                null,
                2
              ),
            },
          ],
        };
      }

      case "scan_security": {
        const issues = CodeAnalyzer.scanSecurity(args.filepath as string);
        const criticalCount = issues.filter((i) => i.severity === "critical").length;
        const highCount = issues.filter((i) => i.severity === "high").length;

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  issues,
                  summary: {
                    total: issues.length,
                    critical: criticalCount,
                    high: highCount,
                    medium: issues.filter((i) => i.severity === "medium").length,
                    low: issues.filter((i) => i.severity === "low").length,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "scan_directory_security": {
        const pattern = (args.pattern as string) || "**/*.{ts,js,tsx,jsx}";
        const files = await glob(pattern, {
          cwd: args.directory as string,
          absolute: true,
        });

        const allIssues: SecurityIssue[] = [];
        files.forEach((file) => {
          try {
            const issues = CodeAnalyzer.scanSecurity(file);
            allIssues.push(...issues);
          } catch (error) {
            // Skip files that can't be read
          }
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  issues: allIssues,
                  summary: {
                    filesScanned: files.length,
                    total: allIssues.length,
                    critical: allIssues.filter((i) => i.severity === "critical").length,
                    high: allIssues.filter((i) => i.severity === "high").length,
                    medium: allIssues.filter((i) => i.severity === "medium").length,
                    low: allIssues.filter((i) => i.severity === "low").length,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "quality_report": {
        const report = await CodeAnalyzer.runESLint(args.filepath as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, report }, null, 2),
            },
          ],
        };
      }

      case "check_dependencies": {
        const vulnerabilities = await CodeAnalyzer.analyzeDependencies(
          args.projectPath as string
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  vulnerabilities,
                  summary: {
                    total: vulnerabilities.length,
                    critical: vulnerabilities.filter((v) => v.severity === "critical").length,
                    high: vulnerabilities.filter((v) => v.severity === "high").length,
                    medium: vulnerabilities.filter((v) => v.severity === "medium").length,
                    low: vulnerabilities.filter((v) => v.severity === "low").length,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "calculate_complexity": {
        const sourceCode = readFileSync(args.filepath as string, "utf-8");
        const complexity = CodeAnalyzer.calculateComplexity(
          sourceCode,
          args.filepath as string
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  file: args.filepath,
                  complexity,
                  rating:
                    complexity <= 10
                      ? "low"
                      : complexity <= 20
                      ? "moderate"
                      : complexity <= 50
                      ? "high"
                      : "very high",
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "project_summary": {
        const pattern = (args.pattern as string) || "**/*.{ts,js,tsx,jsx}";
        const files = await glob(pattern, {
          cwd: args.projectPath as string,
          absolute: true,
        });

        const metrics = files.map((file) => {
          try {
            return CodeAnalyzer.analyzeFile(file);
          } catch (error) {
            return null;
          }
        }).filter(Boolean) as CodeMetrics[];

        const securityIssues: SecurityIssue[] = [];
        files.forEach((file) => {
          try {
            const issues = CodeAnalyzer.scanSecurity(file);
            securityIssues.push(...issues);
          } catch (error) {
            // Skip
          }
        });

        const vulnerabilities = await CodeAnalyzer.analyzeDependencies(
          args.projectPath as string
        );

        const summary = {
          codeMetrics: {
            totalFiles: metrics.length,
            totalLines: metrics.reduce((sum, m) => sum + m.lines, 0),
            totalFunctions: metrics.reduce((sum, m) => sum + m.functions, 0),
            totalClasses: metrics.reduce((sum, m) => sum + m.classes, 0),
            averageComplexity:
              metrics.reduce((sum, m) => sum + m.complexity, 0) / metrics.length,
            averageMaintainability:
              metrics.reduce((sum, m) => sum + m.maintainabilityIndex, 0) /
              metrics.length,
          },
          security: {
            totalIssues: securityIssues.length,
            critical: securityIssues.filter((i) => i.severity === "critical").length,
            high: securityIssues.filter((i) => i.severity === "high").length,
            medium: securityIssues.filter((i) => i.severity === "medium").length,
            low: securityIssues.filter((i) => i.severity === "low").length,
          },
          dependencies: {
            totalVulnerabilities: vulnerabilities.length,
            critical: vulnerabilities.filter((v) => v.severity === "critical").length,
            high: vulnerabilities.filter((v) => v.severity === "high").length,
            medium: vulnerabilities.filter((v) => v.severity === "medium").length,
            low: vulnerabilities.filter((v) => v.severity === "low").length,
          },
        };

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, summary }, null, 2),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Unknown tool: ${name}` }),
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
          }),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Code Analyzer MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
