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
- **Agent mode with `portainer_agent_register_url`:** registers the host as an environment on that Portainer server through its API, so you do not add it by hand. See [Registering an agent](#registering-an-agent).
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
| `portainer_traefik_middlewares` | `[]` | Server only, with `portainer_host`. Traefik middlewares of the route, such as `anubis@file`. |
| `portainer_traefik_name` | `portainer_project` | Server only, with `portainer_host`. Name of the Traefik router and service; each server on one host needs its own. See [Second server for remote agents](#second-server-for-remote-agents). |
| `portainer_login_limit` | `true` | Server only, with `portainer_host`. Limits logins per client and in total. See [Login limit](#login-limit). |
| `portainer_login_client_burst` | `3` | Logins a client can make at once. |
| `portainer_login_client_interval` | `30` | Seconds until the client gets one more login. |
| `portainer_login_total_burst` | `4` | Logins all clients together can make at once. |
| `portainer_login_total_interval` | `5` | Seconds until all clients together get one more login. |
| `portainer_bind` | `[]` | Server only. Addresses that publish the UI port 9443. |
| `portainer_docker_socket` | `true` | Server only. `false`: no Docker socket, no local environment; the server manages only the agents added to it. |
| `portainer_agent_bind` | `[]` | Agent only. Addresses that publish the agent port 9001. Required. |
| `portainer_agent_register_url` | empty | Agent only. URL of the server to register on. Empty registers nothing. |
| `portainer_agent_register_api_token` | empty | Agent only. Access token for the registration. Required with the URL. Keep it in a vault. |
| `portainer_agent_register_address` | empty | Agent only. Address the URL's host name is pinned to, for a server name the host cannot resolve. |
| `portainer_agent_register_name` | inventory host name | Agent only. Name of the environment. |
| `portainer_agent_register_endpoint` | first bind address, port 9001 | Agent only. Where the server reaches the agent. |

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

## Second server for remote agents

A second server can run on the same host as the first, for example as a console for other servers' agents that must not control this host. Give it its own directory, project, host name, admin password and agent secret, and run the role a second time with `include_role` (two entries of the same role under `roles:` can be merged into one run):

```yaml
- hosts: control
  become: true
  roles:
    - noixdev.infra.docker
    - noixdev.infra.traefik
  tasks:
    - name: Portainer for this host
      ansible.builtin.include_role:
        name: noixdev.infra.portainer
      vars:
        portainer_host: portainer.example.test
        portainer_admin_password: "{{ vault_portainer_admin_password }}"
        portainer_agent_secret: "{{ vault_portainer_agent_secret }}"

    - name: Portainer for remote agents only
      ansible.builtin.include_role:
        name: noixdev.infra.portainer
      vars:
        portainer_dir: /opt/portainer-remote
        portainer_project: portainer-remote
        portainer_host: portainer-remote.example.test
        portainer_docker_socket: false
        portainer_admin_password: "{{ vault_portainer_remote_admin_password }}"
        portainer_agent_secret: "{{ vault_portainer_remote_agent_secret }}"
```

- **Traefik names come from `portainer_traefik_name`,** which defaults to `portainer_project`: the router and service are `<name>`, the login router `<name>-login` and its middlewares `<name>-login-client`, `<name>-login-all` and `<name>-login-total`. Two servers with the same name take each other's routes, and so do `a` and `a-login`. The first server keeps the name `portainer`, so its routes do not change. A server whose `portainer_project` is not `portainer` gets new names when you upgrade from v0.10.0 or earlier and is recreated once; set `portainer_traefik_name: portainer` to keep its old names. Changing `portainer_traefik_name` later also recreates the server, and its old router, service and middleware names disappear, so update any of your own files that refer to them (`<old name>@docker`).
- **`portainer_docker_socket: false`** mounts no Docker socket. The server has no local environment and sees only the agents and environments added to it; nobody with access to it controls this host's Docker. Switching an existing server to `false` leaves its local environment in Portainer, unreachable: remove it under *Environments*.
- **Each server has its own agent secret.** Agents use the secret of the server they belong to, so an agent accepts only that server.
- **The login limit counts per server.** Each server has its own limiter middlewares.

## Login limit

Portainer has a login limiter of its own: after 10 logins at once, and then one a second, it refuses every login from that address for an hour. Behind Traefik, Portainer sees Traefik's address for every client, so one client that tries passwords locks everyone out, and Portainer has no setting for it.

With `portainer_host` set, the role therefore limits the logins in Traefik, before they reach Portainer:

- **Per client:** 3 logins at once, then one every 30 seconds. A client is an IPv4 address or an IPv6 /64.
- **In total:** 4 logins at once, then one every 5 seconds, for all clients together. This stays below Portainer's own threshold.

A login over a limit is answered with 429; the UI, sessions and logout are not limited. A flood from many addresses can still use up the total limit: then your login gets 429 too, but only while the flood lasts. [CrowdSec](/infra-collection/guide/crowdsec/) with `crowdsec_traefik: true` bans addresses that keep failing; an answer of 429 does not count as a failed login.

The role refuses values that would defeat the limits, before it changes the host:

- The total burst is at most 5 and not larger than the total interval.
- The client burst is smaller than the total burst, and client burst × total interval is smaller than the client interval.

`portainer_login_limit: false` removes the limits.

Some ways to Portainer's own hour-long refusal (403) remain:

- **Traefik configuration changes during a flood.** Traefik starts the counts over whenever its configuration changes, for example when a container with labels starts. Several changes within seconds, during a flood of logins, can let enough of them through.
- **A Portainer backup during a flood.** Portainer holds requests back while it copies its data and then handles them at once.
- **Signed-in users.** Changing a password and creating an access token count in Portainer's limiter too, and the role does not limit them.

Portainer keeps the refusal in memory only: `docker compose restart` in `portainer_dir` lifts it.

## Registering an agent

With `portainer_agent_register_url` set, an agent adds itself to the server after it starts:

```yaml
- hosts: workers
  become: true
  roles:
    - noixdev.infra.base
    - noixdev.infra.docker
    - role: noixdev.infra.portainer
      vars:
        portainer_mode: agent
        portainer_agent_bind: [198.51.100.20]
        portainer_agent_secret: "{{ vault_portainer_agent_secret }}"
        portainer_agent_register_url: https://portainer.example.com
        portainer_agent_register_api_token: "{{ vault_portainer_register_token }}"
        # only when the host cannot resolve the server's name:
        portainer_agent_register_address: 198.51.100.10
```

- **The token:** create an access token in Portainer (*My account → Access tokens*). Registering needs an administrator, so the token has administrator rights; an administrator user of its own for this lets you revoke the token without touching your own access. Keep it in a vault. The token reaches the API only through a temporary header file (mode `0600`) that is removed afterwards; it is never on a command line or in the output.
- **Matching is by environment name**, `portainer_agent_register_name`:
  - No environment of that name: the role creates an agent environment for `portainer_agent_register_endpoint` and reports a change. While the agent is still starting, the server cannot reach it yet, so the create is retried for a short while.
  - An environment of that name with the same address: nothing changes.
  - An environment of that name with another address: the run fails, names both addresses and changes nothing.
- **Pinning the server's address:** `portainer_agent_register_address` makes curl connect to that address for the URL's host name (`--resolve`), for a server name only an internal DNS knows. The TLS certificate is still checked against the host name.
- **Check mode creates nothing.**
- **The host needs curl.** The `base` role installs it.

## Gotchas

- **An agent needs both `portainer_agent_bind` and `portainer_agent_secret`.** The role stops without them. There is no default bind address; use a private address.
- **Set the secret on the server too.** Without it an agent accepts the first server that connects to it.
- **Without `portainer_admin_password`, create the admin within five minutes of the first start.** After that Portainer locks the setup page until it is restarted.
- **`portainer_admin_password` only sets the first password.** Portainer reads it only while no admin exists; to change the password later, change it in Portainer.
- **Keep server and agents on the same `portainer_version`.**
- **An environment you added by hand under another name is not found.** Registration matches by name only, so it would add a second environment for the same agent. Delete or rename the old one first.
- **Use the `https://` URL for registration** when Traefik redirects HTTP to HTTPS: the role does not follow redirects and fails, saying the server did not answer with a list of environments.
- **Removing a host does not remove its environment.** Delete it in Portainer.
- **Anubis in front of Portainer needs redirect mode.** Portainer answers 401 when a session ends; in Anubis's default mode `anubis@file` turns every 401 into the challenge page, and the UI no longer gets its answer. Set `anubis_public_url` (see [Anubis, redirect mode](/infra-collection/guide/anubis/#redirect-mode)) and then `portainer_traefik_middlewares: [anubis@file]`.
- **Set `portainer_traefik_middlewares` for the server only.** Unlike the other server-only variables, which an agent ignores, it stops the role on an agent or without `portainer_host`; keep it out of group variables that agents share.
- **A middleware Traefik does not know breaks the route.** The role checks the names' form only; Traefik reports an unknown middleware in its log, and the UI is not routed until it exists.
- **Scripts that log in with a password** more than twice a minute get 429. Use an access token (*My account → Access tokens*) instead; requests with a token are not limited.
- **IPv6 clients share one login limit without a dual-stack Traefik network:** Traefik then sees the network's gateway for all of them. Set `traefik_network_ipv6_subnet` (see [traefik](/infra-collection/guide/traefik/)).
- **Name one entrypoint in `portainer_traefik_entrypoint` when Traefik has several default entrypoints.** With none marked `as_default`, all of them are defaults. Each entrypoint with settings of its own counts the logins separately, so the total limit multiplies and Portainer's limiter can trigger again.
- **The login limit does not cover `portainer_bind`.** Clients of the published port 9443 do not pass Traefik; Portainer's own limiter handles them.
- **Do not publish the UI port on a public address** unless you mean to. Prefer `portainer_host` behind Traefik, or bind `portainer_bind` to a private network address.
