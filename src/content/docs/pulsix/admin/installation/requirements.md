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

Disk usage is driven mostly by metric history. Metric readings are kept for 90 days by default (`PULSIX_SAMPLE_RETENTION` sets the maximum);
see [Retention](/pulsix/admin/configuration/retention/).

Software: a container runtime with Compose support (Docker Engine 24 or newer, or a
compatible runtime) and a reverse proxy that terminates TLS (Traefik, Caddy, nginx).

Pages in the app update by themselves, over a long-lived connection to the manager. The
proxy must pass such streaming responses through without buffering or compressing them,
and must keep an idle connection open for at least 60 seconds. The bundled proxy already
does this. If yours does not, pages still update, only on a slower schedule.

If the database address sets no connect timeout, the manager uses 10 seconds.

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
- Agents connect **to** the manager directly, on the same port (default 8444). The
  agent installation downloads the agent from the manager's public URL. Hosts need
  no inbound port and work behind NAT.
- Outgoing SMTP from the manager for invitations, account e-mails and alert e-mails.
- Workers need SSH access to the hosts they manage with Ansible, optionally through
  a jump host.
- Workers need outbound HTTPS to galaxy.ansible.com, or to the git hosts the
  repositories' requirements files name, unless every source is vendored into the
  repository. Plan disk for up to three installs per repository on each worker.

## Time

Keep the clocks of the manager host and the database host in sync, with a time
service such as NTP. The manager judges by its own clock when a sign-in expires and
how long the five minutes after a second factor last. A manager whose clock runs a few
minutes behind keeps those open longer by that much; one that runs ahead asks for the
second factor again sooner.

## Agent hosts

The agent is a single static binary with no dependencies.

| Operating system | Architectures | Service manager |
|---|---|---|
| Linux with systemd | amd64, arm64 | systemd |

Agents for Windows and macOS are planned; the app does not have them yet.

Memory footprint is under 50 MB; CPU use is negligible outside of check execution.
