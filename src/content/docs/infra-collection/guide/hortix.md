---
title: hortix
description: The hortix role runs Hortix as hub, agent, all-in-one or standalone agent in Docker Compose, with its configuration from variables, reloaded or restarted as each change needs, the web interface behind Traefik, and agents enrolled by token or from a hub in the same inventory.
sidebar:
  order: 32.7
---

The `hortix` role runs [Hortix](/hortix/getting-started/introduction/), backups of labelled Docker containers, as one compose project in `hortix_dir` (`/opt/hortix`). One role covers every way Hortix runs: a hub with its web interface, agents on other hosts that report to it, both in one container on a single host, or a standalone agent without a hub. Hortix's own configuration comes from `hortix_config` as it is; the role writes it, has Hortix check it, and then reloads Hortix or recreates its container, whichever the change needs. A run with nothing to do changes nothing.

Hortix is a release candidate (`1.0.0-rc.1`); the role follows its releases.

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. A hub with a web interface also needs the [`traefik`](/infra-collection/guide/traefik/) role (or a Traefik of your own with an external Docker network).

## Modes

| `hortix_mode` | Runs | Use it for |
|---|---|---|
| `all-in-one` (default) | hub and an agent for this host in one container | one host that backs up its own containers |
| `hub` | web interface, API and the gateway agents connect to | the centre of several hosts |
| `agent` | backs up this host's labelled containers for a hub | every other host of a hub |
| `standalone` | an agent without a hub, everything from `hortix_config` | a single host with keys of its own and no web interface |

An agent of a hub gets its targets, policies and keys from the hub; its own `hortix_config` holds only agent settings. Which containers are backed up is set on the containers themselves, with [labels](/hortix/guide/labels/).

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `hortix_mode` | `all-in-one` | `hub`, `agent`, `all-in-one` or `standalone`. |
| `hortix_version` | pinned release | Hortix tag, `X.Y.Z` or `X.Y.Z-rc.N`; no `latest`. A lower version than the installed one is refused. |
| `hortix_config` | `{}` | Hortix's configuration file, see [Configuration and secrets](#configuration-and-secrets). |
| `hortix_secrets` | `{}` | Name to value: each one a file `/run/secrets/<name>` in the container. Keep the values in a vault. |
| `hortix_env` | `{}` | Name to value: the container's environment, for `${NAME}` in `hortix_config`. |
| `hortix_secret_key` | required (hub, all-in-one) | 64 hex characters (`openssl rand -hex 32`). Seals what the hub stores; it never changes. Keep it in a vault. |
| `hortix_host` | `""` | Host name of the web interface through Traefik; empty: no route. |
| `hortix_traefik_entrypoint` | required with a host | Entrypoint of that route, one only a VPN reaches, for example. |
| `hortix_grpc_bind` | `[]` | Host addresses the agent gateway is published on; required for a hub. |
| `hortix_grpc_public_addr` | `""` | `host:port` the agents dial; required with `hortix_grpc_bind`. |
| `hortix_hub_url` | `""` | agent: the hub's `hortix_grpc_public_addr`. |
| `hortix_enroll_hub` | `""` | agent: a hub of the same inventory where the role makes the enrollment token. |
| `hortix_enroll_token` | `""` | agent: a token from `hortix token create` on the hub instead. |

See the [variable reference](/infra-collection/reference/variables/#hortix) for the full list.

## Examples

A single host that backs up its own containers, with the web interface on an internal entrypoint:

```yaml
- hosts: backup
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.traefik
    - role: noixdev.infra.hortix
      vars:
        hortix_secret_key: "{{ vault_hortix_secret_key }}"
        hortix_host: hortix.example.test
        hortix_traefik_entrypoint: internal
        hortix_config:
          targets:
            - id: offsite
              name: Offsite
              type: s3
              s3:
                endpoint: s3.example.test
                bucket: backups
                access_key: "${S3_ACCESS_KEY}"
                secret_key_file: /run/secrets/s3_secret
          policies:
            - id: nightly
              name: Nightly
              default: true
              schedule: "0 3 * * *"
              targets: [offsite]
              retention: {keep_daily: 7, keep_weekly: 4}
        hortix_secrets:
          s3_secret: "{{ vault_hortix_s3_secret }}"
        hortix_env:
          S3_ACCESS_KEY: backup
```

A hub with agents on other hosts. The gateway is published on the hub's VPN address; the agents make their token on the hub themselves:

```yaml
- hosts: hortix_hub
  become: true
  roles:
    - role: noixdev.infra.hortix
      vars:
        hortix_mode: hub
        hortix_secret_key: "{{ vault_hortix_secret_key }}"
        hortix_host: hortix.example.test
        hortix_traefik_entrypoint: internal
        hortix_grpc_bind: ["192.0.2.10"]
        hortix_grpc_public_addr: 192.0.2.10:8443
        hortix_config: "{{ hortix_hub_config }}"

- hosts: hortix_agents
  become: true
  roles:
    - role: noixdev.infra.hortix
      vars:
        hortix_mode: agent
        hortix_hub_url: 192.0.2.10:8443
        hortix_enroll_hub: hub1
```

A standalone agent with keys of its own:

```yaml
- hosts: single
  become: true
  roles:
    - role: noixdev.infra.hortix
      vars:
        hortix_mode: standalone
        hortix_config:
          targets: "{{ hortix_targets }}"
          policies: "{{ hortix_policies }}"
          encryption:
            recipients: ["age1..."]
```

## Configuration and secrets

`hortix_config` is written to `hortix.yml` as it is, in [Hortix's schema](/hortix/reference/configuration/): targets, policies, notifications, users, credentials, encryption, agent and hub settings. No secret may appear in it literally. Point a field at a file of `hortix_secrets` with its `_file` form (`secret_key_file: /run/secrets/s3_secret`), or at a value of `hortix_env` with `${NAME}`. The files and the environment file are root-owned with mode 0600.

The role sets a few values through the environment itself (public addresses, agent name, hub address, `hortix_timezone`, the secret key and the enrollment token); they win over the file, and `hortix_env` may not set them. Hortix keeps its data in the data volume at `/var/lib/hortix`: `hub.data_dir` and `agent.data_dir` must be that or unset, anything else is refused, because data outside the volume is lost when the container is recreated.

Every run writes the files to a staging directory first and has the target version of Hortix check them, with the same environment, secrets and files the real container gets. A configuration Hortix refuses, such as a secret that is no longer set but still named in `hortix_config` or an unknown time zone, stops the run with Hortix's message, and Hortix keeps running on the files it has.

## Reload or restart

Hortix takes some changes while it runs and needs a restart for others. The role compares the old and the new configuration:

- **Hub and all-in-one** reload targets, policies, notifications, users, credentials, `encryption.recipients`, `encryption.keep_private_key`, `hub.missed_grace` and `hub.metrics_token_file`.
- **A standalone agent** reloads targets, policies, credentials, `encryption.recipients`, `encryption.keep_private_key` and `agent.timezone`.
- **An agent of a hub** takes its policy from the hub; any change of its own settings restarts it.

The run waits until Hortix confirms the reload; a reload Hortix does not take fails the run, and the next run recreates the container. Every other change recreates the container, and the run names the settings that caused it. So does a changed secret, the version or a setting of the role. A reload interrupts nothing. A recreated agent gets two minutes to finish a running backup, so it can start again the containers it stopped for it.

## Web interface and gateway

The web interface runs behind Traefik at `hortix_host` on `hortix_traefik_entrypoint`; Traefik terminates TLS. Put it on an entrypoint only a VPN reaches. Hortix limits failed logins per user account. `hortix_bind` publishes the interface on host addresses as well, `127.0.0.1` for an SSH tunnel for example.

The gateway the agents dial (port 8443) uses Hortix's own certificate authority with mutual TLS. It is published only on `hortix_grpc_bind`, and it must never go through a proxy that terminates TLS.

## Enrollment

An agent enrolls once, while it has no identity yet. Either:

- set `hortix_enroll_hub` to the hub's host in the same inventory (set up by this role), and the role makes a token there for this one agent, valid for an hour; or
- set `hortix_enroll_token` to a token from `hortix token create` on the hub.

The token is used for the first start only and never appears in the output. An agent that does not enroll in `hortix_start_timeout` seconds (an expired token, a wrong hub address) fails the run with the hub's address and its last log line, and its container is removed, since it holds the token; the next run with a new token enrolls it. A run in check mode makes no token.

## Secret key, first admin and keys

`hortix_secret_key` seals what the hub stores, its certificate authority included. The role notes a fingerprint of it and refuses a different key before any change. On a hub the role did not set up, it first checks that the key opens the hub's data.

Without `users` in `hortix_config`, Hortix logs a setup token on its first start (`docker compose logs hortix` in `hortix_dir`, the line with `setup_token`); open `/setup` with it to create the first admin. Users in `hortix_config` with a `password_file` need no setup.

Hortix encrypts every archive to the hub's own key and to `encryption.recipients`. The web interface shows the hub's private key once; store it somewhere safe. Without it, or the identity of a recipient, no archive can be restored. On a hub every agent uses the same keys. A key of its own per host takes a hub or all-in-one per host, or a standalone agent, each with its own `encryption.recipients` in host variables.

## Updates

A newer `hortix_version` pulls the image and recreates Hortix; the data volume stays. A lower version than the installed one is refused before any change. The role does not back up Hortix's own data volume (the hub's database, the agents' identities); have another backup pick it up.

## Check mode

`--check` shows which files would change and touches nothing: no token, no file, no container.
