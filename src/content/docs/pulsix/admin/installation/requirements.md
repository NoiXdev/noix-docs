---
title: Requirements
description: Hardware, network and software requirements for a Pulsix installation.
sidebar:
  order: 1
---

## Manager host

| Hosts monitored | CPU | Memory | Disk (database) |
|---|---|---|---|
| up to 100 | 2 cores | 4 GB | 20 GB |
| up to 1 000 | 4 cores | 8 GB | 100 GB |
| up to 5 000 | 8 cores | 16 GB | 500 GB |

Disk usage is driven by metric retention. The defaults keep raw samples for 30 days
and hourly aggregates for one year; see
[Retention](/pulsix/admin/configuration/retention/) to tune this.

Software: a container runtime with Compose support (Docker Engine 24 or newer, or a
compatible runtime) and a reverse proxy that terminates TLS (Traefik, Caddy, nginx).

## Worker host

Workers run as containers, with the same runtime requirement as the manager host;
the default worker runs next to the manager. To stop a playbook run when it is
cancelled or ends, a worker needs a host kernel from late 2019 or newer (version 5.3
or later), and a runtime that lets containers use the system calls for it: Docker
Engine 24 does by default, and a compatible runtime with a stricter security profile
may not. On a host without them a worker refuses to start: it exits right away and
logs an error that names the missing support, so the worker shows as offline until
the host or the runtime is changed.

## Network

- Browsers and the API reach the manager over HTTPS (port 443 on your proxy).
- Workers connect **to** the manager on the worker port (default 8444). Nothing
  connects to a worker from the outside.
- Agents connect **to** a worker of their zone on the agent port (default 8443).
  Hosts need no inbound port and work behind NAT.
- Outgoing SMTP from the manager for invitations, alerts and status-page mails.
- Workers need SSH access to the hosts they manage with Ansible, optionally through
  a jump host.
- Workers need outbound HTTPS to galaxy.ansible.com, or to the git hosts the
  repositories' requirements files name, unless every source is vendored into the
  repository. Plan disk for up to three installs per repository on each worker.

## Agent hosts

The agent is a single static binary with no dependencies.

| Operating system | Architectures | Service manager |
|---|---|---|
| Linux (Debian, Ubuntu, RHEL family, Alpine, Raspberry Pi OS) | amd64, arm64 | systemd |
| Windows Server 2019 or newer, Windows 10/11 | amd64 | Windows service |
| macOS 13 or newer | arm64, amd64 | launchd |

Memory footprint is under 50 MB; CPU use is negligible outside of check execution.
