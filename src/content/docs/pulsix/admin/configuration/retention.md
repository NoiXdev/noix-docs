---
title: Retention
description: How long metrics, job logs and audit events are kept.
sidebar:
  order: 4
---

How long Pulsix keeps measurements is set in two steps: the operator sets the longest
time for the whole installation, and each organization can choose a shorter one.

## Measurements and state history

The **maximum** for the installation is the variable `PULSIX_SAMPLE_RETENTION`: a
whole number of days from 7 to 365, default 90 (see [Environment
variables](/pulsix/admin/configuration/environment-variables/)). An invalid value stops
the server from starting.

- The value is applied every time the server starts, and after a restore. A restore reads
  it from its own environment, so give `restore` the same value as the server (the
  Compose file passes it to both). If applying it fails, the server does not start.
- **Lowering it deletes the older data**: measurements and state history older than the
  new maximum are removed right after the next start, at the latest within a day.
  Raising it does not bring deleted data back.
- **Before upgrading**, if you changed the 90-day retention by hand in the database, set the variable to that value: the first start replaces the policy with the variable's value (90 by default) and the database then drops the older data.
- Every Pulsix server instance must use the same value. With different values each start
  would reset the retention to that instance's value.

An organization admin can choose **30, 90 or 365 days** under *Settings → Organization →
General → Monitoring*, *Keep measurements for*, or keep the installation's default. What
an organization keeps is the smaller of its choice and the maximum; a choice above the
maximum is kept but has no effect until the maximum is raised.

Once an hour the server deletes the older measurements and state history of every
organization that keeps less than the maximum. The first run is an hour after the server
starts. It deletes in small batches with short pauses and stops after two minutes, so a
large amount, for example after lowering a choice, is removed over several runs
(hours). Data that arrives late and is older than what has already been cleaned up is
removed at the next daily full pass.

Not affected: alerts and their history, the activity log, the current values of checks
and items. Forgetting items is separate ([`PULSIX_ITEM_EXPIRY`](/pulsix/admin/configuration/environment-variables/)).

Graphs are drawn from the stored measurements; the ranges 30 days and 90 days are offered
when the organization keeps that long.

:::note[Planned]
These are the plan, not the current behaviour: 5-minute and hourly aggregates (and
graphs over 365 days), and retention settings for job logs, alert history and audit events.
Job logs, alerts and their history, and audit events are not removed automatically today.

| Data | Default | Range |
|---|---|---|
| 5-minute aggregates | 90 days | 30–365 days |
| Hourly aggregates | 365 days | 90 days–3 years |
| Job logs | 90 days | 30–365 days |
| Alert history | 365 days | 90 days–3 years |
| Audit events | unlimited | — |
:::
