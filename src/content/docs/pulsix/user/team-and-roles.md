---
title: Team and roles
description: Invite members, open a member's page to change the role, and review the activity feed.
sidebar:
  order: 8
---

## Roles

| Role | Can |
|---|---|
| **Viewer** | See hosts, agents, inventory groups and variables, jump hosts, jobs and schedules, monitoring, alerts, maintenance windows and status pages |
| **Operator** | Everything a viewer can, plus change hosts, inventory groups and variables, enrol and revoke agents, run playbooks, change checks, rules, maintenance windows and status pages, acknowledge alerts, see which credentials and notification channels exist, and read the activity feed |
| **Admin** | Everything an operator can, plus manage credentials, jump hosts, workers, members, tokens, notification channels, alert routes, on-call rotations and organization settings |
| **Owner** | Everything, including deleting the organization and granting the owner role |

An organization always keeps at least one owner. Only owners can grant or revoke the
owner role.

Owners and admins can give a member single permissions on top of their role, for example
running selected job templates as a viewer, personally or through an access group. See
[Access groups and permissions](/pulsix/user/access-groups/).

## Settings

Opening *Settings* in the organization's sidebar switches the left sidebar to the
settings navigation: *← Back to <organization>* and then the groups *Organization*,
*Alerting* and *Instance*. Your personal pages are not here but under *My account* in
the account menu (see [Account and security](/pulsix/user/account-and-security/#your-settings)). Pages are one column of cards; switches apply at once, and
forms save with the *Save* button at the bottom of their card (see [How settings are
saved](/pulsix/user/account-and-security/#how-settings-are-saved)). The *Organization*
group holds the pages of the organization you are in:

- **General**: the organization's name and its slug. Owners and admins can rename
  the organization. The slug is part of every address and API token scope, so it
  cannot be changed. Below them, the **Monitoring** section holds *Warn after N days
  without contact*: when a client host has not been seen for that many days, Pulsix
  opens a warning (default 14, 0 switches it off, up to 365). Everyone in the
  organization can see the value; owners and admins can change it. See [When a client
  is off](/pulsix/user/monitoring/#when-a-client-is-off). The section also holds
  *Keep measurements for*: how long this organization keeps its measurements and state
  history, 30, 90 or 365 days, or the installation's default. It can never be longer than
  the maximum the operator set for the installation, so longer choices are not available
  then. Lowering it deletes older measurements and state history within the hour (a very
  large amount can take a few hours); raising it does not bring deleted data back.
  Alerts, the activity log and the current values of checks are not affected. Everyone
  in the organization can see the choice; owners and admins can change it. See
  [Retention](/pulsix/admin/configuration/retention/). The **Assistant access** section
  turns on whether assistant tokens of this organization may be used; everyone can see
  it, owners and admins can change it. See [Assistant access](/pulsix/user/assistant-access/).
- **Members**: the members and invitations, described below (owners and
  admins).
- **Access groups**: named sets of members that get the same permissions (owners and
  admins); see [Access groups and permissions](/pulsix/user/access-groups/#access-groups).
- **Activity**: the activity feed (operators and above).
- **API tokens**: see [Account and security](/pulsix/user/account-and-security/#api-tokens).
- **Secrets**: the credentials of devices that checks from the Pulsix server read, such as
  SNMP communities; see [Organization secrets](/pulsix/user/organization-secrets/).
- **Notification defaults**: what reaches every member personally unless they choose
  otherwise — each event *On*, *Off* or *Inherit* (the installation's value), in the app,
  by e-mail and in the browser (for everyone who turned browser notifications on). Each row shows what a member who changed nothing gets and where that
  comes from. These are defaults only: every member can change every setting on their own
  [Notifications](/pulsix/user/account-and-security/#notifications) page, and their own
  choice always wins. Turning e-mail on here sends mail to every member who has not
  chosen otherwise. Everyone sees the defaults; owners and admins change them, and each
  change is in the activity feed.

The *Alerting* group (notifications, alert routes and on-call rotations) is shown
to operators and above. The *Instance* group is shown only to instance
administrators; see [Instance administrators](#instance-administrators).

## Inviting members

*Settings → Organization → Members → Invite member*: e-mail address and role. The
invitee receives a link that is valid for seven days, chooses a display name and a
password of at least 12 characters, and is asked to enrol a second factor. People
who already have a Pulsix account (in another organization, for example) sign in to that account first and then open the link: the invitation shows
which account they are signed in as and joins it with one click. Opening the link
without signing in asks them to sign in; the invitation stays valid until then. An
expired or already used link says *This invitation is invalid or has expired. Ask for a
new one.* (in German, *Diese Einladung ist ungültig oder abgelaufen. Bitte um eine neue.*),
and the fields are locked while the request runs.

Invitations are listed under the member table with the address, role, who sent
them and when they expire. *Revoke* withdraws one, and its link stops working.
*Resend invitation* in a row's menu sends the invitation again with a new link: the
old link stops working, the new one is valid for another seven days, and you become
the invitation's sender. When the installation sends no mail, the new link is shown
for you to pass on, just as when inviting. If the mail cannot be sent, the
invitation stays exactly as it was. An invitation that expired without being
accepted stays in the list, marked *Expired* and with its own *Resend* button, for
30 days after it expired; after that Pulsix deletes it. Accepted invitations are
kept.
An invitation also lapses on its own when the person who sent it can no longer
manage members: when they are removed from the organization, lose the admin or
owner role, or have their account deactivated.

## The member page

The member list and the member pages are for owners and admins. Click a member in
the list to open their member page. It shows their role in this organization; change
it there with *Change role*, or take the member out of the organization with
*Remove from organization*. The usual rules apply: an organization keeps at least one
owner, and only owners grant or revoke the owner role. Removing a member closes
their sessions for this organization immediately; the account itself stays.

Organization owners and admins cannot change a member's password or second factor,
or sign them out: an account can belong to several organizations, so those actions
are for instance administrators only. When an instance administrator opens a
member page, it also shows the account's *Sign-in* and *Actions* sections; see
[Users and organizations](/pulsix/admin/users-and-organizations/#account-actions).
If you have lost your password or second factor, ask an instance administrator.

The member list has an **Access** column: how many access groups the member is in and
how many permissions they hold personally, for example *2 groups · 1 permission*, or
*None*.

### Access

The **Access** card on the member page shows what the member may do on top of their role.
Its top row lists the [access groups](/pulsix/user/access-groups/#access-groups) they are
in, each a link to the group, with **Change groups** to tick or untick groups. Below, a
table lists every permission they hold: the permission, what it applies to (*All
templates* or the template names) and where it comes from, *Personal* or the group's
name, which links to the group. Only personal rows are changed here, with *Edit* and
*Remove*; a group's permissions are changed on the group's page. **Add permission** gives
the member a personal permission (see [Giving a
permission](/pulsix/user/access-groups/#giving-a-permission)). For an admin or owner the
card says *Admins and owners can do everything below by role* instead of the table.

Personal permissions replace what earlier versions called extra permissions: a member
who had **Approve devices** now holds *Approve waiting devices* as a personal permission
for everything, and nothing else changes for them. An extra permission added on a server
that was not upgraded yet while the upgrade ran is not carried over: give it again
afterwards. A permission the member's role already
includes is not offered: today's permissions are both included from the operator role up,
so the card offers them to viewers only.

Permissions apply while the member is signed in, and to their personal tokens unless a
token is limited to a role below the member's own. A personal assistant token uses them
only through its areas, and with *Run templates* it only asks for runs (see [Through the
assistant](/pulsix/user/access-groups/#through-the-assistant)).
They never apply to organization tokens. Only owners and admins change them; each change
appears in the activity feed. Removing a member removes their personal permissions and
group memberships; changing the role to one that already includes a personal permission
drops it.

### Terraform workspace permissions

The permissions list gains three entries for workspaces:

- "Plan workspaces": start plans of Terraform workspaces and discard the ones that wait.
- "Apply plans (no deletions or replacements)": apply a plan that deletes, replaces and forgets nothing. It implies planning.
- "Apply plans that delete, replace or forget": apply a plan that deletes, replaces or forgets resources. It implies applying.

Each is granted for "All workspaces" (which includes workspaces created later) or for "Selected workspaces". A selection with no workspace left reads "No workspaces left — this permission has no effect". The "Who can plan and apply" card of a workspace lists the holders. A member who holds one of these grants can give a personal assistant token the area "Terraform: request plans and applies". A plan grant lets that token request plans only; requesting an apply needs an apply grant (or a role that includes it).

## Activity feed

*Settings → Organization → Activity* lists every change made in the organization:
who did what to which object, when, with a short summary. Filter by person or object
type; the [API](/pulsix/reference/api/) can also filter by time. Your own actions
across all organizations are available through the API (`GET /api/v1/me/activity`);
the app has no page for them yet.

Turning a workspace's automatic apply on or off is recorded in the activity log as `PUT setWorkspaceAutoApply`, and an automatic apply is recorded as `workspace.auto_apply` with the schedule or the webhook as its actor. An apply that an approved request started is recorded on the workspace too, as `POST applyWorkspacePlan` with the approver as its actor and "(approved request …)" in its summary.

## Instance administrators

The person running the installation is an instance administrator. Only instance
administrators can create organizations, see every account and organization on the
installation, help someone who is locked out (a reset link, a temporary password, a
reset second factor), deactivate accounts, and configure outgoing mail, the
language, backups and shared resources. See
[Users and organizations](/pulsix/admin/users-and-organizations/). Instance
administrators do not see the data of organizations they are not members of.
