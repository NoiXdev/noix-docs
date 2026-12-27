---
title: Workspaces
description: Create a Terraform workspace, understand its settings cards and who may change what, and delete it.
---

## Creating a workspace

An administrator creates a workspace with "New workspace" on the Terraform page. The dialog asks for:

- **Name**: how the workspace appears in lists, notices and the run history.
- **Repository**: a repository you already added to Pulsix. Its branch is set on the repository, not on the workspace.
- **Path**: the folder of the root module below the repository.
- **Zone**: the zone whose workers run the code.
- **State backend**: an "S3 state backend" credential. A credential serves one workspace, so the list only offers the ones not yet in use. If every one is in use you are told to add another in Credentials.
- **State key**: leave it empty to use the backend's default key, which is the key prefix of the credential, the workspace id and the state file.
- **Secrets**: the "Environment variables" credentials whose variables every run of the workspace receives.

"Create workspace" saves it. A new workspace shows "Unchecked" until its first plan.

## The status

The list and the header show one status per workspace: Unchecked, In sync, Changes pending, Applying, Apply failed or Locked. "In sync" counts resource changes only: a plan whose only difference is an output does not make the workspace "Changes pending". "Locked" means the last run ended without confirming that it released the state (its worker was lost, or a cancel was not confirmed), so the state may still hold a lock; see [Troubleshooting](/pulsix/user/terraform/troubleshooting/).

## Waiting runs

A workspace that job templates use as their inventory has a tab "Waiting runs" with the runs that wait for its apply ("Runs of templates that take their hosts from this workspace wait here while it has unapplied changes."), oldest first, with "Run", "Template", "Started by" (how the run was started, with its schedule or webhook), "Waiting since" and "Policy". It needs read access to the workspace and the right to see runs. While runs wait, the callout at the top counts them ("1 Ansible run is waiting.", "2 Ansible runs are waiting.") and links the tab with "Show waiting runs".

## Hosts

Every workspace has a tab "Hosts" with the hosts its state lists, each with whether Pulsix monitors it, manages it or why it cannot. Pick hosts there and press "Monitor" to make them Pulsix hosts. See [Hosts from Terraform](/pulsix/user/terraform/hosts/).

## The settings

The Settings tab is a stack of cards. Everybody who can read a workspace sees them; "You can read these settings but not change them" appears when you cannot save.

| Card | What it holds | Who changes it |
|---|---|---|
| Source | Repository, Path, Zone. The branch is set on the repository. | Admins |
| State | The state backend and the State key. Changing the key switches the workspace to another state, so it asks for care. | Admins |
| Secrets | The "Environment variables" credentials passed to every run. | Admins |
| Input variables | Values passed to the code as input variables. They are not secret and everybody who can read the workspace sees them. | Admins |
| Plan overview | "Show names only". | Members who can write to the workspace may turn it on; only admins turn it off. |
| Automation | Schedules, webhooks, "Allow automatic apply" and "Allow follow-ups" (admins). | See [Automation](/pulsix/user/terraform/automation/). |
| Hosts | "Delete removed hosts after (days)": how long a host that the state no longer lists is kept before it is deleted, from 0 to 365 days, 7 for a new workspace. See [The deletion window](/pulsix/user/terraform/hosts/#the-deletion-window). | Admins |
| Timeouts | "Plan timeout (minutes)" and "Apply timeout (minutes)", whole minutes from 1 to 1440. A new workspace starts with 30 minutes for a plan and 2 hours for an apply. | Members who can write to the workspace |
| Notifications | The channels that hear about the workspace. | Members who can write to the workspace |
| Who can plan and apply | A read-only table. | Nobody; see below. |
| Danger zone | "Delete workspace…" and "Release state lock…". | Admins |

The code, the state and the secrets of a workspace decide what runs with your provider credentials, so only admins change them. Operators and members with the right grants plan and apply, and members with write access adjust the rest.

### Saving whole values

The Input variables and Secrets cards save the whole value: what you save replaces the full set. If someone else changed the same card while you had it open, your save overwrites their change with what your editor shows. When another person changed the workspace, the card says "Someone else changed this workspace. Reload to see their change." and offers "Reload".

### Show names only

"Show names only" makes a plan show which attributes change, never their values. It is not retroactive: "Plans made before keep the values they stored". Turn it on before you plan if the values must not be stored, and plan again if older plans hold values you do not want people to see.

## Who can plan and apply

Three permissions decide who may plan and apply, and an administrator grants each of them per workspace or for all workspaces:

- **Plan workspaces**: start plans and discard the ones that wait.
- **Apply plans (no deletions or replacements)**: apply a plan that deletes, replaces and forgets nothing. It implies Plan workspaces.
- **Apply plans that delete, replace or forget**: apply a plan that deletes, replaces or forgets resources. It implies the two above, so a member who holds it needs no other grant to plan or apply.

By role, operators may plan and apply plans that destroy nothing, admins and owners may also apply plans that delete, replace or forget, and viewers only read. A grant gives the same rights to a member whose role is lower. Grants are given on an access group or on a member's page; "All workspaces" includes workspaces created later.

The "Who can plan and apply" card lists who holds what: first the roles, then every grant with the person or access group it comes through, and a line such as "Can plan: …. Can apply: …. Can apply plans that delete, replace or forget: ….".

Starting and stopping runs follows the same rules: whoever may plan may stop a plan they started, whoever may apply may stop an apply they started, and releasing a lock needs an admin.

## Deleting a workspace

An admin deletes a workspace under "Danger zone" with "Delete workspace…". Its plans, runs, schedules, webhooks and notification rules go with it. The state in the bucket stays: nothing deletes it. The button is refused with "A Terraform run of this workspace is queued or running" while a run is active. A workspace that a job template takes its hosts from cannot be deleted ("… templates take their hosts from this workspace; switch them to Pulsix inventory first"), nor one that queued or running Ansible runs read, waiting runs included ("… runs that read this workspace are queued or running; cancel them first"). A workspace that has hosts from Terraform that are not marked removed cannot be deleted either, whether or not they are monitored: "This workspace has 2 hosts from Terraform. Detach them from Terraform or delete them first.", with "Show the hosts", which opens its Hosts tab. Hosts that the state no longer lists and that wait for their deletion window are deleted together with the workspace. A repository that a workspace uses cannot be deleted before the workspace.
