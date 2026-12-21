---
title: Requirements
description: What a server needs to run Kontorfix, which image to use and which version this guide describes.
sidebar:
  order: 1
---

Kontorfix runs as a set of containers next to a PostgreSQL database and Redis. Everything comes with one Compose file. This page lists what the server and the network around it need.

## Version

This guide describes Kontorfix **0.16.0** and newer.

The published image is `docker.io/noixdev/kontorfix`. Each release is tagged with its full version (for example `0.16.0`), and stable releases also get `0.16` and `latest`. Pre-releases get only their full version. Every published image is signed, so you can verify it before you run it. [Running the container](/kontorfix/admin/installation/docker/#pin-and-verify-the-image) shows how.

The image is built for `linux/amd64`.

## Server

- **Docker with Compose.** The stack is described in `docker/compose.yaml` in the Kontorfix repository.
- **Memory.** The `app` container is capped at 2 GB and the optional vulnerability scanner at 1 GB. PostgreSQL, Redis, the worker and the scheduler come on top.
- **Disk.** Package files live in a Docker volume (`artifacts`) unless you choose object storage. The database, Redis and the scanner's vulnerability database each have their own volume.
- **Outbound network and DNS.** Kontorfix fetches from Git hosts, upstream registries and webhook targets. Each of these must resolve from inside the container, or Kontorfix refuses to contact it. The scanner also needs to reach `ghcr.io` to update its vulnerability database.

## In front of Kontorfix

- **A reverse proxy with TLS.** The containers publish no port on the host. A reverse proxy on the same Docker network routes your public hostname to `app:8080`.
- **HTTPS.** Required in production. Passkeys and secure session cookies only work over HTTPS.
- **A hostname**, for example `packages.example.com`. It becomes `APP_URL`. Registries can get their own domains later.

## Optional

- **A mail server** (SMTP) or a Postal server, for invitations, password links and notifications. You can set it up in the setup wizard or later.
- **S3-compatible object storage**, if package files should not live on the server's disk.
- **An OpenID Connect identity provider**, for single sign-on.
- **A second public hostname** for live updates in the admin UI, for example `ws.packages.example.com`. See [Queue and live updates](/kontorfix/admin/operations/#queue-and-live-updates).

## Browsers

The admin UI and the customer portal need Safari 16.4, Chrome 111, Firefox 128 or newer.
