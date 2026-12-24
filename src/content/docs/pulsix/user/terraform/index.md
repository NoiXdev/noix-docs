---
title: Terraform workspaces
description: Plan and apply Terraform code from a Git repository, review every plan in the browser, and keep the state in your own S3 bucket.
---

A Terraform workspace runs the Terraform code of one folder of a Git repository. You see a plan before anything changes, you apply exactly the plan you reviewed, and the state stays in a bucket you own.

## What a workspace is

A workspace is one root module, one state and one zone:

- **One root module.** The repository, the branch (set on the repository), and the folder below it (the "Path") that holds the code.
- **One state.** The state lives in an S3 bucket that you describe with an "S3 state backend" credential. Pulsix never keeps the state itself.
- **One zone.** The workers of that zone run the code. A workspace never runs on a worker of another zone.

A workspace also carries provider secrets (the "Environment variables" credentials it uses), input variables, timeouts, schedules and webhooks, and the channels that hear about it.

## The engine

Pulsix runs your code with OpenTofu. Terraform runs as far as OpenTofu is compatible with it: code written for Terraform works as long as it only uses what OpenTofu supports. The header of a workspace shows the OpenTofu version that plans and applies it. Your `required_version` constraints and language features have to fit that version. Every worker that runs Terraform jobs has exactly that version, and a plan made with one version is never applied with another.

## What the first release can do

- Create, plan and apply a workspace from the browser.
- Review a plan: what it creates, updates, replaces, deletes and forgets, with deletions highlighted.
- Apply exactly the reviewed plan, then see what really happened.
- Plan on a schedule or when someone pushes to the repository, and, if an administrator allows it, apply those plans automatically unless they delete or replace something.
- Be told, in the notification channels and in the inbox, that a plan waits for an apply.
- Let the assistant ask for plans and applies, which a person still approves.
- Let a job template take its hosts from a workspace's state, with runs that wait while the workspace has changes that are not applied.
- Monitor and manage the hosts a workspace's state describes, keep their address and groups current, and delete them after a window when the state drops them.

What it does not do yet:

- Only S3 or S3-compatible storage can hold the state. There is no other backend and no separate lock table: the lock is a lock file next to the state.
- Terraform runs on workers, in the zone of the workspace.
- Hosts that a workspace creates become Pulsix hosts only when someone chooses to monitor them; see [Hosts from Terraform](/pulsix/user/terraform/hosts/). Runs of a template that takes its hosts from the workspace do not pin their host keys, and such a template cannot be chained with one that uses the Pulsix inventory.
- The engine is OpenTofu. Terraform by HashiCorp itself is not run.

## The pages

- [Workspaces](/pulsix/user/terraform/workspaces/): creating one, its settings and who may change what.
- [Plans and applies](/pulsix/user/terraform/plans-and-applies/): reading a plan, applying it, stopping it.
- [Automation](/pulsix/user/terraform/automation/): schedules, webhooks, automatic apply, notices and the assistant.
- [Workspace as inventory](/pulsix/user/terraform/inventory/): a job template that plays on the hosts of a workspace's state, and its runs that wait for an apply.
- [Hosts from Terraform](/pulsix/user/terraform/hosts/): the Hosts tab, monitoring and managing the state's hosts, and what happens when the state drops one.
- [State and secrets](/pulsix/user/terraform/state-and-secrets/): the S3 backend, provider credentials and what a plan can reveal.
- [Workers](/pulsix/user/terraform/workers/): what a worker needs before it takes Terraform jobs.
- [Troubleshooting](/pulsix/user/terraform/troubleshooting/): locks, vanished commits and other things you may meet.
