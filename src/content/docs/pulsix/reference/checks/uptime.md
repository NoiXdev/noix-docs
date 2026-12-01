---
title: Uptime check
description: The uptime check reports how long the host has been running since it last started.
sidebar:
  label: Uptime
  order: 14
---

The uptime check reports the time since the host last started. Its plugin is `uptime`,
and it runs on the host's own agent. Every new organization starts with it, checking
every 5 minutes. In the check form's plugin picker it is called *Uptime*.

## When to use it

- To notice a host that restarted unexpectedly: its uptime drops back to a few minutes.
- To find hosts that have not been restarted for a long time, for example after kernel
  updates.

The check only reads. It does not say why a host restarted.

## Platforms

The check runs on Linux, macOS and Windows and reports the same reading on each. Nothing
needs to be installed.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

No parameters.

### In the web interface

The check every organization starts with covers all hosts. To catch restarts sooner on
important hosts, add a check with the same key bound to their group:

- **Plugin:** *Uptime*
- **Key:** `uptime`
- **Interval (seconds):** `60`
- **Binds to:** the group

### In agent.yaml

```yaml
checks:
  local-uptime:
    plugin: uptime
    interval_seconds: 60
```

Leave `params` out: the plugin takes none, and an empty `params:` is refused. The rules
for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `uptime.seconds` | the host | seconds (number) | Time since the host last started |

The graph rises steadily and falls back to almost zero at each restart.

## Default rules

No default rules. Useful rules:

| Condition | Severity | Meaning |
|---|---|---|
| `uptime.seconds < 900` | warn | The host started within the last 15 minutes |
| `uptime.seconds > 7776000` | warn | The host has not been restarted for 90 days |

A rule on a recent restart only matches while the uptime is below its threshold, so pick
a threshold of at least two intervals of the check; otherwise a restart can fall between
two readings unseen.

## Errors

If the uptime cannot be read, `uptime.seconds` shows *collection failed* with the reason
"uptime: …", followed by what the system answered. See [When a reading cannot be
taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**A restart nobody planned.** Keep the check at its 5-minute interval and add a form rule
on `uptime.seconds` below `900`, severity *warn*. After a restart the host shows *warn*
for the first 15 minutes and then turns *ok* again by itself.

**Hosts waiting for a restart.** A form rule on `uptime.seconds` above `7776000` (90
days), severity *warn*, lists every host that has been running longer than that.

## Related pages

- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [When a host goes quiet](/pulsix/user/monitoring/#when-a-host-goes-quiet)
