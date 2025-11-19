# Dockerfile for MCP Filesystem Server
# Multi-stage build for production optimization

FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
RUN apk add --no-cache python3 make g++ git

# Install pnpm
RUN npm install -g pnpm@8

# Copy workspace root files
COPY package*.json pnpm-*.yaml* ./
COPY tsconfig*.json ./

# Copy filesystem server source
COPY src/filesystem ./src/filesystem

# Install dependencies
RUN pnpm install --frozen-lockfile --prod=false

# Build
RUN pnpm run build --filter filesystem

# Production stage
FROM node:20-alpine

# Install runtime dependencies
RUN apk add --no-cache tini ca-certificates tzdata && \
    rm -rf /var/cache/apk/*

# Create non-root user
RUN addgroup -g 1001 -S mcp && \
    adduser -u 1001 -S mcp -G mcp

WORKDIR /app

# Copy built files
COPY --from=builder --chown=mcp:mcp /app/dist/filesystem ./dist
COPY --from=builder --chown=mcp:mcp /app/node_modules ./node_modules
COPY --from=builder --chown=mcp:mcp /app/package.json ./

# Copy health check script
COPY --chown=mcp:mcp docker/scripts/health-check.sh /usr/local/bin/health-check
RUN chmod +x /usr/local/bin/health-check

ENV NODE_ENV=production \
    SERVER_NAME=filesystem \
    PORT=3000

USER mcp

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD /usr/local/bin/health-check || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/index.js"]
