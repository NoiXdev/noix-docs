---
title: Operations
description: Backups, upgrades, high availability and scaling.
sidebar:
  order: 3
---

## Backups

A complete backup consists of

1. a dump of the database service,
2. the master key (`PULSIX_MASTER_KEY` from `.env`),
3. the internal certificate authority, exported with `pulsix-manager backup` (also
   contains the master-key-encrypted secrets bundle).

```bash
docker compose exec db pg_dump -U pulsix pulsix | gzip > pulsix-$(date +%F).sql.gz
docker compose exec manager /pulsix-manager backup > pulsix-ca-$(date +%F).tar
```

Restoring without the master key leaves every stored secret unreadable; restoring
without the CA forces every agent and worker to enrol again.

## Upgrades

Pull the new image and restart. Schema migrations run automatically at start and are
additive. Read the [changelog](/pulsix/reference/changelog/) for notes on a release.
Some releases briefly take a write lock on alert history while migrating; on a large,
long-running installation this can make the first start after an upgrade take
noticeably longer, with alerting paused for its duration, so budget a few extra
minutes rather than assuming a hang. Agents update themselves from the worker once
agent self-update is enabled (v0.3 later item); until then, re-run the install
script.

## High availability

The manager is stateless: run several manager containers behind a load balancer
against the same database. Exactly one instance runs the scheduler and alert sweeper
at a time; takeover happens automatically when that instance stops. Workers are
redundant per zone. Database high availability is the responsibility of the
operator (managed database service, streaming replication).

:::note[Availability]
Multi-instance managers and worker takeover ship with v0.6.
:::

## Monitoring Pulsix itself

`GET /healthz` returns `200` when the manager can reach the database. The manager
exposes its own metrics (ingest rate, queue depth, worker and agent counts) under
*Instance settings → Health*.
