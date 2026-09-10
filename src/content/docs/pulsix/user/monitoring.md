---
title: Monitoring and checks
description: Checks, the rule engine, discovery, monitoring groups and graphs.
sidebar:
  order: 5
---

## How monitoring is organized

1. **Check plugins** are built in: CPU, memory, disks, services, processes, SMART,
   containers, database servers, web servers, scripts, and remote checks (ping, TCP,
   HTTP, TLS, DNS, SNMP). See the
   [plugin reference](/pulsix/reference/check-plugins/).
2. **Check definitions** say which plugin runs with which parameters and how often,
   and are bound to a host, a monitoring group or the whole organization. Pulsix
   ships default sets (*Linux base*, *Windows base*, *macOS base*, *PostgreSQL*,
   *Web server*, …) that you can edit, copy or disable.
3. **Discovery** finds items automatically: mounts, services, interfaces, containers,
   databases. Each becomes its own line in the check table with inherited rules; you
   can ignore items or adjust them individually.
4. **Rules** turn metrics into states.

## Rules and states

States are *ok*, *warning*, *critical* and *unknown* (no data). A rule says: this
metric, this operator, this value, for this long, gives this state. Rules are
inherited along a fixed order, and the most specific wins:

```
item  >  host  >  monitoring group  >  organization default  >  plugin default
```

Every host page has an *Effective rules* view that shows, per item, which rule
applies and where it comes from.

The rule editor has two modes. **Form** covers the usual case (metric, operator,
value, duration, severity, an optional *clear below* value against flapping).
**Expression** is for combined conditions, for example
`avg(disk.used_pct, 5m) >= 90 or disk.days_until_full < 7`. Both produce the same
rule; you can switch back and forth.

## Monitoring groups

A monitoring group collects hosts by a **tag selector** (`role = db and env = prod
and zone in (fra, hel)`) plus manually added members, and carries check definitions,
rules, notification routes, maintenance windows and a status-page mapping. New hosts
with matching tags join automatically. Monitoring groups are independent of inventory
groups; use whichever fits, or both.

The selector syntax is documented in the
[reference](/pulsix/reference/selector-syntax/).

## Graphs

Every metric is stored as a time series. Host pages show CPU, memory, disk and
network for the last 24 hours by default, with any range up to the retention limit.
Dashboards show fleet-wide load and a state heat map of all hosts.

## Custom checks

The *script* plugin runs a command on the host and reads either the classic
plugin protocol (exit code 0/1/2/3 plus performance data, compatible with existing
`check_*` plugins) or a JSON document with several items and metrics. Scripts are
configured in the interface or in the agent's local configuration; credentials are
referenced by name from the local secrets file.

:::note[Availability]
Agent, checks, discovery, rules and graphs ship with v0.3.
:::
