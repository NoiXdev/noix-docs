---
title: Retention
description: How long metrics, job logs and audit events are kept.
sidebar:
  order: 4
---

Retention is set per organization under *Settings → Retention*.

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
Metric retention ships with v0.3.
:::
