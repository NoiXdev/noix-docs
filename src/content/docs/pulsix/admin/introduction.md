---
title: Introduction
description: What Pulsix is and how its administration documentation is organized.
sidebar:
  order: 1
---

Pulsix is a self-hostable platform for managing and monitoring servers. It combines
three things that usually live in separate tools:

- **Server management** with Ansible: a complete inventory with groups, typed
  variables and playbook runs, authored and executed from the web interface.
- **Monitoring**: a lightweight agent on each host plus remote checks from the
  network, time-series graphs, and a check engine with inheritable rules.
- **Alerting and status pages**: notification routing by schedule and channel,
  escalation, maintenance windows, and public status pages with incident updates.

One installation can serve several organizations. Each organization has its own
hosts, users, inventory, monitoring and status pages; nothing is shared between them.

This Administration Manual is for the person who runs a Pulsix installation. The
[User Manual](/pulsix/user/getting-started/) covers day-to-day work inside an
organization, and the [Reference](/pulsix/reference/agent-configuration/) documents
configuration files, check plugins and the API.

## Components

| Component | Where it runs | Role |
|---|---|---|
| Manager | Your infrastructure, as a container | Web interface, API, scheduling, alert evaluation, status pages |
| Worker | One or more per zone (site, network, region) | Runs playbooks, performs remote checks, terminates agent connections |
| Agent | On every monitored host | Collects metrics and runs local checks, connects outbound only |

The standard installation runs the manager, the database and one worker for the
`default` zone, which enrolls itself after the first setup. Add workers when you
need to reach hosts in other networks or spread load.

:::note[Availability]
Pulsix is under active development. Pages in this manual state the version in which
a feature ships. The first public release is planned as v1.0; earlier versions are
available to early adopters.
:::

## How to read this manual

1. [Requirements](/pulsix/admin/installation/requirements/) and
   [Docker Compose installation](/pulsix/admin/installation/docker-compose/)
2. [First setup](/pulsix/admin/installation/first-setup/) creates the instance
   administrator and the first organization
3. [Configuration](/pulsix/admin/configuration/environment-variables/) for mail,
   workers, zones and the public URL
4. [Operations](/pulsix/admin/operations/) for backups, upgrades and scaling
5. [Security](/pulsix/admin/security/) for the trust model between manager,
   workers and agents
