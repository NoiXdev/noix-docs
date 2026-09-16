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

## Network

- Browsers and the API reach the manager over HTTPS (port 443 on your proxy).
- Workers connect **to** the manager on the worker port (default 8444). Nothing
  connects to a worker from the outside.
- Agents connect **to** a worker of their zone on the agent port (default 8443).
  Hosts need no inbound port and work behind NAT.
- Outgoing SMTP from the manager for invitations, alerts and status-page mails.
- Workers need SSH access to the hosts they manage with Ansible, optionally through
  a jump host.

## Agent hosts

The agent is a single static binary with no dependencies.

| Operating system | Architectures | Service manager |
|---|---|---|
| Linux (Debian, Ubuntu, RHEL family, Alpine, Raspberry Pi OS) | amd64, arm64 | systemd |
| Windows Server 2019 or newer, Windows 10/11 | amd64 | Windows service |
| macOS 13 or newer | arm64, amd64 | launchd |

Memory footprint is under 50 MB; CPU use is negligible outside of check execution.
