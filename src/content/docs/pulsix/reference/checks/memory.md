---
title: Memory check
description: The memory check reports how much of the host's memory and swap is in use.
sidebar:
  label: Memory
  order: 11
---

The memory check reports the share of the host's memory in use, the memory still
available, and the share of swap in use. Its plugin is `memory`, and it runs on the host's
own agent. Every new organization starts with it, checking every 60 seconds. In the check
form's plugin picker it is called *Memory*.

## When to use it

- To raise an alert when a host runs short of memory. The starter rules already do this
  for every host.
- To see a host start using swap, which usually means it is short of memory.

The check only reads. It does not show which program uses the memory.

## Platforms

The check runs on Linux, macOS and Windows and reports the same three readings on each.
Nothing needs to be installed, and the agent needs no extra privileges.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

No parameters.

### In the web interface

The check every organization starts with covers all hosts. To change how often it runs,
edit it under **Checks**. To run it more often on a monitoring group, add a check with the
same key bound to that group:

- **Plugin:** *Memory*
- **Key:** `memory`
- **Interval (seconds):** `30`
- **Binds to:** the group

### In agent.yaml

```yaml
checks:
  local-memory:
    plugin: memory
    interval_seconds: 30
```

Leave `params` out: the plugin takes none, and an empty `params:` is refused. The rules
for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `mem.used_pct` | the host | % (number) | Share of the host's memory in use |
| `mem.available_bytes` | the host | bytes (number) | Memory available for programs without swapping |
| `swap.used_pct` | the host | % (number) | Share of swap in use |

Memory and swap are read separately. If swap cannot be read, the two memory readings
still report, and the other way round.

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| Memory usage warning | `mem.used_pct >= 90` for 10 minutes | warn |
| Memory usage critical | `mem.used_pct >= 97` for 5 minutes | crit |

Neither has a clear value: each clears as soon as the reading is below its threshold
again. You can change thresholds, durations and whether they are on; see [Starter
rules](/pulsix/user/rules-and-states/#starter-rules). There is no rule on swap.

## Errors

A reading that cannot be taken shows *collection failed* with one of these reasons,
followed by what the system answered:

- "memory: virtual memory: …" for `mem.used_pct` and `mem.available_bytes`;
- "memory: swap: …" for `swap.used_pct`.

See [When a reading cannot be taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**Little memory left in absolute terms.** On a large host, 90 % used can still leave many
gigabytes free. A form rule on `mem.available_bytes` below `1000000000` (1 GB) for
5 minutes, severity *warn*, judges what is actually left.

**A host that keeps swapping.** An expression rule with severity *warn*:

```
avg(swap.used_pct, 30m) >= 50
```

## Related pages

- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [CPU check](/pulsix/reference/checks/cpu/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Rule expression syntax](/pulsix/reference/rule-expression-syntax/)
- [Monitoring: changing what is measured](/pulsix/user/monitoring/#changing-what-is-measured)
