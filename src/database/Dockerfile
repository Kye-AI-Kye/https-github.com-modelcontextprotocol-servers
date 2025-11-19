# Dockerfile for MCP Database Server
# Multi-stage build for production optimization

FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
RUN apk add --no-cache python3 make g++ git postgresql-client

# Install pnpm
RUN npm install -g pnpm@8

# Copy workspace root files
COPY package*.json pnpm-*.yaml* ./
COPY tsconfig*.json ./

# Copy database server source
COPY src/database ./src/database

# Install dependencies
RUN pnpm install --frozen-lockfile --prod=false

# Build
RUN pnpm run build --filter database

# Production stage
FROM node:20-alpine

# Install runtime dependencies
RUN apk add --no-cache \
    tini \
    ca-certificates \
    tzdata \
    postgresql-client && \
    rm -rf /var/cache/apk/*

# Create non-root user
RUN addgroup -g 1001 -S mcp && \
    adduser -u 1001 -S mcp -G mcp

WORKDIR /app

# Copy built files
COPY --from=builder --chown=mcp:mcp /app/dist/database ./dist
COPY --from=builder --chown=mcp:mcp /app/node_modules ./node_modules
COPY --from=builder --chown=mcp:mcp /app/package.json ./

# Copy health check script
COPY --chown=mcp:mcp docker/scripts/health-check.sh /usr/local/bin/health-check
RUN chmod +x /usr/local/bin/health-check

ENV NODE_ENV=production \
    SERVER_NAME=database \
    PORT=3000 \
    DB_HOST=postgres \
    DB_PORT=5432 \
    DB_NAME=mcp

USER mcp

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD /usr/local/bin/health-check || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/index.js"]
