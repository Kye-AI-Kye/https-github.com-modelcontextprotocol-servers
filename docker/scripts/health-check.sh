#!/bin/sh
# Health check script for MCP servers

set -e

# Configuration
HOST="${HEALTH_CHECK_HOST:-localhost}"
PORT="${HEALTH_CHECK_PORT:-3000}"
PATH_CHECK="${HEALTH_CHECK_PATH:-/health}"
TIMEOUT="${HEALTH_CHECK_TIMEOUT:-5}"

# Perform health check
if command -v curl > /dev/null 2>&1; then
    # Use curl if available
    curl -f -s -m "$TIMEOUT" "http://${HOST}:${PORT}${PATH_CHECK}" > /dev/null
    exit $?
elif command -v wget > /dev/null 2>&1; then
    # Fallback to wget
    wget --timeout="$TIMEOUT" -q -O /dev/null "http://${HOST}:${PORT}${PATH_CHECK}"
    exit $?
else
    # Use Node.js built-in http module as last resort
    node -e "
        const http = require('http');
        const options = {
            hostname: '$HOST',
            port: $PORT,
            path: '$PATH_CHECK',
            timeout: ${TIMEOUT}000
        };
        const req = http.get(options, (res) => {
            process.exit(res.statusCode === 200 ? 0 : 1);
        });
        req.on('error', () => process.exit(1));
        req.on('timeout', () => {
            req.destroy();
            process.exit(1);
        });
    "
    exit $?
fi
