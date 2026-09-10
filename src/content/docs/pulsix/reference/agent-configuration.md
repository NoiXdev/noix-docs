---
title: Agent configuration
description: The agent's local configuration file, secrets and static checks.
sidebar:
  order: 1
---

The install script writes the configuration file and you rarely need to touch it.
Two things live only here: **secrets** for local checks and, optionally, **static
checks** that are not managed from the interface.

| Operating system | Path |
|---|---|
| Linux | `/etc/pulsix/agent.yaml` |
| Windows | `C:\ProgramData\Pulsix\agent.yaml` |
| macOS | `/Library/Application Support/Pulsix/agent.yaml` |

```yaml
# Address of the zone worker (set by the installer)
server: fra-1.pulsix.example.com:8443

# Credentials for local checks. Referenced by name from the interface;
# values never leave this host.
secrets:
  pg_main:
    dsn: "postgres://monitor:***@localhost/postgres"
  mysql_shop:
    user: monitor
    password: "***"
  nginx_status:
    url: http://127.0.0.1/nginx_status

# Optional static checks, in addition to what the interface pushes
checks:
  - plugin: script
    command: /usr/local/lib/pulsix/check_backup.sh
    interval: 1h
    timeout: 60s

# Optional
log_level: info
data_dir: /var/lib/pulsix-agent
```

Restart the service after editing: `systemctl restart pulsix-agent`,
`Restart-Service pulsix-agent`, or `launchctl kickstart -k system/dev.noix.pulsix.agent`.

## Secret references

A check configured in the interface names a secret, for example `secret: pg_main`.
The agent reports which secret names exist so the interface can warn when a check
references a missing one. It never reports values.

## Script checks

Scripts must live in an allow-listed directory (`/usr/local/lib/pulsix` by default;
`script_dirs:` extends it). Output formats:

- **Plugin protocol**: exit code 0 ok, 1 warning, 2 critical, 3 unknown; first line
  is the message; optional performance data after `|`.
- **JSON**: `{"items": [{"key": "backup", "state": "ok", "message": "…",
  "metrics": {"age_hours": 5}}]}` for several items in one run.

## Certificates

Certificates are renewed automatically at two thirds of their lifetime. Revoke a
host's certificate from the host page (*Agent → Revoke*); the agent then stops
sending and shows the reason in its log.
