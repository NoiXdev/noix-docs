# syntax=docker/dockerfile:1.7
# ─── Build stage ────────────────────────────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /app

# Install deps first for better layer caching
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# Build the static site
COPY . .
# Pages such as the Docker tag tables are fetched at build time. A new value
# invalidates the cached build layer, so a scheduled rebuild really refreshes
# them; the dependency install above stays cached.
ARG BUILD_DATE=unset
RUN echo "build date: $BUILD_DATE" && npm run build

# ─── Runtime stage ──────────────────────────────────────────────────────
# nginxinc/nginx-unprivileged runs as uid 101 on :8080 with cache/run dirs
# pre-chowned to that user (plain nginx:alpine + USER nginx fails on EACCES).
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
