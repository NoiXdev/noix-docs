---
title: Organization secrets
description: Store the credentials of devices, such as SNMP communities and v3 users, once for the whole organization.
sidebar:
  order: 2.6
---

*Settings → Organization → Secrets* is where an organization keeps the credentials that
checks run **from the Pulsix server** need. Today that is the [SNMP
check](/pulsix/reference/snmp-checks/): a device has no agent that could hold its
community string or v3 user, so Pulsix holds it.

A secret has a **name** and one to 16 **fields**, each a field name and a value.

- Names and field names have 1 to 64 letters, digits, `_`, `.` or `-`. The name is unique
  in the organization.
- A value has 1 to 4096 bytes of text. Which field names a check reads depends on the
  check; for SNMP see [Versions and the
  secret](/pulsix/reference/snmp-checks/#versions-and-the-secret). An HTTP check reads
  one of three forms: **username** and **password** (Basic), **token** (Bearer), or
  **header** and **value** (a header of its own); see
  [Credentials](/pulsix/reference/http-checks/#credentials).

A check names the secret in its **secret** parameter, so one secret serves any number of
checks and hosts.

## Values are write-only

Pulsix stores the values encrypted and **never shows them again**: not in the page, the
API, the activity log or an error message. The list shows the name, the field names, the
time of the last change and the checks that use it. Everyone in the organization can see
the list; it carries no values.

To change a value you replace the whole secret and enter every field again, the unchanged
ones too. A field you leave out is deleted.

## Who can change secrets

Creating, replacing and deleting need the *credentials* permission, the one that also
covers SSH keys and the other [credentials](/pulsix/user/credentials-and-jump-hosts/):
organization admins and owners (see [Team and roles](/pulsix/user/team-and-roles/)). Each
change is written to the [activity feed](/pulsix/user/team-and-roles/#activity-feed) with
the secret's name and the names of its fields, never the values. The feed does not say
whether a change created the secret or replaced it.

## Create, replace and delete

- **New secret**: enter a name and the fields. If the name exists already, Pulsix refuses
  and says so instead of replacing the secret.
- **Replace**: from the row's menu. The name stays; you enter all fields again. The
  checks use the new values from their next poll.
- **Delete**: from the row's menu. A secret that checks still use **cannot be deleted**;
  the page names the checks. Change those checks to another secret, or delete them, first.
  Deleting a secret that no check uses is final.

A check can name a secret that does not exist yet. Its readings then show `secret "<name>"
is not defined`, and the host page warns about it before the first poll fails.

Through the API the same operations are `GET`, `PUT` and `DELETE` on
`/orgs/<slug>/secrets`; a `PUT` creates or replaces, and with the header `If-None-Match: *`
it only creates and answers 412 when the name exists. See the [API
reference](/pulsix/reference/api/).

## Difference to `agent.yaml` secrets

The [secrets in a host's `agent.yaml`](/pulsix/reference/agent-configuration/) are a
different thing: they live in a file on the host, are read only by that host's agent and
never reach Pulsix. They serve checks that run on the host, such as a database
check. Organization secrets live in Pulsix and serve checks the Pulsix server runs. A
check's **secret** parameter names the one or the other depending on where the check runs:
for an agent check it is a name in the host's file, for an `snmp` or `http` check a name here.
