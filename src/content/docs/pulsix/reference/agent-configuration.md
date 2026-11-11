---
title: Agent configuration
description: How the agent is configured today, and what is still to come.
sidebar:
  order: 1
---

The install script writes the agent's configuration and you rarely need to touch it.
The agent reads its settings from environment variables, which the systemd unit loads
from one file.

:::caution[Not available yet]
There is no `agent.yaml` file. Secrets for local checks, static checks defined on the
host and the `script` plugin are not in the app yet — see [Check plugins](/pulsix/reference/check-plugins/).
The agent runs on Linux with systemd only.
:::

## Files

| What | Path |
|---|---|
| Settings (written by the installer, owner-only) | `/etc/pulsix/agent.env` |
| Service unit | `/etc/systemd/system/pulsix-agent.service` |
| Identity (certificate, key, CA, metadata) | `/etc/pulsix/` |

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `PULSIX_MANAGER_ADDR` | required | The manager as `host:port`, without a scheme |
| `PULSIX_ENROLL_TOKEN` | none | The one-time token. Only used on the first start, while the agent has no identity |
| `PULSIX_AGENT_NAME` | the host name | The name the agent presents, at most 64 characters |
| `PULSIX_MANAGER_SERVER_NAME` | the address host | The name to verify the manager's certificate against, if it differs from the address |
| `PULSIX_DATA_DIR` | `/etc/pulsix` | Where the agent keeps its identity |
| `PULSIX_HEARTBEAT_INTERVAL` | `30s` | How often the agent reports in; limited to 5 seconds to 10 minutes |
| `PULSIX_FACTS_INTERVAL` | `6h` | How often the agent re-collects host facts; limited to 30 minutes to 24 hours |
| `PULSIX_CONFIG_INTERVAL` | `60s` | Safety-net interval for check configuration; limited to 30 seconds to 10 minutes |

Intervals are written as durations such as `30s` or `10m`. A value outside the limits
is moved to the nearest limit.

Restart the service after editing: `systemctl restart pulsix-agent`.

## Certificates

Certificates are renewed automatically at two thirds of their lifetime. Revoke a
host's agent from the Agents page (*Revoke…*); its certificate is then refused at
once and the host stops being monitored.
