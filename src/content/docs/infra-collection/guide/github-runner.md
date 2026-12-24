---
title: github_runner
description: The github_runner role runs self-hosted GitHub Actions runners for an organization or a repository, either as a fresh container per job or as persistent runners on the host, with the network of container jobs fenced off from the host and the LAN.
sidebar:
  order: 36
---

The `github_runner` role runs self-hosted GitHub Actions runners for a whole organization or for one repository. It registers every runner itself with a GitHub App or a fine-grained personal access token, so nobody copies a one-hour registration token by hand. It has two modes:

- **`container`** (default): each slot runs one job in a fresh runner container from GitHub's runner image, registered just in time for that job and thrown away after it. Jobs reach the internet and DNS, never the host, its LAN or each other.
- **`host`**: persistent runners from GitHub's release tarball, each a systemd service under its own system user.

A run with nothing to do changes nothing. Several runner sets (one per organization, say) share a host as instances (`github_runner_instance`).

**Requires Docker** in container mode, and in host mode with `github_runner_docker: host`. Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI and a daemon that answers; it never installs Docker itself.

## Which mode

| | `container` | `host` |
|---|---|---|
| A job starts on | a fresh container, registered for this job only | the same runner every time |
| Left over from the last job | nothing | the work directory, caches, installed tools |
| Network | internet and DNS only, plus `github_runner_allowed_networks` | whatever the host reaches |
| Docker in jobs | `dind`: a Docker daemon of its own per slot | `host`: the host's Docker (root on the host) |
| `sudo` in jobs | yes, inside the throwaway container | only with `github_runner_sudo: true` |
| Runner version | the image tag, pinned | the release tarball; updates itself unless switched off |

Use container mode unless a job needs the host itself (a device, a tool that cannot run in a container, a cache that must stay between jobs). Setup actions that install packages with `sudo` (`setup-php`, say) work in container mode as they do on GitHub's own runners.

## The credential

Exactly one of the two, kept in a vault.

**A GitHub App** (recommended): it is not tied to a person, and its tokens live for an hour.

1. Create the App in the organization's settings (Developer settings, GitHub Apps). No webhook is needed.
2. Give it the permission **Self-hosted runners: Read and write** (organization permissions) for an organization, or **Administration: Read and write** (repository permissions) for a repository.
3. Install it on the organization, or on the repository.
4. Generate a private key and keep the `.pem` file's content in a vault. Set `github_runner_app_id`, `github_runner_app_private_key` and, if you know it, `github_runner_app_installation_id` (the role looks it up when it is empty).

**A fine-grained personal access token**: the resource owner is the organization (or the repository's owner), with **Self-hosted runners: Read and write** for an organization, or **Administration: Read and write** on the one repository. Set it as `github_runner_token`. The token belongs to a person and expires; renew it in time.

Before it changes anything, the role checks the credential at GitHub and that the runner group exists, and stops with GitHub's answer if not. The credential and every token it mints stay out of logs, process lists, the journal and unit files.

## Public repositories

GitHub warns against self-hosted runners for public repositories: anyone can open a pull request from a fork, and its workflow runs on your runner. If you still do it:

- Set the repository's or organization's Actions setting to require approval for workflows from fork pull requests from all outside collaborators.
- Use container mode, so each job starts clean and cannot reach your network.
- Keep `github_runner_docker: none`, and keep these runners in a group of their own that only the public repositories may use.

## Container mode

Each slot `<n>` of an instance is a systemd service, `github-runner-<instance>@<n>.service`. Its supervisor mints a token, asks GitHub for a just-in-time runner configuration and starts a runner container that takes one job and exits. Then it starts the next. The configuration reaches the container through a `0600` file, never its command line. When GitHub cannot be reached, or a runner ends within a minute without taking a job (an outdated version, say; its last lines go to the journal), the slot waits 5 seconds, doubling to 5 minutes, and recovers by itself.

The supervisor sees from the runner container itself whether it is running a job, so it does not poll GitHub. Many slots on many hosts can share one credential without running into GitHub's rate limit. When a slot stops, it also asks GitHub and waits for a job that is still running, even if GitHub does not answer.

### The network

Every slot has a Docker network of its own. The role's network rules (in the `DOCKER-USER` chain and on the host's input, restored after a Docker restart or a reboot before any slot starts a container) let a job reach:

- the internet,
- DNS at the resolvers the host's Docker uses,
- the networks in `github_runner_allowed_networks`.

Everything else is dropped: the host itself, every private, link-local and shared address range (with the cloud metadata address), the other slots and IPv6. A slot does not start its runner while these rules are missing. The rules are loaded in one step: a change, or a rule that does not load, never leaves running jobs unfiltered.

Each entry of `github_runner_allowed_networks` opens that network to every job of every instance on the host. Add the smallest range that works: a package mirror's address as `/32`, not its whole LAN. A registry mirror on a private address needs its entry here too.

### Docker for jobs

With `github_runner_docker: dind` each slot gets a Docker-in-Docker sidecar on the slot's network, with TLS, sharing the job's work directory. Jobs run `docker` against it and never see the host's socket. The sidecar and its volumes are new for each job.

The sidecar runs privileged, so a job can break out to the host with some effort. Keep `dind` for repositories you trust.

The sidecar's Docker uses `github_runner_dind_address_pool` (`198.18.0.0/15`) for its own networks, so they do not hide a mirror or a resolver from the job. If your LAN uses that range, set another one. `github_runner_allowed_networks` that overlap the pool are refused.

Against Docker Hub's pull limits, set `github_runner_dind_registry_mirrors`; a mirror on `http://` is also allowed as an insecure registry.

### Changes and updates

A change of the image, labels, group, limits or credential applies to idle slots at once. Busy slots finish their job first: the run waits up to `github_runner_update_wait` (30 minutes) for them, then leaves the rest pending and says so; the next run picks them up. A lower `github_runner_version` than the one running is refused unless `github_runner_allow_downgrade: true`.

## Host mode

Each runner `<n>` lives in `/opt/github-runner/<instance>/<n>` and runs as the system user `github-runner-<instance>`, whose home is `/opt/github-runner/<instance>/home`. The role downloads the release tarball, checks its sha256 before it unpacks anything, registers the runner once with `config.sh` and writes its systemd service. A later run does not register it again; new labels are set through GitHub's API.

Jobs run as the runner user and can change their runner's files. The role therefore never runs anything from there as root: it reads and unpacks as the runner user and writes the service itself instead of using the runner's `svc.sh`. Tokens reach `config.sh` without ever appearing in a command line, also when the role runs with `become`.

An update (a new version, or settings that need a new registration) leaves a runner that GitHub reports busy alone. The run waits up to `github_runner_update_wait` for it, then reports it pending; the next run updates it.

- `github_runner_docker: host` adds the runner user to the `docker` group. That is root on the host for every job.
- `github_runner_sudo: true` writes `/etc/sudoers.d/github-runner-<instance>` with passwordless `sudo` for the runner user (checked with `visudo` first); `false` removes it. Every job can then become root on a persistent host, and what one job leaves behind, the next one runs with. If your jobs need `sudo`, prefer container mode.
- Another `github_runner_version` needs `github_runner_checksum` (`sha256:<hex>` of the tarball for the host's architecture); the role knows the checksums of its pinned version only.

### Updates and the 63-day rule

With `github_runner_self_update: true` (default) the runner updates itself. The pinned version is then the one to install and a minimum: a runner that has updated itself past it is left alone, one below it is installed again.

With `false` the runner stays at exactly the pinned version. GitHub assigns no jobs to a runner that is not updated within 63 days of a newer release, so pin a new version in time. The same holds for the image tag in container mode. On each run, in both modes, the role asks GitHub whether the pinned version is deprecated and warns with the dates; it never fails on that. A lower pin than an installed exact runner is refused unless `github_runner_allow_downgrade: true`.

## Scaling down and removing

A lower `github_runner_count` removes the slots or runners above it. A busy one gets `github_runner_stop_timeout` (1 hour) to finish its job. Then it is deleted at GitHub and its files, containers or service are removed.

`github_runner_state: absent` removes the whole instance: every runner at GitHub (also runners of this host and instance whose records here were lost, when they are offline; online ones are reported, never deleted), its services, files, user and images. The network rules go with the last instance on the host.

If GitHub refuses the credential (because it was revoked before the host was taken down, say), `absent` still cleans up the host. It warns and names the runners you then delete at GitHub by hand.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `github_runner_mode` | `container` | `container` or `host`. |
| `github_runner_state` | `present` | `present` or `absent`. |
| `github_runner_instance` | `default` | Name of this runner set on the host. |
| `github_runner_scope` | `org` | `org` (`github_runner_org`) or `repo` (`github_runner_repo` as `owner/name`). |
| `github_runner_count` | `1` | Slots or runners, 1 to 64. |
| `github_runner_labels` | `[]` | Labels besides `self-hosted`, `linux` and `x64` or `arm64`. |
| `github_runner_group` | `Default` | Runner group by name; `Default` at repo scope. |
| `github_runner_docker` | `none` | `dind` (container mode) or `host` (host mode). |
| `github_runner_allowed_networks` | `[]` | Container mode: networks every job may reach. |
| `github_runner_self_update` | `true` | Host mode: the runner updates itself. |
| `github_runner_sudo` | `false` | Host mode: passwordless `sudo` for the runner user. |
| `github_runner_app_id`, `github_runner_app_private_key` | empty | The GitHub App. Secrets: keep them in a vault. |
| `github_runner_token` | empty | Or a fine-grained personal access token. A secret. |

All variables: [github_runner in the reference](/infra-collection/reference/variables/#github_runner).

## Examples

Two runners for an organization, with Docker for jobs, through a GitHub App:

```yaml
- hosts: ci
  become: true
  roles:
    - noixdev.infra.docker
  tasks:
    - name: Run GitHub runners
      ansible.builtin.include_role:
        name: noixdev.infra.github_runner
      vars:
        github_runner_org: example-org
        github_runner_count: 2
        github_runner_docker: dind
        github_runner_labels: [docker]
        github_runner_app_id: "123456"
        github_runner_app_private_key: "{{ vault_github_runner_app_key }}"
```

One persistent runner for a repository, through a fine-grained token, next to the first instance:

```yaml
    - name: Run a host runner for one repository
      ansible.builtin.include_role:
        name: noixdev.infra.github_runner
      vars:
        github_runner_instance: deploy
        github_runner_mode: host
        github_runner_scope: repo
        github_runner_repo: example-org/example-repo
        github_runner_labels: [deploy]
        github_runner_token: "{{ vault_github_runner_token }}"
```

In a workflow, pick the runners by their labels:

```yaml
jobs:
  build:
    runs-on: [self-hosted, linux, docker]
```
