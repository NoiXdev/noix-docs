# NoiX Unified Documentation Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single, centralized Astro Starlight documentation site in the `noix-docs` repo covering Inventorix and Marketix, containerized with Docker + nginx and published to docs.noix.dev via the same GitHub Actions → Harbor → watchtower pattern as `noix.dev`.

**Architecture:** One static Astro Starlight site. Product-first navigation: a landing hub plus one top-level sidebar group per product, each auto-generating an Admin / User / Reference sub-tree from its content directory. The repo skeleton, Dockerfile, nginx config, both GitHub workflows, and the deploy stack are lifted from `noix.dev` and adapted. Inventorix content is seeded from its existing local Starlight site and verified; Marketix content is authored from the running app.

**Tech Stack:** Astro 6, `@astrojs/starlight` ^0.40, `starlight-links-validator`, `sharp`, npm, Node 22. Runtime: `nginxinc/nginx-unprivileged:1.27-alpine`. Registry: Harbor (`harbor.cloud.noidee.dev/noixdev`).

## Global Constraints

- **Package manager:** npm (not pnpm). Node 22. Matches `noix.dev`.
- **Astro version:** `astro@^6` with `@astrojs/starlight@^0.40`.
- **Language:** English only. i18n-ready: `defaultLocale: 'root'`, `root: { label: 'English', lang: 'en' }`. No `/en/` prefix. Never add other-language content in this plan.
- **Sidebar API:** Starlight 0.39+ requires the `{ label, items: [{ autogenerate: {...} }] }` wrapper. Never use the removed shorthand `{ label, autogenerate }`.
- **Image name:** `noix-docs-web`. Site URL: `https://docs.noix.dev`.
- **Container port:** 8080 (non-root nginx). Loopback bind in compose: `127.0.0.1:8080:8080`.
- **Docker build platform:** `linux/amd64` only (Rolldown native bindings hang under QEMU arm64).
- **Content accuracy:** every documentation page is verified against the running app (DDEV) — real `.env` keys, `artisan` commands, and actual screens — before its task is complete.
- **Link integrity:** `starlight-links-validator` runs in the build; broken internal links fail `npm run build`.
- **Verification model:** there is no unit-test runner. Per-task verification = `npx astro check` (where applicable) + `npm run build` (includes link validation) + Docker build/serve + manual accuracy check. Use these everywhere this plan says "verify".
- **Brand tokens (NoiX CI):** accent cyan `#009CB2` (light) / `#00E5FF` (dark); light bg `#F6F4EF`, dark bg `#0E1117`; fonts Inter (sans) / JetBrains Mono (mono). Source: `~/PhpstormProjects/noix.dev/src/styles/global.css`.
- **Reference sources (read-only, on the same machine):**
  - noix.dev skeleton & infra: `~/PhpstormProjects/noix.dev/`
  - Existing Inventorix docs content (26 files, seed material): `~/PhpstormProjects/inventorix/docs/website/src/content/docs/`
  - Inventorix app: `~/PhpstormProjects/inventorix/` (README.md, .env.example, app/, config/)
  - Marketix app: `~/PhpstormProjects/marketix/` (CLAUDE.md, .env.example, composer.json, app/, routes/, docs/superpowers/specs/)

---

## Phase 1 — Foundation (deployable shell)

### Task 1: Initialize the Astro Starlight project skeleton

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `.dockerignore`
- Create: `.nvmrc`
- Create: `src/content.config.ts`
- Create: `public/favicon.svg` (copy from `~/PhpstormProjects/inventorix/docs/website/public/favicon.svg`)

**Interfaces:**
- Produces: a buildable empty Starlight project. `src/content.config.ts` exports the `docs` collection consumed by all content tasks. `package.json` scripts `dev`/`build`/`check` consumed by every later task and the Docker/CI tasks.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "noix-docs",
  "type": "module",
  "version": "0.1.0",
  "private": true,
  "description": "NoiX — centralized product documentation (Inventorix, Marketix)",
  "scripts": {
    "dev": "astro dev",
    "start": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "astro": "astro"
  },
  "dependencies": {
    "@astrojs/check": "^0.9.9",
    "@astrojs/starlight": "^0.40.0",
    "astro": "^6.4.5",
    "sharp": "^0.34.5",
    "starlight-links-validator": "^0.24.1",
    "typescript": "^5.6.0"
  },
  "engines": {
    "node": ">=22"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`** (mirrors noix.dev, Starlight needs strict)

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

- [ ] **Step 3: Create `.gitignore`**

```
# build output
dist/
.astro/

# deps
node_modules/

# logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# env
.env
.env.local
.env.*.local

# editor
.vscode/
.idea/

# os
.DS_Store
Thumbs.db
```

- [ ] **Step 4: Create `.dockerignore`**

```
node_modules
dist
.astro
.git
.github
.vscode
.idea
.DS_Store
*.log
.env
.env.local
.env.*.local
README.md
LICENSE
deploy/
docs/
```

- [ ] **Step 5: Create `.nvmrc`**

```
22
```

- [ ] **Step 6: Create `src/content.config.ts`**

```ts
import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
};
```

- [ ] **Step 7: Copy the favicon**

```bash
mkdir -p public
cp ~/PhpstormProjects/inventorix/docs/website/public/favicon.svg public/favicon.svg
```

- [ ] **Step 8: Install dependencies**

Run: `npm install`
Expected: completes; `node_modules/` and `package-lock.json` created.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json .gitignore .dockerignore .nvmrc src/content.config.ts public/favicon.svg
git commit -m "chore: scaffold Astro Starlight project skeleton"
```

---

### Task 2: Starlight configuration (nav, i18n, link validation, branding)

**Files:**
- Create: `astro.config.mjs`
- Create: `src/styles/noix.css`

**Interfaces:**
- Consumes: the `docs` collection from Task 1.
- Produces: `astro.config.mjs` with the product-first sidebar. Content tasks add files under `src/content/docs/<product>/{admin,user,reference}/` and rely on autogeneration picking them up. `src/styles/noix.css` is registered via `customCss`.

- [ ] **Step 1: Create `astro.config.mjs`**

```js
// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';

// https://astro.build/config
export default defineConfig({
  site: 'https://docs.noix.dev',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [
    starlight({
      title: 'NoiX Docs',
      description:
        'Centralized documentation for NoiX products — Inventorix and Marketix.',
      customCss: ['./src/styles/noix.css'],
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NoiXdev' },
      ],
      // English-only now; i18n-ready. Add locales here later without restructuring.
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
      },
      // Starlight 0.39+ requires label+items wrapper around autogenerate.
      // One top-level group per product; each autogenerates admin/user/reference.
      sidebar: [
        { label: 'Inventorix', items: [{ autogenerate: { directory: 'inventorix' } }] },
        { label: 'Marketix', items: [{ autogenerate: { directory: 'marketix' } }] },
      ],
      plugins: [starlightLinksValidator()],
    }),
  ],
});
```

- [ ] **Step 2: Create `src/styles/noix.css`** (apply NoiX brand accent to Starlight CSS variables)

```css
/* NoiX brand theming for Starlight.
   Brand tokens mirror ~/PhpstormProjects/noix.dev/src/styles/global.css. */
:root {
  /* Light theme accent — darker cyan for AA contrast on light backgrounds. */
  --sl-color-accent-low: #c2eef4;
  --sl-color-accent: #009cb2;
  --sl-color-accent-high: #06414c;
}

:root[data-theme='dark'] {
  /* Dark theme accent — brighter cyan. */
  --sl-color-accent-low: #00343d;
  --sl-color-accent: #00bcd8;
  --sl-color-accent-high: #9beaf5;
}
```

- [ ] **Step 3: Verify the config builds with empty content**

Create a single placeholder so the build has at least one page, then build:

```bash
mkdir -p src/content/docs
printf -- '---\ntitle: NoiX Docs\n---\n\nPlaceholder.\n' > src/content/docs/index.md
npx astro check
npm run build
```

Expected: `astro check` reports 0 errors; `npm run build` completes and writes `dist/index.html`. (The placeholder `index.md` is replaced in Task 3.)

- [ ] **Step 4: Commit**

```bash
git add astro.config.mjs src/styles/noix.css src/content/docs/index.md
git commit -m "feat: configure Starlight (product-first nav, i18n, NoiX theme, link validation)"
```

---

### Task 3: Landing hub page

**Files:**
- Modify/replace: `src/content/docs/index.md` → `src/content/docs/index.mdx`

**Interfaces:**
- Consumes: Starlight `Card`/`CardGrid` components; the product section entry pages `inventorix/admin/introduction` and `marketix/admin/introduction` (created in Tasks 7 & 11). The hub links to those; until they exist the link validator will fail — so the hub's links are added only after those pages exist. To keep this task self-contained, the hub links to the product **landing anchors** that exist as soon as Tasks 7/11 land. Order: this task creates the hub with links to `/inventorix/admin/introduction/` and `/marketix/admin/introduction/`; run its build verification only after Tasks 7 and 11. If executing strictly in order, defer Step 2's build check until Task 11 is done (noted again there).

- [ ] **Step 1: Replace the placeholder with the hub page**

```bash
rm -f src/content/docs/index.md
```

Create `src/content/docs/index.mdx`:

```mdx
---
title: NoiX Documentation
description: Centralized documentation for NoiX products — Inventorix and Marketix.
template: splash
hero:
  tagline: Documentation for every NoiX product, in one place.
  actions:
    - text: Inventorix
      link: /inventorix/admin/introduction/
      icon: right-arrow
      variant: primary
    - text: Marketix
      link: /marketix/admin/introduction/
      icon: right-arrow
      variant: secondary
---

import { Card, CardGrid } from '@astrojs/starlight/components';

<CardGrid stagger>
  <Card title="Inventorix" icon="document">
    Self-hostable inventory management on Laravel 13 and Filament 5 — install,
    configure, and operate it, plus the day-to-day user manual.

    [Administration](/inventorix/admin/introduction/) ·
    [User Manual](/inventorix/user/getting-started/) ·
    [Reference](/inventorix/reference/environment-variables/)
  </Card>
  <Card title="Marketix" icon="rocket">
    Multi-tenant short-link and QR management on Laravel 13 and React/Inertia —
    deploy and administer it, plus the user manual for links, QR codes and stats.

    [Administration](/marketix/admin/introduction/) ·
    [User Manual](/marketix/user/getting-started/) ·
    [Reference](/marketix/reference/environment-variables/)
  </Card>
</CardGrid>
```

- [ ] **Step 2: Build verification (defer until Tasks 7 & 11 exist)**

Run: `npm run build`
Expected: PASS with no broken-link errors. If run before the linked product pages exist, the link validator will fail — this is expected; re-run after Task 11.

- [ ] **Step 3: Commit**

```bash
git add src/content/docs/index.mdx
git commit -m "feat: add NoiX documentation hub landing page"
```

---

### Task 4: Dockerfile and nginx config

**Files:**
- Create: `Dockerfile`
- Create: `nginx/default.conf`

**Interfaces:**
- Consumes: `npm run build` from Task 1 (produces `dist/`).
- Produces: a runnable image serving the static site on `:8080`.

- [ ] **Step 1: Create `Dockerfile`** (adapted from `~/PhpstormProjects/noix.dev/Dockerfile`)

```dockerfile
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
RUN npm run build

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
```

- [ ] **Step 2: Create `nginx/default.conf`** (adapted from noix.dev; no project short-URL redirects needed)

```nginx
# nginx config for serving the Astro Starlight static build.
# Listens on 8080 because we drop privileges to the `nginx` user.

server {
    listen      8080 default_server;
    listen      [::]:8080 default_server;
    server_name _;

    root  /usr/share/nginx/html;
    index index.html;

    # Astro emits .html files at clean paths. Try direct, then .html, then dir.
    location / {
        try_files $uri $uri.html $uri/index.html =404;
    }

    # Long cache for fingerprinted assets, short for HTML.
    location ~* \.(svg|png|jpg|jpeg|gif|ico|webp|avif|woff2?|ttf|eot)$ {
        expires 30d;
        access_log off;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    location ~* \.(css|js|mjs)$ {
        expires 7d;
        add_header Cache-Control "public, max-age=604800, immutable";
    }

    location ~* \.html$ {
        expires -1;
        add_header Cache-Control "no-cache, must-revalidate";
    }

    error_page 404 /404.html;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;

    server_tokens off;
}
```

- [ ] **Step 3: Build and serve the image locally**

```bash
docker build -t noix-docs-web:local .
docker run --rm -d -p 8080:8080 --name noix-docs-test noix-docs-web:local
sleep 3
curl -sf http://localhost:8080/ | head -5
docker stop noix-docs-test
```

Expected: `docker build` succeeds; `curl` returns HTML (the hub page). Container reports healthy.

- [ ] **Step 4: Commit**

```bash
git add Dockerfile nginx/default.conf
git commit -m "feat: containerize docs site (multi-stage build, non-root nginx on :8080)"
```

---

### Task 5: GitHub Actions — CI and Harbor publish

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/docker.yml`

**Interfaces:**
- Consumes: `npm ci`, `npx astro check`, `npm run build`, the `Dockerfile`.
- Produces: CI gate on PRs; `latest`/sha/semver images pushed to `harbor.cloud.noidee.dev/noixdev/noix-docs-web` on `main`.

- [ ] **Step 1: Create `.github/workflows/ci.yml`** (adapted from noix.dev)

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build:
    name: Astro build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm

      - name: Install
        run: npm ci

      - name: Type check
        run: npx astro check

      - name: Build
        run: npm run build

      - name: Upload dist
        if: github.ref == 'refs/heads/main'
        uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist
          retention-days: 7
```

- [ ] **Step 2: Create `.github/workflows/docker.yml`** (adapted from noix.dev; image renamed to `noix-docs-web`)

```yaml
name: Docker → Harbor

# Builds the production Docker image and pushes it to Harbor.
#
# Required (Settings → Secrets and variables → Actions):
#   Variables: HARBOR_REGISTRY (e.g. harbor.cloud.noidee.dev), HARBOR_PROJECT (e.g. noixdev)
#   Secrets:   HARBOR_USERNAME (robot account), HARBOR_PASSWORD (robot token)

on:
  push:
    branches: [main]
    tags: ['v*']
  workflow_dispatch:

concurrency:
  group: docker-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build-and-push:
    name: Build & push image
    runs-on: ubuntu-latest
    permissions:
      contents: read

    steps:
      - uses: actions/checkout@v4

      - name: Set up QEMU
        uses: docker/setup-qemu-action@v3

      - name: Set up Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to Harbor
        uses: docker/login-action@v3
        with:
          registry: ${{ vars.HARBOR_REGISTRY }}
          username: ${{ secrets.HARBOR_USERNAME }}
          password: ${{ secrets.HARBOR_PASSWORD }}

      - name: Compute image name & tags
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ vars.HARBOR_REGISTRY }}/${{ vars.HARBOR_PROJECT }}/noix-docs-web
          tags: |
            type=ref,event=branch
            type=sha,prefix=,format=short
            type=semver,pattern={{version}}
            type=raw,value=latest,enable={{is_default_branch}}
          labels: |
            org.opencontainers.image.title=noix-docs-web
            org.opencontainers.image.description=NoiX product documentation
            org.opencontainers.image.vendor=NoiXdev
            org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}

      - name: Build & push
        uses: docker/build-push-action@v6
        with:
          context: .
          file: Dockerfile
          # amd64 only — multi-arch via QEMU hangs on Astro 6 Rolldown bindings.
          platforms: linux/amd64
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          provenance: false

      - name: Summary
        run: |
          echo "### Pushed image tags" >> "$GITHUB_STEP_SUMMARY"
          echo '```' >> "$GITHUB_STEP_SUMMARY"
          echo "${{ steps.meta.outputs.tags }}" >> "$GITHUB_STEP_SUMMARY"
          echo '```' >> "$GITHUB_STEP_SUMMARY"
```

- [ ] **Step 3: Validate YAML locally**

Run: `npx --yes js-yaml .github/workflows/ci.yml > /dev/null && npx --yes js-yaml .github/workflows/docker.yml > /dev/null && echo OK`
Expected: prints `OK` (both files parse as valid YAML).

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml .github/workflows/docker.yml
git commit -m "ci: add Astro CI and Docker→Harbor publish workflows"
```

---

### Task 6: Deploy stack and repo README

**Files:**
- Create: `deploy/docker-compose.yml`
- Create: `deploy/README.md`
- Create: `README.md`

**Interfaces:**
- Consumes: the published Harbor image `noix-docs-web:latest`.
- Produces: a server-side compose stack and contributor docs.

- [ ] **Step 1: Create `deploy/docker-compose.yml`** (adapted from noix.dev)

```yaml
# ─── docs.noix.dev deployment ───────────────────────────────────────────
# Single-service compose for the static docs site. Auto-updates are handled
# by the host-level watchtower; this stack opts in via the label below.
#
# Setup once on the server:
#   docker login harbor.cloud.noidee.dev   # if not already logged in
#   docker compose up -d

services:
  noix-docs-web:
    image: harbor.cloud.noidee.dev/noixdev/noix-docs-web:latest
    container_name: noix-docs-web
    restart: unless-stopped
    # Bind to loopback only — a reverse proxy (traefik/caddy/nginx) in front
    # terminates TLS for docs.noix.dev. Change to "80:8080" to serve directly.
    ports:
      - "127.0.0.1:8080:8080"
    labels:
      com.centurylinklabs.watchtower.enable: "true"
    healthcheck:
      test: ["CMD", "wget", "--spider", "--quiet", "--tries=1", "http://localhost:8080/"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
```

- [ ] **Step 2: Create `deploy/README.md`**

````markdown
# docs.noix.dev — server deployment

Single-service compose for the static documentation container. Auto-updates
are handled by the host-level **watchtower**; this stack opts in via a label.

## One-time setup

```bash
git clone https://github.com/NoiXdev/noix-docs.git
cd noix-docs/deploy
docker login harbor.cloud.noidee.dev   # if not already logged in
docker compose up -d
docker compose ps
```

## How updates flow

A push to `main` triggers GitHub Actions → builds the Docker image → pushes
`harbor.cloud.noidee.dev/noixdev/noix-docs-web:latest`. The host watchtower
polls and updates the running container within its poll window (~5 min).

## Manual operations

```bash
docker compose pull && docker compose up -d   # update now
docker compose logs --tail=200 -f             # logs
docker compose ps                             # health
docker compose restart                        # restart
```

## Edge / reverse proxy

The container binds to `127.0.0.1:8080`. Put the existing reverse proxy
(traefik/caddy/nginx) in front for TLS on `docs.noix.dev`. The in-container
nginx does not handle TLS.
````

- [ ] **Step 3: Create `README.md`**

````markdown
# NoiX Docs

Centralized documentation for NoiX products — **Inventorix** and **Marketix** —
built with [Astro Starlight](https://starlight.astro.build/) and served at
[docs.noix.dev](https://docs.noix.dev).

## Local development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static build into dist/ (also runs link validation)
npm run check    # astro type/diagnostics check
```

## Structure

```
src/content/docs/
├── index.mdx          # documentation hub
├── inventorix/        # admin/ · user/ · reference/
└── marketix/          # admin/ · user/ · reference/
```

Add a new product by creating `src/content/docs/<product>/` and a matching
sidebar group in `astro.config.mjs`.

## Deployment

Docker image built and pushed to Harbor by `.github/workflows/docker.yml` on
every push to `main`; served via the compose stack in [`deploy/`](deploy/).

## Contributing

Each page lives under the product it documents. Internal links must resolve —
broken links fail the build. See `inventorix/reference/contributing-docs` for
the docs style guide.
````

- [ ] **Step 4: Commit**

```bash
git add deploy/docker-compose.yml deploy/README.md README.md
git commit -m "docs: add deploy stack and repo README"
```

---

## Phase 2 — Inventorix content (seed from existing, verify against the app)

> Seed material: `~/PhpstormProjects/inventorix/docs/website/src/content/docs/` (26 markdown files in `admin/`, `user/`, `reference/`). The existing files use root-relative links like `/admin/installation/docker/`. Under the unified site these must become `/inventorix/admin/installation/docker/`. Every page is then verified against the Inventorix app.

### Task 7: Migrate Inventorix Admin section

**Files:**
- Create (copy + adjust): `src/content/docs/inventorix/admin/introduction.md`, `operations.md`, `security.md`, `installation/{requirements,docker,environment,first-run}.md`, `configuration/{mail,authentication,queues,storage,application}.md`

**Interfaces:**
- Produces: `/inventorix/admin/introduction/` (linked by the hub, Task 3) and the full Inventorix admin tree.

- [ ] **Step 1: Copy the admin tree into the product namespace**

```bash
mkdir -p src/content/docs/inventorix
cp -R ~/PhpstormProjects/inventorix/docs/website/src/content/docs/admin src/content/docs/inventorix/admin
```

- [ ] **Step 2: Rewrite internal links to the product-namespaced paths**

In every copied file, replace root-relative links so they point inside `/inventorix/`. Apply to `src/content/docs/inventorix/admin/**`:

```bash
find src/content/docs/inventorix/admin -name '*.md' -print0 | xargs -0 sed -i '' -E \
  -e 's#\]\(/admin/#](/inventorix/admin/#g' \
  -e 's#\]\(/user/#](/inventorix/user/#g' \
  -e 's#\]\(/reference/#](/inventorix/reference/#g'
```

(macOS `sed -i ''`. Verify no other absolute `/admin`, `/user`, `/reference` links remain with: `grep -rnE '\]\(/(admin|user|reference)/' src/content/docs/inventorix/admin` → expect no output.)

- [ ] **Step 3: Verify each admin page against the Inventorix app**

For each file, open the Inventorix source of truth and confirm the page is accurate; fix any drift:
- `installation/requirements.md` ↔ `inventorix/README.md` (PHP 8.4, DB, Redis, S3) and `composer.json` `require`.
- `installation/docker.md` ↔ `inventorix/README.md` Quickstart + `inventorix/docker/` + `Dockerfile`.
- `installation/environment.md` & `configuration/*.md` ↔ `inventorix/.env.example` (verify every documented key exists; verify mail/auth/queue/storage keys match).
- `configuration/authentication.md` ↔ Entra ID / Socialite config in `inventorix/config/` and `.env.example`.
- `operations.md` ↔ Horizon usage, `artisan` commands present in the app.
- `security.md` ↔ `inventorix/SECURITY.md`.

Each documented `.env` key, command, and screen must exist in the app. Edit pages where they diverge.

- [ ] **Step 4: Build verification**

Run: `npm run build`
Expected: PASS. (Hub links to `/inventorix/admin/introduction/` now resolve. Links to `/inventorix/user/...` and `/inventorix/reference/...` will fail until Tasks 8–9 land — if so, that is expected; the section-complete verification is the final build in Task 9.)

- [ ] **Step 5: Commit**

```bash
git add src/content/docs/inventorix/admin
git commit -m "docs(inventorix): migrate and verify Administration section"
```

---

### Task 8: Migrate Inventorix User Manual section

**Files:**
- Create (copy + adjust): `src/content/docs/inventorix/user/{getting-started,assets,qr-codes,scanning,import-export,notifications,reports,account}.md`

- [ ] **Step 1: Copy the user tree**

```bash
cp -R ~/PhpstormProjects/inventorix/docs/website/src/content/docs/user src/content/docs/inventorix/user
```

- [ ] **Step 2: Rewrite internal links**

```bash
find src/content/docs/inventorix/user -name '*.md' -print0 | xargs -0 sed -i '' -E \
  -e 's#\]\(/admin/#](/inventorix/admin/#g' \
  -e 's#\]\(/user/#](/inventorix/user/#g' \
  -e 's#\]\(/reference/#](/inventorix/reference/#g'
```

Verify: `grep -rnE '\]\(/(admin|user|reference)/' src/content/docs/inventorix/user` → expect no output.

- [ ] **Step 3: Verify each user page against the running app (DDEV)**

Start Inventorix (`cd ~/PhpstormProjects/inventorix && ddev start`) if needed and confirm each workflow matches the UI:
- `getting-started.md` — login, dashboard, navigation.
- `assets.md` — create/edit asset fields, tags, search/filter (Filament resource).
- `qr-codes.md` — QR generation & label printing.
- `scanning.md` — camera scanner, mobile, troubleshooting.
- `import-export.md` — CSV columns, date format, tags, error messages (cross-check the import code under `inventorix/app/`).
- `notifications.md` — warranty expiry notification.
- `reports.md` — evaluation reports.
- `account.md` — profile, password.

Fix any step that does not match the actual UI.

- [ ] **Step 4: Commit**

```bash
git add src/content/docs/inventorix/user
git commit -m "docs(inventorix): migrate and verify User Manual section"
```

---

### Task 9: Migrate Inventorix Reference section

**Files:**
- Create (copy + adjust): `src/content/docs/inventorix/reference/{environment-variables,cli-commands,faq,contributing-docs,changelog}.md`

- [ ] **Step 1: Copy the reference tree**

```bash
cp -R ~/PhpstormProjects/inventorix/docs/website/src/content/docs/reference src/content/docs/inventorix/reference
```

- [ ] **Step 2: Rewrite internal links**

```bash
find src/content/docs/inventorix/reference -name '*.md' -print0 | xargs -0 sed -i '' -E \
  -e 's#\]\(/admin/#](/inventorix/admin/#g' \
  -e 's#\]\(/user/#](/inventorix/user/#g' \
  -e 's#\]\(/reference/#](/inventorix/reference/#g'
```

Verify: `grep -rnE '\]\(/(admin|user|reference)/' src/content/docs/inventorix/reference` → expect no output.

- [ ] **Step 3: Update `contributing-docs.md` for the unified repo**

The seeded page describes editing `docs/website/` inside the Inventorix repo. Rewrite it to describe this repo: `npm install` / `npm run dev` / `npm run build` at the repo root, content under `src/content/docs/inventorix/`, link-validation requirement. Keep the style notes.

- [ ] **Step 4: Verify reference content against the app**

- `environment-variables.md` ↔ full `inventorix/.env.example` (every key, default, description).
- `cli-commands.md` ↔ `php artisan list` for the app (operational commands only).
- `changelog.md` ↔ `inventorix/CHANGELOG.md` (surface/link, don't fork the content).
- `faq.md` — confirm answers still hold.

- [ ] **Step 5: Build verification (Inventorix section complete)**

Run: `npx astro check && npm run build`
Expected: PASS, 0 errors, no broken links across the entire Inventorix tree and the hub's Inventorix links.

- [ ] **Step 6: Commit**

```bash
git add src/content/docs/inventorix/reference
git commit -m "docs(inventorix): migrate and verify Reference section"
```

---

## Phase 3 — Marketix content (authored from the running app)

> No seed content exists. Author each page from the Marketix app. Sources: `~/PhpstormProjects/marketix/CLAUDE.md` (architecture), `.env.example`, `composer.json` (scripts), `routes/web.php`, `app/`, `docs/superpowers/specs/` (feature designs), and the running app via `ddev start` / `composer run dev`. Frontmatter for every page: `---\ntitle: <Title>\ndescription: <one line>\n---`. All internal links use `/marketix/...` absolute paths. Run `npm run build` after each task; the section-complete link check is in Task 13.

### Task 10: Marketix Administration — Introduction & Installation

**Files:**
- Create: `src/content/docs/marketix/admin/introduction.md`
- Create: `src/content/docs/marketix/admin/installation/requirements.md`
- Create: `src/content/docs/marketix/admin/installation/docker.md`
- Create: `src/content/docs/marketix/admin/installation/environment.md`
- Create: `src/content/docs/marketix/admin/installation/first-run.md`

**Interfaces:**
- Produces: `/marketix/admin/introduction/` (linked by the hub, Task 3).

- [ ] **Step 1: Write `introduction.md`**

Cover, verified against `CLAUDE.md` and `app/`: what Marketix is (multi-tenant short-link & QR management); architecture (Laravel 13 + PHP 8.3, React 19 + TypeScript via Inertia.js, MariaDB default/SQLite supported, no Filament); the tenancy model (Users ↔ Projects many-to-many via `project_user`; Projects own Domains, URLs, Statistics); feature tour (short links, tracked QR codes, custom domains, statistics & reports, roles/invitations, 2FA/passkeys, white-label).

- [ ] **Step 2: Write `installation/requirements.md`**

Verified against `composer.json` (`require`), `package.json`, `Dockerfile`: PHP 8.3, Node, MariaDB (or SQLite), Redis (queue/cache where configured), S3-compatible storage (AWS_* keys present), GeoIP database (see `UpdateGeoIpDatabase` command) for click geolocation.

- [ ] **Step 3: Write `installation/docker.md`**

Verified against `marketix/Dockerfile`, `docker-compose.yml`, `custom-domains.yml`: deploying with the provided compose stack, the Octane/FrankenPHP runtime (`OCTANE_SERVER`), Traefik variables (`TRAEFIK_*`, `LETSENCRYPT_EMAIL`), and how custom domains are wired.

- [ ] **Step 4: Write `installation/environment.md`**

Document the deployment-relevant `.env` groups from `marketix/.env.example`: APP_* (incl. `APP_DOMAIN`, `APP_LOCALE`), DB_*, SESSION_*, REDIS_*, QUEUE/CACHE, MAIL_*, AWS_*, OCTANE_SERVER, and the Docker/Traefik vars. Link to the full table in `reference/environment-variables` (Task 13).

- [ ] **Step 5: Write `installation/first-run.md`**

Verified against `composer.json` scripts and `app/Console/Commands/`: `composer run setup` (install, copy `.env`, `key:generate`, `migrate --force`, npm build); creating the first admin with `php artisan` — confirm the signature of `CreateAdminCommand`; optional `DemoSetupCommand` for demo data; first login → first project.

- [ ] **Step 6: Build & commit**

```bash
npm run build   # expect PASS (hub link to /marketix/admin/introduction/ now resolves; later marketix links may not exist yet — finalize in Task 13)
git add src/content/docs/marketix/admin/introduction.md src/content/docs/marketix/admin/installation
git commit -m "docs(marketix): admin introduction and installation"
```

---

### Task 11: Marketix Administration — Configuration, Operations, Security

**Files:**
- Create: `src/content/docs/marketix/admin/configuration/mail.md`
- Create: `src/content/docs/marketix/admin/configuration/storage.md`
- Create: `src/content/docs/marketix/admin/configuration/custom-domains.md`
- Create: `src/content/docs/marketix/admin/configuration/branding.md`
- Create: `src/content/docs/marketix/admin/operations.md`
- Create: `src/content/docs/marketix/admin/security.md`

- [ ] **Step 1: Write `configuration/mail.md`**

Verified against `.env.example` MAIL_* and the admin postal-mailer feature (`docs/superpowers/specs/2026-06-18-admin-postal-mailer-settings-design.md` + the implementing code): SMTP env config and the in-app admin mailer/postal settings screen.

- [ ] **Step 2: Write `configuration/storage.md`**

Verified against the admin storage-settings feature (`docs/superpowers/specs/2026-06-20-admin-storage-settings-design.md`) and AWS_* keys: configuring S3-compatible storage via env and the admin storage settings UI.

- [ ] **Step 3: Write `configuration/custom-domains.md`**

Verified against `custom-domains.yml`, the domain-status-check feature (`docs/superpowers/specs/2026-06-18-domain-status-check-design.md`), and the `Domain` model: adding custom domains, DNS, status verification.

- [ ] **Step 4: Write `configuration/branding.md`**

Verified against the white-label feature (`docs/superpowers/specs/2026-06-19-branding-white-label-design.md`): per-project/instance branding, logos, colors.

- [ ] **Step 5: Write `operations.md`**

Verified against `app/Console/Commands/` and the activity-log feature (`docs/superpowers/specs/2026-06-18-activity-log-design.md`): queue workers, `UpdateGeoIpDatabase`/`TestGeoIpLookup` GeoIP maintenance, activity log, upgrades & migrations, troubleshooting.

- [ ] **Step 6: Write `security.md`**

Verified against the roles/invitations/super-admin feature (`docs/superpowers/specs/2026-06-17-roles-invitations-super-admin-design.md`) and 2FA/passkeys (`docs/superpowers/specs/2026-06-18-2fa-passkeys-design.md`): roles & permissions model, super-admin, 2FA & passkey enforcement, vulnerability reporting.

- [ ] **Step 7: Build & commit**

```bash
npm run build
git add src/content/docs/marketix/admin/configuration src/content/docs/marketix/admin/operations.md src/content/docs/marketix/admin/security.md
git commit -m "docs(marketix): admin configuration, operations, security"
```

- [ ] **Step 8: Finalize the hub build check (deferred from Task 3)**

Run: `npm run build`
Expected: the hub's `/marketix/admin/introduction/` link resolves. (Hub's `/marketix/user/...` and `/marketix/reference/...` links still pending Tasks 12–13.)

---

### Task 12: Marketix User Manual

**Files:**
- Create: `src/content/docs/marketix/user/getting-started.md`
- Create: `src/content/docs/marketix/user/projects.md`
- Create: `src/content/docs/marketix/user/short-links.md`
- Create: `src/content/docs/marketix/user/qr-codes.md`
- Create: `src/content/docs/marketix/user/custom-domains.md`
- Create: `src/content/docs/marketix/user/statistics-reports.md`
- Create: `src/content/docs/marketix/user/team-roles.md`
- Create: `src/content/docs/marketix/user/account.md`

**Interfaces:**
- Produces: `/marketix/user/getting-started/` (linked by the hub).

Start the app: `cd ~/PhpstormProjects/marketix && ddev start` (or `composer run dev`). Verify each page against the React/Inertia screens.

- [ ] **Step 1: Write `getting-started.md`** — register/login, landing on the first project's dashboard, the `auth` + `ProjectBindingMiddleware` flow at a user level (root `/` forwards to first project). Source: `CLAUDE.md` auth flow, `AuthController`.

- [ ] **Step 2: Write `projects.md`** — the multi-tenant model, the project switcher (`ProjectSwitcher`), members. Source: `CLAUDE.md`, project-chooser feature (`docs/superpowers/specs/2026-06-19-project-chooser-design.md`).

- [ ] **Step 3: Write `short-links.md`** — creating links; slug, target, type (`RedirectType`), password protection, expiry (`UrlStatus`); clickable table rows. Source: `URL` model, per-link features and `docs/superpowers/specs/2026-06-17-qr-code-tracked-short-links-design.md`, `2026-06-20-clickable-table-rows-design.md`.

- [ ] **Step 4: Write `qr-codes.md`** — tracked QR codes, attaching a QR to an existing link, the targeting form, vCard QR, edit revisions. Sources: specs `2026-06-17-attach-qr-to-existing-link`, `2026-06-20-qr-link-targeting-form`, `2026-06-20-vcard-upload-qr`, `2026-06-20-qr-codes-tracking-edit-revisions`.

- [ ] **Step 5: Write `custom-domains.md`** — user-facing: choosing a custom domain for links, redirect rules, status indicator. Source: `Domain` model, domain-status-check spec.

- [ ] **Step 6: Write `statistics-reports.md`** — dashboard clicks chart, per-link stats, resetting stats, email stats reports, PDF report download. Sources: specs `2026-06-14-dashboard-clicks-bar-chart`, `2026-06-17-per-link-stats-page`, `2026-06-21-reset-link-stats`, `2026-06-19-email-stats-reports`, `2026-06-18-pdf-reports-engine-and-download`, and `docs/deploy-pdf-rendering.md`.

- [ ] **Step 7: Write `team-roles.md`** — inviting members, resending invitations, roles & permissions from the user's perspective. Sources: specs `2026-06-17-roles-invitations-super-admin`, `2026-06-18-resend-invitations`.

- [ ] **Step 8: Write `account.md`** — profile edit, 2FA & passkeys setup, color-scheme toggle, language selection. Sources: specs `2026-06-18-profile-edit-page`, `2026-06-18-2fa-passkeys`, `2026-06-18-color-scheme-toggle`, `2026-06-20-i18n`.

- [ ] **Step 9: Build & commit**

```bash
npm run build
git add src/content/docs/marketix/user
git commit -m "docs(marketix): user manual"
```

---

### Task 13: Marketix Reference + final site verification

**Files:**
- Create: `src/content/docs/marketix/reference/environment-variables.md`
- Create: `src/content/docs/marketix/reference/cli-commands.md`
- Create: `src/content/docs/marketix/reference/faq.md`
- Create: `src/content/docs/marketix/reference/contributing-docs.md`
- Create: `src/content/docs/marketix/reference/changelog.md`

- [ ] **Step 1: Write `environment-variables.md`** — full table of every key in `marketix/.env.example` with default and description (APP_*, DB_*, SESSION_*, REDIS_*, MAIL_*, AWS_*, QUEUE/CACHE, OCTANE_SERVER, VITE_APP_NAME, and Docker/Traefik vars).

- [ ] **Step 2: Write `cli-commands.md`** — `composer run setup`/`dev`/`test`; the custom artisan commands verified by reading `app/Console/Commands/`: `CreateAdminCommand`, `DemoSetupCommand`, `UpdateGeoIpDatabase`, `TestGeoIpLookup` (document each command's actual signature and purpose).

- [ ] **Step 3: Write `faq.md`** — common questions for Marketix (e.g. why a link 404s, custom-domain not resolving, missing geo data → GeoIP DB, password-protected links). Each answer verified against app behavior.

- [ ] **Step 4: Write `contributing-docs.md`** — same repo workflow as Inventorix's (root `npm install`/`dev`/`build`, content under `src/content/docs/marketix/`, link validation). Keep style notes consistent with the Inventorix page.

- [ ] **Step 5: Write `changelog.md`** — surface/link `marketix/CHANGELOG.md` (don't fork the content).

- [ ] **Step 6: Final whole-site verification**

```bash
npx astro check
npm run build
```

Expected: 0 type errors; build PASS; `starlight-links-validator` reports no broken internal links across the hub, Inventorix, and Marketix. Confirm the hub's six product links all resolve.

- [ ] **Step 7: Container verification of the full site**

```bash
docker build -t noix-docs-web:local .
docker run --rm -d -p 8080:8080 --name noix-docs-test noix-docs-web:local
sleep 3
curl -sf http://localhost:8080/ -o /dev/null && echo "hub OK"
curl -sf http://localhost:8080/inventorix/admin/introduction/ -o /dev/null && echo "inventorix OK"
curl -sf http://localhost:8080/marketix/admin/introduction/ -o /dev/null && echo "marketix OK"
docker stop noix-docs-test
```

Expected: three `OK` lines.

- [ ] **Step 8: Commit**

```bash
git add src/content/docs/marketix/reference
git commit -m "docs(marketix): reference section and final site verification"
```

---

## Self-Review Notes (coverage vs. spec)

- **Unified Starlight site / npm / Node 22 / Astro 6** → Tasks 1–2. ✔
- **Product-first sidebar, i18n root locale, link validation, NoiX theme** → Task 2. ✔
- **Docs hub landing** → Task 3. ✔
- **Docker + nginx (:8080, non-root), mirrors noix.dev** → Task 4. ✔
- **CI (astro check + build) + Docker→Harbor (latest/sha/semver, amd64)** → Task 5. ✔
- **deploy/ compose + README + repo README** → Task 6. ✔
- **Inventorix content (admin/user/reference), seeded + verified** → Tasks 7–9. ✔
- **Marketix content (admin/user/reference), authored + verified** → Tasks 10–13. ✔
- **Build/link/container/deploy verification** → Tasks 4, 9, 13. ✔
- **Extensibility (new product = new dir + sidebar group)** → documented in README (Task 6). ✔
