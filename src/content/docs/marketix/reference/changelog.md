---
title: Changelog
description: Release history for Marketix, maintained in the project repository.
sidebar:
  order: 5
---

The canonical changelog is maintained in the Marketix repository:

**[View CHANGELOG.md on GitHub](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md)**

## Upcoming — v2 (in development)

The next major version is in development on the `v2` branch. Highlights:

- **Refreshed UI & full localization** — a new teal design-token system applied across the app, with English, German, French, and Dutch throughout.
- **New QR styling engine** — an owned SVG renderer replacing the previous library: continuous rounding for modules and eyes, gradients, independent eye colors, "Scan me" frames, a live scannability meter, reusable brand templates, and PNG/SVG/PDF export. See [QR Codes](/marketix/user/qr-codes/).
- **MCP server & API tokens** — connect an MCP-compatible AI client (Claude, Cursor, …) to your projects with a personal API token; read links/QR/stats and create links/QR codes. See [MCP Server & API Tokens](/marketix/user/mcp-server/).
- **Scheduled reports** — recurring email reports (project summary, single link, or site analytics) with optional CSV/PDF attachments and a "send now" test. See [Scheduled Reports](/marketix/user/scheduled-reports/).

:::note
v2 is not yet released. Dates and the version number will be finalized when it ships; the linked `CHANGELOG.md` on GitHub remains authoritative.
:::

## Format

The changelog follows the [Keep a Changelog](https://keepachangelog.com/) convention and uses [Semantic Versioning](https://semver.org/). Each release section is generated automatically from conventional commits and groups entries under **Features** and **Bug Fixes**.

## Releases at a glance

| Version | Date | Summary |
|---|---|---|
| [1.2.0](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-21 | Branding settings (logo, favicon, app name), S3 storage settings, i18n (EN/DE/NL/FR), QR version history, GeoIP test command, clickable table rows. |
| [1.1.1](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-19 | Fix: raise PHP memory limit during GeoIP database extraction. |
| [1.1.0](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-19 | New features in the 1.1 series. |
| [1.0.3](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-18 | Patch release. |
| [1.0.2](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-17 | Patch release. |
| [1.0.1](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-17 | Patch release. |
| [1.0.0](https://github.com/NoiXdev/marketix/blob/main/CHANGELOG.md) | 2026-06-17 | Initial release. |

:::note
The table above is a summary only. The linked `CHANGELOG.md` on GitHub is the authoritative record with full commit details for every release.
:::
