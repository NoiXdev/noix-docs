---
title: Port forwarding and tunnels
description: Local, dynamic (SOCKS5), and remote forwardings as saved tunnel profiles.
sidebar:
  order: 7
---

Tunnels are saved forwarding profiles per session. Each tunnel has its own SSH connection and an explicit lifecycle — started from the session's context menu or a menu in the sidebar, stopped by you or at quit.

## The three kinds

| Kind | What it does | Spec |
|---|---|---|
| **Local** | Connects a local port to a target reachable from the server — the classic `ssh -L`. | `localPort:host:remotePort` |
| **Dynamic (SOCKS5)** | Serves a SOCKS5 proxy on a local port that tunnels through the SSH server — the classic `ssh -D`. | a local port |
| **Remote** | Brings the server's port to this Mac — the classic `ssh -R`. | `remotePort:host:localPort` |

## Managing profiles

Create, edit, and remove profiles in the session's context menu (or the tunnels sheet). Profiles are stored per session; deleting a session stops its forwardings.

## Starting and stopping

- Start a profile from the session's context menu.
- A running tunnel **reconnects with backoff** when the underlying connection breaks.
- The state is visible in the sidebar; when a start cannot proceed, there is a row with the reason behind the alarm.
- Stop a tunnel from the same menu. Tunnels are stopped at quit, before the windows are torn down.

## Automatic start

A profile can be brought up automatically **at app start** or **at login** (a login item). The state can be shown in the Dock as well.

## From the command line

Tunnels can also be created, listed, edited, removed, and — in the foreground, the way `ssh -L` does — started from `macscp-cli`:

```bash
macscp-cli tunnels add prod-db --session prod --local 5432:127.0.0.1:5432
macscp-cli tunnels start prod-db --session prod
```

See [Command line](/macscp/reference/command-line/) for the full reference.
