---
title: Inventory groups and variables
description: Build the Ansible inventory in the browser, with typed variable schemas per group.
sidebar:
  order: 3
---

Inventory groups are the groups Ansible sees. They form a tree (`production →
webserver → …`), hosts can belong to several groups, and every group can carry
variables. What sets Pulsix apart is that a group defines a **schema** for its
variables, and the interface generates forms from it.

## Variable schema

Open a group and the *Variable schema* tab. Add fields with a name, label, type and
scope:

| Type | Example |
|---|---|
| string, int, float, bool | `max_upload_mb: int, min 1, max 2048, default 64` |
| enum | `php_version: 8.2 \| 8.3 \| 8.4` |
| secret | `deploy_key` — stored encrypted, injected at run time |
| list | `aliases: list of string` |
| repeater | `vhosts` — a list of objects with their own sub-schema |
| object | `basic_auth` — a single nested object |

**Scope** decides where the value is entered:

- **group**: set once on the group's *Group values* tab and applied to every member.
- **host**: asked for every host when it is assigned to the group, and stored as that
  host's variable. Use this for anything that differs per host, such as the virtual
  hosts a web server serves.

A group-scoped field can be marked *overridable*, letting a host replace the group
value.

## Assigning hosts

When you add a host to a group, Pulsix shows a form generated from the schema:
group-scoped values read-only for context, host-scoped fields to fill in, repeaters
with *add row* buttons, validation as defined in the schema. A host cannot be saved
into a group with missing required values; incomplete assignments are listed on the
group's *Members* tab.

## What Ansible receives

Before a playbook runs, Pulsix renders the inventory: the group tree with
`children`, each group's values as `group_vars`, and for each host the merged result
of its groups (root to leaf), its overrides and its assignment values as `host_vars`.
Host facts are available as `pulsix_facts`. Secrets are decrypted only for the run.
Use *Preview inventory* on a group to see the exact result.

## Changing a schema later

Adding an optional field needs nothing else. Adding a required field marks affected
members as incomplete until someone fills it in. Removing a field keeps stored values
until the next save of that assignment; nothing is deleted silently.

:::note[Availability]
Inventory groups and the schema builder ship with v0.2.
:::
