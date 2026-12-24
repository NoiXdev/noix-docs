---
title: Workers for Terraform
description: What a worker needs before it takes Terraform jobs, how to read the Terraform column of the Workers page, and how plugin caches and trust domains work.
---

Terraform plans and applies run on workers, in the zone of the workspace. A worker takes Terraform jobs only when it passes a check at every start, and it tells the manager the result, which the Workers page shows in its Terraform column.

## Requirements

A worker runs Terraform jobs only when all of this holds:

1. **The play-uid separation is on.** Terraform code runs with your provider secrets, so it never runs as the worker itself: it runs as the second, unprivileged account that playbooks use. Set `PULSIX_WORKER_PLAY_UID=65533` (the uid of the account in the official image) on the worker. A new installation from the compose file already has it on; for a worker started with `docker run`, the command of the Add worker dialog carries `-e PULSIX_WORKER_PLAY_UID=65533`. A worker that was set up without it needs the variable added and a restart, and a custom image needs the setuid helper and the second account that the separation describes.
2. **OpenTofu is installed, at the version of the manager.** The official worker image `noixdev/pulsix-worker:<version>` carries the OpenTofu that its manager release reads, at `/usr/local/bin/tofu`. A worker with another version reports "No usable OpenTofu, or a version other than the manager's" and takes no Terraform jobs; upgrade the workers of a zone together with the manager. A custom image installs exactly the version the header of a workspace shows. `PULSIX_WORKER_TOFU_BIN` names another path; setting it to an empty value turns Terraform off on that worker.
3. **`PULSIX_MAX_CONCURRENT` is 1.** Plays and Terraform runs share the one play uid, so a run is kept from another job's files only when the worker runs one job at a time. With `PULSIX_MAX_CONCURRENT` above 1 the worker reports Terraform unavailable and takes no Terraform jobs; its playbook jobs still run several at a time. Keep it at 1 (the default) on every worker that should run Terraform.

After a change, restart the workers (`docker compose up -d`, or restart the container) and look at the Workers page: a ready worker shows "Can run Terraform jobs (OpenTofu …)".

## What the Terraform column says

| The column shows | Meaning and what to do |
|---|---|
| Can run Terraform jobs (OpenTofu …) | Ready. |
| Play-uid separation off | `PULSIX_WORKER_PLAY_UID` is not set. Set it to 65533 and restart. |
| The play-uid helper did not answer | The setuid helper that reaches the play account failed its test: the account or the helper is missing, as in a custom image. |
| No usable OpenTofu, or a version other than the manager's | OpenTofu is missing, does not start, or is not the manager's exact version. The version found is kept for the page. |
| Terraform turned off on this worker | `PULSIX_WORKER_TOFU_BIN` is empty. |
| Runs more than one job at a time; keep PULSIX_MAX_CONCURRENT at 1 | `PULSIX_MAX_CONCURRENT` is above 1. |

A workspace whose zone has no ready worker says "No worker in zone … can run Terraform jobs: turn on the play-uid separation, and keep each such worker to one job at a time." A plan waits for a worker. If workers exist but none has the version a pending plan was made with, the plan page says "No worker with OpenTofu … is online".

## Runs that read a workspace's state

A job template that takes its hosts from a workspace runs on a worker of the workspace's zone that reads the state itself. Such a worker needs this release and the play-uid separation (requirement 1 above); it needs neither OpenTofu nor `PULSIX_MAX_CONCURRENT` at 1. A worker whose Terraform column reads "Play-uid separation off" or "The play-uid helper did not answer" takes no such run, and neither does a worker of an older release. The column shows one reason only: "Terraform turned off on this worker" and "Runs more than one job at a time; keep PULSIX_MAX_CONCURRENT at 1" say nothing about whether the worker can take such a run. The run stays queued until a worker of the zone can take it, so upgrade the zone's workers together with the manager. See [Workspace as inventory](/pulsix/user/terraform/inventory/#workers).

## Hosts the state lists

The worker that runs a plan or an apply also lists the hosts of the state for the workspace's [Hosts tab](/pulsix/user/terraform/hosts/). A worker of an older release lists none: the workspace keeps its last listing, nothing changes on its hosts, and the tab says "The worker that ran the last plan does not report hosts; update it." Upgrade the zone's workers to the manager's release.

## Provider downloads, caches and mirrors

- **The plugin cache is per worker.** Providers are downloaded once per worker and shared by the runs on that worker (`PULSIX_WORKER_TOFU_PLUGIN_CACHE`, by default a folder in the worker's data directory). Every worker downloads for itself.
- **The lock file of the module decides the provider versions.** The cache is only used for providers that the module's dependency lock file pins, and OpenTofu checks their hashes. Commit `.terraform.lock.hcl` with the code. Without one OpenTofu makes a lock file for the plan, and the run log warns "No dependency lock file in the repository".
- **Run one worker per trust domain.** The runs of a worker share the play uid and its cache, so a hostile module could read another run's files or poison the cache for the next one on that worker. The boundary is the worker, not the workspace. Put workspaces whose code you do not trust equally on separate workers in separate zones.
- **Air-gapped zones** use a mirror: `PULSIX_WORKER_TOFU_MIRROR_URL` (https only) for a network mirror or `PULSIX_WORKER_TOFU_MIRROR_DIR` for a folder.
