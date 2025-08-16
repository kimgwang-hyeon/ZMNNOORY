############################
# deps stage: install only once unless package files change
############################
FROM node:24-alpine AS deps
WORKDIR /app

# Build metadata for cache-busting (pass via --build-arg)
ARG COMMIT_SHA=""
ARG BUILD_DATE=""

COPY package*.json ./
RUN npm ci --omit=dev

############################
# runtime stage: minimal image with prod deps + app code
############################
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8080

# OCI labels to help rollouts and debugging
ARG COMMIT_SHA=""
ARG BUILD_DATE=""
LABEL org.opencontainers.image.source="guess-expression-gameserver" \
      org.opencontainers.image.revision="$COMMIT_SHA" \
      org.opencontainers.image.created="$BUILD_DATE"

# Copy deps first for better layer cache reuse
COPY --from=deps /app/node_modules ./node_modules

# Copy application code
COPY src ./src
COPY env.example ./env.example

EXPOSE 8080

# Simple healthcheck (requires Node >=18 for global fetch)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]


