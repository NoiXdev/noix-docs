---
title: Workers and zones
description: Reach hosts in other networks and scale out with additional workers.
sidebar:
  order: 2
---

A **zone** groups hosts that share a network location: a data centre, an office LAN,
a customer site, a home lab. A **worker** serves one zone. It runs playbooks against
that zone's hosts, performs remote checks from inside the zone's network, and is the
endpoint the zone's agents connect to.

The built-in worker inside the manager serves the `default` zone. Add a separate
worker when

- hosts are in a network the manager cannot reach (customer site behind NAT),
- remote checks should be performed from a specific location,
- one worker is saturated (guideline: 500 hosts per worker).

## Adding a worker

1. In the organization, open *Workers* and create a zone if needed.
2. Click *Add worker*, pick the zone and copy the registration token.
3. On the worker machine:

```bash
docker run -d --name pulsix-worker \
  -e PULSIX_MANAGER_ADDR=pulsix.example.com:8443 \
  -e PULSIX_ZONE=hel \
  -e PULSIX_WORKER_TOKEN=<token> \
  -p 8443:8443 \
  -v pulsix-worker:/var/lib/pulsix \
  noixdev/pulsix-worker:latest
```

The worker connects to the manager, exchanges the token for a client certificate and
appears as *connected* under *Workers*. Several workers per zone share the work
automatically; if one disappears, its agents reconnect to another worker of the zone
and its remote checks are taken over.

## Jump hosts

Hosts reachable only through a bastion get a **jump host** setting. Jump hosts are
defined per organization and assigned as a zone default, per inventory group, or per
host. See [Hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

:::note[Availability]
Separate workers ship with v0.2; agent connections through workers with v0.3;
automatic takeover between workers with v0.6.
:::
