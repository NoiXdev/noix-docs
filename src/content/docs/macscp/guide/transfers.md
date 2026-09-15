---
title: Transfers
description: The transfer queue — parallel transfers, conflict handling, resume, bandwidth limits, and cancelling.
sidebar:
  order: 4
---

Transfers land in a queue at the bottom of the tab. The queue starts transfers in the order you asked for them, runs several in parallel, and keeps going across folders recursively.

## Starting a transfer

Drag between the panes, drag into the Finder, press **␣**, or use the three-dot menu. A transfer between two different protocols in the same window works the same way — SFTP to S3, S3 to WebDAV, and so on. On S3, a bucket row is not a file: a bucket row opens, nothing else, and every transfer entry point asks the same scope, so a bucket downloads nothing.

## The queue

- **Parallel transfers**, FIFO start order.
- Each row shows the transfer's progress; its **tooltip or right-click menu** shows and copies the full source and destination path, and a setting shows both permanently in every row.
- **Cancel** a single transfer from its row, or **cancel all** at once — cancelAll leaves no orphaned shells or half-updated transfers behind.

## Conflicts

When the destination already exists, macSCP asks what to do: **overwrite**, **skip**, **rename**, or **apply-to-all** for the rest of the queue. Nothing is overwritten unless asked.

## Resume after connection loss

The queue keeps the transfers after a connection is lost, and macSCP offers the way back — reconnect and the remaining transfers resume.

## Bandwidth limits

Per-direction bandwidth limits are set under **Settings → Transfers**.

## Keep-alive

Idle connections are probed so macSCP notices when a session dies. The behaviour is a switch and an interval under **Settings → General**.
