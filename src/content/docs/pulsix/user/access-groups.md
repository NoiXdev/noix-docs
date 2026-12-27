---
title: Access groups and permissions
description: Give members single permissions on top of their role, personally or through access groups, for all templates or selected ones.
sidebar:
  order: 8.2
---

A member's [role](/pulsix/user/team-and-roles/#roles) decides what they can do across
the whole organization. Sometimes a person needs one thing more without a higher role:
a viewer who should run the restart plays, but not edit templates, change hosts or run
commands. For that, owners and admins give **permissions** on top of the role, to one
person or to an **access group**, a named set of members that all get the same
permissions.

Permissions only ever add. They never hide anything: every member still sees what their
role lets them see.

## Who manages access

Only owners and admins manage access groups and permissions, and only while signed in:
no API token, not even an owner's, can read or change them. Owners and admins already
hold every permission below through their role.

## The permissions

| Permission | Lets the holder | Applies to | Included in the role of |
|---|---|---|---|
| **Run templates** | start runs, dry runs and retries of the templates it covers; cancel the runs of those templates they started themselves, and stop their waiting follow-ups | all templates, or selected ones | operators, admins and owners |
| **Approve waiting devices** | approve or reject devices that wait after connecting through a [rollout link](/pulsix/user/agents/#approving-devices) | everything | operators, admins and owners |

**Run templates** is not the whole right to run. It never lets its holder:

- create, edit or delete a template, or change its follow-ups, schedules or triggers;
- run ad-hoc commands, or start a playbook's dry run from the playbook page;
- use *Run now* on a schedule or a webhook trigger;
- approve or reject run requests, not even those their own assistant made: deciding
  stays with operators, admins and owners;
- cancel a run someone else started.

Runs without a template, such as [ad-hoc commands](/pulsix/user/playbooks-and-jobs/#ad-hoc-commands),
follow the role alone; no permission opens them, not even one for all templates.

A template that [enrols agents](/pulsix/user/playbooks-and-jobs/#enrolling-agents-in-a-run)
also needs the *Agents* permission to run, and a permission does not include it. Instead of
*Run*, such a template says *Running this template installs the agent on hosts; ask someone
who manages agents*; a dry run is still possible.

A permission follows the template as its editors change it: when an operator points the
template at other hosts or another playbook, the people who may run it run the new
version. Give run permissions on templates whose editors you trust with the people you
give them to.

## All templates or selected templates

A permission that acts on templates applies either to **All templates** or to
**Selected templates**:

- **All templates** includes templates created later.
- **Selected templates** covers exactly the ones ticked, up to 500. A template that is
  deleted leaves every selection it was in. When the last one goes, the permission stays
  and reads *No templates left — this permission has no effect*, so you can see what
  happened; edit or remove it.

A group or a person holds each permission once. Giving more templates edits that one
permission; it never adds a second.

## Terraform workspace permissions

Three more permissions are for workspaces:

- "Plan workspaces": start plans of Terraform workspaces and discard the ones that wait.
- "Apply plans (no deletions or replacements)": apply a plan that deletes, replaces and forgets nothing. It implies planning.
- "Apply plans that delete, replace or forget": apply a plan that deletes, replaces or forgets resources. It implies applying.

Each is granted for "All workspaces" (which includes workspaces created later) or for "Selected workspaces". A selection with no workspace left reads "No workspaces left — this permission has no effect". The "Who can plan and apply" card of a workspace lists the holders. A member who holds one of these grants can give a personal assistant token the area "Terraform: request plans and applies". A plan grant lets that token request plans only; requesting an apply needs an apply grant (or a role that includes it).

## Access groups

*Settings → Organization → Access groups*, after *Members*, lists the groups with their
members, their permissions (for example *Run templates · 3 templates*) and when they last
changed, with a search. **New access group** asks for a name, unique in the organization
and at most 80 characters, and an optional description of up to 500. An organization can
have 200 groups. A member can be in several groups and holds what all of them give.

A group's page has three cards:

- **Group:** its name and description, saved with *Save*. If someone else changed the
  group meanwhile, the card says so and *Reload* shows their change.
- **Members:** who is in the group, with their role and since when. **Add members**
  opens a searchable list of the members not yet in it; admins and owners are marked *has
  every permission by role*, and a member whose role already includes the group's
  permissions shows *(has these by role)*. Being in a group never gives anyone more
  than an admin decided. *Remove* takes a member out.
- **Permissions:** what every member of the group may do, and on which templates.
  **Add permission**, *Edit* and *Remove*. A *Run templates* row adds *Their personal
  assistants may ask for these runs* (see [Through the assistant](#through-the-assistant)).

**Delete group…** asks first: its members lose the permissions it gave them, unless they
have them some other way.

## Giving a permission

*Add permission* (on a group's page or on a [member's page](/pulsix/user/team-and-roles/#access))
opens a dialog:

1. **Permission**: only the ones the group or person does not hold yet. The line below
   says what it allows.
2. **Applies to**, for *Run templates*: *All templates* or *Selected templates* with a
   search and a checkbox per template. *Add permission* stays off until at least one
   template is ticked.

A person is never offered a permission their role already includes, so an operator gets
none of today's permissions personally, and admins and owners have everything by role
anyway. If a person's role changes to one that includes a personal permission, that
permission is dropped and the activity feed says so. A group is never refused a
permission because of its members' roles.

From a template's page, **Give run permission…** in its *Who can run this* card adds that
one template to a person's or a group's *Run templates* (see [Job
templates](/pulsix/user/playbooks-and-jobs/#who-can-run-a-template)).

## Follow-up runs

A template's [follow-ups](/pulsix/user/playbooks-and-jobs/#follow-up-runs) are other
templates. Each template's *Settings* tab has the card **Follow-up runs for people with a
run grant**, for runs and retries started by someone who runs the template through a
permission rather than their role:

- **Run as configured** (the default): the follow-ups start as for anyone else. The
  permission on the template covers the follow-ups configured on it, even ones its holder
  could not start on their own.
- **Only those they may run**: a run or retry whose follow-ups include a template the
  person may not run, anywhere in the chain, is refused with *This run would start
  follow-up runs you may not start: db-migrate. Run it without follow-ups, or ask an
  admin.* The run dialog and the retry question then offer **Run without follow-ups**.

Follow-ups a person picks themselves in the run dialog must each be templates they may
run, whatever the setting. Operators, admins and owners change the setting. Schedules,
webhook triggers and approved run requests do not run as a permission holder, so the
setting does not touch them.

## Through the assistant

A permission applies while its holder is signed in. Their personal API tokens carry it
too, as long as the token's role in that organization is the person's own role; a token
limited to a lower role carries none. Organization tokens never carry permissions.

An assistant never runs anything directly. With *Run templates*, the holder's **personal
assistant token** may get the area *Jobs: request runs*, and then asks for runs and
retries of the templates the permission covers. An operator, admin or owner approves each
request, as for anyone else. See [Assistant access](/pulsix/user/assistant-access/#create-an-assistant-token).

## Finding out whom to ask

Whoever opens a template's page sees whether they can run it. If not, the line names
who can, for example *You can't run this template. Who can: Alex, Sam (and 3 more) · access
group Deployers.* Only names are shown, never e-mail addresses.

A run that a person's permission does not cover is refused with, for example, *You may
run other templates, not deploy-web. Ask an admin of this organization.*

## When access changes

- A member who leaves or is removed loses their personal permissions and their group
  memberships. If they join again, they start with none.
- Taking someone out of a group, removing a permission or deleting a group takes effect
  at once.
- A run that was already queued or running when a permission went away is not stopped.

## In the activity feed

Every change is in the [activity feed](/pulsix/user/team-and-roles/#activity-feed), for
example:

- *created access group Deployers*, *renamed access group Deployers to Release team*,
  *deleted access group Deployers (4 members, 2 permissions)*;
- *added Sam to access group Deployers*, *removed Sam from access group Deployers*;
- *granted Run templates on deploy-web, restart-nginx to access group Deployers*,
  *granted Run templates on all templates to Sam*, *added db-backup to Run templates of
  access group Deployers*, *revoked Run templates from Sam*;
- *changed member role to operator; dropped permissions now in the role: …* and *removed
  member and 2 access group memberships, 3 permissions*;
- *deleted job template db-backup and removed it from 2 permissions*;
- a template's follow-up setting: *…; set follow-up runs for people with a run grant to
  only those they may run*.

A run, dry run, retry, cancel or run request that a permission allowed, rather than the
role, ends with *(allowed by a permission of access group Deployers)* or *(allowed by a
personal permission)*.

## Example: let the support team run the restart plays

1. Open *Settings → Organization → Access groups* and create the group *Support*.
2. On its page, **Add members** and tick the support staff, who can stay viewers.
3. **Add permission**: *Run templates*, *Selected templates*, and tick *restart-nginx*
   and *restart-php*.
4. On the templates' *Settings* tabs, check **Follow-up runs for people with a run
   grant**.

The support staff now see *Run* on those two templates, and the *I can run* filter on the
*Templates* page lists just them.
