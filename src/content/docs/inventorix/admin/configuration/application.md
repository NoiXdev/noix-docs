---
title: Application settings
description: Configure application name, locale, session, and in-app settings groups in Inventorix.
sidebar:
  order: 5
---

This page covers application-level configuration: the core environment variables that control the app's identity and behaviour, and the in-app Settings cluster where administrators can adjust settings at runtime without touching `.env`.

## Core environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `APP_NAME` | `Inventorix` | Application name shown in the browser title and default "from name" for email |
| `APP_URL` | `http://localhost` | Canonical URL; used in generated links and the default SSO redirect URI |
| `APP_ENV` | `local` | Environment name (`local`, `production`). Affects error reporting and optimisation. |
| `APP_DEBUG` | `true` | Show detailed error pages. **Set to `false` in production.** |
| `APP_KEY` | _(empty)_ | Encryption key. Generate with `php artisan key:generate`. Required. |
| `APP_LOCALE` | `de` | Default application locale |
| `APP_FALLBACK_LOCALE` | `en` | Fallback locale when a translation is missing |

:::danger[Production checklist]
Before going live, set `APP_ENV=production`, `APP_DEBUG=false`, generate `APP_KEY`, and set `SESSION_ENCRYPT=true` with `SESSION_DOMAIN` locked to your hostname. See the comments in `.env.example` for the full list.
:::

## Session

| Variable | Default | Purpose |
|----------|---------|---------|
| `SESSION_DRIVER` | `database` | Session backend (`database`, `redis`, `file`, `cookie`) |
| `SESSION_LIFETIME` | `120` | Idle timeout in minutes |
| `SESSION_ENCRYPT` | `false` | Encrypt session data at rest. Set to `true` in production. |
| `SESSION_DOMAIN` | _(null)_ | Cookie domain. Lock to your hostname in production. |

## In-app Settings cluster

The admin panel exposes a **Settings** section in the sidebar. It hosts four pages that store their values in the database via `spatie/laravel-settings`. Settings are applied to the Laravel runtime on every request and queue job without requiring a worker restart.

### General

**Path:** Settings → General

| Setting | Purpose |
|---------|---------|
| Application name | Overrides `config('app.name')` at runtime. Used as the default mail "from name". The Filament panel brand name is hardcoded to `Inventorix` in `AppPanelProvider` and is not affected by this setting. |

### Authentication

**Path:** Settings → Authentication

Covers Microsoft Entra ID SSO credentials and multi-factor authentication toggles. Documented in detail on [Authentication & SSO](/inventorix/admin/configuration/authentication/).

### Mail

**Path:** Settings → Mail

Covers outbound mail transport, from address/name, and transport-specific credentials. Documented in detail on [Mail & SMTP](/inventorix/admin/configuration/mail/).

### Warranty notifications

**Path:** Settings → Warranty

Controls automated warranty-expiry digest emails.

| Setting | Purpose |
|---------|---------|
| Enabled | Activates the scheduled warranty-expiry check and digest email |
| Recipients | List of email addresses that receive the digest |
| Lead days | Days before expiry to include an asset in the digest. Default: 90, 30, 7 days. Multiple values are supported; each triggers a separate check. |

The warranty digest is sent via the configured mail transport (Settings → Mail). A **Send test digest** button in the page header immediately scans for expiring assets and sends to the configured recipients, so you can verify the setup before the scheduled run fires.

## Handover document settings

Handover document appearance is controlled by environment variables in `config/handover.php`. These are not exposed in the admin UI.

| Variable | Default | Purpose |
|----------|---------|---------|
| `APP_COMPANY_NAME` | _(falls back to `APP_NAME`)_ | Company name printed on handover documents |
| `APP_COMPANY_LOGO` | _(null)_ | Path to the company logo file used in handover PDFs |
| `HANDOVER_DISK` | `local` | Filesystem disk for storing generated handover PDFs |

The handover PDF is always rendered on A4 paper in portrait orientation.
