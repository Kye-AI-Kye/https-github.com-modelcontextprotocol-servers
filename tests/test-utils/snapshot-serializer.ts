/**
 * Custom snapshot serializer for Jest
 */

export default {
  test(val: any): boolean {
    return val && typeof val === 'object' && val.jsonrpc === '2.0';
  },

  serialize(val: any, config: any, indentation: string, depth: number, refs: any, printer: any): string {
    const copy = { ...val };

    // Remove dynamic fields from snapshots
    if (copy.id) {
      copy.id = '<dynamic>';
    }

    if (copy.timestamp) {
      copy.timestamp = '<dynamic>';
    }

    return printer(copy, config, indentation, depth, refs);
  },
};
