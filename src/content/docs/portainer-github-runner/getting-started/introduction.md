---
title: Introduction
description: What portainer-github-runner is, when moving a CI job to your own hardware pays off, and the one risk you accept by doing it.
sidebar:
  order: 1
---

**portainer-github-runner** is a self-hosted GitHub Actions runner packaged as
one Portainer stack: two services, one environment block, no build step.

:::caution[Active development — not proven in production yet]
This is in use and being shaped by that use. **No job has run end to end on it
yet**, and the first real deploy crash-looped on three configuration bugs that
have since been fixed.

What is specifically unproven, worst first:

- **actions that install tooling.** They are written for GitHub's images — a
  known Ubuntu, `sudo`, a predictable `PATH`. Some work inside a runner
  container and some do not, and the failure is usually an installer exiting
  without a reason. Baking the tool into a derived image is the way out.
- **a complete job.** The identical-paths rule is reasoned from how the Docker
  socket resolves paths, not yet demonstrated by a passing suite.
- **long-run behaviour.** Whether a 24-hour prune window is the right trade
  over weeks, on a disk shared with other stacks, is still a guess.

Pin a commit rather than tracking `main` if a surprise would cost you
something.
:::

## When this pays off

GitHub bills hosted runner minutes. Self-hosted minutes are free, so moving a
job onto your own machine removes it from the bill.

The arithmetic only works for **long** jobs. Moving a two-minute typecheck saves
nothing and costs you a machine to look after. The honest sequence is:

1. Look at a run and note how long each job took.
2. Move the one job that dominates.
3. Leave the fast jobs on GitHub's runners — then a push still gets its basic
   verdict when your own host is off.

A worked example: a repository whose push cost 60 billed minutes, 52 of them a
single browser-test job. Moving that one job removed 87 % of the bill and left
four jobs, eight minutes, where they were.

:::note
GitHub announced a per-minute charge for self-hosted runners for March 2026 and
then postponed it. It is not in effect as of October 2026, but check GitHub's
current billing page before you plan around it.
:::

## The risk you are accepting

The runner mounts the host's Docker socket, which is **root on that host**. Any
workflow it runs can start a privileged container and read or write anything on
the machine.

That is a reasonable trade for a private repository with trusted authors, on a
host that carries nothing precious. It is not a trade you should make if the
repository is public or takes pull requests from forks — a stranger's pull
request would then run as root on your machine.

[Security](/portainer-github-runner/guide/security/) covers this properly, and
it is worth reading before you deploy rather than after.

## What is in the stack

| service | what it does |
|---|---|
| `runner` | registers with GitHub and runs the jobs that ask for its label |
| `prune` | removes images, build cache and stopped containers older than a day, hourly |

The second one is not decoration. A persistent runner accumulates one image per
branch build plus every container a job forgets to tear down, and nothing on a
Docker host removes them on its own.

## Next

- [Installation](/portainer-github-runner/getting-started/installation/)
- [Configuration](/portainer-github-runner/reference/configuration/)
