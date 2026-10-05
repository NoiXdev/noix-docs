---
title: Hosts
description: Add hosts, choose whether they are managed, monitored or both, and organize them with tags.
sidebar:
  order: 2
---

A host is a server, virtual machine, device or endpoint that Pulsix knows about. Each
host has two independent capabilities:

| Capability | Meaning | Needs |
|---|---|---|
| **Managed** | Pulsix can run playbooks and commands on it | SSH access |
| **Monitored** | Checks run on or against it | An agent and/or remote checks |

A Kubernetes node may be managed only; a network switch may be monitored by remote
checks only; a web server is usually both. The host list shows both columns and lets
you filter on them.

## Adding a host

*Hosts → Add host* opens a short wizard: basics (name, zone, tags, capabilities),
agent installation, SSH access, done. Each step can be skipped and completed later
from the host page.

### Installing the agent

Copy the one-line command and run it as an administrator on the host. It downloads
the agent from your own installation, verifies the download, requests a certificate
with the enrolment token and starts the service; the host starts reporting within
seconds. See [Agents](/pulsix/user/agents/) for the whole flow, the options and how
to end an agent again.

Monitoring a host without an agent — ping, TCP, HTTP, TLS expiry, DNS, SNMP, checked
from elsewhere rather than on the host — is planned and not built yet. Today a host is
measured only if it runs an agent.

### SSH access and jump hosts

A managed host's page has an **SSH access** card: the login user, port, and a
credential (an SSH key or password stored under
[*Settings → Credentials*](/pulsix/user/credentials-and-jump-hosts/)). Below that,
choose how the host reaches its jump host — inherit it (from the host's inventory
group, then the zone default), use a specific jump host, or connect directly. The
card then shows the **effective route**: which of those actually applies and, if a
jump host is involved, the chain it passes through. If the credential is an SSH key,
the card also shows its public key and the install snippets, so you always have what
you need to authorize the connection right there.

Testing the connection and pinning the host's SSH key on first use run from the SSH
access card: a connection test is a real job — it checks reachability, captures the
host key, logs in and verifies passwordless sudo and Python presence, and records the
outcome in the host's test history. You can only pin a key a test actually observed.
Every job that connects to a pinned host checks its key strictly, through jump hosts
too; if the host presents a different key, the job fails for that host instead of
connecting. Once a connection test reports the change, runs, commands, bootstrap and
key rotation for the host are refused until you pin the new key and a new connection
test confirms it.

A key pinned with an earlier Pulsix version is stored as a fingerprint only. Jobs for
such a host fail with a message asking for a connection test; the next test that sees
the pinned key completes the pin automatically (the daily test does so within a day). Pulsix also runs one connection test per managed host automatically every day
(staggered through the day, not all at once), so the test history on the SSH access
card stays current without you having to trigger it yourself — and again right after
a key rotation finishes.

The one-time **bootstrap** installs that login on a brand-new host: it needs the
operator login you use exactly once (a password or a private key) and replaces
nothing — it creates the credential's account, installs its public key and grants
passwordless sudo. The one-time login is sealed into the job and used once; it is
never stored, logged or shown anywhere.

## Host page

A host's page is a stack of cards, each for one area, and only the ones the host's
capabilities call for:

- **Agent** — whether an agent reports, since when, its version and certificate.
- **Monitoring** — the checks that apply to this host, where each comes from, their
  current readings and state, and a graph per numeric reading. See
  [Monitoring and checks](/pulsix/user/monitoring/) and
  [Rules and states](/pulsix/user/rules-and-states/).
- **Items** — every mount, unit and other item this host has reported, when each was
  first and last seen, and the decision governing it, if any. See [Items and
  decisions](/pulsix/user/items/).
- **Inventory** — the groups the host is in and the variables they give it.
- **SSH access** and **Connection test** — for managed hosts: the login, the
  credential, the jump-host route and the last test.
- Facts and tags round it off.

## Tags

Tags are `key=value` pairs. Some are set by you (`role=db`, `env=prod`); others come
from facts (`os=debian`, `arch=arm64`) and are updated automatically. Tags drive
filters, the zone view and [monitoring groups](/pulsix/user/monitoring/#monitoring-groups).

## Removing a host

*Delete host* revokes the agent's certificate, removes it from all groups and closes
its alerts. History stays in the activity feed.
