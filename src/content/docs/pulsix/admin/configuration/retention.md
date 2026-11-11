---
title: Retention
description: How long metrics, job logs and audit events are kept.
sidebar:
  order: 4
---

Retention will be set per organization. The app has no retention setting yet; the
note below says what applies today.

:::note[What is in place today]
Metric readings are kept **90 days** for the whole installation, and every graph is
drawn from those readings directly. The per-organization settings and the coarser
long-term tiers in the table below are the plan, not the current behaviour; job logs,
alert history and audit events are unaffected by this and keep their own rules.
:::

| Data | Default | Range |
|---|---|---|
| Raw metric samples | 30 days | 7–90 days |
| 5-minute aggregates | 90 days | 30–365 days |
| Hourly aggregates | 365 days | 90 days–3 years |
| Job logs | 90 days | 30–365 days |
| Alert history | 365 days | 90 days–3 years |
| Audit events | unlimited | — |

Graphs pick the finest resolution available for the requested range, so a one-year
graph is served from hourly aggregates and a one-hour graph from raw samples.

Expired data is removed by a nightly job. Reducing retention frees space at the next
run; increasing it only affects data collected from then on.

:::note[Availability]
Per-organization retention and the aggregate tiers ship with a later v0.3 release.
:::
