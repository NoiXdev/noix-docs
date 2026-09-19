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

## Adding a worker with a token

This is the normal way to add a worker on a machine that can reach the manager.

1. Make sure the zone exists.
2. On the Workers page, choose **Add worker**, pick the zone and give the worker a
   name, then copy the command it shows you. The token inside it is single use and
   valid for one hour, so run the command soon after copying it.
3. On the worker machine, run the copied command:

```bash
docker run -d --name pulsix-worker-hel-1 --restart unless-stopped \
  -e PULSIX_MANAGER_ADDR=pulsix.example.com:8444 \
  -e PULSIX_MANAGER_SERVER_NAME=pulsix-manager \
  -e PULSIX_ENROLL_TOKEN=pxw1.… \
  -v pulsix-worker-hel-1:/var/lib/pulsix-worker \
  noixdev/pulsix-worker:<version>
```

   `PULSIX_MANAGER_SERVER_NAME` must be the manager's `PULSIX_GRPC_SERVER_NAME`
   (`pulsix-manager` unless you changed it): the manager's certificate carries that
   name, not your public hostname, so the connection is refused without it.
4. Make the manager's worker port reachable from the worker machine, if it is not
   already. It is not published by default; see
   [Workers on other machines](/pulsix/admin/installation/docker-compose/#workers-on-other-machines).

The worker stores its own certificate the first time it starts and never needs the
token again; the token itself is spent on that first successful start. To re-enroll a
worker from scratch (a new machine, a lost data volume), remove its old data volume
and issue a fresh token from the Workers page.

### Adding a worker with a certificate bundle

If you cannot redeem a token within its one-hour window right now — no one is
watching a browser session, or you are scripting bulk enrollment — enroll from the
manager host instead and carry the three files over by hand. This has no time
limit:

1. On the manager host, in the installation directory, run:

```bash
docker compose run --rm --no-deps manager worker add --zone <slug> --name <name>
```

   Pass only `worker add …` after the service name — the manager image already
   starts the manager program. `--zone` takes the zone's slug (`default` is the one
   every organization already has); add `--org <org-slug>` if more than one
   organization uses that same zone slug. The command prints a certificate, a
   private key and the instance's own certificate authority, followed by a short
   usage note. Save the three blocks as `cert.pem`, `key.pem` and `ca.pem`, and treat
   them like a password — this is the only time they are shown.
2. The worker container does not run as root (uid 65532), and it renews its own
   certificate back into this same directory later — not just reads it once — so make
   the directory writable by that uid before the first start:

```bash
mkdir -p worker-certs
mv cert.pem key.pem ca.pem worker-certs/
sudo chown -R 65532:65532 worker-certs
```

3. Carry the directory to the worker machine (or do the above on it directly) and
   point the worker at it:

```bash
docker run -d --name pulsix-worker \
  -e PULSIX_MANAGER_ADDR=pulsix.example.com:8444 \
  -e PULSIX_MANAGER_SERVER_NAME=pulsix-manager \
  -e PULSIX_WORKER_CERT=/etc/pulsix-worker/cert.pem \
  -e PULSIX_WORKER_KEY=/etc/pulsix-worker/key.pem \
  -e PULSIX_CA_CERT=/etc/pulsix-worker/ca.pem \
  -v ./worker-certs:/etc/pulsix-worker \
  -v pulsix-worker-data:/var/lib/pulsix-worker \
  noixdev/pulsix-worker:<version>
```

The worker is registered from the moment `worker add` runs, and it reports in every
time it asks for a job.

### Certificates renew themselves

A worker's certificate is valid for 90 days. The worker checks it at startup and
every six hours afterwards, and renews it on its own well before it would expire —
once a third of its lifetime is left, so normally you never need to hand it a new
token or certificate bundle.

**The one requirement: the identity directory (the token flow's named volume, or the
certificate-bundle directory above) must stay writable by the worker's user, uid
65532**, because renewal replaces the certificate file in place. A named Docker
volume, as the token flow's `docker run` command above uses, already gets this right
on its own. A bind-mounted host directory does not — fix it once with
`chown -R 65532:65532` as shown above. (`PULSIX_WORKER_IDENTITY_DIR` is not an
alternative here: it has no effect while `PULSIX_WORKER_CERT`/`KEY`/`CA_CERT` are
set, which the certificate-bundle flow always sets. Switching to a named volume for
this flow means switching to the token flow instead — drop those three variables and
enroll with a token — not just pointing that one variable somewhere else.)

If the directory is not writable, the worker still renews and keeps working on the
new certificate in memory — it just cannot save it, so it logs an error saying so on
every check (not only when it renews) until it can. Fix the directory at any time
afterwards and no restart is needed: the worker saves the pending certificate on its
very next check, at most six hours later. A restart also saves it immediately,
**as long as the certificate still on disk has not itself expired yet** — a restart
loads whatever is actually on disk, so one after that point needs a fresh token or
bundle instead, the same as any other expired worker.

### If a worker was revoked

Revoking a worker on the Workers page cuts it off immediately: the manager refuses
every request it makes from that point on, including its next certificate renewal.
A job it was already running moves to another worker of the same zone and retries
there; only once a job has already used up its retries does it end as failed instead,
the same as if the worker had simply gone offline mid-job. Nothing already queued for
the zone is lost.

The worker itself keeps trying and logging that its certificate was refused; it does
not need to be stopped by hand, but it will not do anything useful again. A revoked
worker's entry is kept (so the activity around it stays on record) and it blocks its
own name from being reused — **delete it on the Workers page before enrolling a
replacement under the same name**. To bring the machine back, delete the old worker
entry first, then enroll it again with a fresh token or certificate bundle, exactly
as for a new worker.

### Listing and removing workers

The Workers page lists every worker with its zone, whether it is online (seen within
the last two minutes), offline or revoked, when its current certificate expires and
which job it is running right now. It is where you add and revoke workers, and where
you withdraw an enrollment token that has not been used yet. Only owners and admins
see the page. A worker can only be deleted once it has been revoked.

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
Separate workers ship with v0.2; token enrollment, self-renewing certificates and
the Workers page (adding and revoking workers) ship with v0.2c; agent connections
through workers with v0.3; automatic takeover between workers with v0.6.
:::
