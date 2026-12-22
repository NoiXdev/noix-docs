---
title: Troubleshooting Terraform workspaces
description: Locked state, a vanished commit, a shipped state file, refused repository changes and a missing worker.
---

## "Locked"

OpenTofu keeps a lock file next to the state so that only one run changes it. A run that was killed or lost its worker can leave that lock behind, and the next plan or apply then fails with a message that the state is locked. When a run ended without confirming that it released the state, because its worker was lost or a cancel was not confirmed, the workspace shows "Locked" with "The last run ended without confirming that it released the state (its worker was lost, or a cancel was not confirmed), so the state may still be locked."

1. Open the failed run and find the lock ID. It is in the run's log, in the error that says the state is locked. An error of a provider can name it too.
2. Make sure the run that held the lock has ended. A lock held by a run that is still working protects the state: never release it.
3. In the workspace Settings, Danger zone, choose "Release state lock…" (admins). Enter the "Lock ID" (it looks like 3f2b8c1e-0a4d-4b7e-9c1a-5d6e7f8a9b0c), a note of at least 3 and at most 500 characters, and confirm with "Release lock". "The run that may have left the lock" is offered for reference.

The release runs as its own job, "Terraform unlock". If it fails, the lock may belong to something outside Pulsix, such as a person running OpenTofu by hand against the same state.

## A commit that vanished

An apply uses the exact commit the plan was made from. If that commit is gone from the repository (a force push, a rewritten branch), the apply fails with "the plan's commit is no longer in the repository" unless the worker that takes it still holds the commit in its cache. In that case it runs the reviewed code anyway and its log says the commit is "no longer on branch …"; see [Plans and applies](/pulsix/user/terraform/plans-and-applies/). Without the cache, the reviewed plan cannot be applied as reviewed: plan again and review the new plan.

## "permission denied" on terraform.tfstate

If the repository ships a `terraform.tfstate` file or a `terraform.tfstate.d` folder, initialisation fails, often with "permission denied" on that file, and the remote state is not touched. Pulsix keeps state in the bucket, never in the repository. Remove the files from the repository (and keep them out with `.gitignore`), after you make sure the state is in the bucket.

## The repositories page refuses a change

A repository that a Terraform workspace uses decides which code runs with that workspace's provider secrets, so only an admin may change its url, branch, subpath or credential, or remove its git server key pin. An operator who tries gets, for example, "a Terraform workspace uses this repository, so only an admin removes its git server key pin". An admin's change is allowed and takes effect for the next plan; a plan made before a change cannot be applied afterwards ("The workspace's settings changed since this plan ran. Plan again."). A repository of a workspace cannot be deleted: "delete the workspace first".

## No worker in zone … can run Terraform jobs

The workspace's zone has no worker that passes the Terraform check. Open the Workers page, read the Terraform column of the zone's workers, and follow [Workers for Terraform](/pulsix/user/terraform/workers/): the play-uid separation, OpenTofu of the manager's version and `PULSIX_MAX_CONCURRENT` at 1.

## A plan that cannot be applied, an apply that was refused

"Plan again" is always the way out: see the list in [Plans and applies](/pulsix/user/terraform/plans-and-applies/). "Nothing was applied" means that the apply was refused before OpenTofu started.

## A run of a template that reads a workspace never starts

If its status is "Waiting for apply", the workspace has changes that are not applied, or was never planned: apply the plan the run page links, or ask one of the people it names under "Can apply". A run waits at most 24 h. If the run is simply queued, no worker of the workspace's zone can read a state: see [Workers for Terraform](/pulsix/user/terraform/workers/).

## A run of a template that reads a workspace fails before Ansible starts

The run's error names the reason and at most a resource address: no state yet ("the workspace has no state yet; apply it first"), no `ansible_host` resource, an encrypted state, a state over 512 MiB, a bucket that did not answer, a provider schema Pulsix does not read, or a name, address or variable that Pulsix does not accept from a state. See [Workspace as inventory](/pulsix/user/terraform/inventory/).
