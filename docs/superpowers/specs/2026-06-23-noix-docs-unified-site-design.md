# NoiX Unified Documentation Site — Design

**Date:** 2026-06-23
**Status:** Approved (design)
**Topic:** Centralized documentation website for NoiX products (Inventorix + Marketix), in the `noix-docs` repo

## Summary

NoiX ships multiple products that each need user- and admin-facing documentation:

- **Inventorix** — Laravel 13 + Filament 5, self-hostable inventory management
  (assets, locations, QR codes, SSO, CSV import/export, reports).
- **Marketix** — Laravel 13 + React 19/Inertia, multi-tenant short-link & QR
  management (projects, tracked links, QR codes, statistics, custom domains,
  white-label, roles, 2FA/passkeys).

Today documentation is fragmented: Inventorix has a local-only Astro Starlight
site (never merged, to be removed by its owner), Marketix has only scattered
internal markdown. This design establishes a **single, centralized docs-as-code
site** in the `noix-docs` repo, built with **Astro Starlight** into a static
site, containerized with **Docker + nginx**, and published to **docs.noix.dev**
following the same deployment pattern as `noix.dev`.

The site is **English-only** now but i18n-ready, and is structured product-first
so additional NoiX products can be added as new top-level sections without
restructuring.

## Goals

- One centralized documentation site covering all NoiX products.
- Single search index spanning every product (Pagefind, offline).
- English-first; tooling chosen so additional languages are a config/content
  change rather than a migration.
- Self-hosted on NoiX infrastructure (Docker + nginx + Harbor + watchtower),
  consistent with the existing `noix.dev` deployment.
- Full, accurate content for both products, verified against the running apps.
- Easy to extend: a new product is a new top-level section, nothing more.

## Non-Goals

- Multilingual content now (English only; i18n-ready but not populated).
- Per-version documentation now (single "latest"; revisit at first pinned
  release). Starlight supports versioning later.
- Keeping or redirecting the old local-only Inventorix docs site — its owner
  removes it separately. Its content is reused here as raw material.
- Hosting the docs alongside application code in each product repo. A single
  centralized site was explicitly chosen over per-repo docs.

## Decisions & Rationale

### One unified site, content in this repo

- **Truly centralized:** a single deploy, a single search index spanning all
  products, one shared theme — the clearest interpretation of "centralized."
- **Extensible:** adding a third product is adding a top-level content directory
  and a sidebar group; no migration.
- **Trade-off accepted:** docs no longer live in the same PR as the code they
  describe (the "no drift" property of per-repo docs). The user accepted editing
  docs in this repo in exchange for centralization. Content accuracy is instead
  enforced by verifying every page against the running app during writing.

### Astro Starlight as the generator

- Matches the existing NoiX JS toolchain (Astro is already used by `noix.dev`
  and the prior Inventorix docs); no new language toolchain.
- First-class i18n (locale routing, fallbacks, per-language sidebars) — directly
  serves "i18n-ready, English-only now."
- Built-in offline search (Pagefind), polished docs theme with dark mode,
  Markdown/MDX content, broken-link validation via `starlight-links-validator`.

### Hosting: Docker + nginx (mirrors `noix.dev`)

- Self-hosted on NoiX infrastructure rather than GitHub Pages, consistent with
  `noix.dev`. Reuses an already-proven, well-documented pattern.
- Multi-stage build, non-root nginx, Harbor registry, host-level watchtower
  auto-update, reverse proxy in front for TLS.

## Architecture

### Toolchain

- **npm**, Node 22, Astro 6, `@astrojs/starlight`, `starlight-links-validator`,
  `sharp`. Matches `noix.dev` (npm, Node 22, Astro 6). `astro check` runs in CI.

### Repository layout

```
noix-docs/
├── astro.config.mjs            # Starlight config; product-first sidebar; i18n (en root)
├── package.json                # npm, Node 22, Astro 6, Starlight
├── tsconfig.json
├── Dockerfile                  # node:22 build → nginx-unprivileged runtime (:8080)
├── nginx/default.conf          # clean-URL try_files, asset caching, security headers
├── deploy/
│   ├── docker-compose.yml      # single-service, loopback bind, watchtower label
│   └── README.md               # server setup + update flow
├── .github/workflows/
│   ├── ci.yml                  # astro check + build on PRs/main
│   └── docker.yml              # build & push to Harbor
├── public/
│   └── CNAME / favicon / logos (as needed)
├── src/
│   ├── content.config.ts       # Starlight docs collection
│   ├── assets/                 # shared images/diagrams
│   └── content/docs/
│       ├── index.mdx           # NoiX docs hub (product cards)
│       ├── inventorix/
│       │   ├── admin/
│       │   ├── user/
│       │   └── reference/
│       └── marketix/
│           ├── admin/
│           ├── user/
│           └── reference/
└── docs/superpowers/           # internal specs/plans (this file lives here)
```

### Sidebar / navigation

Landing page `index.mdx` is a NoiX docs hub with cards linking into each product.
The sidebar has one top-level group per product; each auto-generates its
Admin / User / Reference sub-structure from its content directory:

```js
sidebar: [
  { label: 'Inventorix', items: [{ autogenerate: { directory: 'inventorix' } }] },
  { label: 'Marketix',   items: [{ autogenerate: { directory: 'marketix' } }] },
]
```

(Starlight 0.39+ requires the `label` + `items` wrapper around `autogenerate`.)

### i18n configuration

- `defaultLocale: 'root'`, `root: { label: 'English', lang: 'en' }` — English at
  the site root, no `/en/` prefix while single-language.
- Adding a language later: add a locale entry and translated content under
  `src/content/docs/<lang>/`. No structural migration.

### Build & deploy

- **Dockerfile (multi-stage):** `node:22-alpine` installs via `npm ci` and runs
  `npm run build`; runtime stage is `nginxinc/nginx-unprivileged:1.27-alpine`
  serving `dist/` on `:8080` with a `HEALTHCHECK`.
- **nginx:** adapted from `noix.dev` — `try_files $uri $uri.html $uri/index.html`,
  long cache for fingerprinted assets, no-cache for HTML, `X-Content-Type-Options`
  / `X-Frame-Options` / `Referrer-Policy` / `Permissions-Policy`, `server_tokens off`.
- **CI (`ci.yml`):** checkout → setup Node 22 (npm cache) → `npm ci` →
  `npx astro check` → `npm run build`. Build fails the PR on error or broken link.
- **Image publish (`docker.yml`):** build & push to
  `harbor.cloud.noidee.dev/noixdev/noix-docs-web` with tags `latest`
  (default branch), short-sha (always), and semver (on `vX.Y.Z` tags);
  `linux/amd64` only (Rolldown native bindings); GHA cache.
- **Deploy:** `deploy/docker-compose.yml` pulls the `latest` Harbor image, binds
  `127.0.0.1:8080`, opts into the host watchtower via label; a reverse proxy in
  front terminates TLS for `docs.noix.dev`.

### Search & theme

- Pagefind built-in offline search across all products.
- Default Starlight theme with dark mode; NoiX branding (logo, colors) applied
  where practical.

## Content Structure

> Page content is verified against each running application (both run on DDEV)
> during writing: actual `.env` keys, `artisan` commands, screens, and config.

### Inventorix (`inventorix/`)

Seeded from the existing local Inventorix Starlight content, then verified.

**Administration (`admin/`)**
- Introduction — what Inventorix is; architecture (Laravel 13 + Filament 5);
  feature tour.
- Installation — requirements (PHP 8.4, database, Redis, S3-compatible storage);
  Docker deployment (public image) with `docker run` / compose; annotated `.env`;
  first run (migrations, first admin user).
- Configuration — mail/SMTP; authentication & SSO (Microsoft Entra ID via
  Socialite, password policy); queues & Horizon; file storage (S3); application &
  QR/label settings.
- Operations & maintenance — upgrades & migrations; backups; logs & activity log;
  Horizon monitoring; troubleshooting.
- Security — hardening; vulnerability reporting (links `SECURITY.md`).

**User Manual (`user/`)**
- Getting started — logging in; dashboard tour; navigation.
- Managing assets — create/edit; fields; tags; search & filtering.
- QR codes & labels — generating; printing.
- Scanning — camera scanner; mobile use; camera troubleshooting.
- Import & export — CSV format; date format; tags handling; common errors.
- Notifications — warranty expiry; in-app notifications.
- Reports & evaluations — running and reading reports.
- Account settings — profile; password.

**Reference (`reference/`)**
- Environment variable reference (full table).
- Artisan / CLI commands.
- FAQ & troubleshooting.
- Contributing to the docs (editing/building locally; style notes).
- Changelog / release notes (surface existing `CHANGELOG.md`).

### Marketix (`marketix/`)

Derived from the application (CLAUDE.md, specs/plans, and code), then verified.
Marketix ships a Dockerfile + docker-compose, so it is treated as self-hostable
and gets a full Admin/Installation section.

**Administration (`admin/`)**
- Introduction — what Marketix is; architecture (Laravel 13 + React 19 + Inertia;
  multi-tenant Projects → Domains/URLs/Statistics); feature tour.
- Installation — requirements; Docker / `docker-compose` deployment; annotated
  `.env`; first run (`composer run setup`, migrations, first user/project).
- Configuration — mail & postal mailer settings; storage settings (admin); custom
  domains (`custom-domains.yml`, domain status check); branding / white-label.
- Operations & maintenance — activity log; upgrades & migrations; troubleshooting.
- Security — roles & permissions; super-admin; 2FA & passkeys policy;
  vulnerability reporting.

**User Manual (`user/`)**
- Getting started — register/login; landing on your first project's dashboard.
- Projects — multi-tenant model; switching projects; members.
- Short links — creating; types; slug; target; password protection; expiry;
  clickable table rows.
- QR codes — tracked QR codes; attaching to existing links; targeting form;
  vCard QR; edit revisions.
- Custom domains — adding; verifying status; redirect rules.
- Statistics & reports — dashboard clicks chart; per-link stats; resetting stats;
  email stats reports; PDF reports & download.
- Team & roles — invitations; resending invitations; roles & permissions.
- Account settings — profile edit; 2FA & passkeys; color scheme toggle; language.

**Reference (`reference/`)**
- Environment variable reference (full table).
- Artisan / CLI commands (incl. `composer run` scripts).
- FAQ & troubleshooting.
- Contributing to the docs.
- Changelog / release notes (surface existing `CHANGELOG.md`).

## Content Authoring Approach

Content is delivered in phases so each product ships independently:

1. **Foundation** — scaffold the Starlight site, theme/branding, sidebar, Docker,
   nginx, CI, deploy, landing hub. Deployable shell with empty/stub sections.
2. **Inventorix content** — seed from existing local content, verify against the
   running app, complete Admin → User → Reference.
3. **Marketix content** — author Admin → User → Reference, verified against the
   running app.

Each page is cross-checked against the actual application before it is considered
done.

## Testing & Verification

- **Build verification:** `npm run build` and `npx astro check` succeed; CI fails
  the PR on build/type error.
- **Link checking:** broken internal links fail the build
  (`starlight-links-validator`).
- **Content accuracy:** each page verified against the running app
  (DDEV), real `.env` / config / `artisan` commands, and actual screens.
- **Container verification:** the Docker image builds and serves the site locally
  on `:8080`; healthcheck passes.
- **Deploy verification:** the GitHub Action publishes to Harbor and the
  container serves `docs.noix.dev` behind the reverse proxy.

## Open Questions / Future Work

- Exact `docs.noix.dev` DNS/reverse-proxy wiring — handled at deploy time on the
  server, same as `noix.dev`.
- Versioned docs — deferred until the first pinned release.
- Additional languages (e.g. German) — deferred; tooling is ready.
- Future NoiX products — add a new top-level content directory + sidebar group.
