---
title: Playbooks and jobs
description: Connect repositories, define job templates and follow runs live.
sidebar:
  order: 4
---

## Sources

- **Repositories**: connect a Git repository under *Playbooks → Repositories* with an
  SSH key or access token. Pulsix lists its playbooks and installs the collections
  and roles from `requirements.yml` before each run — the sync job fetches the
  repository (clone, or update an existing checkout) into the worker's cache and
  runs the requirements install; a repository's own page shows when it last synced
  and why it failed, if it did. The requirements install also lands in the repo's
  own cache path, so a re-sync finds the already-installed roles.
- **Editor**: small ad-hoc playbooks can be written directly in the browser. They are
  versioned inside Pulsix and suit one-off tasks; anything substantial belongs in a
  repository.

## Job templates

A job template combines a playbook with everything a run needs: the inventory scope
(whole organization, a group, a host list), an optional `limit`, extra variables
(with their own schema, so they are entered in a form), the SSH credential and an
optional schedule. Templates appear as *Run* buttons on dashboard, host and group
pages.

## Running and following a job

*Run* shows a confirmation with the resolved host list, then the run page:

- progress by play and task, the state of each host,
- the live log, colour-coded for ok, changed, failed and skipped,
- a card for every failed task with the error and, where Pulsix can tell, a hint
  such as a missing host variable,
- *Retry failed hosts* and *Cancel*.

Runs are kept for the configured [retention](/pulsix/admin/configuration/retention/)
period and searchable under *Jobs*.

## Where a job runs

A job runs on a worker of the zone the target hosts belong to. A template that spans
zones is split into one job per zone automatically.

:::note[Availability]
Repositories, templates and live runs ship with v0.2; schedules and the ad-hoc
command runner follow in the same milestone.
:::
