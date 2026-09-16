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

Every organization starts with a `default` zone. Further zones are created in the
organization's settings, or inline from a host's zone picker.

A standard installation already runs one worker for the first organization's
`default` zone, in its own container, enrolled automatically once the first setup is
complete (see [Docker Compose installation](/pulsix/admin/installation/docker-compose/#the-worker)).
Add a separate worker when

- hosts are in a network the manager cannot reach (customer site behind NAT),
- a zone other than the first organization's `default` zone needs a worker,
- remote checks should be performed from a specific location,
- one worker is saturated (guideline: 500 hosts per worker).

A worker only ever takes jobs of the one zone, of the one organization, it was
enrolled for. Several workers enrolled for the same zone share its jobs
automatically.

## Adding a worker

Enrolling a worker is a command run once on the manager, not a form in the browser.
It prints a certificate that only that command run ever shows, so treat the terminal
output like a password.

1. Make sure the zone exists.
2. On the manager host, in the installation directory, run:

```bash
docker compose run --rm --no-deps manager worker add --zone <slug> --name <name>
```

   Pass only `worker add …` after the service name — the manager image already
   starts the manager program. `--zone` takes the zone's slug (`default` is the one
   every organization already has); add `--org <org-slug>` if more than one
   organization uses that same zone slug. The command prints a certificate, a
   private key and the instance's own certificate authority, followed by a short
   usage note. Save the three blocks as `cert.pem`, `key.pem` and `ca.pem`.
3. Make the manager's worker port reachable from the worker machine. It is not
   published by default; see
   [Workers on other machines](/pulsix/admin/installation/docker-compose/#workers-on-other-machines).
4. On the worker machine, point the worker at the manager and the three files:

```bash
docker run -d --name pulsix-worker \
  -e PULSIX_MANAGER_ADDR=pulsix.example.com:8444 \
  -e PULSIX_MANAGER_SERVER_NAME=pulsix-manager \
  -e PULSIX_WORKER_CERT=/etc/pulsix-worker/cert.pem \
  -e PULSIX_WORKER_KEY=/etc/pulsix-worker/key.pem \
  -e PULSIX_CA_CERT=/etc/pulsix-worker/ca.pem \
  -v ./worker-certs:/etc/pulsix-worker:ro \
  -v pulsix-worker-data:/var/lib/pulsix-worker \
  noixdev/pulsix-worker:latest
```

`PULSIX_MANAGER_SERVER_NAME` must be the manager's `PULSIX_GRPC_SERVER_NAME`
(`pulsix-manager` unless you changed it): the manager's worker certificate carries
that name, not your public hostname, so the connection is refused without it. The
usage note printed in step 2 names the exact value.

The worker is registered from the moment `worker add` runs, and it reports in every
time it asks for a job.

### Listing and removing workers

Listing enrolled workers and revoking one from the web interface is not available
yet; it is planned for the next release. Until then, a worker you no longer want is
revoked by an administrator removing its entry from the database — its certificate
stops working immediately.

## The built-in worker (trusted single-tenant setups only)

The manager can also run a worker inside its own process
(`PULSIX_EMBEDDED_WORKER=1`). It is **off by default**, and it should stay off unless
everyone who can write playbooks on the instance is trusted with the whole instance:
playbooks run by the built-in worker execute in the manager's container, next to the
master key and the database credentials, and a playbook can read them. The manager
logs a warning at startup whenever it is on.

It also has narrow limits: in the standard manager image it can run connection tests
only, it serves only the `default` zone, it only works on an instance with a single
organization, and every manager restart registers it as a new worker.

## Jump hosts

Hosts reachable only through a bastion get a **jump host** setting. Jump hosts are
defined per organization and assigned as a zone default, per inventory group, or per
host. See [Hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

:::note[Availability]
Separate workers ship with v0.2; a workers page with revocation is planned next;
agent connections through workers with v0.3; automatic takeover between workers
with v0.6.
:::
