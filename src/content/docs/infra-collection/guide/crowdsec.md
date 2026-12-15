---
title: crowdsec
description: The crowdsec role installs the CrowdSec agent and its iptables firewall bouncer, which also blocks traffic to published Docker ports.
sidebar:
  order: 9
---

The `crowdsec` role installs CrowdSec and its iptables firewall bouncer (`crowdsec-firewall-bouncer-iptables`) from the official repository.

## What it does

- Adds the CrowdSec apt repository. The downloaded signing key must carry `crowdsec_apt_key_fingerprint`; if it does not, the run stops and the key file is removed.
- Checks that every entry of `security_allowlist` and `crowdsec_allowlist` is an IP address or CIDR.
- Installs the collections in `crowdsec_collections` (`crowdsecurity/linux`, `crowdsecurity/sshd`). Collections you installed otherwise are left alone.
- Writes one acquisition file per entry of `crowdsec_acquisitions` in `/etc/crowdsec/acquis.d` (`noixdev-<name>.yaml`) and deletes files of entries you removed. The default reads the journal of `ssh.service`.
- Removes the `setup.*.yaml` files the package generates on first install (`crowdsec_remove_setup_acquisitions`), so no log is read twice and every failure is counted once.
- Writes the scenarios for failed logins (`crowdsec_http_login_failures`, Portainer's by default) to `/etc/crowdsec/scenarios/` (`noixdev-http-login-bf.yaml`, `noixdev-http-login-bf-ipv6.yaml`).
- With `crowdsec_traefik`, reads Traefik's access log; see [Reading Traefik's access log](#reading-traefiks-access-log).
- Writes a whitelist parser from the allowlists (and, with `crowdsec_traefik`, the Traefik network).
- Registers the bouncer once as `crowdsec_bouncer_name`. Its API key is kept only in the bouncer's configuration and never appears in the output.

## The bouncer and Docker

The bouncer blocks in the `INPUT` chain and, when Docker is present, in `DOCKER-USER`. That second chain matters because ports published by containers bypass `INPUT`.

`crowdsec_bouncer_docker_user` decides:

- unset (default): guard `DOCKER-USER` only if `/usr/bin/docker` exists when the role runs;
- `true` or `false`: force it on or off.

With `DOCKER-USER` on, the bouncer starts after `docker.service`.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `security_allowlist` | `[]` | Management networks never banned. Shared with `fail2ban`. See [the lockout guard](/infra-collection/guide/security-allowlist/). |
| `crowdsec_allowlist` | `[]` | Further addresses never banned on this host. |
| `crowdsec_collections` | `linux`, `sshd` | Hub collections that must be installed. |
| `crowdsec_acquisitions` | the `ssh.service` journal | Log sources. Keep at least one; CrowdSec does not start without. |
| `crowdsec_bouncer_docker_user` | unset | Also block in `DOCKER-USER`. |
| `crowdsec_traefik` | `false` | Read Traefik's access log. See [Reading Traefik's access log](#reading-traefiks-access-log). |
| `crowdsec_http_login_failures` | Portainer's `POST /api/auth`, 422 | What counts as a failed login. See [Failed logins](#failed-logins). |
| `crowdsec_lapi_port` | `8080` | Local API port on 127.0.0.1. Change it when the host publishes 8080 itself. |
| `crowdsec_console_enroll_key` | empty | Enrolls the instance in the CrowdSec console. |
| `crowdsec_console_name` | `inventory_hostname_short` | Instance name in the console. |

All variables: [crowdsec in the reference](/infra-collection/reference/variables/#crowdsec).

## Example

```yaml
- hosts: servers
  become: true
  vars:
    security_allowlist: [192.0.2.0/24, 2001:db8::/32]
  roles:
    - noixdev.infra.base
    - noixdev.infra.docker
    - noixdev.infra.crowdsec
```

### Reading Traefik's access log

Turn on Traefik's access log and `crowdsec_traefik`:

```yaml
- hosts: edge
  become: true
  vars:
    security_allowlist: [192.0.2.0/24]
    traefik_access_log: true
    traefik_network_ipv6_subnet: fd00:172:31:255::/64
    crowdsec_traefik: true
  roles:
    - noixdev.infra.docker
    - noixdev.infra.crowdsec
    - noixdev.infra.traefik
```

CrowdSec then follows the Traefik container's output through Docker (`/etc/crowdsec/acquis.d/noixdev-traefik.yaml`; no log file, no logrotate), installs the `crowdsecurity/traefik` collection (the hub's HTTP scenarios: scans, probing, known exploits) and counts [failed logins](#failed-logins). It picks the container up whenever it starts, so the order of `crowdsec` and `traefik` does not matter.

- **Docker and the bouncer in `DOCKER-USER`.** Traefik's ports are published by Docker, so a ban must be enforced in `DOCKER-USER`. The role refuses `crowdsec_traefik` without Docker on the host or with `crowdsec_bouncer_docker_user: false`.
- **Real IPv6 addresses need a dual-stack Traefik network** (`traefik_network_ipv6_subnet`, see [IPv6 clients](/infra-collection/guide/traefik/#ipv6-clients)). Without it, every IPv6 client looks like the network's gateway, which is never banned.
- **The Traefik network is never banned** (`crowdsec_traefik_networks`, by default `traefik_network_subnet` and `traefik_network_ipv6_subnet`): requests that pass Docker's userland proxy, such as loopback ones, come from its gateway. With `traefik_network_ipv6_subnet: auto` Docker picks the IPv6 subnet, which the default cannot know: set `crowdsec_traefik_networks` to both subnets, the IPv4 one included (see [IPv6 from the Docker daemon](/infra-collection/guide/traefik/#ipv6-from-the-docker-daemon)).
- **The container name** is `traefik-traefik-1` with the traefik role's defaults; set `crowdsec_traefik_container` if yours differs.
- **Turned off again**, the acquisition and the allowlist entries go; the collection stays and the run warns about it (see [Foreign configuration](#foreign-configuration)).

### Failed logins

The hub's brute-force scenarios count only answers 401 and 403. Many logins answer otherwise; Portainer, for example, answers a wrong password with 422. The role adds its own scenarios for the requests in `crowdsec_http_login_failures`, in every HTTP access log CrowdSec reads (Traefik, nginx):

```yaml
crowdsec_http_login_failures:
  - path: /api/auth       # Portainer (the default)
    status: [422]
  - path: /login
    status: [401, 403]
    method: POST          # the default
```

The path is compared without the query string. More than `crowdsec_http_login_capacity` (5) failures from one client faster than one per `crowdsec_http_login_leakspeed` (`1m`) ban it for CrowdSec's usual 4 hours: an IPv4 client by its address, an IPv6 client by its whole /64, since it can change addresses within it at will. A /64 that holds an address of `security_allowlist` or `crowdsec_allowlist` is never banned this way, so the ban cannot cut off an allowlisted host that shares its /64. Keep each path narrow: a status that also means "the form had an error" bans users who mistype. An empty list removes the scenarios.

### Other log sources

Add them to `crowdsec_acquisitions` (keep the `sshd` entry when you set the list). Each entry is a `name` plus the keys CrowdSec expects (`source`, `filenames` or `journalctl_filter`, `labels`); the name `traefik` is taken while `crowdsec_traefik` is on.

### Console enrollment

Set `crowdsec_console_enroll_key` (from the CrowdSec console) to enroll the instance once. Accept it in the console afterwards. Until you do, every run tries again and reports a change. Keep the key in a vault.

## Foreign configuration

The role reports what it did not install or write, and removes nothing. A run warns about:

- collections that `crowdsec_collections` does not list (the dependencies of a listed collection are not reported),
- sources in `/etc/crowdsec/acquis.yaml`,
- files in `/etc/crowdsec/acquis.d/` other than `noixdev-*.yaml`.

The warning never counts as a change. Add what you want to keep to `crowdsec_collections` or `crowdsec_acquisitions`, or remove it by hand (`cscli collections remove`). The package's `setup.*.yaml` acquisitions are still removed (`crowdsec_remove_setup_acquisitions`).

## Gotchas

- **Run `docker` before `crowdsec`.** With `crowdsec_bouncer_docker_user` unset, the role looks for the Docker binary at that moment. Set it to `true` explicitly if the order cannot be guaranteed.
- **Fill `security_allowlist` first.** See [the lockout guard](/infra-collection/guide/security-allowlist/).
- **Keep at least one acquisition.** Without a log source CrowdSec does not start.
- **Port 8080 is used by the Local API** on 127.0.0.1. Change `crowdsec_lapi_port` if something else on the host publishes 8080.
