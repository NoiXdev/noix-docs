---
title: portainer
description: The portainer role runs a Portainer server, optionally behind Traefik, or a Portainer agent that a server connects to.
sidebar:
  order: 5
---

The `portainer` role runs either the Portainer server or an agent, chosen by `portainer_mode`. The compose project lives in `portainer_dir` (`/opt/portainer`).

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

## What it does

- **Server mode (default):** runs the Portainer server. With `portainer_host` set it adds Traefik labels so the UI is reachable on that host name through the shared Traefik network. With `portainer_bind` set it also publishes the UI port 9443 on those addresses.
- **Agent mode:** runs the agent and publishes port 9001 on the addresses in `portainer_agent_bind`. A server connects to it.
- Writes the shared secret (`AGENT_SECRET`) to a file with mode `0600` and starts the project.
- **Server mode with `portainer_admin_password`:** writes the password to a file with mode `0600` and starts Portainer with `--admin-password-file`, so the user `admin` exists from the first start.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `portainer_mode` | `server` | `server` or `agent`. |
| `portainer_version` | pinned release | Version of both images. Server and agents must match. |
| `portainer_agent_secret` | empty | Shared secret of the server and every agent. Keep it in a vault. |
| `portainer_admin_password` | empty | Server only. Password of the user `admin`, at least 12 characters. Keep it in a vault. |
| `portainer_host` | empty | Server only. Host name Traefik routes to the UI. Empty adds no route. |
| `portainer_traefik_network` | `proxy` | Server only. Network Traefik routes on. |
| `portainer_traefik_entrypoint` | empty | Server only. Entrypoint of the route; empty uses Traefik's default. |
| `portainer_bind` | `[]` | Server only. Addresses that publish the UI port 9443. |
| `portainer_agent_bind` | `[]` | Agent only. Addresses that publish the agent port 9001. Required. |

All variables: [portainer in the reference](/infra-collection/reference/variables/#portainer).

## Example

A server behind Traefik, and an agent on another host:

```yaml
- hosts: control
  become: true
  roles:
    - noixdev.infra.docker
    - noixdev.infra.traefik
    - role: noixdev.infra.portainer
      vars:
        portainer_host: portainer.example.com
        portainer_admin_password: "{{ vault_portainer_admin_password }}"
        portainer_agent_secret: "{{ vault_portainer_agent_secret }}"

- hosts: workers
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.portainer
      vars:
        portainer_mode: agent
        portainer_agent_bind: [198.51.100.20]
        portainer_agent_secret: "{{ vault_portainer_agent_secret }}"
```

## Gotchas

- **An agent needs both `portainer_agent_bind` and `portainer_agent_secret`.** The role stops without them. There is no default bind address; use a private address.
- **Set the secret on the server too.** Without it an agent accepts the first server that connects to it.
- **Without `portainer_admin_password`, create the admin within five minutes of the first start.** After that Portainer locks the setup page until it is restarted.
- **`portainer_admin_password` only sets the first password.** Portainer reads it only while no admin exists; to change the password later, change it in Portainer.
- **Keep server and agents on the same `portainer_version`.**
- **Do not publish the UI port on a public address** unless you mean to. Prefer `portainer_host` behind Traefik, or bind `portainer_bind` to a private network address.
