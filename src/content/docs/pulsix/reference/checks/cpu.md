---
title: CPU check
description: The CPU check reports how busy the host's processors are and its load averages.
sidebar:
  label: CPU
  order: 10
---

The CPU check reports how much of the host's processor time is in use and, where the
system has them, the 1-, 5- and 15-minute load averages. Its plugin is `cpu`, and it runs
on the host's own agent. Every new organization starts with it, checking every 60 seconds.
In the check form's plugin picker it is called *CPU*.

## When to use it

- To see when a host is busy for a long time, and to raise an alert on it. The starter
  rule already does this for every host.
- To compare the load average with the number of processors, which tells you whether
  work is waiting for a processor.

The check only reads. It does not show which program uses the processor.

## Platforms

| System | What it reports |
|---|---|
| Linux | `cpu.used_pct`, `cpu.load1`, `cpu.load5`, `cpu.load15` |
| macOS | `cpu.used_pct`, `cpu.load1`, `cpu.load5`, `cpu.load15` |
| Windows | `cpu.used_pct` only. Windows has no load average, so the three load readings are not reported at all |

A rule on a load reading has nothing to judge on a Windows host. Nothing needs to be
installed, and the agent needs no extra privileges.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

No parameters.

### In the web interface

The check every organization starts with covers all hosts. To change how often it runs,
edit it under **Checks**; to run it more often on one host only, add a check with the
same key bound to that host:

- **Plugin:** *CPU*
- **Key:** `cpu`
- **Interval (seconds):** `15`
- **Binds to:** the host

The narrower definition wins on that host (see [Which definition
wins](/pulsix/user/monitoring/#which-definition-wins)).

### In agent.yaml

```yaml
checks:
  local-cpu:
    plugin: cpu
    interval_seconds: 30
```

Leave `params` out: the plugin takes none, and an empty `params:` is refused. The rules
for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `cpu.used_pct` | the host | % (number) | Share of processor time in use, all processors together, 0 to 100 |
| `cpu.load1` | the host | number | Load average over the last minute |
| `cpu.load5` | the host | number | Load average over the last 5 minutes |
| `cpu.load15` | the host | number | Load average over the last 15 minutes |

- `cpu.used_pct` is measured over a short sample of 0.2 seconds each time the check runs,
  not averaged over the whole interval. A single high value is therefore normal; use a
  duration or `avg(cpu.used_pct, 10m)` in a rule to judge a longer stretch.
- A load average is the number of processes running or waiting to run, averaged over
  the period. It is not a percentage: compare it with the host's processor count, for
  example with `fact("cpu_count")` in a rule.
- The load averages and `cpu.used_pct` are read separately. If one cannot be read, the
  other still reports.

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| CPU usage warning | `cpu.used_pct >= 90` for 15 minutes | warn |

It has no clear value: it clears as soon as the reading is below 90 again. You can change
its threshold, duration and whether it is on; see [Starter
rules](/pulsix/user/rules-and-states/#starter-rules). There is no rule on the load
averages.

## Errors

A reading that cannot be taken shows *collection failed* with one of these reasons,
followed by what the system answered:

- "cpu: used percent: …" for `cpu.used_pct`;
- "cpu: load average: …" for the three load readings.

Both point to a problem reading the system's own figures, which is rare. See [When a
reading cannot be taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**Load higher than the processor count.** An expression rule on `cpu.load5`:

```
cpu.load5 > fact("cpu_count")
```

with a duration of 15 minutes and severity *warn*. It does not match on Windows hosts,
which report no load average.

**A sustained peak, judged on the average.** An expression rule with severity *crit*:

```
avg(cpu.used_pct, 30m) >= 95
```

## Related pages

- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Memory check](/pulsix/reference/checks/memory/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Rule expression syntax](/pulsix/reference/rule-expression-syntax/)
- [Monitoring: changing what is measured](/pulsix/user/monitoring/#changing-what-is-measured)
