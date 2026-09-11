---
title: Changelog
description: Release notes for Pulsix.
sidebar:
  order: 6
---

## Unreleased

Shipped so far towards v0.2 (inventory groups, credentials and jump hosts):

- Inventory groups with a variable schema builder: string, int, float, bool, enum,
  secret, list, repeater and nested sub-schema fields, each scoped to the group or
  asked per host.
- Assigning a host to a group opens a form generated from that group's schema,
  validated as you fill it in.
- Group values, host overrides, and a *Preview inventory* that shows exactly what a
  playbook run would receive, with secrets masked.
- Credentials & secrets: SSH keys (Pulsix-generated or imported) with the public key
  and ready-made install snippets, SSH passwords, Git deploy keys and tokens, with
  usage and expiry shown per credential.
- SSH jump hosts, chainable through each other, resolved host → inventory group →
  zone.
- A per-host SSH access card showing the resolved jump host route and the key to
  install.

Running playbooks against this inventory arrives with the job runner.

Pulsix is in development. Planned milestones:

| Version | Contents |
|---|---|
| 0.1 | Organizations, users and roles, passkeys and authenticator apps, API tokens, hosts and tags, activity feed, API explorer, single-node installation |
| 0.2 | Inventory groups with variable schemas, repositories, job templates, playbook runs with live log, jump hosts, separate workers |
| 0.3 | Agent for Linux, Windows and macOS, enrolment, check engine, discovery, graphs, retention |
| 0.4 | Monitoring groups, alert rules, routing, channels, escalation, maintenance windows |
| 0.5 | Status pages with incidents and subscriptions |
| 0.6 | Manager high availability, worker takeover |
| 1.0 | First public release |
