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
  enrolment and renew it automatically.
- Enrolment tokens are single-purpose, expire, and are bound to an organization and
  a zone.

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
- Playbook runs receive secrets in memory only; nothing is written to a worker's disk.
- Playbooks run on workers, which hold neither the master key nor database access.
  The optional built-in worker inside the manager is the exception, which is why it
  is off by default and meant only for trusted single-tenant setups.
- A worker receives only jobs of the zone, of the organization, it was enrolled for.

## Public status pages

Status pages show component names and states only. Hostnames, addresses, metric
values and check names are never published.

## Reporting a vulnerability

Send details to security@noix.dev. Please do not open a public issue.
