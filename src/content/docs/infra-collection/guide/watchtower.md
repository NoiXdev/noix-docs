---
title: watchtower
description: The watchtower role runs Watchtower, which updates the containers that opt in by label on a schedule, with registry credentials that stay current without a restart.
sidebar:
  order: 34
---

The `watchtower` role runs [Watchtower](https://watchtower.nickfedor.com/) as the compose project `watchtower` in `watchtower_dir` (`/opt/watchtower`). It uses `nickfedor/watchtower`, the maintained fork of the archived `containrrr/watchtower`, with the same labels and settings. The archived image speaks a Docker API that Docker 29 refuses. Watchtower checks the containers that opt in on a schedule and recreates each one whose image has a newer version under the same tag.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

## What it does

- Checks the settings before it touches the host: `watchtower_version` must look like `X.Y.Z` (no `latest`), `watchtower_schedule` needs 6 fields or an `@` descriptor, `watchtower_timezone` must be empty or a zone under `/usr/share/zoneinfo`, and `watchtower_env` must not set what the role sets itself.
- Writes the compose file (mode `0600`, in a directory of mode `0750`) with the Docker socket, CPU and memory limits, the network's MTU and `restart: unless-stopped`, and starts Watchtower.
- Updates only containers labelled `com.centurylinklabs.watchtower.enable=true` by default, and removes the old image after an update.
- Mounts the Docker config directory (`watchtower_registry_config_dir`, `/root/.docker`) read-only as `/config` with `DOCKER_CONFIG=/config` when the directory exists, so Watchtower can pull private images.
- With `watchtower_state: absent`, stops and removes the project and removes `watchtower_dir`. Images stay.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `watchtower_schedule` | `0 0 5 * * *` | When Watchtower checks: 6 fields, seconds first, or a descriptor such as `@daily`. |
| `watchtower_timezone` | empty | Time zone of the schedule; empty uses the host's zone, else `Etc/UTC`. |
| `watchtower_label_enable` | `true` | Only update containers with the label `com.centurylinklabs.watchtower.enable=true`. |
| `watchtower_cleanup` | `true` | Remove the old image after an update. |
| `watchtower_include_stopped` | `false` | Also update stopped containers. |
| `watchtower_notification_url` | empty | A [shoutrrr](https://containrrr.dev/shoutrrr/) URL for notifications. A secret: keep it in a vault. |
| `watchtower_registry_config_dir` | `/root/.docker` | Docker config directory with the registry logins, mounted read-only when it exists. |
| `watchtower_env` | `{}` | Further Watchtower settings, such as `WATCHTOWER_SCOPE` or the HTTP API. Values are strings: quote booleans (`"true"`). |
| `watchtower_version` | pinned release | Image tag, `X.Y.Z`. |
| `watchtower_state` | `present` | `present` or `absent`. |
| `watchtower_mtu` | `1500` | MTU of the compose network. |
| `watchtower_cpus` | `0.5` | CPU limit of the container. |
| `watchtower_memory` | `128M` | Memory limit of the container. |

All variables: [watchtower in the reference](/infra-collection/reference/variables/#watchtower).

## Example

A host that pulls from a private registry. The login comes first, so Watchtower starts with the credentials:

```yaml
- hosts: apps
  become: true
  roles:
    - noixdev.infra.docker
  tasks:
    - name: Log in to the registry
      community.docker.docker_login:
        registry_url: registry.example.test
        username: deploy
        password: "{{ vault_registry_password }}"

    - name: Run Watchtower
      ansible.builtin.include_role:
        name: noixdev.infra.watchtower
      vars:
        watchtower_notification_url: "{{ vault_watchtower_notification_url }}"
```

A service opts in with the label, for example in its compose file:

```yaml
services:
  app:
    image: registry.example.test/team/app:stable
    labels:
      - com.centurylinklabs.watchtower.enable=true
```

## Gotchas

- **Log in to the registry before the role runs.** The credentials directory is mounted only if it exists when the role runs. If it does not, Watchtower starts without credentials and cannot pull private images. The next run after the login adds the mount and recreates Watchtower; the containers it watches are not touched.
- **A new login needs no restart.** The directory is mounted, not the file: `docker login` writes `config.json` anew (a temporary file renamed over it), and Watchtower reads it at its next update.
- **No credential helpers.** A Docker config that uses a credential helper (`credsStore`, `credHelpers`) does not work inside the container. It needs plain `auths`, which `community.docker.docker_login` writes on a server without a desktop keychain.
- **The schedule is in `watchtower_timezone`.** By default that is the host's zone, which the [`base`](/infra-collection/guide/base/) role sets. Coming from a setup without a time zone in the container, the schedule ran in UTC before; set `watchtower_timezone: Etc/UTC` to keep that time.
- **Only labelled containers are updated.** Databases and other services without the label stay on their image until you update them yourself. Set `watchtower_label_enable: false` only if every container on the host may be updated without warning.
- **Pin tags you can follow.** Watchtower updates a container when the same tag points to a newer image. A container on an exact version tag (`postgres:16.4`) is never updated; one on a moving tag (`app:stable`) is.
- **Secrets stay out of the logs.** The notification URL and `watchtower_env` go into the compose file only (mode `0600`), and the tasks that write or start it log nothing of them.
