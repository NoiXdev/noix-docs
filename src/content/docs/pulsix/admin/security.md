---
title: Security
description: Trust model between manager, workers, agents and users.
sidebar:
  order: 4
---

## Users

- Every account needs a second factor: an authenticator app (TOTP) or a passkey.
  Passkey logins count as a completed second factor.
- Roles per organization: owner, admin, operator, viewer. See
  [Team and roles](/pulsix/user/team-and-roles/).
- API tokens are scoped to one organization and a maximum role, and are stored
  hashed. See [API](/pulsix/reference/api/).
- Every change made through the interface or API is recorded in the activity feed.

## Workers and agents

- Connections are outbound only: agent → worker → manager. Hosts and workers open no
  inbound port.
- All connections use TLS with mutual authentication. Pulsix runs an internal
  certificate authority; workers and agents receive a client certificate during
  enrolment and renew it automatically. A renewal keeps the key it started with:
  the request has to be for the same key the connection is already authenticated
  with, so a renewal can extend an identity but never move it to a different one.
- Enrolment tokens are single-purpose, expire, and are bound to an organization and
  a zone. They can only be created from a signed-in browser session; an API token is
  refused, so a leaked API token cannot be used to enrol new workers or agents.

## Revoking a worker

*Workers → Revoke* cuts a worker off immediately, without waiting for its certificate
to expire:

- Every certificate the worker holds is revoked, and the manager refuses its very next
  request. A revoked worker can never authenticate again — not even if a new worker
  with the same name is added later, because the new one gets certificates of its own.
- Runs it has open are cut off on the spot, and its jobs are handed to another worker
  of the same zone, which runs them again. A job that has already used up its retries
  (`PULSIX_JOB_MAX_ATTEMPTS`) ends as an error with the reason "worker revoked"; a job
  that was being cancelled ends as cancelled.
- A command the revoked machine had already started cannot be stopped from the manager.
  Its output and result are refused, so nothing it reports afterwards is recorded.
- The worker's entry stays on the Workers page, marked revoked, so the activity around
  it stays on record. Delete it there once it is no longer needed; only a revoked
  worker can be deleted.

Revoking and deleting workers, and creating or withdrawing enrollment tokens, are
recorded in the activity feed; the tokens themselves never are.

## Secrets

- SSH keys, notification tokens, mail credentials and inventory variables of type
  *secret* are encrypted at rest with the instance master key, each value bound to
  the exact record it belongs to — a credential, a group's values or a host's
  assignment — so it can never be decrypted as part of a different record. None of
  these values are ever returned by the interface or the API once stored; only that
  a value is set.
- Credentials for local checks (database passwords, service accounts) stay on the
  host in the agent's configuration file and are referenced by name; the manager
  only sees the names. See
  [Agent configuration](/pulsix/reference/agent-configuration/).
- Playbook runs receive secrets in memory; for the duration of a run, the files a
  run needs (its inventory, key files, variables) exist only in a private, owner-only
  directory that is wiped when the run ends.
- Playbooks run on workers, which hold neither the master key nor database access.
  The optional built-in worker inside the manager is the exception, which is why it
  is off by default and meant only for trusted single-tenant setups.
- A worker receives only jobs of the zone, of the organization, it was enrolled for.

## Who can run what on a worker

Running a job means running code on a worker. Anyone allowed to run jobs in an
organization (operators and above) can, with a playbook task aimed at the worker
itself, read what the worker can read while a job runs: that job's secrets, the
repositories of the organization, and the worker's own certificate — which lets them
act as that worker and receive further jobs of the same organization and zone,
including their credentials. They cannot reach another organization, the database or
the master key: a worker only ever receives jobs of the zone and organization it was
enrolled for, and holds no database access.

What this means for you:

- Give the permission to run jobs only to people you would trust with every
  credential the organization's hosts use.
- Keep separate trust domains in separate organizations, or at least in separate
  zones with their own workers. This stays the stronger answer even with the
  separation below: it narrows what one trust domain's own playbook can do to
  its own worker, not what it can do to its own job.

### Playbook uid separation

Playbooks can run under a second, unprivileged account rather than the
worker's own, so that a `localhost` task cannot read the worker's certificate
and key. It then cannot act as the worker, claim further jobs, or reach
another job's credentials.

The bundled Compose stack turns this on: its `docker-compose.yml` sets
`PULSIX_WORKER_PLAY_UID` to the worker image's second account, and so do the
snippets the Workers page gives you for a new worker. It is set
there and not in the image itself, so upgrading an existing installation
never changes how your playbooks run until you take the new file — and so
you can see it and remove it. To turn it off again, put
`PULSIX_WORKER_PLAY_UID=` (empty) in your `.env`.

Between jobs the worker ends every process still running under that account, so
nothing a playbook started outlives its job. It then checks that none is left. If one
survives, the worker stops instead of taking the next job, and its container's
restart policy brings it back clean; the worker's log names the surviving processes.

A worker you run yourself — your own image, your own host — needs the second
account to exist there first. See
[`PULSIX_WORKER_PLAY_UID`](/pulsix/admin/configuration/environment-variables/#worker)
for what that account needs and how to turn it on.

This narrows the exposure above, it does not close it. It does **not** stop a
play from reading what its own job legitimately received — the job's own
credentials are what it was dispatched with — and it does not stop a play from
reaching the worker's network. Keeping trust domains in separate organizations
or zones, as above, remains the stronger answer.

## Run logs

Run logs are visible to everyone who can see jobs, including viewers. Before a log
line leaves the worker, Pulsix removes every secret the job used from it — SSH keys,
passwords and tokens of credentials, become passwords, template variables of type
*secret*, inventory variables of type *secret* and one-time bootstrap logins — and
shows `[redacted]` in their place.

A secret does not always reach the log as itself. Base64 is the common case — reading
a file with `slurp`, or passing a value through `b64encode`, prints it encoded — so
Pulsix removes the base64 spelling of every secret as well, in all four alphabets,
padded or not.

Two limits remain:

- values shorter than four characters are not removed: they are too short to tell
  apart from ordinary text, and removing them would cut up the log itself, and
- any other transformation — a hash, a value cut apart or re-encoded some other way —
  is not recognized. A hash in particular is deliberately left alone: it is not the
  secret, and removing text on the chance that it might be derived from one costs more
  of the log than it protects.

Mark tasks that handle secrets with `no_log: true` in your playbooks.

## Host keys

The first connection test of a host shows the host key's fingerprint so you can
compare it with the host; pinning it stores the key. From then on every job that
connects to the host — runs, commands, bootstrap, key rotation — checks the key
strictly on the very connection it uses, including through jump hosts. A different
key fails the connection, and once a connection test reports the change, such jobs
are refused until a new connection test confirms a pinned key again.

Hosts without a pinned key, and jump hosts, are trusted on first use for the length
of one job only; nothing about them is remembered between jobs. A pinned host behind
a jump host is still verified end to end.

The Ansible variables that decide how a connection is secured — host key checking,
SSH arguments, the SSH program, the connection type and the `pulsix_` variables —
are set by Pulsix for every run with the highest priority. Job templates cannot
contain them (saving such a template is refused), and inventory variables cannot use
the `ansible_` or `pulsix_` prefix. A playbook can still change its own connection
settings in its own code; like any playbook code, that is in the hands of the people
allowed to run jobs (see above).

Variable names starting with `__ansible` are refused as well: Ansible reserves them
for its own internal markers. The same holds inside a variable's value, at any
depth — an object with an `__ansible` key is accepted only in the exact form Ansible
reads it, and a template carrying any other form is refused when you save it. Were
one to reach a run, the run is stopped and reported as extra variables Ansible could
not load, rather than being run with the values read a second, less careful way. Values sent to a
[webhook trigger](/pulsix/user/webhook-triggers/#payload-values-are-plain-text) are
always passed to playbooks as plain text, never as template expressions.

## Outgoing notifications

Notification webhooks are requests Pulsix makes to addresses your team enters, so
they are checked before they are sent:

- The receiver's name is looked up first, and Pulsix connects only to the address it
  checked — a second lookup cannot redirect the request.
- The manager's own loopback addresses (`127.0.0.0/8`, `::1`), link-local addresses
  and cloud metadata services are never contacted (and a name that resolves to one of
  them is refused as a whole), unless an administrator allows the range with
  `PULSIX_NOTIFY_ALLOW_CIDRS`. This does not make the manager itself unreachable: its
  LAN address, a container-network address, or its public address are reachable like
  any other address, unless your own network blocks them. Private networks are
  allowed in general: self-hosted receivers are the normal case. The exception
  within IPv6 private space is the cloud providers' instance-service ranges
  (`fd00:ec2::/64` on AWS, `fd20:ce::/64` on Google Cloud, `fd00:c1::/64` on Oracle
  Cloud, and the ranges of Akamai/Linode and Scaleway), which count as cloud
  metadata.
- In the readable form of `{{ alerts.items }}`, the item a host's agent reported (a
  mount point, a service name) cannot turn into chat markup: `@`, `<`, `>`, `[` and
  `]` are shown as look-alike characters, so an item cannot mention a whole channel
  or disguise a link, and invisible formatting characters are replaced.
- Redirects are not followed, and every request gives up after 10 seconds.
- A webhook's URL, its header values and its signing secret are stored encrypted and
  never shown again; the channel list shows only the URL's scheme and host.
- Messages carry names, results, counts, durations and links — never run output,
  variables or secrets.

## Public status pages

Status pages show component names and states only. Hostnames, addresses, metric
values and check names are never published.

## Reporting a vulnerability

Send details to security@noix.dev. Please do not open a public issue.
