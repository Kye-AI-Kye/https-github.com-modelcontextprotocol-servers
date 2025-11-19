import { JSONSchema7 } from 'jsonschema';
import Ajv from 'ajv';

const ajv = new Ajv({ allErrors: true, verbose: true });

/**
 * Custom assertion library for MCP testing
 */
export class MCPAssertions {
  /**
   * Assert that a value is truthy
   */
  static assertTrue(value: any, message?: string): void {
    if (!value) {
      throw new AssertionError(message || `Expected ${value} to be truthy`);
    }
  }

  /**
   * Assert that a value is falsy
   */
  static assertFalse(value: any, message?: string): void {
    if (value) {
      throw new AssertionError(message || `Expected ${value} to be falsy`);
    }
  }

  /**
   * Assert equality
   */
  static assertEqual<T>(actual: T, expected: T, message?: string): void {
    if (actual !== expected) {
      throw new AssertionError(
        message || `Expected ${JSON.stringify(actual)} to equal ${JSON.stringify(expected)}`
      );
    }
  }

  /**
   * Assert deep equality for objects
   */
  static assertDeepEqual(actual: any, expected: any, message?: string): void {
    const actualStr = JSON.stringify(actual, null, 2);
    const expectedStr = JSON.stringify(expected, null, 2);

    if (actualStr !== expectedStr) {
      throw new AssertionError(
        message || `Expected objects to be deeply equal:\nActual: ${actualStr}\nExpected: ${expectedStr}`
      );
    }
  }

  /**
   * Assert that a value is defined
   */
  static assertDefined(value: any, message?: string): void {
    if (value === undefined) {
      throw new AssertionError(message || 'Expected value to be defined');
    }
  }

  /**
   * Assert that a value is undefined
   */
  static assertUndefined(value: any, message?: string): void {
    if (value !== undefined) {
      throw new AssertionError(message || `Expected value to be undefined, got ${value}`);
    }
  }

  /**
   * Assert that a value is null
   */
  static assertNull(value: any, message?: string): void {
    if (value !== null) {
      throw new AssertionError(message || `Expected value to be null, got ${value}`);
    }
  }

  /**
   * Assert that a value is not null
   */
  static assertNotNull(value: any, message?: string): void {
    if (value === null) {
      throw new AssertionError(message || 'Expected value to not be null');
    }
  }

  /**
   * Assert that an array contains a value
   */
  static assertContains<T>(array: T[], value: T, message?: string): void {
    if (!array.includes(value)) {
      throw new AssertionError(
        message || `Expected array to contain ${JSON.stringify(value)}`
      );
    }
  }

  /**
   * Assert that an array does not contain a value
   */
  static assertNotContains<T>(array: T[], value: T, message?: string): void {
    if (array.includes(value)) {
      throw new AssertionError(
        message || `Expected array to not contain ${JSON.stringify(value)}`
      );
    }
  }

  /**
   * Assert that a string matches a regex pattern
   */
  static assertMatches(value: string, pattern: RegExp, message?: string): void {
    if (!pattern.test(value)) {
      throw new AssertionError(
        message || `Expected "${value}" to match pattern ${pattern}`
      );
    }
  }

  /**
   * Assert that a function throws an error
   */
  static async assertThrows(
    fn: () => any | Promise<any>,
    expectedError?: string | RegExp | Error,
    message?: string
  ): Promise<void> {
    let thrown = false;
    let error: any;

    try {
      await fn();
    } catch (e) {
      thrown = true;
      error = e;
    }

    if (!thrown) {
      throw new AssertionError(message || 'Expected function to throw an error');
    }

    if (expectedError) {
      if (typeof expectedError === 'string') {
        if (error.message !== expectedError) {
          throw new AssertionError(
            `Expected error message "${error.message}" to equal "${expectedError}"`
          );
        }
      } else if (expectedError instanceof RegExp) {
        if (!expectedError.test(error.message)) {
          throw new AssertionError(
            `Expected error message "${error.message}" to match ${expectedError}`
          );
        }
      } else if (expectedError instanceof Error) {
        if (error.constructor !== expectedError.constructor) {
          throw new AssertionError(
            `Expected error type ${error.constructor.name} to equal ${expectedError.constructor.name}`
          );
        }
      }
    }
  }

  /**
   * Assert that a value matches a JSON schema
   */
  static assertSchema(value: any, schema: JSONSchema7, message?: string): void {
    const validate = ajv.compile(schema);
    const valid = validate(value);

    if (!valid) {
      const errors = validate.errors?.map(e => `${e.instancePath} ${e.message}`).join(', ');
      throw new AssertionError(
        message || `Value does not match schema: ${errors}`
      );
    }
  }

  /**
   * Assert that a value is an instance of a class
   */
  static assertInstanceOf<T>(
    value: any,
    constructor: new (...args: any[]) => T,
    message?: string
  ): void {
    if (!(value instanceof constructor)) {
      throw new AssertionError(
        message || `Expected value to be instance of ${constructor.name}`
      );
    }
  }

  /**
   * Assert that an object has a property
   */
  static assertHasProperty(obj: any, property: string, message?: string): void {
    if (!Object.prototype.hasOwnProperty.call(obj, property)) {
      throw new AssertionError(
        message || `Expected object to have property "${property}"`
      );
    }
  }

  /**
   * Assert that an array has a specific length
   */
  static assertLength(array: any[], length: number, message?: string): void {
    if (array.length !== length) {
      throw new AssertionError(
        message || `Expected array length to be ${length}, got ${array.length}`
      );
    }
  }

  /**
   * Assert that a number is greater than another
   */
  static assertGreaterThan(actual: number, expected: number, message?: string): void {
    if (actual <= expected) {
      throw new AssertionError(
        message || `Expected ${actual} to be greater than ${expected}`
      );
    }
  }

  /**
   * Assert that a number is less than another
   */
  static assertLessThan(actual: number, expected: number, message?: string): void {
    if (actual >= expected) {
      throw new AssertionError(
        message || `Expected ${actual} to be less than ${expected}`
      );
    }
  }

  /**
   * Assert MCP response structure
   */
  static assertMCPResponse(response: any, message?: string): void {
    this.assertDefined(response, message || 'MCP response is undefined');
    this.assertHasProperty(response, 'jsonrpc', message);
    this.assertEqual(response.jsonrpc, '2.0', message || 'Invalid JSON-RPC version');

    if (!response.result && !response.error) {
      throw new AssertionError(
        message || 'MCP response must have either result or error'
      );
    }
  }

  /**
   * Assert MCP error response
   */
  static assertMCPError(response: any, expectedCode?: number, message?: string): void {
    this.assertMCPResponse(response);
    this.assertHasProperty(response, 'error', message || 'Expected MCP error response');
    this.assertHasProperty(response.error, 'code', message);
    this.assertHasProperty(response.error, 'message', message);

    if (expectedCode !== undefined) {
      this.assertEqual(
        response.error.code,
        expectedCode,
        message || `Expected error code ${expectedCode}`
      );
    }
  }

  /**
   * Assert MCP success response
   */
  static assertMCPSuccess(response: any, message?: string): void {
    this.assertMCPResponse(response);
    this.assertHasProperty(response, 'result', message || 'Expected MCP success response');
    this.assertUndefined(response.error, message || 'Expected no error in response');
  }
}

/**
 * Custom assertion error
 */
export class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssertionError';
    Error.captureStackTrace(this, AssertionError);
  }
}

// Export assertion functions for easier use
export const {
  assertTrue,
  assertFalse,
  assertEqual,
  assertDeepEqual,
  assertDefined,
  assertUndefined,
  assertNull,
  assertNotNull,
  assertContains,
  assertNotContains,
  assertMatches,
  assertThrows,
  assertSchema,
  assertInstanceOf,
  assertHasProperty,
  assertLength,
  assertGreaterThan,
  assertLessThan,
  assertMCPResponse,
  assertMCPError,
  assertMCPSuccess,
} = MCPAssertions;
