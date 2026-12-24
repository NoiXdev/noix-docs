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

## The group page

*Groups* lists the groups; a whole row opens the group. The list has the usual
[search and filters](/pulsix/user/working-with-lists/#search-and-filters) (parent group,
values, *Has a jump host*).

At the top of a group's page, a **header** shows its name with *Complete* or
*Incomplete*, its description, the parent group, the number of hosts and subgroups, and
the jump host. **Edit** opens the *Edit group* dialog (name, description, parent and jump
host); **Manage fields …** opens the field editor described below; the **⋯** menu has
*Delete group…*, which asks first and takes you back to the list. A group that holds
memberships from Terraform cannot be deleted; see [Hosts from
Terraform](/pulsix/user/terraform/hosts/#terraform-groups-become-inventory-groups).

Below the header are five tabs: **Variables**, **Members**, **Subgroups**,
**Inheritance** and **Inventory**. The open tab is part of the address, so a link or a
reload lands on the same tab. Older links with `?tab=` still work.

Without the inventory permission, the page is read-only: no *Edit*, *Delete group…*,
*Assign host*, *Add subgroup* or row actions, and the fields and values cannot be
changed.

### Variables

The *Variables* tab lists the group's values, one row per field. Each row shows the
field, its type, the value to enter, and where the value in effect comes from: the
group's own value, an inherited one, or the field's default. Change as many values as
you like, then use the card's **Save**; **Discard** drops what you typed. If someone else
saved in the meantime, your save is refused and you are asked to reload.

### Members, Subgroups and Inventory

*Members* lists the hosts in the group (see [Assigning hosts](#assigning-hosts)) and
*Subgroups* its child groups.

*Inventory* shows the exact inventory Ansible receives for this group, as colour-coded
JSON with line numbers. Sections fold and unfold, *Expand all* and *Collapse all* do it
for the whole document, and *Copy* copies it. Secret values are masked.

### Inheritance

The *Inheritance* tab shows how values override each other. It has one row per variable
and one column per level, from the weakest on the left to the strongest on the right:
the field's default, the groups on the way down to this one, and in the host view the
host itself. The value that wins is highlighted. Use the switch at the top to view the
group itself or a host you choose.

A field's default counts at the level of the group that defines the field. When two
groups at the same depth set the same variable, the one whose name comes later in the
alphabet wins.

## Variable schema

Open a group and choose **Manage fields …**. The same variable editor
is used for inventory groups, for [job templates](/pulsix/user/playbooks-and-jobs/#template-variables)
and for [shared job templates](/pulsix/admin/shared-resources/). In a group, it opens as a
dialog:

- On the **left**, one readable row per field: its name, label and default, and three
  clickable badges. The **type** badge opens a menu that explains each type; the second
  badge switches between *group* and *per host*; the third between *required* and
  *optional*. Buttons move a field up or down (the order is the order of the generated
  form), and **Add field** adds one.
- On the **right**, the selected field is edited: name, label, type (shown as cards),
  scope, required, and a default that fits the type. **More settings** holds *Active*,
  the description, *Hosts may override*, the limits (min / max, items), the pattern,
  and the list item type or sub-fields.
- A **repeater** or **object** lists its sub-fields in the same editor; **Add sub-field**
  adds one.
- The **Assign preview** tab shows, as you edit, the form an operator fills in when
  assigning a host to the group.
- Nothing is saved until **Save**; **Cancel** drops the changes. Closing the dialog with
  unsaved changes asks first.

The field types:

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

- **group**: set once in the group's *Variables* tab and applied to every member.
- **host**: asked only when a host is assigned **directly** to that group, and stored
  as that host's variable. A host assigned to a child group inherits its ancestors'
  group-scoped values through Ansible's own group inheritance, but it does not answer
  an ancestor's host-scoped fields unless it is also a direct member of that ancestor.
  Use host scope for anything that differs per host, such as the virtual hosts a web
  server serves.

A group-scoped field can be marked *overridable*, letting a host replace the group
value.

The **Active** switch takes a field out of use without deleting it: an inactive
field is not shown in the forms, not checked, and neither its value nor its default
reaches Ansible. Values already stored under it are kept, so switching it active
again brings them back.

A group's fields are always typed in by hand: only job templates can take their
fields from a playbook.

## Assigning hosts

Only managed hosts can join a group. In the *Members* tab, **Assign host** lets you
pick one from the managed hosts
that are not yet members; with many hosts, type part of its name to search. Pulsix then
shows a form generated from the schema:
group-scoped values read-only for context, host-scoped fields to fill in, repeaters
with *add row* buttons, validation as defined in the schema. A host cannot be saved
into a group with missing required values; incomplete assignments are marked in the
group's *Members* tab.

The same works from the other side: on a host's page, the *Inventory & facts* tab has
**Add to group…** with the same form, and **Edit values…** and **Remove from group…** for
each group the host is directly in.

A member row opens the host. Its **⋯** menu has *Open host*, *Edit values* (the same
form) and *Remove from group…*, which asks first and deletes the host's values for
this group.

A managed [host from Terraform](/pulsix/user/terraform/hosts/#terraform-groups-become-inventory-groups)
joins the groups its Terraform state gives it by itself. Such a membership is marked
*Terraform* and cannot be removed by hand while the host comes from Terraform; its values
can still be edited.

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
fact with that marking. Secrets are decrypted only for the run. Use the *Inventory*
tab of a group to see the exact result.

### Values written by an assistant

A value or field default an assistant wrote is shown with *written by an assistant*.
A run receives it as plain text — Ansible does not evaluate `{{ … }}` or lookups in
it — until a person changes the value or chooses **Accept as live** next to it (this
needs a signed-in browser session). Saving the form without changing that value keeps
it plain text.

## Secrets per group and per host

A field of type *secret* replaces an encrypted variables file in the repository: the
value is stored encrypted in Pulsix, never shown again after saving, and a playbook
uses it like any other variable (`{{ db_password }}`). No vault password is needed
for it.

- **One value per host:** give the field the scope *host*. Each host is asked for its
  own value when it is assigned to the group.
- **One value for a whole group:** give the field the scope *group* and set it in the
  group's *Variables* tab. Every member receives it, and so does every host in a child
  group, through Ansible's group inheritance.
- **A different value for a child group:** add a field with the same name to the
  child group's schema. Its value wins for the child group's hosts, because Ansible
  ranks a child group above its parent.
- **A different value for a single host:** mark the group field *Hosts may override*;
  the host's value then wins over every group.

So the order, strongest first, is: the host's own value, then the deepest group, then
its ancestors.

A run receives only what its hosts need: the values of the hosts it targets, of the
groups they belong to, and of those groups' ancestors. A run on `web01` never receives
the host secrets of `db01`, nor the group secret of a group none of its hosts belongs
to. Secret values are masked in the run's output.

If a stored secret no longer fits its field, for example after the field's type was
changed in the schema, runs refuse to start until the value is entered again. This
applies to every run in the organization, not only runs on the affected hosts, so
that no run ever receives a half-decrypted inventory.

## Changing a schema later

Adding an optional field needs nothing else. Adding a required field marks affected
members as incomplete until someone fills it in. Removing a field keeps stored values
until the next save of that assignment; nothing is deleted silently.

## Concurrent edits

If someone else saved a schema, the group's values or a host's assignment while you
had it open, your own save is refused and you are asked to reload before trying
again — so two people editing the same group never silently overwrite each other.
