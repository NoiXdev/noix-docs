---
title: Introduction
description: What the noixdev.infra Ansible collection is, which roles it contains, and what it needs on the control node and the servers.
sidebar:
  order: 1
---

`noixdev.infra` is an Ansible collection of reusable, tested roles for Docker-based Linux servers. It covers the baseline of a host (packages, time, upgrades, swap, SSH hardening), Docker itself, a private network (Tailscale), a reverse proxy with certificates (Traefik), container management (Portainer), intrusion prevention (fail2ban, CrowdSec) and the Pulsix manager and workers.

Every role is configured only through variables. Each variable is declared in the role's `meta/argument_specs.yml`, so Ansible validates your input before the role runs, and has a default in `defaults/main.yml`. The complete list is in the [variables reference](/infra-collection/reference/variables/).

## The roles

| Role | Purpose |
|---|---|
| [`base`](/infra-collection/guide/base/) | Packages, time zone, unattended upgrades, swap, journald limit, sshd hardening |
| [`docker`](/infra-collection/guide/docker/) | Docker CE with the compose plugin and a managed `daemon.json` |
| [`tailscale`](/infra-collection/guide/tailscale/) | Tailscale node, optionally a subnet router |
| [`traefik`](/infra-collection/guide/traefik/) | Standalone Traefik with DNS-01 certificates and a Docker socket proxy |
| [`portainer`](/infra-collection/guide/portainer/) | Portainer server or agent |
| [`dashy`](/infra-collection/guide/dashy/) | Dashy start page from configuration, behind Traefik |
| [`watchtower`](/infra-collection/guide/watchtower/) | Watchtower that updates containers which opt in by label, on a schedule |
| [`teamspeak`](/infra-collection/guide/teamspeak/) | A TeamSpeak 3 or 6 voice server, with updates, snapshots and the import of an existing one |
| [`dns`](/infra-collection/guide/dns/) | CoreDNS for internal names on private addresses, forwarding the rest |
| [`harbor`](/infra-collection/guide/harbor/) | Harbor registry behind Traefik, with safe upgrades and backup scripts |
| [`cloudpanel`](/infra-collection/guide/cloudpanel/) | CloudPanel CE v2, installed and updated nightly, with error pages and a maintenance switch |
| [`listmonk`](/infra-collection/guide/listmonk/) | listmonk and PostgreSQL in Docker Compose, updated with a dump first and a rollback |
| [`paperless`](/infra-collection/guide/paperless/) | Paperless-ngx v3 with PostgreSQL and a scanner share in Docker Compose behind Traefik, with a one-time import and updates with a backup first |
| [`tandoor`](/infra-collection/guide/tandoor/) | Tandoor Recipes 2 with PostgreSQL in Docker Compose behind Traefik, with local or S3 media and updates with a backup first |
| [`vaultwarden`](/infra-collection/guide/vaultwarden/) | Vaultwarden, a password vault for the official Bitwarden apps, in Docker Compose behind Traefik, with SQLite or PostgreSQL and updates with a backup first |
| [`mailcow`](/infra-collection/guide/mailcow/) | mailcow dockerized, kept on the latest stable release with a backup before every update, a daily backup, an admin UI limited to allowed networks and an integrated Roundcube kept current |
| [`anubis`](/infra-collection/guide/anubis/) | Anubis proof-of-work bot protection in front of Traefik routers or entrypoints, or mailcow's nginx, with a persistent signing key and a fail-closed design |
| [`waf`](/infra-collection/guide/waf/) | A web application firewall per site in front of Traefik routers or the host's nginx: it logs first, blocks once a site's log is clean, takes exclusions per path and reports what it matched |
| [`pulsix_manager`](/infra-collection/guide/pulsix-manager/) | Pulsix manager, its database and any number of local workers |
| [`pulsix_worker`](/infra-collection/guide/pulsix-worker/) | Any number of remote Pulsix workers, enrolled with one-time tokens |
| [`pulsix_agent`](/infra-collection/guide/pulsix-agent/) | The Pulsix agent on a host, enrolled with a token, with optional removal of Netdata, the Zabbix agent and the Checkmk agent |
| [`fail2ban`](/infra-collection/guide/fail2ban/) | fail2ban on the systemd journal with nftables bans: sshd and repeat offenders |
| [`crowdsec`](/infra-collection/guide/crowdsec/) | CrowdSec agent and its firewall bouncer, which also covers published Docker ports |
| [`nginx`](/infra-collection/guide/nginx/) | nginx from nginx.org, pinned to a stable series, with PHP-pool, proxy and static sites, Let's Encrypt, hardening, Basic auth, rate limits, error pages, optional Anubis and an optional WAF |
| [`varnish`](/infra-collection/guide/varnish/) | Varnish Cache from Varnish Software's repository as a cache in front of the `nginx` role's sites: only what the app marks cacheable, unless a site sets a short microcache, profiles for Shopware 6.7 and TYPO3, stale pages while the app is down, and purges per site with its own token |
| [`backrest`](/infra-collection/guide/backrest/) | Backrest (restic with a web UI) as a systemd service, backing up apps' files and database dumps to an S3 repository, with failure reports and a check of the last good backup |

`fail2ban` and `crowdsec` share one variable, `security_allowlist`, which keeps your management networks from ever being banned. Read [the lockout guard](/infra-collection/guide/security-allowlist/) before you use either.

## Requirements

**Control node**

- `ansible-core` 2.16.0 or newer (`requires_ansible: ">=2.16.0"`). The tests run on the current `ansible-core` release.
- These collections, which `ansible-galaxy` installs together with `noixdev.infra` when you install from a `requirements.yml`:

  | Collection | Version |
  |---|---|
  | `community.docker` | 4.0.0 or newer |
  | `ansible.posix` | 1.5.0 or newer |
  | `community.general` | 8.0.0 or newer |

**Managed servers**

- **Ubuntu 24.04 or 26.04.** These are the releases the roles are tested on; the host roles (`base`, `docker`, `fail2ban`, `crowdsec`, `tailscale`) are tested on both. Other Debian-family releases may work but are not tested.
- systemd, and `python3` for Ansible.
- Root access through `become`.
- The container roles (`traefik`, `portainer`, `dns`, `harbor`, `dashy`, `pulsix_manager`, `pulsix_worker`, `listmonk`, `paperless`, `tandoor`, `vaultwarden`, `anubis`, `waf`, `watchtower`, `teamspeak`) need Docker on the host, so apply `docker` first. The `cloudpanel` role needs Docker only to export its error pages. So does `nginx`, unless it sets `nginx_error_pages: false` and no site uses Anubis. `mailcow` needs Docker too, but installed from Docker's own packages and not with the `docker` role, which would fight mailcow's `update.sh` over Docker's settings (see the [mailcow guide](/infra-collection/guide/mailcow/)).

## Compatibility

The collection is at version 0.x. Variables can still change between minor releases; the [changelog](/infra-collection/reference/changelog/) lists what changed. [Pin a tag](/infra-collection/getting-started/installation/#pin-a-version) in your `requirements.yml` and read the changelog before you move it.

## Next steps

1. [Install the collection](/infra-collection/getting-started/installation/).
2. [Run your first playbook](/infra-collection/getting-started/first-playbook/).
