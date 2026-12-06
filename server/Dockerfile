# syntax=docker/dockerfile:1

# Build context is the repository root (see docker-compose.yml), so the same
# .dockerignore covers the whole monorepo. Only server/ is copied in.

# ---- deps: install production dependencies once ----
FROM node:22-alpine AS deps
WORKDIR /app

# Copy manifests first so this layer is cached until dependencies change.
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- runtime: minimal image with only what the app needs ----
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=5000

WORKDIR /app

# tini reaps orphaned child processes and forwards SIGTERM/SIGINT to Node,
# which is what the graceful shutdown in src/server.js listens for.
RUN apk add --no-cache tini

COPY --from=deps /app/node_modules ./node_modules
COPY server/package.json ./package.json
COPY server/src ./src
COPY server/database ./database

# Multer writes uploads here before they are pushed to Cloudinary.
RUN mkdir -p uploads && chown -R node:node /app
USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/health').then((res) => process.exit(res.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/server.js"]
