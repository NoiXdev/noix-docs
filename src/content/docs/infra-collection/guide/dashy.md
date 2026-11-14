---
title: dashy
description: The dashy role runs the Dashy start page behind Traefik, with its whole configuration kept in Ansible and the in-browser editor switched off.
sidebar:
  order: 14
---

The `dashy` role runs [Dashy](https://dashy.to/), a start page with links, groups and status checks, as the compose project `dashy` in `dashy_dir` (`/opt/dashy`). The whole page is configuration as code: you write it as `dashy_config` and the role renders it to `conf.yml`. The editor in the browser is switched off, so the playbook is the only way to change the page.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

Run the `traefik` role first too. Dashy publishes no host port: Traefik routes `dashy_host` to the container and terminates TLS, so the role needs a running Traefik and its network (`dashy_traefik_network`, default `proxy`).

## What it does

- Checks the settings before it touches the host: `dashy_version` must look like `X.Y.Z`, `dashy_host` must be set and `dashy_config` needs a non-empty `sections` list.
- Renders `dashy_config` to `dashy_dir/conf.yml` (mode `0644`) and mounts it read-only into the container.
- Merges three keys over `appConfig`: `preventWriteToDisk`, `preventLocalSave` and `disableConfiguration`, all `true`. They lock the in-browser editor and cannot be turned off, whatever `dashy_config` holds.
- Writes the compose file with Traefik labels for `dashy_host` (and `dashy_traefik_entrypoint` when set), CPU and memory limits, optional `dashy_dns` and `restart: unless-stopped`.
- Starts Dashy. A changed `conf.yml` recreates only Dashy; an unchanged one leaves the container alone.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `dashy_host` | required | Host name Traefik routes to the page. |
| `dashy_config` | required | The whole Dashy config (`pageInfo`, `appConfig`, `sections`). `sections` must not be empty. |
| `dashy_version` | pinned release | Dashy image tag, `X.Y.Z`. |
| `dashy_image` | `lissy93/dashy` | Image without a tag. |
| `dashy_dns` | `[]` | DNS servers of the container, so status checks resolve internal names. |
| `dashy_traefik_network` | `proxy` | Network Traefik routes on. |
| `dashy_traefik_entrypoint` | empty | Entrypoint of the route; empty uses Traefik's default. |
| `dashy_cpus` | `0.5` | CPU limit of the container. |
| `dashy_memory` | `256M` | Memory limit of the container. |

All variables: [dashy in the reference](/infra-collection/reference/variables/#dashy).

## Example

A page behind Traefik with one section, status checks, and an internal resolver for the container:

```yaml
- hosts: control
  become: true
  roles:
    - noixdev.infra.docker
    - noixdev.infra.traefik
    - role: noixdev.infra.dashy
      vars:
        dashy_host: start.example.test
        dashy_dns: [192.0.2.53]
        dashy_config:
          pageInfo:
            title: Start
          appConfig:
            theme: dark
            statusCheck: true
          sections:
            - name: Infrastructure
              items:
                - title: Registry
                  url: https://registry.example.test
                  statusCheck: true
                - title: Portainer
                  url: https://portainer.example.test
                  statusCheck: true
```

## Gotchas

- **No secrets in `dashy_config`.** Dashy serves the rendered config as `/conf.yml` to anyone who can reach the page. Tokens, passwords and API keys in it are public to every visitor. Keep the page itself behind your own access control if the links are private.
- **Dashy 4.x lets every visitor make the container send requests.** The endpoints `/cors-proxy` and `/status-check` are open to anyone who can load the page, and the container sends the HTTP requests into every network it is attached to (including backends on the Traefik network that bypass Traefik); `/cors-proxy` returns the responses. Keep the page on an internal or VPN-only entrypoint, or behind access control. `DISABLE_PROXY_ENDPOINTS=true` would also switch off status checks, so access control is the remedy.
- **The lock-down keys are forced on.** `appConfig.preventWriteToDisk`, `preventLocalSave` and `disableConfiguration` are always `true`; setting them to `false` in `dashy_config` has no effect. Change the page only through the playbook.
- **Status checks run from inside the container.** The container, not your browser, resolves and requests each URL. Internal names resolve only if `dashy_dns` points at an internal resolver (for example the one from the [dns role](/infra-collection/guide/dns/)), and that resolver must answer the container's queries. Where they come from depends on where the resolver runs:
  - **Same host** (the `dns` role, which uses host networking): queries leave from whichever of the container's networks Docker uses as the default route. Normally that is the compose network `<dashy_project>_default`, but it depends on network naming, and with another project name it can be the Traefik network. Docker picks a compose network's subnet from the daemon's address pools and may pick another one when the network is recreated, so allow every pool the container's networks come from, including the Traefik network's: the ranges in `docker_address_pools` if you set them, otherwise Docker's defaults `172.16.0.0/12` and `192.168.0.0/16` (narrow the second if your LAN uses it).
  - **Another machine**: Docker masquerades the queries, so they arrive from the Docker host's own address; allow that address.

  With `dashy_dns` empty or the resolver refusing the queries, checks of internal names show as down.
- **A config change recreates only Dashy.** `conf.yml` is a single-file bind mount that Dashy reads at start, so the role recreates the container when the file changes. Other services are untouched, and the page is briefly unavailable.
- **No host port is published; Traefik is required.** There is no way to reach Dashy without the route. Apply `traefik` first and make sure `dashy_traefik_network` is the network it uses.
- **An empty or missing `sections` list is refused** before the host changes.
