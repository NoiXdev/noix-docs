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
| **Managed** | Ansible playbooks can run against it | SSH access |
| **Monitored** | Checks run on or against it | An agent and/or remote checks |

A Kubernetes node may be managed only; a network switch may be monitored by remote
checks only; a web server is usually both. The host list shows both columns and lets
you filter on them.

## Adding a host

*Hosts → Add host* opens a short wizard: basics (name, zone, tags, capabilities),
agent installation, SSH access, done. Each step can be skipped and completed later
from the host page.

### Installing the agent

Copy the one-line command for the host's operating system and run it as an
administrator. It downloads the agent, writes its configuration, requests a
certificate with the single-use token and starts the service. The wizard shows live
progress: connected, certificate issued, facts received, default checks applied,
first metrics. Tokens expire after 24 hours.

Hosts without an agent can still be monitored with remote checks (ping, TCP, HTTP,
TLS expiry, DNS, SNMP) performed by the zone's worker.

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

Testing the connection, pinning the host's SSH key on first use, and the one-time
bootstrap that installs a login on a brand-new host all arrive with the job runner;
for now, Pulsix stores the settings and shows you what it resolves to, but does not
yet connect.

## Host page

- **Overview**: metric graphs, the check table with current values and thresholds,
  facts (OS, CPU, memory, addresses, agent version), inventory groups with their
  variables, and the names of local secrets the agent reports.
- **Checks**, **Metrics**, **Variables**, **Groups**, **Jobs**, **Alerts**, **Agent**
  tabs go deeper into each area. Tabs appear only for enabled capabilities.

## Tags

Tags are `key=value` pairs. Some are set by you (`role=db`, `env=prod`); others come
from facts (`os=debian`, `arch=arm64`) and are updated automatically. Tags drive
filters, the zone view and [monitoring groups](/pulsix/user/monitoring/#monitoring-groups).

## Removing a host

*Delete host* revokes the agent's certificate, removes it from all groups and closes
its alerts. History stays in the activity feed.
