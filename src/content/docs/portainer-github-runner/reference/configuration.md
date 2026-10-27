---
title: Configuration
description: Every environment variable the stack reads, what it does, and what goes wrong if you get it wrong.
sidebar:
  order: 1
---

Paste `stack.env.example` into Portainer's **Advanced mode** environment box and
fill it in. Five values are required; the rest have defaults.

## Required

### `REPO_URL`

The repository this runner serves — `https://github.com/ORG/REPO`.

With `RUNNER_SCOPE=org`, the organisation URL instead. Read
[Security](/portainer-github-runner/guide/security/) first: an org runner
accepts jobs from every repository in the organisation, including ones somebody
adds later.

### `RUNNER_NAME`

How you recognise it under Settings → Actions → Runners. Anything; something
that names the host and the purpose ages well, like `ci-box-e2e`.

**Must be unique** across the runners of that repository or organisation.

### `RUNNER_LABELS`

What a workflow asks for:

```yaml
runs-on: [self-hosted, linux, x64, your-label]
```

`self-hosted`, `linux` and `x64` are added by the runner itself; this is the
specific one.

**Always set something specific.** With only `self-hosted`, any job in scope
lands here — including jobs this host cannot serve.

### `RUNNER_TOKEN`

The **registration token**, from Settings → Actions → Runners → New self-hosted
runner. Valid one hour, single-use; the runner holds its own credentials
afterwards.

:::danger
It goes here and not in `RUNNER_PAT`. Those are two different credentials: the
image hands `RUNNER_TOKEN` straight to `config.sh --token`, but treats
`RUNNER_PAT` as a personal access token and uses it to *call the API* for a
registration token itself.

A registration token placed in `RUNNER_PAT` is therefore sent as a PAT, and
GitHub answers **404**. The container crash-loops on `Obtaining the token of
the runner` followed by `curl: (22) ... 404`, which reads like a wrong URL
rather than a wrong variable.
:::

**If the deploy fails with a registration error**, the token expired. Fetch a
fresh one and set it again — nothing else is lost.

### `RUNNER_PAT`

Optional, and an alternative to `RUNNER_TOKEN` rather than a companion to it: a
personal access token with `repo` scope (or `admin:org` for an org runner),
which the image uses to fetch a registration token whenever it needs one. That
saves refreshing a short-lived token by hand; the trade is a credential that
lives as long as you let it.

Fill one or the other. If both are set, this one wins.

### `RUNNER_ORG_NAME`

Only read when `RUNNER_SCOPE` is `org` or `enterprise`. Leave it empty for a
repository runner.

:::caution
With scope `org` and no org name, the image prints `ORG_NAME required for org
runners` **and then carries on anyway** — its exit runs in a subshell. The
failure you actually see is a second 404, from an API URL with an empty
organisation in it.
:::

### `RUNNER_WORK_ROOT`

The runner's work directory, as an absolute host path. Create it first:

```bash
sudo mkdir -p /srv/e2e-ci/_work
sudo chown 1000:1000 /srv/e2e-ci/_work
```

Two things about it:

- **It must be unique per stack on the same host.** Two runners sharing a work
  root overwrite each other's checkouts.
- **It appears three times in the compose file** — as this variable and as both
  sides of the volume — and all three have to stay identical. See
  [the identical-paths rule](/portainer-github-runner/guide/how-it-works/). Get
  it wrong and Docker mounts empty directories without erroring.

## Optional

### `RUNNER_SCOPE`

`repo` (default) or `org`. See `REPO_URL` and
[Security](/portainer-github-runner/guide/security/).

### `RUNNER_IMAGE`

Default `myoung34/github-runner:2.338.0-ubuntu-noble`.

Pin it — a runner that pulls a new image mid-job loses the job. Pick the OS your
workflows were written against: `ubuntu-noble` is Ubuntu 24.04, which is what
GitHub's `ubuntu-latest` resolved to before the Ubuntu 26 migration beginning
19 October 2026. Pinning is also what stops your runner following that
migration silently.

### `RUNNER_EPHEMERAL`

Default **empty**, which means off.

:::danger
The image tests this variable for **presence, not truth**:
`[ -n "$EPHEMERAL" ]`. Any non-empty value turns ephemeral mode on — including
the word `false`. Setting `RUNNER_EPHEMERAL=false` to disable it does the
opposite, and the only sign is one line in the container log: `Ephemeral option
is enabled`.

Off means empty. On means any value; `true` reads best.
:::

Empty keeps the container between jobs, so pulled images, package stores and
browser downloads stay warm. The cost is that state leaks from one job to the
next.

On gives a clean container per job. Correct for a public repository or one that
takes fork pull requests, at the price of re-downloading everything each run.

:::note
`true` does not solve the leftover-database problem — that lives in a Docker
volume outside the runner container. See
[How it works](/portainer-github-runner/guide/how-it-works/).
:::

### `PRUNE_KEEP`

Default `24h`. How much to keep: images, build cache and stopped containers
younger than this survive.

Do not set it very low. Keeping a day's worth of images is what makes a
self-hosted runner faster than a hosted one; pruning aggressively means every
job re-downloads what the last one used.

### `PRUNE_EVERY_SECONDS`

Default `3600`.

### `PRUNE_VOLUMES`

Default `false`, and think before changing it.

`true` runs `docker volume prune -af`, which on a shared host **destroys other
stacks' data** — a volume whose container has been removed counts as unused.
Only sensible on a host that runs nothing but runners.

### `PRUNE_IMAGE`

Default `docker:29-cli`. The image the prune service runs; it needs nothing but
the Docker CLI.

## Resetting a host

`cleanup.sh` in the repository runs on the host, reports by default and changes
nothing until you name a scope:

```bash
./cleanup.sh                            # what is using disk, and what each flag would do
./cleanup.sh --containers --images      # the usual reset
./cleanup.sh --work /srv/e2e-ci/_work   # clear a work root, keeping _tool and _actions
KEEP=24h ./cleanup.sh --all             # spare anything younger than 24h
```
