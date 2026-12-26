---
title: Workers and zones
description: Reach hosts in other networks and scale out with additional workers.
sidebar:
  order: 2
---

A **zone** groups hosts that share a network location: a data centre, an office LAN,
a customer site, a home lab. A **worker** serves one zone. It runs that zone's jobs —
playbook runs, ad-hoc commands, connection tests and repository syncs — from inside the
zone's network. Agents do not connect to a worker: every agent connects to the manager
directly.

Every organization starts with a `default` zone. Further zones are created from a zone
picker: in a host's form, type the new zone's name and choose the entry that creates it;
in the **Add worker** dialog or in the **Enrol agent** dialog on the Agents page, choose
**New zone…**.

A standard installation already runs one worker for the first organization's
`default` zone, in its own container, enrolled automatically once the first setup is
complete (see [Docker Compose installation](/pulsix/admin/installation/docker-compose/#the-worker)).
Add a separate worker when

- hosts are in a network the manager cannot reach (customer site behind NAT),
- a zone other than the first organization's `default` zone needs a worker,
- one worker is not enough: a worker runs one job at a time, so jobs of a busy zone
  wait in line.

A worker only ever takes jobs of the one zone, of the one organization, it was
enrolled for. Several workers enrolled for the same zone share its jobs
automatically.

## Adding a worker with a token

This is the normal way to add a worker on a machine that can reach the manager.

1. Make sure the zone exists.
2. On the Workers page, choose **Add worker**, pick the zone, give the worker a
   name (`embedded` is reserved for the built-in worker and refused here) and
   select **Create token**. Tokens can only be created while you are signed in in
   the browser; an API token is refused. The dialog then shows the token once, with
   a **Docker** and a **Compose service** tab above it — pick whichever matches how
   you run the worker and copy its snippet. The token itself is single use and
   valid for one hour, so start the worker soon after copying it.
3. On the worker machine, run the copied snippet. The **Docker** tab gives a
   `docker run` command:

```bash
PULSIX_ENROLL_TOKEN=pxw1.… docker run -d --init --name pulsix-worker-hel-1 --restart unless-stopped \
  -e PULSIX_MANAGER_ADDR=pulsix.example.com:8444 \
  -e PULSIX_MANAGER_SERVER_NAME=pulsix-manager \
  -e PULSIX_ENROLL_TOKEN \
  -e PULSIX_WORKER_PLAY_UID=65533 \
  -v pulsix-worker-hel-1:/var/lib/pulsix-worker \
  noixdev/pulsix-worker:<version>
```

   The token is set in front of `docker run` and handed to the container with a
   bare `-e PULSIX_ENROLL_TOKEN`, so it never appears among docker's arguments,
   which every user of the machine can read while the command runs.

   The **Compose service** tab gives the same worker as a service block to paste
   into an existing `docker-compose.yaml`. The block does not contain the token, so
   the file can be saved or committed:

```yaml
services:
  pulsix-worker-hel-1:
    image: noixdev/pulsix-worker:<version>
    init: true
    restart: unless-stopped
    environment:
      PULSIX_MANAGER_ADDR: pulsix.example.com:8444
      PULSIX_MANAGER_SERVER_NAME: pulsix-manager
      PULSIX_ENROLL_TOKEN: ${PULSIX_ENROLL_TOKEN:-}
      PULSIX_WORKER_PLAY_UID: "65533"
    volumes:
      - pulsix-worker-hel-1:/var/lib/pulsix-worker
volumes:
  pulsix-worker-hel-1:
```

   The token is passed in when you start the service. The dialog shows the command
   separately, as **Start command**:

```bash
PULSIX_ENROLL_TOKEN=pxw1.… docker compose up -d
```

   Later compose commands on the file (`ps`, `logs`, `down`, pulling an upgrade and
   starting again) need no token: the variable is simply empty then, and a worker
   that already has its identity ignores the token anyway.

   `PULSIX_MANAGER_SERVER_NAME` must be the manager's `PULSIX_GRPC_SERVER_NAME`
   (`pulsix-manager` unless you changed it): the manager's certificate carries that
   name, not your public hostname, so the connection is refused without it.

   Both snippets run playbooks under the worker image's second account
   (`PULSIX_WORKER_PLAY_UID`), so a playbook cannot read the worker's own key; see
   [Playbook uid separation](/pulsix/admin/security/#playbook-uid-separation).

   Both snippets start the worker container with an init process (`--init`,
   `init: true`). Keep it if you adapt them: without one, the worker cannot clean up
   after every helper process a run leaves behind, and those stay as defunct entries
   until the container restarts. The bundled worker service does the same, and the
   certificate-bundle command below includes it.

   The official worker image runs playbooks with ansible-core 2.22. Playbook authors
   should read Ansible's
   [2.22 porting guide](https://docs.ansible.com/ansible/latest/porting_guides/porting_guide_core_2.22.html),
   for example for secret masking: Ansible now shows `$REDACTED$` for vault values and for
   connection and become passwords. Pulsix's own secret variables still show Pulsix's
   `[redacted]`.
   Ansible 2.22 itself masks every value that comes from a vaulted file, wherever it appears
   in the output and however short it is. A short vaulted value, such as `7`, can therefore
   also mask part of a host name or a number in a task line or the recap. This masking is
   Ansible's own, not Pulsix's; host attribution and run statistics are unaffected.
4. Make the manager's worker port reachable from the worker machine, if it is not
   already. It is not published by default; see
   [Workers on other machines](/pulsix/admin/installation/docker-compose/#workers-on-other-machines).

The worker stores its own certificate the first time it starts and never needs the
token again; the token itself is spent on that first successful start. To re-enroll a
worker from scratch (a new machine, a lost data volume), a fresh token under the SAME
name is refused — the name stays taken by its existing entry until that entry is
revoked and deleted. **Revoke and delete the old worker on the Workers page**, then
issue a fresh token and start the worker with an empty data volume, or skip that and
enroll the replacement under a new name right away.

### Adding a worker with a certificate bundle

If you cannot redeem a token within its one-hour window right now — no one is
watching a browser session, or you are scripting bulk enrollment — enroll from the
manager host instead and carry the three files over by hand. This has no time
limit:

1. On the manager host, in the installation directory, run:

```bash
docker compose run --rm --no-deps cli worker add --zone <slug> --name <name>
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
docker run -d --init --name pulsix-worker \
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
very next check, at most six hours later.

A restart gets you there sooner, but not by saving that certificate. The unsaved one
only ever existed in memory and is gone; the worker starts again from whatever is on
disk, finds it due for renewal and renews straight away, so what ends up saved is a
new certificate rather than the one that was waiting. The result is the same for you,
and it holds **only as long as the certificate still on disk has not itself expired
yet** — after that point a restart has nothing valid left to renew from, and waiting
for the next check would have been the safer choice.

Recovering an expired worker is a fresh enrollment, not a fresh token on top of the
old entry: its name is already taken, so redeeming a new token or bundle for it fails
until you **revoke and delete the worker on the Workers page first**, or enroll the
replacement under a different name.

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

**The Docker Compose worker** (`worker-1` unless you renamed it) is enrolled by the
`worker-enroll` step. Once it is revoked, that step stops with a message naming the
worker instead of enrolling it again on its own — which would undo the revocation.
To bring it back, delete the revoked entry on the Workers page, then recreate both
services; the running worker still holds its old certificate until it is recreated:

```bash
docker compose up -d --force-recreate worker-enroll worker
```

### The Workers page

The Workers page lists every worker with its zone, status, last seen time,
version, certificate expiry and the job it is running right now, if any. Status is
online (a sign of life within the last two minutes), offline or revoked. The
certificate column turns amber starting 14 days before it expires, so a renewal
that is about to be needed stands out before it becomes a problem. A certificate
that nears expiry although the worker still shows online means the worker cannot
renew on its own; see
[Troubleshooting](/pulsix/reference/troubleshooting/#a-workers-certificate-is-about-to-expire).

A worker older than the manager's previous minor version shows an **Update required**
badge, and one newer than the manager shows **Newer than manager**; see
[Version badges](#version-badges).

**Add worker** opens the token dialog described above: pick a zone and a name, and
the token — valid for one hour, usable once — is shown only there, together with
the Docker and Compose snippets. A name that is not yet redeemed appears further
down as a pending enrollment, with a **Withdraw** action in its row's **⋯** menu that
cancels it before it is ever used.

A worker has no page of its own; what you can do with it is in the **⋯** menu at the
end of its row. *Revoke…* cuts a worker off at once and asks for confirmation first,
since it ends its running jobs and requeues them. *Delete…* is offered instead once a
worker has been revoked; deleting removes it from the list, but its history stays in
the activity log. Only owners and admins see the page.

### Version badges

A worker at the manager's version or one minor version behind it (v0.1.x under v0.2.x)
is fine and shows nothing. The badge appears only outside that range, and the worker
keeps working either way:

- **Update required**: the worker is older than the manager's previous minor version.
  Update it; see [Upgrades](/pulsix/admin/operations/#upgrades).
- **Newer than manager**: the worker is newer than the manager, usually because the
  manager was rolled back or has not been updated yet. Update the manager.

The same badges appear on the *Agents* page and on a host's **Agent** card. Update the
manager first, then workers, then agents.

### The Terraform column

The Workers page has a Terraform column. A worker that can run Terraform jobs shows "Can run Terraform jobs (OpenTofu …)"; any other worker shows why: "Play-uid separation off", "The play-uid helper did not answer", "No usable OpenTofu, or a version other than the manager's", "Terraform turned off on this worker" or "Runs more than one job at a time; keep PULSIX_MAX_CONCURRENT at 1". See [Workers for Terraform](/pulsix/user/terraform/workers/).

A run of a job template that takes its hosts from a Terraform workspace goes only to a worker that announces it can read a workspace's state: a worker of this release whose play-uid separation is on (`PULSIX_WORKER_PLAY_UID` set, and its setuid helper answering). A worker without the separation never gets such a run, and the run stays queued until a worker of the workspace's zone can take it. See [Workers for Terraform](/pulsix/user/terraform/workers/).

### After a restore

Workers reconnect on their own after the manager is
[restored from a backup](/pulsix/admin/backups/#restore-a-backup), including those that
renewed their certificate after the backup. Only a worker enrolled after the backup, or
one whose certificate was issued before the backup and has expired since, must be
enrolled again.

## The built-in worker (trusted single-tenant setups only)

The manager can also run a worker inside its own process
(`PULSIX_EMBEDDED_WORKER=1`). It is **off by default**, and it should stay off unless
everyone who can write playbooks on the instance is trusted with the whole instance:
playbooks run by the built-in worker execute in the manager's container, next to the
master key and the database credentials, and a playbook can read them. The manager
logs a warning at startup whenever it is on.

It also has narrow limits: in the standard manager image it can run connection tests
only, it serves only the `default` zone, and it only works on an instance with a
single organization. It reuses the same worker entry across restarts rather than
registering a new one each time; if the zone it was enrolled for no longer matches
the one it is configured for, it stays down and logs why instead of taking jobs for
the wrong zone.

The bundled `docker-compose.yml` runs the manager with an init process, as it does
the worker, so that anything the built-in worker leaves behind is cleaned up instead
of piling up until the container restarts. If you start the manager image yourself
with `docker run` and turn the built-in worker on, add `--init`.

## Jump hosts

Hosts reachable only through a bastion get a **jump host** setting. Jump hosts are
defined per organization and assigned as a zone default, per inventory group, or per
host. See [Hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

