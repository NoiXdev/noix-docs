---
title: Installation
description: Deploy the runner stack in Portainer — the host requirements, the work directory, the registration token and the order the steps have to happen in.
sidebar:
  order: 2
---

## Before you start

**Check what the job needs from the host.** Ports above all: if your job serves
anything — a dev environment, a test database behind a router, a preview server
— whatever it binds has to be free here. A runner that cannot bind its port
fails inside the job, minutes in, not at deploy time.

```bash
ss -ltnp
```

**Give it room.** Size the disk for your job, not for the runner: a browser-test
job that pulls an application image, a database, a cache and a browser needs
tens of gigabytes before it needs anything else. And cores matter if your test
suite runs workers — fewer cores than the suite expects makes the job slower
than the hosted runner you are replacing, which defeats the purpose.

**Do not use a host that carries anything precious.** Not production, not
another project's data. See [Security](/portainer-github-runner/guide/security/).

## 1. Create the work directory

The path matters more than it looks — see
[the identical-paths rule](/portainer-github-runner/guide/how-it-works/).

```bash
sudo mkdir -p /srv/e2e-ci/_work
sudo chown 1000:1000 /srv/e2e-ci/_work
```

`1000:1000` is the runner user inside the container.

## 2. Get a registration token

In the repository: **Settings → Actions → Runners → New self-hosted runner**.
Copy the token.

It is valid for one hour and single-use. It registers the runner, which then
holds its own credentials — so the token being short-lived costs you nothing
after the first deploy.

## 3. Deploy the stack

In Portainer: **Stacks → Add stack → Repository**.

| field | value |
|---|---|
| Repository URL | `https://github.com/NoiXdev/portainer-github-runner` |
| Compose path | `docker-compose.yml` |

Under **Environment variables**, switch to **Advanced mode** and paste the whole
of `stack.env.example` from the repository, then fill the five required values.
[Configuration](/portainer-github-runner/reference/configuration/) explains each
one and what happens if you get it wrong.

Deploy.

## 4. Check it registered

The repository's **Settings → Actions → Runners** should show your
`RUNNER_NAME` as **Idle**, carrying your label.

If the deploy failed with a registration error, the token expired. Fetch a fresh
one and set the variable again — nothing else is lost.

## 5. Point the job at it, last

```yaml
jobs:
  e2e:
    runs-on: [self-hosted, linux, x64, your-label]
```

:::caution
Do this only once the runner shows **Idle**. A `runs-on` label with no runner
behind it does not fail fast — the job queues for 24 hours and *then* fails. Every
push in between leaves a run hanging for a day.
:::

## 6. Tear down what your job leaves behind

Add this to the job itself, before and after. It is the step most workflows
never needed, because a hosted runner is discarded after every job:

```yaml
- name: Tear down anything a previous run left behind
  run: docker compose -f your-stack.yml down -v --remove-orphans || true

# … the job …

- name: Tear down
  if: always()
  run: docker compose -f your-stack.yml down -v --remove-orphans || true
```

Both halves, and in that order. `if: always()` covers a failed job but not a
cancelled one, so the pre-flight is what actually guarantees a clean start.
[How it works](/portainer-github-runner/guide/how-it-works/) explains why this
matters more than disk space.
