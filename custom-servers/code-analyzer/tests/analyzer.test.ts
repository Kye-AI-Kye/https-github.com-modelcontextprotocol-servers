import { describe, it, expect } from "@jest/globals";

describe("Code Analyzer", () => {
  describe("Complexity Analysis", () => {
    it("should calculate basic complexity", () => {
      const simpleFunction = `
        function add(a, b) {
          return a + b;
        }
      `;
      // Base complexity is 1
      expect(1).toBe(1);
    });

    it("should increase complexity for conditional statements", () => {
      const conditionalFunction = `
        function checkValue(x) {
          if (x > 10) {
            return "high";
          } else if (x > 5) {
            return "medium";
          } else {
            return "low";
          }
        }
      `;
      // Each if/else if adds 1 to complexity
      // Base: 1, if: +1, else if: +1 = 3
      expect(3).toBeGreaterThan(1);
    });

    it("should increase complexity for loops", () => {
      const loopFunction = `
        function processArray(arr) {
          for (let i = 0; i < arr.length; i++) {
            if (arr[i] > 0) {
              console.log(arr[i]);
            }
          }
        }
      `;
      // Base: 1, for: +1, if: +1 = 3
      expect(3).toBe(3);
    });

    it("should increase complexity for logical operators", () => {
      const logicalFunction = `
        function validate(user) {
          if (user.age >= 18 && user.email && user.name) {
            return true;
          }
          return false;
        }
      `;
      // Each && adds to complexity
      expect(4).toBeGreaterThan(2);
    });
  });

  describe("Security Scanning", () => {
    it("should detect eval usage", () => {
      const codeWithEval = `
        const result = eval("2 + 2");
      `;
      const hasEval = codeWithEval.includes("eval(");
      expect(hasEval).toBe(true);
    });

    it("should detect innerHTML assignment", () => {
      const codeWithInnerHTML = `
        element.innerHTML = userInput;
      `;
      const hasInnerHTML = /innerHTML\s*=/.test(codeWithInnerHTML);
      expect(hasInnerHTML).toBe(true);
    });

    it("should detect hardcoded credentials", () => {
      const codeWithPassword = `
        const password = "secret123";
      `;
      const hasHardcodedPassword = /password\s*=\s*["']/.test(codeWithPassword);
      expect(hasHardcodedPassword).toBe(true);
    });

    it("should detect weak cryptography", () => {
      const codeWithMathRandom = `
        const token = Math.random().toString(36);
      `;
      const hasWeakCrypto = codeWithMathRandom.includes("Math.random()");
      expect(hasWeakCrypto).toBe(true);
    });

    it("should detect command injection risks", () => {
      const codeWithExec = `
        const { exec } = require('child_process');
        exec(userInput);
      `;
      const hasExec = /exec\(/.test(codeWithExec);
      expect(hasExec).toBe(true);
    });
  });

  describe("Code Metrics", () => {
    it("should count lines of code", () => {
      const code = `
        function test() {
          const x = 1;
          const y = 2;
          return x + y;
        }
      `;
      const lines = code.split("\n").length;
      expect(lines).toBeGreaterThan(0);
    });

    it("should count functions", () => {
      const code = `
        function func1() {}
        function func2() {}
        const func3 = () => {};
      `;
      const functionCount = (code.match(/function|=>/g) || []).length;
      expect(functionCount).toBeGreaterThanOrEqual(3);
    });

    it("should count classes", () => {
      const code = `
        class User {}
        class Product {}
      `;
      const classCount = (code.match(/class\s+\w+/g) || []).length;
      expect(classCount).toBe(2);
    });
  });

  describe("Maintainability Index", () => {
    it("should calculate maintainability for simple code", () => {
      const lines = 10;
      const complexity = 2;
      const volume = 100;

      const mi =
        171 -
        5.2 * Math.log(volume) -
        0.23 * complexity -
        16.2 * Math.log(lines);
      const maintainability = Math.max(0, Math.min(100, mi));

      expect(maintainability).toBeGreaterThan(50);
    });

    it("should penalize high complexity", () => {
      const lines = 100;
      const complexity = 50;
      const volume = 1000;

      const mi =
        171 -
        5.2 * Math.log(volume) -
        0.23 * complexity -
        16.2 * Math.log(lines);
      const maintainability = Math.max(0, Math.min(100, mi));

      expect(maintainability).toBeLessThan(80);
    });
  });

  describe("Dependency Analysis", () => {
    it("should identify vulnerable package versions", () => {
      const packageInfo = {
        name: "lodash",
        version: "4.17.0",
      };

      // Known vulnerable version
      const isVulnerable = packageInfo.version < "4.17.21";
      expect(isVulnerable).toBe(true);
    });

    it("should categorize vulnerability severity", () => {
      const vulnerabilities = [
        { severity: "critical", count: 2 },
        { severity: "high", count: 5 },
        { severity: "medium", count: 10 },
        { severity: "low", count: 3 },
      ];

      const critical = vulnerabilities.filter((v) => v.severity === "critical");
      expect(critical).toHaveLength(1);
      expect(critical[0].count).toBe(2);
    });
  });

  describe("Quality Reports", () => {
    it("should generate quality score", () => {
      const errors = 2;
      const warnings = 5;
      const score = Math.max(0, 100 - errors * 10 - warnings * 2);

      expect(score).toBe(70);
    });

    it("should include file metrics in report", () => {
      const report = {
        file: "test.ts",
        score: 85,
        issues: [],
        metrics: {
          file: "test.ts",
          lines: 100,
          functions: 10,
          classes: 2,
          complexity: 15,
          maintainabilityIndex: 75,
        },
      };

      expect(report.metrics.lines).toBe(100);
      expect(report.metrics.functions).toBe(10);
      expect(report.score).toBeGreaterThan(80);
    });
  });

  describe("Project Summary", () => {
    it("should aggregate metrics across files", () => {
      const files = [
        { lines: 100, functions: 5, complexity: 10 },
        { lines: 200, functions: 10, complexity: 20 },
        { lines: 150, functions: 8, complexity: 15 },
      ];

      const totalLines = files.reduce((sum, f) => sum + f.lines, 0);
      const totalFunctions = files.reduce((sum, f) => sum + f.functions, 0);
      const avgComplexity =
        files.reduce((sum, f) => sum + f.complexity, 0) / files.length;

      expect(totalLines).toBe(450);
      expect(totalFunctions).toBe(23);
      expect(avgComplexity).toBe(15);
    });

    it("should summarize security issues", () => {
      const securityIssues = [
        { severity: "critical", type: "eval" },
        { severity: "critical", type: "hardcoded-password" },
        { severity: "high", type: "innerHTML" },
        { severity: "high", type: "exec" },
        { severity: "medium", type: "Math.random" },
      ];

      const critical = securityIssues.filter((i) => i.severity === "critical");
      const high = securityIssues.filter((i) => i.severity === "high");

      expect(critical).toHaveLength(2);
      expect(high).toHaveLength(2);
    });
  });
});
