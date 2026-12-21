---
title: Automation
description: Plan on a schedule or on a push, let plans apply themselves when it is safe, and know who is told when one waits.
---

A workspace can plan by itself, from schedules and from webhooks. Whether those plans also apply themselves is a separate switch.

## Schedules

The Automation card lists the workspace's schedules ("No schedules" when there are none) and "Add schedule" opens the editor. A schedule of a workspace plans it at the times you set; the editor says "A scheduled plan is skipped while a plan of this workspace is queued or running." A schedule row can be paused, and "Run now" starts a plan at once for someone who may plan. A Terraform schedule has no dry run: a plan is already the dry run. Schedules and webhooks of a workspace are managed by members who can write to it.

## Webhooks

"Add webhook" creates an incoming webhook for the workspace; "A call to a webhook plans this workspace. Whether that plan applies itself is the workspace's own switch." The sender setup is the one of every webhook (GitHub, Gitea, GitLab, or your own sender with the Pulsix, bearer or custom presets); the secret is shown once and "Rotate secret" replaces it. A workspace webhook takes no extra variables or limit.

### The branch rule

A workspace plans the branch of its repository. A delivery is checked before anything else:

- A push to **another branch** than the workspace repository's is recorded in the delivery log as "skipped_branch" and plans nothing. There is no per-trigger setting.
- From a **git host** (GitHub, Gitea, GitLab), only a push to a branch plans. A ping, any other event, a tag push, or a push whose ref is a bare ref without `refs/heads/` ends skipped as well.
- From an **own sender** (the Pulsix, bearer and custom presets), a delivery without a branch ref plans, and so does a bare ref. A delivery that names `refs/heads/<other branch>` is skipped.

A skipped delivery spends no rate-limit token of the webhook, so pushes to other branches never make a push to the right branch wait. They are logged, but only one skipped entry per webhook and minute.

"Test call" plans the workspace for real, right now, as you, and skips the allowed-sources check. On a webhook of a git-host preset the test sends `refs/heads/<branch>` with the workspace's own branch, so it plans; a test that ends skipped in a minute that already has a skipped entry writes no new row, although the answer still says skipped. A test call plans at once even when the webhook collects deliveries for a delay. A delivery that arrives while a Terraform run of the workspace is active is skipped ("skipped_active" in the delivery log) unless the webhook is set to queue, and a plan that is already queued is never queued a second time.

## Automatic apply

"Allow automatic apply" is off by default. Without it, schedules and webhooks plan and notify, and a person applies. With it, a plan that a schedule or a webhook started applies itself when its result arrives.

- Only an admin signed in to the web interface turns it on. Anybody who can write to the workspace may turn it off. The card shows "Last changed by … on …". Turning the switch on or off is recorded in the activity log as `PUT setWorkspaceAutoApply`, and an automatic apply is recorded as `workspace.auto_apply` with the schedule or the webhook as its actor.
- An automatic apply "stops for a person whenever the plan deletes or replaces something": deletions, replacements and forgets, and anything of an unknown kind. An update can still change a firewall and a create can still start something, so automatic apply is not a promise that nothing harmful happens.
- A plan that a person or an approved request started never applies itself, whatever the switch says.
- The switch is read when the plan finishes, not when it starts: turning it off while a scheduled plan runs keeps that plan from applying.

### When a plan waits

A plan that is not applied automatically stays pending and one "apply waiting" notice names why:

- the plan's job waited in the queue so long that the plan expired before it finished ("the plan expired"). This is checked first, so it is told even when the switch is off; an expired plan cannot be applied, so plan again;
- the switch is off ("automatic apply is off");
- the plan deletes, replaces or forgets something, or does something unknown ("automatic apply stopped: it deletes or replaces N");
- the workspace's settings, repository or credentials changed since the plan's claim ("the workspace's settings changed");
- another Terraform job of the workspace is queued or running ("another run was queued"): an automatic apply never waits in line behind other work;
- the plan was made with another OpenTofu version than the workers now run ("it was made with another OpenTofu version");
- an approved request started the plan: it always waits for a person, and its notice names no reason.

When the plan's commit is the one last applied, its changes come from outside the code, and the notice ends in " (drift)".

Protect the branch of a workspace that applies automatically. Whoever can push to that branch decides the code that the next plan runs with your provider secrets, and the destructive stop does not hold that back. Turn automatic apply on only for branches whose pushers you trust like an administrator.

## Notices

Two kinds of notice tell people about a workspace.

**In the inbox, by e-mail and by push.** "Terraform plan waits for an apply" goes to the members who may apply that plan: a plan that deletes, replaces or forgets goes only to holders of "Apply plans that delete, replace or forget". The line names the workspace and the number of changes and the reason from the list above. "Automatic apply corrected drift" goes to every active member and is off by default; a member turns it on in their notification settings. The notices a member sees in the inbox are filtered by what they may still do: a notice about one workspace stays visible while the member holds any apply permission on any workspace.

**In channels.** The Notifications card chooses, per event, the channels that are told: "A plan waits for an apply", "An apply ended" and "Drift corrected by an automatic apply". At most one message per plan and event goes to a channel. Messages carry the workspace name, counts and a reason code, never a resource address, a value or output.

- A Terraform apply reaches only the workspace's own "An apply ended" rules. It does not reach the organization's run rules or a job template's rules.
- Terraform runs send no generic "run failed" notice. Only the workspace events tell people about them. A failed Terraform plan is shown only on the workspace page and on the run pages.
- The Notifications section of a workspace schedule offers only "on failure" and "skipped / missed": a schedule of a workspace reports occurrences it skipped and plans it could not start. A webhook of a workspace has no notification rules.

Webhook channels receive the event kinds `workspace.apply_waiting` and `workspace.drift`, and the body has a plan section (id, changes, removals, drift and the reason it stopped). The finished event of a Terraform apply carries `run.trigger` with the value `auto_apply` when an automatic apply ran. Message templates may use the placeholders `workspace.*` (`workspace.id`, `workspace.name`) and `plan.*` (`plan.id`, `plan.changes`, `plan.removals`, `plan.drift`, `plan.stopped`).

## The assistant

An assistant token reads Terraform workspaces and asks for plans and applies, and a person still approves each request. Two token areas control it: "Terraform: read" and "Terraform: request plans and applies". The assistant has six tools: list workspaces, get a workspace, get a plan, get a run's log, request a plan and request an apply. It never approves a request, never plans or applies by itself, and never edits a workspace, its settings, its schedules and webhooks, or its repository: those are set by a person. Secret values are never shown to it. An assistant that asks for a schedule or webhook of a workspace is refused ("a Terraform workspace's automation is set by a person"), and an assistant token without the Terraform read area gets "not found" (HTTP 404) for the schedules and webhooks of a workspace and for its plan and apply runs and their requests, as if they did not exist; the lists of runs and requests leave them out.
