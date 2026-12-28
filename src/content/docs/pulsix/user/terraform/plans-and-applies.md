---
title: Plans and applies
description: Read a plan, apply exactly what you reviewed, discard it, and stop a running apply.
---

A plan shows what an apply would do, and changes nothing. An apply carries out exactly the plan that was reviewed. Start a plan with "Plan" on the workspace; "Plan queued" confirms it. If a plan of the workspace is already queued you are told "A plan of this workspace is already queued", because a workspace runs one Terraform job at a time. When a plan waits for review, "Review plan" opens it.

A plan stays open for 7 days. After that it expires and you plan again. A newer finished plan replaces an older one.

## Reading a plan

The plan page lists the resource changes with a chip per kind and a count. The kinds are create, update, replace, delete, forget, read, import, unknown and "no change". Within each page, destructive changes come first. Each row shows the action, the resource and, where OpenTofu gave one, the reason, for example "cannot be updated in place", "tainted" or "no longer in the configuration". "Show the changed attributes" expands a row. Values are shown "as reported by the run": "(sensitive)" for a sensitive attribute, "known after apply" for a value that does not exist yet, and a value longer than 1 KiB is "cut to 1 KiB". A workspace set to "Show names only" shows the attribute names alone.

- **The destructive callout.** "This plan deletes 2 resources and replaces 1 resource." A change whose action Pulsix does not know counts as destructive: "This plan contains a change whose action is not known; it counts as destructive." Applying such a plan needs the permission to apply plans that delete, replace or forget.
- **Drift.** "Drift outside OpenTofu: …" lists resources that changed in the real world since the last apply, so the plan has to put them back or delete them.
- **Outputs.** "Outputs changing: …" names the outputs that change. Outputs alone do not count as changes, so a plan that only changes outputs shows "No resource changes — the workspace is in sync".
- **Applied and back.** "These changes were applied and are back": the code or the provider reports a difference that an apply does not remove. Fix it in the code. Until you do, the workspace stays "Changes pending".
- **A truncated overview.** "This overview was cut to its first entries; the counts are complete" Very large plans keep the first entries and the full counts.
- **Counts only.** "The run reported its counts only; the list of resources is not available" The counts are right, the list is missing.

### Imports and moves

"Imports and moves alone are not applied: they are applied together with the next create, update, delete, replace or forget" A plan that only imports or moves resources counts as "No resource changes": the workspace stays in sync and there is nothing to apply. The import or move is carried out the next time a plan with a real change is applied.

## When a plan cannot be applied

A plan that is no longer valid still opens, with a note why it cannot be applied, and a plan is made again:

- "The workspace's settings changed since this plan ran. Plan again."
- "This plan was made with another OpenTofu version. Plan again."
- "This plan expired. Plan again."
- "This plan no longer waits for review."
- "No worker with OpenTofu … is online" while the plan waits for a worker of the right version.

## Applying

"Apply…" is offered to members who may apply this plan; when you may not, the page says which permission is needed and who has it. The dialog "Apply this plan?" shows the counts. For a plan that deletes or replaces, you tick "I have reviewed the deletions" first.

Behind the dialog is a fingerprint of the plan as you saw it. If the plan changed while the dialog was open, for example because a newer plan replaced it or its settings moved, the apply is refused and the page shows "It changed since you looked at it" with the current plan. Review it again and apply again; a plan never applies something other than what its reviewer saw.

While the apply runs, the plan page shows "The apply is running." and "Open the run log". When it ends it shows the apply overview: a table of every resource with its Action, Outcome (done, failed or not started), Time and Id.

### Nothing was applied

Some applies are refused when the worker takes them, before OpenTofu starts: the workspace's settings moved after the review, the plan's key is gone or the workspace moved to another zone. The plan page then says "Nothing was applied: …" and the reason, followed by "Plan again." Nothing ran; the reviewed plan can no longer be applied as reviewed, so the status is "Apply failed" until a new plan is made.

### The commit is gone from the repository

An apply uses the exact commit the plan was made from. If that commit is no longer on the branch, for example after a force push, the apply still runs the exact reviewed code, from the worker's cache. That works only on a worker whose cache holds the commit; on any other worker the apply fails with "the plan's commit is no longer in the repository". When the cache supplies it, the log of the run says that the commit is "no longer on branch <b> of the remote repository" and that the apply uses the worker's cached copy of exactly that commit.

## Discarding a plan

"Discard…" ends a plan that waits, with an optional note of up to 500 characters. A discarded plan is not applied and you can plan again at any time. Discarding needs the permission to plan.

## Stopping an apply

A running plan or apply can be stopped from its run page by the person who started it while they may still plan (for a plan) or apply (for an apply) on the workspace, and by any operator, admin or owner. For an apply the dialog warns: "Stopping an apply can leave resources half made and the state locked. OpenTofu gets up to 15 minutes to stop." An apply can also be stopped with *Cancel run* in its **⋯** menu on the *Runs* list, which asks the same question. The list asks it for every apply that has not finished, a queued one included, because a row's status can be a moment old; the run page asks while the apply runs. The question stays open while the stop is sent and shows a refusal inside it.

- OpenTofu is asked to stop first and is given up to 15 minutes to write the state it has changed; only then is it killed. A plan is given 60 seconds.
- Resources that were being created or changed when you stopped may be half made. Look at the apply overview and at the provider, then plan again.
- If the run was killed, the state may still hold a lock; see [Troubleshooting](/pulsix/user/terraform/troubleshooting/).
- A provisioner that ignores the stop signal holds the stop up for the whole 15 minutes.
- Redaction masks exact occurrences of the secret values Pulsix knows. The output of a provisioner is not redacted beyond that: anything a command prints in another form (encoded, cut or transformed) is not masked, and the error text of a failing provisioner is written to the log. Do not let a provisioner print secrets.
