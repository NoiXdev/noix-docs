---
title: Inventory groups and variables
description: Build the Ansible inventory in the browser, with typed variable schemas per group.
sidebar:
  order: 4
---

Inventory groups are the groups Ansible sees. They form a tree (`production →
webserver → …`), hosts can belong to several groups, and every group can carry
variables. What sets Pulsix apart is that a group defines a **schema** for its
variables, and the interface generates forms from it.

Group names use lowercase letters, digits and underscores, and must be unique in the
organization; `all`, `ungrouped` and `_meta` are reserved, since Ansible already uses them.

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

A field name must not start with `ansible_` or `pulsix_`, so a schema can never
shadow a connection variable or the facts Pulsix reports. A list or repeater's item
count is bounded by *min items* / *max items*; a string's length by *min* / *max*.

**Scope** decides where the value is entered:

- **group**: set once on the group's *Group values* tab and applied to every member.
- **host**: asked only when a host is assigned **directly** to that group, and stored
  as that host's variable. A host assigned to a child group inherits its ancestors'
  group-scoped values through Ansible's own group inheritance, but it does not answer
  an ancestor's host-scoped fields unless it is also a direct member of that ancestor.
  Use host scope for anything that differs per host, such as the virtual hosts a web
  server serves.

A group-scoped field can be marked *overridable*, letting a host replace the group
value.

## Assigning hosts

Only managed hosts can join a group. When you add one, pick it from the managed hosts
that are not yet members; with many hosts, type part of its name to search. Pulsix then
shows a form generated from the schema:
group-scoped values read-only for context, host-scoped fields to fill in, repeaters
with *add row* buttons, validation as defined in the schema. A host cannot be saved
into a group with missing required values; incomplete assignments are listed on the
group's *Members* tab.

A secret value, once saved, shows only as "stored" — it is never displayed again, and
reordering the entries of a repeater keeps each secret attached to its own row.

## What Ansible receives

Before a playbook runs, Pulsix renders the inventory: the group tree with
`children`, each group's own values as that group's `vars`, and for each host its
assignment values and overrides as its host `vars`. When a host belongs to several
groups, values are merged shallowest group first, then by group name; if two groups
disagree on a value, the preview shows a warning. Host facts are available as
`pulsix_facts`. A host's agent reports them, so Ansible receives them as plain text:
an expression inside a fact value is never evaluated, and the preview shows each
fact with that marking. Secrets are decrypted only for the run. Use *Preview
inventory* on a group to see the exact result.

## Changing a schema later

Adding an optional field needs nothing else. Adding a required field marks affected
members as incomplete until someone fills it in. Removing a field keeps stored values
until the next save of that assignment; nothing is deleted silently.

## Concurrent edits

If someone else saved a schema, the group's values or a host's assignment while you
had it open, your own save is refused and you are asked to reload before trying
again — so two people editing the same group never silently overwrite each other.

:::note[Availability]
Groups, schemas, group and host values, and the inventory preview ship now.
Running playbooks against this inventory arrives with the job runner.
:::
