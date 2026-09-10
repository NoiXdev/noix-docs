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

For managed hosts enter the SSH user, port and a credential (key or password stored
under *Settings → Credentials*). If the host sits behind a bastion, pick a **jump
host**. Jump hosts are defined once under *Settings → Jump hosts* and can be set as
the default for a zone, on an inventory group, or on a single host; the most specific
setting wins.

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
