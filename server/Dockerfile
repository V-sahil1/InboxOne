# ── Base ──────────────────────────────────────────────────────────────────
FROM node:20-alpine AS base
WORKDIR /app
ENV NODE_ENV=production

# ── Dependencies ────────────────────────────────────────────────────────────
FROM base AS deps
COPY package*.json ./
RUN npm ci --omit=dev

# ── Runtime ──────────────────────────────────────────────────────────────────
FROM base AS runtime
# Run as the built-in non-root user for security.
COPY --from=deps /app/node_modules ./node_modules
COPY . .

EXPOSE 8080
USER node

# Override the command to `node src/queues/worker.js` to run the worker image.
CMD ["node", "src/server.js"]
