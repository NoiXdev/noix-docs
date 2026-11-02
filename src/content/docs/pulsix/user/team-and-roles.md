---
title: Team and roles
description: Invite members, assign roles, and review the activity feed.
sidebar:
  order: 8
---

## Roles

| Role | Can |
|---|---|
| **Viewer** | See hosts, inventory groups and variables, jump hosts, jobs, monitoring, alerts and activity |
| **Operator** | Everything a viewer can, plus change hosts, inventory groups and variables, run playbooks, acknowledge alerts, and see which credentials exist |
| **Admin** | Everything an operator can, plus manage credentials, jump hosts, workers, members, tokens, channels, status pages and organization settings |
| **Owner** | Everything, including deleting the organization and granting the owner role |

An organization always keeps at least one owner. Only owners can grant or revoke the
owner role.

## Inviting members

*Members → Invite*: e-mail address and role. The invitee receives a link that is
valid for seven days, chooses a display name and password, and is asked to enrol a
second factor. People who already have a Pulsix account (in another organization, for
example) sign in to that account first and then open the link: the invitation shows
which account they are signed in as and joins it with one click. Opening the link
without signing in asks them to sign in; the invitation stays valid until then.

Pending invitations are listed under the member table with the address, role, who
sent them and when they expire. *Revoke* withdraws one, and its link stops working.
An invitation also lapses on its own when the person who sent it can no longer
manage members: when they are removed from the organization, lose the admin or
owner role, or have their account deactivated.

Admins can change a member's role or remove them. Removing a member closes their
sessions for this organization immediately.

## Activity feed

*Activity* lists every change made in the organization: who did what to which
object, when, with a short summary. Filter by person, object type or time. Your own
actions across all organizations are under *Account → Activity*.

## Instance administrators

The person running the installation can create organizations, deactivate user
accounts instance-wide, and configure mail. Instance administrators do not see the
data of organizations they are not members of.
