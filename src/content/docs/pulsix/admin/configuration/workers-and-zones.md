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

Enrolling a worker is a command run once on the manager, not a form in the browser —
it prints a certificate that only that command run ever shows, so treat the terminal
output like a password.

1. Create the zone first, if it does not exist yet — under *Workers* in the
   organization, or let a host's zone picker create it inline.
2. On the manager (or anywhere that can reach the same database), run:

```bash
docker compose run --rm manager /pulsix-manager worker add --zone <slug> --name <name>
```

   `--zone` takes the zone's slug (`default` is the one every organization already
   has); add `--org <org-slug>` if more than one organization uses that same zone
   slug. This prints a certificate, a private key and the instance's own certificate
   authority, followed by a short usage note — save the three blocks as files.
3. On the worker machine, point it at the manager and the three files:

```bash
docker run -d --name pulsix-worker \
  -e PULSIX_MANAGER_ADDR=pulsix.example.com:8444 \
  -e PULSIX_WORKER_CERT=/etc/pulsix-worker/cert.pem \
  -e PULSIX_WORKER_KEY=/etc/pulsix-worker/key.pem \
  -e PULSIX_CA_CERT=/etc/pulsix-worker/ca.pem \
  -v ./worker-certs:/etc/pulsix-worker:ro \
  -v pulsix-worker-data:/var/lib/pulsix-worker \
  noixdev/pulsix-worker:latest
```

The worker authenticates with its certificate and appears in *Workers* once it has
claimed its first job (its *last seen* time updates on every claim, whether or not
there was a job waiting). Several workers per zone share the work automatically; a
worker you no longer want removes itself from the list once you delete its row —
that revokes its certificate too, so a decommissioned worker machine cannot come
back on its own.

See [Docker Compose installation](/pulsix/admin/installation/docker-compose/#additional-workers)
for the equivalent steps in a Compose deployment, including a ready-made service for
the additional worker.

### The built-in worker

Every manager also runs a worker in-process for the organization's default zone —
this is what lets a brand-new installation run playbooks with nothing else to set
up. It enrolls itself automatically a few seconds after the first organization
exists and appears in *Workers* as "embedded". It only ever serves the *default*
zone of one organization; add a real worker (above) for any other zone, or for a
second organization, or simply for more throughput.

## Jump hosts

Hosts reachable only through a bastion get a **jump host** setting. Jump hosts are
defined per organization and assigned as a zone default, per inventory group, or per
host. See [Hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

:::note[Availability]
Separate workers ship with v0.2; agent connections through workers with v0.3;
automatic takeover between workers with v0.6.
:::
