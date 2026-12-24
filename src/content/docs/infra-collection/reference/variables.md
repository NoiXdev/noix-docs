---
title: Variables
description: Every variable of every role in the noixdev.infra collection - type, default and meaning, taken from the roles' argument specs and defaults.
sidebar:
  order: 1
---

Every role is configured only through variables. This page lists them per role. The data comes from each role's `meta/argument_specs.yml` (type and description) and `defaults/main.yml` (default); Ansible validates the values against the specs before a role runs.

Roles are listed in the order of the [role guides](/infra-collection/guide/base/). A role's own page explains how the variables work together; this page is the lookup table.

The `list of dict` variables take entries with the keys described in the role guide.

## base

Baseline for Debian and Ubuntu servers. See the [base guide](/infra-collection/guide/base/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `base_packages` | list of str | `["ca-certificates", "curl", "gnupg", "htop", "jq", "rsync", "unattended-upgrades"]` | Packages installed on every host. |
| `base_timezone` | str | `"Etc/UTC"` | System time zone. |
| `base_swap_size_mb` | int | `0` | Size of the swap file in MiB; 0 leaves swap alone. |
| `base_swap_file` | path | `"/swapfile"` | Path of the swap file. |
| `base_swappiness` | int | `10` | vm.swappiness while a swap file is managed. |
| `base_journald_max_use` | str | `"500M"` | journald SystemMaxUse. |
| `base_unattended_upgrades` | bool | `true` | Enable unattended security upgrades. |
| `base_unattended_reboot` | bool | `false` | Let unattended-upgrades reboot when an upgrade needs it. |
| `base_unattended_reboot_time` | str | `"04:00"` | Time of day for such a reboot. |
| `base_sshd_hardening` | bool | `true` | Harden sshd with a drop-in: key-only login, no forwarding of agents, X11 or tunnels, VERBOSE logging (key fingerprints, used by fail2ban and CrowdSec), connection limits and modern algorithms only. The base_sshd_* options below tune it; none of them applies while this is off. |
| `base_sshd_listen_addresses` | list of str | `[]` | Addresses sshd binds to. Empty keeps the distribution default. When set, socket activation is turned off and the nonlocal bind sysctls are enabled, so sshd starts even before an address is up. |
| `base_sshd_port` | int | `22` | sshd port. |
| `base_sshd_permit_root_login` | str | `"prohibit-password"` | PermitRootLogin. The default lets root log in with a key only; set "no" once every play connects as an unprivileged user. One of: `yes`, `prohibit-password`, `forced-commands-only`, `no`. |
| `base_sshd_allow_users` | list of str | `[]` | AllowUsers patterns (user or user@host). Empty writes no AllowUsers line. Include the user Ansible connects as, or the next run is locked out. |
| `base_sshd_max_auth_tries` | int | `3` | MaxAuthTries; keep it above the number of keys a client offers. |
| `base_sshd_login_grace_time` | int | `30` | LoginGraceTime in seconds. |
| `base_sshd_max_sessions` | int | `10` | MaxSessions per connection; Ansible's multiplexing needs several. |
| `base_sshd_max_startups` | str | `"10:30:60"` | MaxStartups (start:rate:full) for unauthenticated connections. |
| `base_sshd_client_alive_interval` | int | `300` | ClientAliveInterval in seconds. |
| `base_sshd_client_alive_count_max` | int | `2` | ClientAliveCountMax; an idle, unresponsive session is closed after interval times count seconds. |
| `base_sshd_allow_tcp_forwarding` | str | `"no"` | AllowTcpForwarding; "local" is enough for ssh -L tunnels to private services. One of: `yes`, `no`, `all`, `local`, `remote`. |
| `base_sshd_kex_algorithms` | list of str | `["sntrup761x25519-sha512@openssh.com", "curve25519-sha256", "curve25519-sha256@libssh.org"]` | KexAlgorithms. The default works on OpenSSH 9.6 (Ubuntu 24.04) and later; add mlkem768x25519-sha256 first where every host runs OpenSSH 9.9 or later. |
| `base_sshd_ciphers` | list of str | `["chacha20-poly1305@openssh.com", "aes256-gcm@openssh.com", "aes128-gcm@openssh.com"]` | Ciphers. |
| `base_sshd_macs` | list of str | `["hmac-sha2-512-etm@openssh.com", "hmac-sha2-256-etm@openssh.com"]` | MACs (only used by non-AEAD ciphers). |
| `base_nonlocal_bind` | bool | `false` | Enable net.ipv4.ip_nonlocal_bind and net.ipv6.ip_nonlocal_bind, so services (sshd, published container ports) can bind an address before it is up at boot. The IPv6 key is skipped on a kernel without IPv6. Always on when base_sshd_listen_addresses is set. |
| `base_static_routes` | list of dict | `[]` | Routes (to, via) set by a oneshot unit after the network is up, on the interface the gateway is reached through. For example a home LAN behind a private network gateway on a host that also has a public interface. |
| `base_mounts` | list of dict | `[]` | Block devices mounted persistently through fstab, for example a Hetzner volume. A device without any filesystem is formatted with fstype once; a device is never reformatted. Every check (device present, filesystem, fstab and current mounts, mountpoint empty) runs before anything changes. |

## system_update

Package upgrades with a reboot when needed. See the [system_update guide](/infra-collection/guide/system-update/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `system_update_upgrade` | str | `"dist"` | `dist` (may add and remove packages, as a new kernel needs) or `safe` (removes none; `yes` is the same). |
| `system_update_autoremove` | bool | `true` | Remove packages that nothing needs any more. |
| `system_update_hold` | list of str | `[]` | Packages kept at their installed version for this run. The ones held before stay held, the others are released afterwards, also when the upgrade fails. |
| `system_update_reboot` | bool | `true` | Reboot when `/var/run/reboot-required` exists after the upgrade; `false` never reboots and reports the pending reboot. |
| `system_update_reboot_timeout` | int | `900` | Seconds the reboot may take until the host answers again, and then until Docker does. |
| `system_update_wait_for_docker` | bool | `true` | After a reboot, wait until `docker.service` is active and `docker info` answers, when it was running before. |
| `system_update_lock_timeout` | int | `600` | Seconds to wait for the locks of apt and dpkg. |
| `system_update_reboot_command` | str | `""` | For the role's own tests only: the command that stands in for the reboot. |
| `system_update_boot_time_command` | str | `""` | For the role's own tests only: the command that reads the boot ID. |

## docker

Docker CE with the compose plugin. See the [docker guide](/infra-collection/guide/docker/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `docker_packages` | list of str | `["docker-ce", "docker-ce-cli", "containerd.io", "docker-buildx-plugin", "docker-compose-plugin"]` | Packages installed from the Docker apt repository. |
| `docker_mtu` | int | `1500` | MTU of the default bridge (1450 on Hetzner private networks). Compose networks need their own driver option; the stacks of this collection set it from the same value. |
| `docker_log_driver` | str | `"local"` | Default log driver. |
| `docker_log_opts` | dict | `{"max-size": "20m", "max-file": "5"}` | Options of the default log driver. |
| `docker_address_pools` | list of dict | `[]` | default-address-pools entries (base, size); empty keeps Docker's default. |
| `docker_live_restore` | bool | `true` | Keep containers running while the daemon restarts. |
| `docker_daemon_extra` | dict | `{}` | Further daemon.json keys, merged last. |
| `docker_users` | list of str | `[]` | Users added to the docker group. |

## tailscale

Tailscale node, optionally a subnet router. See the [tailscale guide](/infra-collection/guide/tailscale/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `tailscale_auth_key` | str | `""` | Auth key used only when the node is not logged in yet. Keep it in a vault. It is handed to tailscale through a temporary file, never on the command line. |
| `tailscale_hostname` | str | `"{{ inventory_hostname_short }}"` | Node name in the tailnet. |
| `tailscale_advertise_routes` | list of str | `[]` | Subnets this node routes into the tailnet; enables IP forwarding. |
| `tailscale_accept_routes` | bool | `false` | Use subnet routes advertised by other nodes. |
| `tailscale_accept_dns` | bool | `false` | Let Tailscale manage DNS on this host. |
| `tailscale_advertise_tags` | list of str | `[]` | ACL tags (tag:name) the node advertises when it joins; changing them later needs a re-join. |
| `tailscale_ssh` | bool | `false` | Enable Tailscale SSH. |
| `tailscale_login_timeout` | int | `120` | Seconds the first login waits for the node to come up. A login that takes longer fails the run, and names a pending device approval. 0 waits forever. |

## traefik

Standalone Traefik with DNS-01 or HTTP-01 certificates. See the [traefik guide](/infra-collection/guide/traefik/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `traefik_image` | str | `"traefik:v3.7.17"` | Traefik image. |
| `traefik_socket_proxy_image` | str | `"tecnativa/docker-socket-proxy:v0.5.0"` | Docker socket proxy image; Traefik never sees the socket itself. |
| `traefik_dir` | path | `"/opt/traefik"` | Directory of the compose project and its state. |
| `traefik_project` | str | `"traefik"` | Compose project name. |
| `traefik_log_level` | str | `"INFO"` | Traefik log level. One of: `DEBUG`, `INFO`, `WARN`, `ERROR`. |
| `traefik_access_log` | bool | `false` | Write an access log to stdout. |
| `traefik_mtu` | int | `1500` | MTU of the compose networks (1450 on Hetzner private networks). |
| `traefik_network` | str | `"proxy"` | Name of the shared network. |
| `traefik_network_subnet` | str | `"172.31.255.0/24"` | Subnet of the shared network. |
| `traefik_network_range` | str | `"172.31.255.0/25"` | Part of the subnet Docker assigns from; must not contain traefik_address. |
| `traefik_address` | str | `"172.31.255.254"` | Fixed address of Traefik on the shared network. |
| `traefik_network_ipv6_subnet` | str | `""` | IPv6 of the shared network. A subnet (CIDR, such as the ULA fd00:172:31:255::/64): the network is dual stack with it, so Docker forwards IPv6 clients with ip6tables and Traefik sees their real addresses instead of the network's gateway; needs Docker 27 or later with ip6tables on. Empty (default): IPv4 only, unless the Docker daemon makes every new network dual stack (daemon.json default-network-opts); then use auto. auto (lower case): Docker decides and the role accepts the network as it is, IPv4 only or dual stack with Docker's subnet, and reports which; the compose file is the one for empty, so switching from empty to auto recreates nothing. Keep a subnet you set yourself: switching it to auto changes the compose file, and Compose recreates the network. With empty or a subnet the role does not convert an existing network: it stops, before any change, when the network's IPv6 setting differs, and names the steps (stop the attached projects, remove the network, rerun). See [IPv6 clients](/infra-collection/guide/traefik/#ipv6-clients) and [IPv6 from the Docker daemon](/infra-collection/guide/traefik/#ipv6-from-the-docker-daemon). |
| `traefik_entrypoints` | list of dict | `[{"name": "web", "port": 80, "redirect_to": "websecure"}, {"name": "websecure", "port": 443, "tls": true, "as_default": true}]` | Entrypoints; see defaults/main.yml for the keys. Keys are name, port, host_port, bind, protocol, tls, as_default, redirect_to, middlewares and responding_timeouts. host_port publishes the container port on another host port, so two entrypoints can share a host port on different bind addresses. A redirect to such an entrypoint goes to its host_port. middlewares lists middlewares (for example name@file) that every router on the entrypoint gets; an entrypoint with redirect_to cannot have them. responding_timeouts is a dict with the optional keys read, write and idle (Traefik durations such as 600s; 0s means no limit). They set readTimeout, writeTimeout and idleTimeout of the entrypoint transport. |
| `traefik_acme_email` | str | `""` | ACME account e-mail; required when an entrypoint terminates TLS. |
| `traefik_acme_ca_server` | str | `"https://acme-v02.api.letsencrypt.org/directory"` | ACME directory (use the staging directory for tests). |
| `traefik_acme_challenge` | str | `"dns"` | ACME challenge, also the name of the cert resolver. dns uses DNS-01 through traefik_dns_provider and can issue wildcards. http uses HTTP-01 on traefik_acme_http_entrypoint. Traefik requests a certificate per router host; each host must resolve publicly to this server and reach that entrypoint on host port 80. traefik_cert_domains cannot contain wildcards then. One of: `dns`, `http`. |
| `traefik_acme_http_entrypoint` | str | `"web"` | Entrypoint that answers the HTTP-01 challenge; it must exist and listen on host port 80. |
| `traefik_acme_http_resolver` | bool | `false` | With traefik_acme_challenge dns, adds a second cert resolver named http (HTTP-01 on traefik_acme_http_entrypoint, the same e-mail, ACME directory and storage file) for routers that name it in tls.certresolver, such as hosts outside the DNS provider's zone. The entrypoints keep the dns resolver. With traefik_acme_challenge http it changes nothing; that resolver already is http. Needs traefik_acme_email, and traefik_acme_http_entrypoint on host port 80. |
| `traefik_dns_provider` | str | `"hetzner"` | lego DNS provider for the DNS-01 challenge. |
| `traefik_dns_env` | dict | `{}` | Environment for the DNS provider (API tokens); written to a 0600 file. |
| `traefik_dns_resolvers` | list of str | `["1.1.1.1:53", "9.9.9.9:53"]` | Resolvers used to check DNS propagation. |
| `traefik_cert_domains` | list of dict | `[]` | Certificates requested on TLS entrypoints (main, sans). |
| `traefik_docker_allow_empty_services` | bool | `false` | Docker provider allowEmptyServices: keep the routers of containers without a healthy server, so they answer an error instead of disappearing (Traefik 3.7 answers 500, not 503; see the guide). |
| `traefik_error_pages_enabled` | bool | `false` | Route errors to an error pages service. The role writes dynamic/error-pages.yml with the middlewares error-pages-errors and error-pages-compress, a router error-pages-&lt;name&gt; per route and the service error-pages; disabling removes it. The role also runs the error pages container unless traefik_error_pages_container is false. |
| `traefik_error_pages_container` | bool | `true` | Run the error pages container (service error-pages) in the Traefik compose project, read-only, as 65532, with the image's healthcheck and a volume on /data for maintenance mode. Set to false to run the service elsewhere; then point traefik_error_pages_url at it. |
| `traefik_error_pages_image` | str | `"noixdev/error-pages:1"` | Error pages image (noixdev/error-pages or compatible). |
| `traefik_error_pages_env` | dict | `{"THEME": "glass", "LANGUAGES": "en,de", "DEFAULT_LANGUAGE": "en", "SHOW_DETAILS": "false"}` | Environment of the error pages container; replaces the defaults as a whole. |
| `traefik_error_pages_cpus` | str | `"0.25"` | CPU limit of the error pages container. |
| `traefik_error_pages_memory` | str | `"64M"` | Memory limit of the error pages container, for example 64M. |
| `traefik_error_pages_url` | str | `"http://error-pages:8080"` | URL of the error pages service, which serves /&lt;code&gt;.html; the default is the bundled container. |
| `traefik_error_pages_status` | list of str | `["502-504"]` | Backend statuses (codes or ranges like 502-504) replaced by the matching page. |
| `traefik_error_pages_entrypoints` | list of str | `[]` | Entrypoints whose routers all get error-pages-compress (if enabled) and error-pages-errors, before the entrypoint's own middlewares. Must exist in traefik_entrypoints and must not redirect. |
| `traefik_error_pages_compress` | bool | `true` | Compress responses on those entrypoints, limited to traefik_error_pages_compress_types. |
| `traefik_error_pages_compress_types` | list of str | `["text/html", "text/plain", "application/json"]` | Content types the compress middleware compresses. |
| `traefik_error_pages_routes` | list of dict | `[]` | Routers that always answer with one page, for unknown hosts or names that must not be served on an entrypoint. Keys are name ([a-z0-9-]+, unique), entrypoints (required), rule (default HostRegexp(`.+`)), priority (default 1; higher wins) and page (a status code or internal, default 404). The page is requested as /&lt;page&gt;.html. |
| `traefik_redirects` | list of dict | `[]` | Redirects, written to &lt;traefik_dir&gt;/dynamic/redirects.yml as router and redirectRegex middleware `redirect-<name>`. Keys are name ([a-z0-9-]+, unique), from (one host or a list), to (http(s) URL), path or path_prefix, permanent (default true: 301), keep_path (default true), entrypoints (default Traefik's default entrypoints) and priority (default 10000, at most 1000000). An empty list removes the role's file. See [Redirects](/infra-collection/guide/traefik/#redirects). |
| `traefik_redirects_group` | str | `""` | A group (the role creates it) whose members manage redirects without root through the `traefik-redirects` command, with passwordless sudo for one root command without arguments. Empty removes the command and the sudo rule; the list and its redirects stay. See [For users without root](/infra-collection/guide/traefik/#for-users-without-root). |
| `traefik_dynamic_files` | dict | `{}` | File-provider files, name to YAML content. Not redirects.yml, group-redirects.yml, error-pages.yml or custom-* names. |

## portainer

Portainer server or agent. See the [portainer guide](/infra-collection/guide/portainer/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `portainer_mode` | str | `"server"` | Run the Portainer server or an agent a server connects to. One of: `server`, `agent`. |
| `portainer_version` | str | `"2.45.3"` | Version of both images; server and agents must match. |
| `portainer_dir` | path | `"/opt/portainer"` | Directory of the compose project. |
| `portainer_project` | str | `"portainer"` | Compose project name. |
| `portainer_mtu` | int | `1500` | MTU of the compose network. |
| `portainer_agent_secret` | str | `""` | Shared secret of server and agents (AGENT_SECRET). Keep it in a vault. |
| `portainer_admin_password` | str | `""` | Server only. Password (at least 12 characters) of the user admin, which Portainer creates on a start without an admin. Keep it in a vault. Empty leaves the admin to the setup page. Changing it later does not change an existing admin's password. |
| `portainer_host` | str | `""` | Server only. Host name Traefik routes to the UI; empty adds no route. |
| `portainer_traefik_network` | str | `"proxy"` | Server only. External network Traefik routes on. |
| `portainer_traefik_entrypoint` | str | `""` | Server only. Traefik entrypoint for the route; empty uses Traefik's default. |
| `portainer_traefik_middlewares` | list of str | `[]` | Server only, with portainer_host. Traefik middlewares for the route, such as anubis@file; joined with commas into the router's middlewares label. |
| `portainer_traefik_name` | str | `portainer_project` | Server only, with portainer_host. Name of the Traefik router and service; the login router and its middlewares get <name>-login, -login-client, -login-all and -login-total. Letters, digits, dashes and underscores; each server on one host needs its own. |
| `portainer_login_limit` | bool | `true` | Server only, with portainer_host. Limit logins in Traefik, per client and in total, so that Portainer's own limiter does not lock everyone out for an hour. |
| `portainer_login_client_burst` | int | `3` | Logins one client (an IPv4 address or an IPv6 /64) can make at once; smaller than `portainer_login_total_burst`. |
| `portainer_login_client_interval` | int | `30` | Seconds until a client gets one more login; larger than `portainer_login_client_burst` times `portainer_login_total_interval`. |
| `portainer_login_total_burst` | int | `4` | Logins all clients together can make at once; at most 5 and at most `portainer_login_total_interval`. |
| `portainer_login_total_interval` | int | `5` | Seconds until all clients together get one more login. |
| `portainer_bind` | list of str | `[]` | Server only. Addresses the UI port 9443 is published on. |
| `portainer_docker_socket` | bool | `true` | Server only. Mount the host's Docker socket, which gives the server its local environment. false runs a server only for agents, without control of this host's Docker. An agent always needs the socket. |
| `portainer_agent_bind` | list of str | `[]` | Agent only. Addresses the agent port 9001 is published on. |
| `portainer_agent_register_url` | str | `""` | Agent only. Base URL of the Portainer server (http:// or https://) this host registers itself on as an environment. Empty registers nothing. |
| `portainer_agent_register_address` | str | `""` | Agent only. Address the registration URL's host name is pinned to (curl --resolve). Empty uses normal name resolution. |
| `portainer_agent_register_api_token` | str | `""` | Agent only. Portainer access token (header X-API-Key) used to register. Required when `portainer_agent_register_url` is set. Keep it in a vault. |
| `portainer_agent_register_name` | str | `"{{ inventory_hostname }}"` | Agent only. Name of the environment; defaults to the inventory host name. |
| `portainer_agent_register_endpoint` | str | `"tcp://<first portainer_agent_bind address>:9001"` | Agent only. Address the server dials to reach this agent; defaults to the first `portainer_agent_bind` address on port 9001 (an IPv6 address in brackets). |

## pulsix_manager

Pulsix manager with its database and local workers. See the [pulsix_manager guide](/infra-collection/guide/pulsix-manager/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `pulsix_manager_version` | str | `"0.1.0-rc.1"` | Image tag of the manager and worker images (no leading v). |
| `pulsix_manager_image` | str | `"noixdev/pulsix-manager"` | Manager image without tag. |
| `pulsix_manager_worker_image` | str | `"noixdev/pulsix-worker"` | Worker image without tag. |
| `pulsix_manager_db_image` | str | `"timescale/timescaledb:2.30.0-pg18"` | TimescaleDB image; keep it on the version the Pulsix release names. |
| `pulsix_manager_dir` | path | `"/opt/pulsix"` | Directory of the compose project. |
| `pulsix_manager_project` | str | `"pulsix"` | Compose project name. |
| `pulsix_manager_mtu` | int | `1500` | MTU of the compose network. |
| `pulsix_manager_db_password` | str | `""` | **Required.** Database password (openssl rand -hex 32). Keep it in a vault. |
| `pulsix_manager_master_key` | str | `""` | **Required.** Master key (openssl rand -hex 32). Encrypts secrets and backups. Keep it in a vault and outside the backups. |
| `pulsix_manager_public_url` | str | `""` | **Required.** URL users reach the web interface at. |
| `pulsix_manager_status_domain` | str | `""` | Domain of public status pages. |
| `pulsix_manager_grpc_server_name` | str | `"pulsix-manager"` | Name in the worker endpoint's certificate; every worker must use the same value. |
| `pulsix_manager_grpc_bind` | list of str | `[]` | Host addresses the worker endpoint 8444 is published on, for remote workers. |
| `pulsix_manager_http_bind` | list of str | `[]` | Host addresses the web interface 8080 is published on. |
| `pulsix_manager_host` | str | `""` | Host name Traefik routes to the web interface. |
| `pulsix_manager_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `pulsix_manager_traefik_entrypoint` | str | `""` | Traefik entrypoint for the route; empty uses Traefik's default. |
| `pulsix_manager_trusted_proxies` | str | `""` | PULSIX_TRUSTED_PROXIES (CIDRs or addresses, comma separated). |
| `pulsix_manager_workers` | list of dict | `[{"name": "worker-1", "zone": "default"}]` | Local workers; see defaults/main.yml for the keys. |
| `pulsix_manager_extra_env` | dict | `{}` | Further manager environment variables. |
| `pulsix_manager_print_setup_token` | bool | `true` | Print the setup token while the setup wizard is not completed. |

## pulsix_worker

Remote Pulsix workers enrolled with one-time tokens. See the [pulsix_worker guide](/infra-collection/guide/pulsix-worker/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `pulsix_worker_version` | str | `"0.1.0-rc.1"` | Worker image tag (no leading v); keep it on the manager's version. |
| `pulsix_worker_image` | str | `"noixdev/pulsix-worker"` | Worker image without tag. |
| `pulsix_worker_dir` | path | `"/opt/pulsix-worker"` | Directory of the compose project; each worker keeps its identity and data in a 0700 subdirectory. |
| `pulsix_worker_project` | str | `"pulsix-worker"` | Compose project name. |
| `pulsix_worker_mtu` | int | `1500` | MTU of the compose network. |
| `pulsix_worker_manager_addr` | str | `""` | **Required.** The manager's worker endpoint, host:8444. |
| `pulsix_worker_server_name` | str | `"pulsix-manager"` | The manager's PULSIX_GRPC_SERVER_NAME. |
| `pulsix_worker_instances` | list of dict | `[]` | Workers on this host; see defaults/main.yml for the keys. |
| `pulsix_worker_enroll_tokens` | dict | `{}` | One-time tokens by worker name, for workers without identity. Pass at run time. |
| `pulsix_worker_enroll_timeout` | int | `120` | Seconds to wait for a new worker's identity after the start. |

## pulsix_agent

The Pulsix agent, enrolled with a token, with optional removal of other monitoring tools. See the [pulsix_agent guide](/infra-collection/guide/pulsix-agent/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `pulsix_agent_version` | str | `"0.1.0-rc.4"` | Agent release, without a leading v. |
| `pulsix_agent_download_url` | str | GitHub release URL | URL of the binary; `<url>.sha256` must sit next to it. May use `{{ pulsix_agent_arch }}` (`amd64` or `arm64`). |
| `pulsix_agent_manager_addr` | str | `""` | **Required.** The manager's agent endpoint, `host:port`; an IPv6 host in brackets. |
| `pulsix_agent_server_name` | str | `""` | Name in the manager's certificate, when it differs from the dialed host. |
| `pulsix_agent_name` | str | `""` | Agent name; empty uses the host name. |
| `pulsix_agent_enroll_token` | str | `""` | A token shared by several new hosts. Pass at run time. |
| `pulsix_agent_enroll_tokens` | dict | `{}` | Tokens by inventory host name; wins over the shared token, and an empty entry falls back to it. Pass at run time. |
| `pulsix_agent_enroll_timeout` | int | `120` | Seconds to wait for a new agent's certificate. |
| `pulsix_agent_remove` | list of str | `[]` | Tools to remove once the agent is proven connected: `netdata`, `zabbix_agent`, `checkmk_agent`. |

## fail2ban

fail2ban with nftables bans for sshd and repeat offenders. See the [fail2ban guide](/infra-collection/guide/fail2ban/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `security_allowlist` | list of str | `[]` | Put your management networks here (VPN, private network) so a typo can't lock you out. IP addresses or CIDRs that are never banned. Shared with the crowdsec role; set it once for all hosts. |
| `fail2ban_ignoreip` | list of str | `["127.0.0.1/8", "::1"]` | Further addresses or CIDRs that are never banned (loopback by default). |
| `fail2ban_packages` | list of str | `["fail2ban", "nftables"]` | Packages installed; nftables provides the ban actions. |
| `fail2ban_bantime` | str | `"1h"` | Default ban duration (fail2ban time abbreviation, e.g. 1h). |
| `fail2ban_findtime` | str | `"10m"` | Window in which fail2ban_maxretry failures lead to a ban. |
| `fail2ban_maxretry` | int | `5` | Failures within fail2ban_findtime before a ban. |
| `fail2ban_banaction` | str | `"nftables-multiport"` | Ban action of port-based jails. |
| `fail2ban_banaction_allports` | str | `"nftables-allports"` | Ban action of jails that block every port (recidive). |
| `fail2ban_sshd` | bool | `true` | Enable the sshd jail. |
| `fail2ban_sshd_port` | str | `"{{ base_sshd_port \| default(22) }}"` | Port(s) the sshd jail bans; base_sshd_port when that is defined, else 22. |
| `fail2ban_recidive` | bool | `true` | Enable the recidive jail, which bans repeat offenders on every port. |
| `fail2ban_recidive_bantime` | str | `"1w"` | Ban duration of the recidive jail. |
| `fail2ban_recidive_findtime` | str | `"1d"` | Window in which the recidive jail counts earlier bans. |
| `fail2ban_extra_jails` | list of dict | `[]` | Further jails, each a dict with name and the jail options (enabled, port, filter, logpath, backend, ...). Booleans are written as true/false. |

## crowdsec

CrowdSec agent with the firewall bouncer. See the [crowdsec guide](/infra-collection/guide/crowdsec/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `security_allowlist` | list of str | `[]` | Put your management networks here (VPN, private network) so a typo can't lock you out. IP addresses or CIDRs that are never banned (a CrowdSec whitelist parser). Shared with the fail2ban role; set it once for all hosts. |
| `crowdsec_allowlist` | list of str | `[]` | Further addresses or CIDRs that are never banned by this host's CrowdSec. |
| `crowdsec_apt_url` | str | `"https://packagecloud.io/crowdsec/crowdsec/any"` | URL of the CrowdSec apt repository. |
| `crowdsec_apt_suite` | str | `"any"` | Suite of the repository. "any" carries the same packages for every Debian and Ubuntu release, including ones the per-release suites do not have yet. |
| `crowdsec_apt_key_url` | str | `"https://packagecloud.io/crowdsec/crowdsec/gpgkey"` | URL of the repository signing key. |
| `crowdsec_apt_key_fingerprint` | str | `"6A89E3C2303A901A889971D3376ED5326E93CD0C"` | Fingerprint the downloaded key must carry; the run stops, and the key file is removed, if it does not. |
| `crowdsec_collections` | list of str | `["crowdsecurity/linux", "crowdsecurity/sshd"]` | Hub collections that must be installed. Collections installed otherwise are left alone. |
| `crowdsec_acquisitions` | list of dict | `[{"name": "sshd", "source": "journalctl", "journalctl_filter": ["_SYSTEMD_UNIT=ssh.service"], "labels": {"type": "syslog"}}]` | Log sources, one file each in /etc/crowdsec/acquis.d (noixdev-&lt;name&gt;.yaml): name plus the acquisition keys (source, filenames or journalctl_filter, labels). Files of entries removed from the list are deleted. Keep at least one source; CrowdSec does not start without. |
| `crowdsec_traefik` | bool | `false` | Read Traefik's access log (the traefik role with traefik_access_log: true): CrowdSec follows the Traefik container's output through Docker (acquis.d/noixdev-traefik.yaml), the crowdsecurity/traefik collection is installed and crowdsec_traefik_networks are never banned. Needs Docker on the host and refuses crowdsec_bouncer_docker_user false. For real IPv6 client addresses give the Traefik network an IPv6 subnet (traefik_network_ipv6_subnet). Turned off, the acquisition and the allowlist entries go; the collection stays. |
| `crowdsec_traefik_container` | str | `"traefik-traefik-1"` | Name of the Traefik container (traefik-traefik-1 for the traefik role's defaults). |
| `crowdsec_traefik_networks` | list of str | `traefik_network_subnet` (or `172.31.255.0/24`) and `traefik_network_ipv6_subnet` when it is a subnet | Addresses or CIDRs never banned while crowdsec_traefik is on: the Traefik network, whose gateway is the client of requests that pass Docker's userland proxy. With traefik_network_ipv6_subnet auto Docker picks the IPv6 subnet, which the default cannot know: set this list to both subnets, the IPv4 one included. |
| `crowdsec_http_login_failures` | list of dict | `[{"path": "/api/auth", "status": [422]}]` | Failed logins, counted in every HTTP access log CrowdSec reads: entries with path (starts with /, no query string), status (list of status codes) and optionally method (default POST). Default: Portainer's POST /api/auth answered 422. The role writes the scenarios noixdev/http-login-bf (IPv4, per address) and noixdev/http-login-bf-ipv6 (per /64, never a /64 that holds an allowlisted address) to /etc/crowdsec/scenarios/ (noixdev-http-login-bf.yaml and noixdev-http-login-bf-ipv6.yaml); an empty list removes the files. |
| `crowdsec_http_login_capacity` | int | `5` | Failed logins a client may have in the bucket; one more bans it. |
| `crowdsec_http_login_leakspeed` | str | `"1m"` | How fast the bucket empties, one failed login per this duration: a client failing more slowly is never banned. |
| `crowdsec_remove_setup_acquisitions` | bool | `true` | Delete the acquis.d/setup.*.yaml files the package generates on first install, so crowdsec_acquisitions is the only source and no log is read twice. |
| `crowdsec_lapi_port` | int | `8080` | Port of the Local API on 127.0.0.1 (8080 by default; change it when the host publishes 8080 itself). |
| `crowdsec_bouncer_name` | str | `"firewall-bouncer"` | Name the firewall bouncer is registered under in the Local API. |
| `crowdsec_bouncer_docker_user` | bool | `null` (unset) | Also block in the DOCKER-USER chain, which covers ports published by Docker, and start the bouncer after docker.service. Unset (null): only when /usr/bin/docker exists when the role runs, so run the docker role first. |
| `crowdsec_console_enroll_key` | str | `""` | Enrollment key from app.crowdsec.net. Empty skips enrollment. When set, the instance is enrolled unless it already is; accept it in the console afterwards. |
| `crowdsec_console_name` | str | `"{{ inventory_hostname_short }}"` | Name of the instance in the console. |

## dns

CoreDNS for internal names, forwarding everything else. See the [dns guide](/infra-collection/guide/dns/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `dns_image` | str | `"coredns/coredns:1.13.1"` | CoreDNS image. |
| `dns_dir` | path | `"/opt/dns"` | Directory of the compose project. |
| `dns_project` | str | `"dns"` | Compose project name. |
| `dns_bind` | list of str | `[]` | Addresses CoreDNS binds on UDP and TCP port 53. Wildcard addresses are refused. |
| `dns_bind_tailscale` | bool | `false` | Also bind the addresses of `tailscale ip -4` and `tailscale ip -6`. |
| `dns_allow` | list of str | required | Client networks (CIDR) that get answers. Every other client is refused. 0.0.0.0/0 and ::/0 are refused. |
| `dns_upstreams` | list of str | `["1.1.1.1", "8.8.8.8"]` | Resolvers that names without a local record are forwarded to. |
| `dns_records` | list of dict | `[]` | Names answered locally, served from a managed hosts file. Keys are name (required, lower-case host name) and exactly one of addresses (IPv4 and IPv6 addresses of the name) and tailscale_peer (the host name of a tailnet node, as `tailscale status --json` shows it, matched case-insensitively; the name answers that node's Tailscale addresses, read on the DNS host). A peer that is not on the tailnet yet gives a warning and no record; a host name shared by two nodes fails the run. |
| `dns_ttl` | int | `60` | TTL of the local records in seconds. |
| `dns_cache` | int | `300` | Seconds forwarded answers are cached; 0 turns the cache off. |
| `dns_log_queries` | bool | `false` | Log every query. |
| `dns_cpus` | str | `"0.25"` | CPU limit of the container. |
| `dns_memory` | str | `"64M"` | Memory limit of the container. |

## harbor

Harbor container registry behind Traefik. See the [harbor guide](/infra-collection/guide/harbor/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `harbor_version` | str | `"v2.16.0"` | Harbor release tag (vX.Y.Z). Newer than the installed version upgrades (after a backup), older is refused. |
| `harbor_installer_url` | str | `""` | Full URL of the online installer archive; empty builds the GitHub release URL from harbor_version and the host architecture. |
| `harbor_installer_checksum` | str | `""` | Checksum of the installer in get_url form (algorithm:hash or algorithm:URL). Empty uses the release's md5sum file for the built URL and no check for harbor_installer_url. |
| `harbor_dir` | path | `"/opt/harbor"` | Directory with the installers, harbor.yml and the compose override. |
| `harbor_data_dir` | path | `"{{ harbor_dir }}/data"` | Harbor's data_volume (database, secret, filesystem blobs). |
| `harbor_backup_dir` | path | `"{{ harbor_dir }}/backups"` | Directory of the pre-upgrade backups (one timestamped directory each) and of latest, which harbor-backup without an argument replaces. |
| `harbor_backups_keep` | int | `3` | Number of pre-upgrade backups kept after a successful upgrade. |
| `harbor_log_dir` | path | `"/var/log/harbor"` | Directory mounted into Harbor's log container. The components log through Docker, so nothing new is written there. |
| `harbor_log_level` | str | `"info"` | Log level of the Harbor components. One of: `debug`, `info`, `warning`, `error`, `fatal`. |
| `harbor_hostname` | str | required | Host name Traefik routes to Harbor. |
| `harbor_external_url` | str | `"https://{{ harbor_hostname }}"` | URL clients reach Harbor at (external_url in harbor.yml). |
| `harbor_admin_password` | str | required | Initial password (at least 8 characters) of the user admin, used only on the first start. Keep it in a vault. |
| `harbor_db_password` | str | required | Password of Harbor's PostgreSQL. Set it once; do not change it after the first start (the database keeps the first one). Keep it in a vault. |
| `harbor_storage` | str | `"filesystem"` | Where the registry stores image blobs. One of: `filesystem`, `s3`. |
| `harbor_s3` | dict | `{"endpoint": "", "region": "", "bucket": "", "access_key": "", "secret_key": "", "secure": true, "v4auth": true, "chunksize": 5242880, "rootdirectory": "/"}` | S3 settings for harbor_storage s3; keep the keys in a vault. Keys: endpoint (URL; empty for AWS), region, bucket, access_key, secret_key, secure (HTTPS to the endpoint), v4auth (signature version 4), chunksize (multipart chunk in bytes, at least 5 MiB) and rootdirectory (prefix of all objects). |
| `harbor_trivy` | bool | `true` | Run the Trivy scanner. |
| `harbor_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `harbor_traefik_entrypoints` | list of str | `[]` | Traefik entrypoints of the route; empty uses Traefik's default ones. |
| `harbor_traefik_priority` | int | `100` | Priority of the Traefik router; keep it above catch-all routers. |
| `harbor_wait_timeout` | int | `900` | Seconds to wait for all Harbor services to become healthy. |

## dashy

Dashy start page from configuration, behind Traefik. See the [dashy guide](/infra-collection/guide/dashy/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `dashy_version` | str | `"4.9.0"` | Dashy image tag, such as 4.9.0. |
| `dashy_image` | str | `"lissy93/dashy"` | Dashy image without a tag. |
| `dashy_dir` | path | `"/opt/dashy"` | Directory of the compose project. |
| `dashy_project` | str | `"dashy"` | Compose project name. |
| `dashy_mtu` | int | `1500` | MTU of the compose network. |
| `dashy_host` | str | required | Host name Traefik routes to the page. |
| `dashy_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `dashy_traefik_entrypoint` | str | `""` | Traefik entrypoint for the route; empty uses Traefik's default. |
| `dashy_config` | dict | required | The whole Dashy config (pageInfo, appConfig, sections) with a non-empty sections list. It is written to conf.yml and mounted read-only. The role sets appConfig.preventWriteToDisk, preventLocalSave and disableConfiguration to true, so the page cannot be edited in the browser. Dashy serves it as /conf.yml to every visitor, so it must hold no secrets. |
| `dashy_dns` | list of str | `[]` | DNS servers of the container, so status checks resolve internal names. |
| `dashy_cpus` | str | `"0.5"` | CPU limit of the container. |
| `dashy_memory` | str | `"256M"` | Memory limit of the container. |

## watchtower

Watchtower that updates containers which opt in by label, on a schedule. See the [watchtower guide](/infra-collection/guide/watchtower/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `watchtower_state` | str | `"present"` | present runs Watchtower; absent stops it and removes watchtower_dir. |
| `watchtower_version` | str | `"1.23.2"` | Watchtower image tag, such as 1.23.2. |
| `watchtower_image` | str | `"nickfedor/watchtower"` | Watchtower image without a tag. |
| `watchtower_dir` | path | `"/opt/watchtower"` | Directory of the compose project. |
| `watchtower_project` | str | `"watchtower"` | Compose project name. |
| `watchtower_schedule` | str | `"0 0 5 * * *"` | Cron expression with 6 fields, seconds first, or a descriptor such as @daily, in watchtower_timezone. |
| `watchtower_timezone` | str | `""` | IANA time zone of the schedule; empty uses the host's zone, else Etc/UTC. |
| `watchtower_label_enable` | bool | `true` | Only update containers labelled com.centurylinklabs.watchtower.enable=true. |
| `watchtower_cleanup` | bool | `true` | Remove the old image after an update. |
| `watchtower_include_stopped` | bool | `false` | Also update stopped containers. |
| `watchtower_notification_url` | str | `""` | shoutrrr notification URL; empty sends nothing. Secret. |
| `watchtower_registry_config_dir` | path | `"/root/.docker"` | Host directory of the Docker config, mounted read-only as /config (DOCKER_CONFIG) when it exists. |
| `watchtower_env` | dict | `{}` | Further environment variables of the container; not one the role sets itself. Secret. |
| `watchtower_mtu` | int | `1500` | MTU of the compose network. |
| `watchtower_cpus` | str | `"0.5"` | CPU limit of the container. |
| `watchtower_memory` | str | `"128M"` | Memory limit of the container, such as 128M. |

## teamspeak

A TeamSpeak 3 or 6 voice server in Docker Compose, with updates, snapshots and the import of an existing one. See the [teamspeak guide](/infra-collection/guide/teamspeak/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `teamspeak_edition` | str | `"ts3"` | ts3 or ts6; fixed once installed (there is no migration). |
| `teamspeak_version` | str | `""` | Image tag (no latest); ts3 3.13.0 or newer, ts6 6.0.0-betaN or a later stable one. Empty uses the edition's default. |
| `teamspeak_image` | str | `""` | Image without its tag; empty uses the edition's own. |
| `teamspeak_license_accepted` | bool | `false` | Must be true, or the role installs nothing. |
| `teamspeak_license_file` | path | `""` | Path on the controller of a licensekey.dat to install. |
| `teamspeak_dir` | path | `"/opt/teamspeak"` | Directory of the compose project (compose.yaml, the env file, markers, snapshots). Its basename is the compose project name. |
| `teamspeak_data_dir` | path | `"{{ teamspeak_dir }}/data"` | Directory of the server's data; can be a mountpoint of its own. |
| `teamspeak_data_dir_mountpoint` | bool | `false` | Fail every run unless teamspeak_data_dir is a mountpoint. |
| `teamspeak_bind_ip` | str | `""` | Host address of voice and file transfer; empty is all. |
| `teamspeak_voice_port` | int | `9987` | Host UDP port of the voice server. |
| `teamspeak_filetransfer_port` | int | `30033` | Host TCP port of the file transfer. |
| `teamspeak_query_bind_ip` | str | `"127.0.0.1"` | Host address of the SSH query; empty is all addresses. The plaintext queries are always on 127.0.0.1 only. |
| `teamspeak_query_ssh_port` | int | `10022` | Host port of the SSH query. |
| `teamspeak_query_raw_port` | int | `10011` | ts3 only, host port of the raw query (127.0.0.1 only). |
| `teamspeak_query_http_port` | int | `10080` | ts6 only, host port of the HTTP query (127.0.0.1 only). |
| `teamspeak_query_allowlist` | list of str | `[]` | IPs and CIDRs of the query allowlist, besides 127.0.0.1, ::1 and the compose network's gateway. It exempts from flood protection only. |
| `teamspeak_query_admin_password` | str | required | The serveradmin's query password (required), set on every start; no whitespace, quote or backslash. Keep it in a vault. Secret. |
| `teamspeak_query_api_key` | str | required with ts6 | ts6 only (required there): the serveradmin's HTTP query API key, set on every start; same character rules. Keep it in a vault. Secret. |
| `teamspeak_env` | dict | `{}` | Extra environment of the container, written to the env file (mode 0600). Secret. |
| `teamspeak_license_warn_days` | int | `21` | ts6, warn when the license's end date is closer (days) or has passed; 0 turns the warning off. |
| `teamspeak_import_dir` | path | `""` | Directory on the target host with the data of an existing server of the same edition (a copy of its data directory, made with the server stopped), imported once into an empty installation, without a new privilege key; ignored once the import is recorded. Outside teamspeak_dir and teamspeak_data_dir, without symbolic links. |
| `teamspeak_snapshots_keep` | int | `3` | Snapshots taken before updates; the newest N are kept. |
| `teamspeak_restore_snapshot` | str | `""` | Name of a snapshot directory below teamspeak_dir/snapshots to restore, for one run; empty restores nothing. |
| `teamspeak_restore_interrupted` | bool | `false` | Restore, for one run, the snapshot of an update that stopped after it; refused when there is no such update. |
| `teamspeak_health_timeout` | int | `120` | Seconds to wait for the server to answer after a start. |
| `teamspeak_ts3_allow_emulation` | bool | `false` | Let ts3 run on a host that is not x86_64, as linux/amd64 under the host's emulation. |

## listmonk

listmonk and PostgreSQL in Docker Compose, with a dump before every change. See the [listmonk guide](/infra-collection/guide/listmonk/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `listmonk_version` | str | `"v6.2.0"` | listmonk image tag (vX.Y.Z). Newer than the running version is an update; older is refused before anything changes. |
| `listmonk_dir` | path | `"/opt/listmonk/listmonk-app"` | Directory of the compose project (docker-compose.yaml, data, backups). Its basename is the compose project name. |
| `listmonk_name` | str | `"listmonk_app"` | Prefix of the container names `<name>_db` and `<name>_app`. |
| `listmonk_bind` | str | `"127.0.0.1"` | Address listmonk's HTTP port is published on. |
| `listmonk_port` | int | `9000` | Host port listmonk's HTTP port is published on. |
| `listmonk_postgres_image` | str | `"postgres:17"` | PostgreSQL image with its tag; the role does no major upgrades. |
| `listmonk_db_user` | str | `"listmonk"` | PostgreSQL user of listmonk. It must be allowed to drop and create its database (a superuser or CREATEDB, as the official postgres image makes it), or a rollback cannot recreate the database. |
| `listmonk_db_name` | str | `"listmonk"` | PostgreSQL database of listmonk. |
| `listmonk_db_password` | str | required | Password of the PostgreSQL user. An existing installation whose database uses `listmonk_db_password_old` gets this one set. Keep it in a vault. |
| `listmonk_db_password_old` | str | `""` | The password an existing installation's database uses when it is not `listmonk_db_password` yet. Empty uses the old role's password, `listmonk`. |
| `listmonk_admin_user` | str | `""` | Name of the first admin; required for a fresh install, unused otherwise. |
| `listmonk_admin_password` | str | `""` | Password of the first admin; required for a fresh install, unused otherwise. Keep it in a vault. |
| `listmonk_dumps_keep` | int | `3` | Number of database dumps kept in `backups/` of `listmonk_dir`. |
| `listmonk_health_timeout` | int | `120` | Seconds to wait for listmonk to answer `/health` after a start, and for a database that is still starting. |
| `listmonk_postpone_limit` | int | `3` | Runs in a row an update may be postponed because a campaign is sending before the run fails. |

## paperless

Paperless-ngx v3 with PostgreSQL, Tika and a scanner share in Docker Compose, behind Traefik. See the [paperless guide](/infra-collection/guide/paperless/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `paperless_version` | str | `"3.4.2"` | Paperless-ngx image tag (`X.Y.Z`, no `v`); the major must be 3. Newer than the installed version is an update; older is refused before anything changes. |
| `paperless_image` | str | `"ghcr.io/paperless-ngx/paperless-ngx"` | Paperless-ngx image without its tag. |
| `paperless_dir` | path | `"/opt/paperless"` | Directory of the compose project (compose.yaml, smb.conf, markers). Its basename is the compose project name. |
| `paperless_data_dir` | path | `"{{ paperless_dir }}/data"` | Directory of the data (media, data, consume, export, postgres, redis, backups); can be a mountpoint of its own, such as a volume mounted with `base_mounts`. |
| `paperless_data_dir_mountpoint` | bool | `false` | Fail every run unless `paperless_data_dir` is a mountpoint. |
| `paperless_hostname` | str | required | Host name of the Traefik route. |
| `paperless_url` | str | `"https://{{ paperless_hostname }}"` | URL Paperless is reached at (`PAPERLESS_URL`). |
| `paperless_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `paperless_traefik_entrypoints` | list of str | `[]` | Traefik entrypoints of the route; empty uses Traefik's default ones. |
| `paperless_traefik_priority` | int | `100` | Priority of the Traefik router; keep it above catch-all routers. |
| `paperless_trusted_proxy_count` | int | `1` | Proxies in front of Paperless that add to `X-Forwarded-For`; its login rate limit reads the client address from it. |
| `paperless_secret_key` | str | required | Django secret key, at least 32 characters. Keep it in a vault. |
| `paperless_db_password` | str | required | Password of the PostgreSQL user. Keep it in a vault. |
| `paperless_admin_user` | str | `""` | Name of the first admin; required for a fresh install without import, unused otherwise. |
| `paperless_admin_password` | str | `""` | Password of the first admin; required for a fresh install without import, unused otherwise. Keep it in a vault. |
| `paperless_uid` | int | `1000` | User ID Paperless runs as and Samba writes the scans as. |
| `paperless_gid` | int | `1000` | Group ID Paperless runs as and Samba writes the scans as. |
| `paperless_env` | dict | `{}` | More `PAPERLESS_*` settings for the Paperless container; the settings the role sets itself are refused. |
| `paperless_postgres_image` | str | `"docker.io/library/postgres:18"` | PostgreSQL image with its tag, major 18 or newer: older images keep the database on their own volume (`/var/lib/postgresql/data`), outside `paperless_data_dir`. The role does no major upgrades and refuses another major than the database's. |
| `paperless_redis_image` | str | `"docker.io/valkey/valkey:9-alpine"` | Redis-compatible broker image (Valkey) with its tag. |
| `paperless_tika_image` | str | `"docker.io/apache/tika:3.3.1.0"` | Apache Tika image with its tag. |
| `paperless_gotenberg_image` | str | `"docker.io/gotenberg/gotenberg:8.38"` | Gotenberg image with its tag. |
| `paperless_samba_image` | str | `"docker.io/dockurr/samba:4.23.10"` | Samba image with its tag. |
| `paperless_tika` | bool | `true` | Run Tika and Gotenberg (Office documents and e-mails). |
| `paperless_samba` | bool | `true` | Run the Samba share on the consume directory. |
| `paperless_samba_bind` | str | required with Samba | Address port 445 is published on. No default: Docker bypasses the host firewall. |
| `paperless_samba_share` | str | `"consume"` | Name of the share. |
| `paperless_samba_user` | str | `"scanner"` | The one Samba user. |
| `paperless_samba_password` | str | required with Samba | Password of the Samba user (one line). Keep it in a vault. |
| `paperless_samba_min_protocol` | str | `"SMB2"` | The oldest protocol the share offers: `SMB2`, `SMB2_02`, `SMB2_10`, `SMB3`, `SMB3_00`, `SMB3_02` or `SMB3_11`. SMB1 is never offered. |
| `paperless_import_dir` | str | `""` | An export of the same Paperless version to import once into an empty installation: a directory below `paperless_data_dir/export`, not that directory itself, readable by `paperless_uid:paperless_gid`. Ignored once the import is recorded in `imported.yml`. |
| `paperless_import_passphrase` | str | `""` | Passphrase the export was made with; empty for none. |
| `paperless_dumps_keep` | int | `3` | Number of backups (dump, data and media) kept in `backups/` of `paperless_data_dir`; `<backup>-failed` directories are never pruned. |
| `paperless_health_timeout` | int | `300` | Seconds to wait for the webserver and the database to become healthy. |
| `paperless_restore_interrupted` | bool | `false` | For one run only: after an update that did not finish (`paperless_dir/update-in-progress`), restore the backup from before it and end the run. Refused when there is no such update; remove it after the run. |

## tandoor

Tandoor Recipes 2 with PostgreSQL in Docker Compose, behind Traefik. See the [tandoor guide](/infra-collection/guide/tandoor/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `tandoor_version` | str | `"2.7.2"` | Tandoor image tag (`X.Y.Z`, no `v`); the major must be 2. Newer than the installed version is an update; older is refused before anything changes. |
| `tandoor_image` | str | `"vabene1111/recipes"` | Tandoor image without its tag. |
| `tandoor_dir` | path | `"/opt/tandoor"` | Directory of the compose project (compose.yaml, markers). Its basename is the compose project name. |
| `tandoor_data_dir` | path | `"{{ tandoor_dir }}/data"` | Directory of the data (PostgreSQL data and, without S3, the media files, plus `backups/`); can be a mountpoint of its own, such as a volume mounted with `base_mounts`. |
| `tandoor_data_dir_mountpoint` | bool | `false` | Fail every run unless `tandoor_data_dir` is a mountpoint. |
| `tandoor_hostname` | str | required | Host name of both Traefik routers; Django's `ALLOWED_HOSTS`. |
| `tandoor_url` | str | `"https://{{ tandoor_hostname }}"` | Origin the browser reaches Tandoor at (`CSRF_TRUSTED_ORIGINS`), without a path. |
| `tandoor_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `tandoor_traefik_entrypoints` | list of str | `[]` | Traefik entrypoints of both routers; empty uses Traefik's default ones. |
| `tandoor_traefik_priority` | int | `100` | Priority of the pages router; the API router gets this plus 1. Keep it above catch-all routers. |
| `tandoor_traefik_middlewares` | list of str | `[]` | Traefik middlewares (`name@provider`) of the pages router: every path on `tandoor_hostname` except those of the API router. |
| `tandoor_traefik_api_middlewares` | list of str | `[]` | Traefik middlewares of the API router: `/api/`, `/_allauth/` and, with local media, `/media/`. These paths answer 401 or 403 without a session, so a challenge middleware that replaces such answers (Anubis) belongs on the pages router only. |
| `tandoor_trusted_proxy_count` | int | `1` | Proxies in front of Tandoor that add to `X-Forwarded-For` (Traefik: 1); the role adds the image's own nginx. The login, signup and password reset rate limits read the client address from it. |
| `tandoor_secret_key` | str | required | Django secret key, at least 32 characters. Keep it in a vault. |
| `tandoor_db_password` | str | required | Password of the PostgreSQL user. Keep it in a vault. |
| `tandoor_admin_user` | str | `""` | Name of the first admin; required for a fresh install, unused otherwise. |
| `tandoor_admin_password` | str | `""` | Password of the first admin; required for a fresh install, unused otherwise. Keep it in a vault. |
| `tandoor_admin_email` | str | `""` | E-mail address of the first admin; required for a fresh install, unused otherwise. |
| `tandoor_postgres_image` | str | `"docker.io/library/postgres:18"` | PostgreSQL image with its tag, major 18 or newer: older images keep the database on their own volume, outside `tandoor_data_dir`. The role does no major upgrades and refuses another major than the database's. |
| `tandoor_email` | dict | mail off | SMTP for invites and password resets; off while `host` is empty. Keys: `host`, `port` (`587`), `user`, `password` (keep it in a vault), `tls` (`true`, STARTTLS), `ssl` (`false`, implicit TLS; not together with `tls`) and `from` (sender address, required with a host). |
| `tandoor_s3` | dict | local media | Media in an S3 bucket instead of `tandoor_data_dir`; on when `access_key` is set, with `secret_key` and `bucket` then required. Keys: `access_key`, `secret_key` (written to `tandoor_dir/s3-secret`, mode 0600, not to the compose file; a new one recreates the whole stack; keep it in a vault), `bucket` (not created by the role), `endpoint` (empty for AWS), `region`, `querystring_auth` (`true`) and `custom_domain`. A run that switches between local media and S3 is refused. |
| `tandoor_env` | dict | `{}` | More settings for the Tandoor container (`TZ`, `GUNICORN_WORKERS`, ...); the settings the role sets itself, `DATABASE_URL` and `SECRET_KEY_FILE` among them, are refused. `true` and `false` become `1` and `0`. |
| `tandoor_dumps_keep` | int | `3` | Number of backups (dump and local media copy) kept in `backups/` of `tandoor_data_dir`; leftover `.partial` and `-failed` directories are never pruned. |
| `tandoor_health_timeout` | int | `300` | Seconds to wait for Tandoor and the database to become healthy. |
| `tandoor_rollback_timeout` | int | `tandoor_health_timeout` | Seconds a rollback after a failed update waits for the previous version and its database. |
| `tandoor_restore_interrupted` | bool | `false` | For one run only: after an update that did not finish (`tandoor_dir/update-in-progress`), restore the backup from before it and end the run. Refused when there is no such update; remove it after the run. |

## n8n

n8n 2 with PostgreSQL in Docker Compose, behind Traefik, in normal or queue mode. See the [n8n guide](/infra-collection/guide/n8n/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `n8n_version` | str | `"2.47.7"` | n8n image tag (`X.Y.Z`, no `v`); the major must be 2, and 2.17.0 or newer (the owner from the environment). Newer than the installed version is an update; older is refused before anything changes. |
| `n8n_image` | str | `"docker.n8n.io/n8nio/n8n"` | n8n image without its tag. |
| `n8n_dir` | path | `"/opt/n8n"` | Directory of the compose project (compose.yaml, markers, the fingerprint of the encryption key). Its basename is the compose project name. |
| `n8n_data_dir` | path | `"{{ n8n_dir }}/data"` | Directory of the data (`postgres`, `home`, `files`, plus `backups/`); can be a mountpoint of its own, such as a volume mounted with `base_mounts`. |
| `n8n_data_dir_mountpoint` | bool | `false` | Fail every run unless `n8n_data_dir` is a mountpoint. |
| `n8n_hostname` | str | required | Host name of both Traefik routers. |
| `n8n_url` | str | `"https://{{ n8n_hostname }}"` | Origin the browser and webhook callers reach n8n at, without a path (`N8N_HOST`, `N8N_PROTOCOL`, `WEBHOOK_URL`). |
| `n8n_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `n8n_traefik_entrypoints` | list of str | `[]` | Traefik entrypoints of both routers; empty uses Traefik's default ones. |
| `n8n_traefik_priority` | int | `100` | Priority of the UI router; the public router gets this plus 1. Keep it above catch-all routers. |
| `n8n_traefik_middlewares` | list of str | `[]` | Traefik middlewares (`name@provider`) of the UI router: the editor, `/rest/` and every path on `n8n_hostname` except those of the public router (an IP allowlist, for example). |
| `n8n_traefik_webhook_middlewares` | list of str | `[]` | Traefik middlewares of the public router: `/webhook/`, `/webhook-test/`, `/webhook-waiting/`, `/form/`, `/form-test/`, `/form-waiting/`, `/mcp/`, `/mcp-test/` and, with `n8n_traefik_public_api`, `/api/v1/`. |
| `n8n_traefik_public_api` | bool | `false` | Put n8n's public API (`/api/v1/`, API keys) on the public router instead of the UI router. |
| `n8n_workers` | int | `0` | Worker containers; `0` runs n8n in its normal mode, `1` or more in queue mode with Valkey and that many workers. A change is a reconfigure; switching between normal and queue mode loses the executions that run at that moment. |
| `n8n_encryption_key` | str | required | `N8N_ENCRYPTION_KEY`, which encrypts the credentials in the database. Keep it in a vault and back it up; an installation keeps the key it was made with, and another one is refused. |
| `n8n_db_password` | str | required | Password of the PostgreSQL user. Keep it in a vault. A new one must be set in the database first. |
| `n8n_owner_email` | str | required | E-mail address of the owner, on every run. |
| `n8n_owner_first_name` | str | required | First name of the owner, on every run. |
| `n8n_owner_last_name` | str | required | Last name of the owner, on every run. |
| `n8n_owner_password` | str | required | Password of the owner, on every run; the role writes its bcrypt hash and n8n locks the owner in the UI. A new one is applied on the next start. Keep it in a vault. |
| `n8n_postgres_image` | str | `"docker.io/library/postgres:18"` | PostgreSQL image with its tag, major 18 or newer: older images keep the database on their own volume, outside `n8n_data_dir`. The role does no major upgrades and refuses another major than the database's. |
| `n8n_redis_image` | str | `"docker.io/valkey/valkey:9-alpine"` | Valkey image for the queue (`n8n_workers` 1 or more); it keeps no data on disk. |
| `n8n_env` | dict | `{}` | More settings for the n8n containers (`GENERIC_TIMEZONE`, execution pruning, SMTP, ...); the settings the role sets itself and every `DB_`, `QUEUE_`, `N8N_INSTANCE_OWNER_` and `N8N_ENDPOINT_` key are refused, and so is a key without a value. `true` and `false` become `true` and `false`. `N8N_PROXY_HOPS` defaults to `1`; `N8N_RESTRICT_FILE_ACCESS_TO` defaults to `/files` (the only directory the Read/Write Files from Disk nodes may use); `N8N_GRACEFUL_SHUTDOWN_TIMEOUT` (seconds, default `30`) is how long n8n waits for running executions on a stop, and Docker waits 15 seconds more before it kills n8n. |
| `n8n_runners` | bool | `false` | Run Code nodes (JavaScript and Python) in external task runners, one container beside the main instance and one beside every worker. A change is a reconfigure. |
| `n8n_runners_image` | str | `"docker.io/n8nio/runners"` | Image of the task runners without its tag; the tag is always `n8n_version`. |
| `n8n_runners_auth_token` | str | required with `n8n_runners` | Token of n8n's task broker and the runners, at least 32 characters. Keep it in a vault. |
| `n8n_runners_env` | dict | `{}` | More settings for the runner containers only; the ones the role sets itself are refused. What Code nodes may import is ruled by the launcher configuration in the image. |
| `n8n_dumps_keep` | int | `3` | Number of backups (dump and copy of the n8n home) kept in `backups/` of `n8n_data_dir`; leftover `.partial` and `-failed` directories are never pruned. |
| `n8n_health_timeout` | int | `300` | Seconds to wait for n8n, its workers, Valkey and the database to become healthy. |
| `n8n_rollback_timeout` | int | `n8n_health_timeout` | Seconds a rollback after a failed update waits for the previous version and its database. |
| `n8n_restore_interrupted` | bool | `false` | For one run only: after an update that did not finish (`n8n_dir/update-in-progress`), restore the backup from before it and end the run. Refused when there is no such update; remove it after the run. |

## mailcow

mailcow: dockerized installed or taken over, on the latest stable release, with a backup before every update. See the [mailcow guide](/infra-collection/guide/mailcow/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `mailcow_dir` | path | `"/opt/mailcow-dockerized"` | The mailcow clone. With `mailcow.conf` it is taken over in place; without, mailcow is cloned and installed there. |
| `mailcow_project` | str | `"mailcowdockerized"` | Compose project of the installation (`COMPOSE_PROJECT_NAME` in `mailcow.conf`); an existing installation with another one is refused. |
| `mailcow_git_repo` | str | `"https://github.com/mailcow/mailcow-dockerized.git"` | Repository a fresh install clones (branch `master`). |
| `mailcow_hostname` | str | `""` | Mail server host name (an FQDN with a subdomain). Required for a fresh install, unused otherwise. |
| `mailcow_timezone` | str | `""` | Time zone of mailcow (such as `Europe/Berlin`). Required for a fresh install, unused otherwise. |
| `mailcow_install_settings` | dict | `{}` | Fresh install only: `mailcow.conf` settings written after `generate_config.sh` and before the first start (such as `SKIP_CLAMD: "y"`). An existing `mailcow.conf` is never changed. |
| `mailcow_update` | bool | `true` | Check for a release with `update.sh --check` every run and update with a backup first. `false` skips both. The marker `/var/lib/noix-mailcow/update-failed` is written before `update.sh --force` and removed once the health check after the update passed, so a failed update and a run that stopped during it both leave it; while it exists the role fails without changes and its backup is never pruned. A failing `update.sh --check` updates nothing and fails the run after the health and backup checks. |
| `mailcow_health_timeout` | int | `300` | Seconds the health check waits for the containers, HTTPS, SMTP and IMAP. |
| `mailcow_roundcube_update` | bool | `true` | Keep an integrated Roundcube (`data/web/rc`) on the newest release of its series, after mailcow's update and with the same backup. The download must match the SHA-256 digest GitHub publishes; a newer series is only reported, and a release that needs a newer PHP than `php-fpm-mailcow` runs is skipped with a warning. Does nothing without `data/web/rc/index.php` or `data/web/rc/public_html/index.php`. |
| `mailcow_roundcube_api_url` | str | `"https://api.github.com/repos/roundcube/roundcubemail"` | Base URL of Roundcube's release list (GitHub's API format). For tests and mirrors only. It and the download URLs it lists must be https unless `mailcow_roundcube_allow_insecure_mirror` is true. |
| `mailcow_roundcube_allow_insecure_mirror` | bool | `false` | Test-only: accept plain http for the release list and the downloads. The download then has no integrity at all, since the list, the digest and the file come over the same unprotected channel. |
| `mailcow_backup_dir` | path | required | Where the daily and pre-update backups go; may be a symbolic link to the backup disk. Neither inside `mailcow_dir` nor containing it (compared with symbolic links resolved); with `mailcow_backup_require_mount` on another file system than `/`, `mailcow_dir` and Docker's root directory. |
| `mailcow_backup_require_mount` | bool | `true` | Refuse a `mailcow_backup_dir` on the file system of `/`, `mailcow_dir` or Docker's root directory. |
| `mailcow_backup_keep_days` | int | `3` | Backup folders older than this many days are removed; never the last successful backup, the newest complete one or the one named by a failed update's marker. |
| `mailcow_backup_time` | str | `"06:25"` | Time of the daily backup (HH:MM, host time). |
| `mailcow_backup_max_age_hours` | int | `26` | A run without an update fails when the last successful backup is older. |
| `mailcow_backup_skip_hours` | int | `12` | The daily backup is skipped when a backup succeeded less than this many hours ago. At least 1. |
| `mailcow_admin_allow` | list of str | `[]` | Networks (CIDRs or addresses, IPv4 and IPv6) that may reach `/admin` and `/rspamd/`; everyone else gets 403. `[]` switches the restriction off. Decided on the address that connected to nginx, so Docker must show nginx the real client address (IPv6 needs `ENABLE_IPV6=true` with Docker's ip6tables). Not for a mailcow behind a reverse proxy. List only your admins' networks: `0.0.0.0/0`, `::/0` and entries that overlap mailcow's own network (`IPV4_NETWORK` and `IPV6_NETWORK` of `mailcow.conf`, default `172.22.1.0/24` and `fd4d:6169:6c63:6f77::/64`) are refused, because proxied clients appear with an address of that network, and so are entries that do not parse as a network (leading zeros such as `000.0.0.0/0`, which nginx would read as every address). The match on the paths ignores case. |
| `mailcow_error_pages_enabled` | bool | `true` | Branded error pages for the errors nginx generates, exported once from the image to static files in `data/conf/nginx/noix-error-pages`. With false the `error_page` lines are removed; the exported files stay. |
| `mailcow_error_pages_image` | str | `"noixdev/error-pages:1.0.0"` | Error pages image; a new one exports the pages again. |
| `mailcow_error_pages_theme` | str | `"classic"` | Theme of the pages: `classic`, `glass`, `terminal`, `status` or `clean` (not `random`). |
| `mailcow_error_pages_env` | dict | `{}` | Environment of the export, as for the error pages container of the traefik role (LANGUAGES, DEFAULT_LANGUAGE, COPYRIGHT_NAME, LINKS and the rest). THEME is `mailcow_error_pages_theme` and SHOW_DETAILS is always false; MAINTENANCE, MAINTENANCE_UNTIL, LISTEN and CONFIG_FILE are ignored. |
| `mailcow_error_pages_codes` | list of int | `[502, 504, 413, 414, 403]` | Status codes (400 to 599) nginx answers with a page. Keep to codes nginx generates itself; answers of mailcow's own PHP, SOGo and rspamd pass unchanged. |
| `mailcow_anubis_url` | str | `""` | Anubis (the `anubis` role in nginx mode) in front of mailcow's web UI: its address, `http://` with a host name and an optional port and no path, such as `http://noixdev-anubis:8923`. Empty switches it off and removes the role's Anubis lines and compose override. Run the `anubis` role first. Fails closed: while Anubis is down every checked request answers 500, also the paths its policy allows. Refused behind a reverse proxy (`NGINX_USE_PROXY_PROTOCOL`, `TRUSTED_PROXIES`) and with a `docker-compose.override.yml` that is not the role's. See [Anubis in the mailcow guide](/infra-collection/guide/mailcow/#anubis). |
| `mailcow_anubis_network` | str | `"noixdev-anubis"` | The Docker network `nginx-mailcow` joins to reach Anubis: the `anubis` role's `anubis_nginx_network`. Only trusted containers may join it. |

## anubis

Anubis proof-of-work bot protection in front of Traefik routers, entrypoints or nginx. See the [anubis guide](/infra-collection/guide/anubis/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `anubis_image` | str | `"ghcr.io/techarohq/anubis:v1.28.2"` | Anubis image with its tag. |
| `anubis_dir` | path | `"/opt/anubis"` | Directory of the compose project (`compose.yaml`, mode `0600` as it holds `anubis_env`; `policy.yaml`, `ed25519.key`, and `staged/` where new settings are tried first). |
| `anubis_mode` | str | `"traefik"` | `traefik` writes the Traefik objects and joins `anubis_traefik_network`; `nginx` joins `anubis_nginx_network` and `anubis_networks` and writes no Traefik objects; `host` publishes `127.0.0.1:anubis_host_port` only, for the host's own [nginx](/infra-collection/guide/nginx/#anubis), and writes no Traefik objects. One mode per host: Traefik routers, an nginx in a container and the host's nginx cannot share one host's Anubis. One of: `traefik`, `nginx`, `host`. |
| `anubis_traefik_network` | str | `traefik_network`, else `"proxy"` | Traefik mode: Traefik's Docker network; it must exist. |
| `anubis_traefik_dynamic_dir` | path | `traefik_dir` + `/dynamic`, else `"/opt/traefik/dynamic"` | Traefik mode: Traefik's file provider directory; it must exist. The role writes `anubis.yml` there. |
| `anubis_traefik_entrypoints` | list of str | `[]` | Traefik mode, required: entrypoints whose routers use `anubis@file`; each gets the `/.within.website/` router `anubis-<entrypoint>` (each must be one of `traefik_entrypoints` when that is set). In redirect mode: the entrypoints that serve the Anubis host, which must not carry `anubis@file` (with `traefik_entrypoints` set as a play or group variable, the role also refuses an entrypoint that publishes the port of `anubis_public_url` and carries it, and a list that names none of the entrypoints publishing that port). TLS entrypoints only, or set `COOKIE_SECURE` through `anubis_env`. The routers have no `tls` section: the entrypoint sets TLS at entrypoint level, as the traefik role does. |
| `anubis_nginx_network` | str | `"noixdev-anubis"` | nginx mode: Anubis's own network, created by the role as an internal bridge network when it is missing (an existing one must be internal). The nginx container joins it to reach `http://noixdev-anubis:8923`. Only containers trusted like the nginx container may join it. |
| `anubis_networks` | list of str | `[]` | nginx mode: further Docker networks the container joins; they must exist. |
| `anubis_host_port` | int | `8923` | Host mode: the port on `127.0.0.1` Anubis is published on; the `nginx` role's `nginx_anubis_port` must match it. |
| `anubis_redirect_domains` | list of str | `[]` | Required. Host names `pass-challenge` may redirect to, each with at least one dot, `*.example.test` for subdomains, `host:port` for another port than 80 or 443: every host Anubis protects. Without it a solved challenge could redirect anywhere. |
| `anubis_public_url` | str | `""` | Traefik mode only: switches on redirect mode. The Anubis host's URL, `https://host[:port]` without a path or trailing slash (`http://` is refused). A visitor without a cookie is redirected there to solve the challenge, so a 401 from a protected app reaches the client unchanged. A line break or a port outside 1 to 65535 is refused, and the Anubis host needs the same address families (A and AAAA) as every protected host. Requires `anubis_cookie_domain` and `anubis_private_key`. Empty: the challenge is shown on the protected host. See [Redirect mode](/infra-collection/guide/anubis/#redirect-mode). |
| `anubis_cookie_domain` | str | `""` | Required with `anubis_public_url`, refused without it. The domain the pass cookie is valid for: no port, at least one dot. The Anubis host and every `anubis_redirect_domains` entry must lie within it. |
| `anubis_difficulty` | int | `4` | Leading zeros of the proof of work for every client weighed above 0 (one tier, unlike Anubis's graded defaults). |
| `anubis_policy_allow` | list of dict | `[]` | Anubis bot rules placed before the default bot list (`ALLOW` rules for API, sync and webhook paths). A `path_regex` also matches Anubis's check path; a rule that matches it lets every request through. |
| `anubis_impressum` | dict | `{}` | Anubis's imprint block (`footer`, `page.title`, `page.body`); empty for none. |
| `anubis_private_key` | str | `""` | Signing key, 64 hex digits (an ed25519 seed). Empty: the role generates one on the host once and keeps it, except in redirect mode, where a key is required and servers sharing a cookie domain must share it. Keep a given key in a vault; it is never logged. |
| `anubis_env` | dict | `{}` | Extra container environment (such as `COOKIE_SECURE` or `SLOG_LEVEL`). It cannot set `BIND`, `METRICS_BIND`, `TARGET`, `PUBLIC_URL`, `REDIRECT_DOMAINS`, `DIFFICULTY`, `ED25519_PRIVATE_KEY_HEX(_FILE)` or `HS512_SECRET`; names without `=` or whitespace, values without line breaks. Written to `compose.yaml` (`0600`) and a `0600` env file for the check container, never to a command line or the log; keep a secret here in a vault. |
| `anubis_cpus` | str | `"0.5"` | CPU limit of the container. |
| `anubis_memory` | str | `"256M"` | Memory limit of the container. |
| `anubis_health_timeout` | int | `60` | Seconds to wait for the container's health check after a start (also for the throwaway check of new settings). |

## cloudpanel

CloudPanel CE v2, installed and kept updated. See the [cloudpanel guide](/infra-collection/guide/cloudpanel/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `cloudpanel_db_engine` | str | `"MARIADB_11.4"` | Database engine of a fresh install (the installer's DB_ENGINE). Ignored where CloudPanel is installed. One of: `MYSQL_8.4`, `MYSQL_8.0`, `MARIADB_10.11`, `MARIADB_11.4`, `MARIADB_11.8`, `MARIADB_12.3`. |
| `cloudpanel_installer_url` | str | `"https://installer.cloudpanel.io/ce/v2/install.sh"` | URL of CloudPanel's v2 installer (https). |
| `cloudpanel_installer_sha256` | str | pinned checksum | sha256 of the installer (64 lowercase hex digits), as CloudPanel publishes it. The download is verified before it runs; update it together with the URL when CloudPanel publishes a new installer. |
| `cloudpanel_swap` | bool | `true` | Let the installer set up a 2 GB swap file. Set false where swap is managed otherwise. |
| `cloudpanel_admin_user` | str | `""` | User name of the first admin (letters, digits, dots, dashes, underscores). With the e-mail and the password set too, the role creates the admin (name "Admin Admin", time zone UTC) right after a fresh install, never on an installed server. Set all three or none. With none, finish CloudPanel's first-visit setup at https://host:8443 right after the install. |
| `cloudpanel_admin_email` | str | `""` | E-mail address of the first admin. |
| `cloudpanel_admin_password` | str | `""` | Password of the first admin. Keep it in a vault. `clpctl` takes it on its command line, so it shows in the host's process list while `user:add` runs (once, on a fresh install). |
| `cloudpanel_update` | bool | `true` | Update CloudPanel (clp-update) and all packages (apt-get dist-upgrade) on every run. An upgrade that would remove or downgrade a package fails the run before anything is upgraded and names the packages. |
| `cloudpanel_reboot` | bool | `true` | Reboot when an update of the same run requires it and wait for nginx, PHP-FPM, the database and CloudPanel. A required reboot that is not taken (false, or `cloudpanel_update` false) is an Ansible warning and the fact `cloudpanel_reboot_pending`; the run does not fail. |
| `cloudpanel_reboot_timeout` | int | `900` | Seconds to wait for the host, and then for its services, after a reboot. |
| `cloudpanel_reboot_boot_time_command` | str | `"cat /proc/sys/kernel/random/boot_id"` | Command whose output changes with every boot. Change it only where the boot id stays the same across a reboot, such as a container. |
| `cloudpanel_compose_reconcile` | bool | `true` | After a reboot, an upgrade of a Docker package or a restart of Docker, run `docker compose up -d --no-recreate` for every compose project that was running when the run started. Projects whose compose files are missing on the host are skipped with a warning; without the compose plugin the step is skipped with a warning. |
| `cloudpanel_health_urls` | list of str | `[]` | http(s) URLs requested from the Ansible controller after the updates. Each must answer with a status below 500 within `cloudpanel_health_timeout` seconds. Certificates are validated; redirects are not followed, so a redirect passes: use the final URL. |
| `cloudpanel_ui_check` | bool | `true` | Also request the CloudPanel UI at https://`cloudpanel_ui_host`:8443, without validating its certificate. |
| `cloudpanel_ui_host` | str | `"{{ inventory_hostname }}"` | Host name or address of the CloudPanel UI check. |
| `cloudpanel_health_timeout` | int | `60` | Seconds each health check URL may take in all. Each request waits at most 10 seconds (at most this value when it is smaller); a 5xx or no answer is asked again 5 seconds later while another request fits in. URLs are checked one after another. |
| `cloudpanel_error_pages_enabled` | bool | `true` | Add the noix error pages to CloudPanel's nginx. The pages are exported once from the image with Docker (run the docker role first) to static files; no container keeps running. With false the role leaves the error pages alone and removes nothing. |
| `cloudpanel_error_pages_image` | str | `"noixdev/error-pages:1.0.0"` | Error pages image; a new one exports the pages again. |
| `cloudpanel_error_pages_theme` | str | `"classic"` | Theme of the pages: `classic`, `glass`, `terminal`, `status` or `clean` (not `random`). |
| `cloudpanel_error_pages_env` | dict | `{}` | Environment of the export, as for the error pages container of the traefik role (LANGUAGES, DEFAULT_LANGUAGE, COPYRIGHT_NAME, LINKS and the rest). THEME is `cloudpanel_error_pages_theme` and SHOW_DETAILS is always false; MAINTENANCE, MAINTENANCE_UNTIL, LISTEN and CONFIG_FILE are ignored. |
| `cloudpanel_error_pages_default_codes` | list of int | `[502, 504, 413, 414]` | Status codes (400 to 599) every site gets a page for, at http level. Keep to codes nginx generates itself: CloudPanel's PHP vhosts intercept the application's error answers, so a page for 404, 422 or 503 would replace the application's. |
| `cloudpanel_error_pages_dir` | path | `"/var/www/noix-error-pages"` | Directory of the exported pages (absolute, not under /home). |
| `cloudpanel_maintenance` | bool | `false` | Show the maintenance page instead of the 5xx pages nginx generates, on every site. Every run sets the switch to this value, so a manual `noix-maintenance on` lasts until the next run. |

## oh_my_zsh

zsh with one shared, pinned Oh My Zsh checkout and a managed ~/.zshrc per user. See the [oh_my_zsh guide](/infra-collection/guide/oh-my-zsh/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `oh_my_zsh_version` | str | `"6010fb6260f359e71d99ba25f05f9215809b3ed2"` | Full 40-character commit SHA of Oh My Zsh. No branch or tag names; there is no auto-update. |
| `oh_my_zsh_repo` | str | `"https://github.com/ohmyzsh/ohmyzsh.git"` | Git URL of the Oh My Zsh repository. |
| `oh_my_zsh_dir` | path | `"/usr/local/share/oh-my-zsh"` | Directory of the shared checkout, owned by root. |
| `oh_my_zsh_users` | list of str | `["root"]` | Users that get a managed ~/.zshrc. Each must exist and have its home directory; the run stops before changing anything otherwise. |
| `oh_my_zsh_theme` | str | `"noix"` | Theme name. "noix" ships with the role; any other name is an Oh My Zsh theme (or the one given in oh_my_zsh_theme_content). Letters, digits, '.', '_' and '-' only. |
| `oh_my_zsh_theme_content` | str | `""` | Content of a theme of your own. When not empty it is written as custom/themes/&lt;oh_my_zsh_theme&gt;.zsh-theme in the checkout. |
| `oh_my_zsh_plugins` | list of str | `["git"]` | Oh My Zsh plugins to load. Letters, digits, '.', '_' and '-' only. |
| `oh_my_zsh_login_shell` | bool | `true` | Set the login shell of the listed users to zsh. |

## motd

Login banner in /etc/update-motd.d. See the [motd guide](/infra-collection/guide/motd/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `motd_enabled` | bool | `true` | When false the managed snippet is removed and the stock snippets are left alone. |
| `motd_filename` | str | `"05-noix-managed"` | File name of the managed snippet in /etc/update-motd.d/. |
| `motd_title` | str | `"managed by noix"` | First line of the banner. |
| `motd_lines` | list of str | `[]` | Lines printed under the title, verbatim. |
| `motd_sysinfo` | bool | `true` | Print host name, OS, uptime, load, memory, root disk and, when docker.service is active and Docker answers, the running containers. |
| `motd_remove_snippets` | list of str | `["10-help-text", "50-landscape-sysinfo", "50-motd-news"]` | Names of snippets in /etc/update-motd.d/ to remove. |

## nodejs

Node.js from NodeSource with pinned global npm packages. See the [nodejs guide](/infra-collection/guide/nodejs/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `nodejs_version` | str | `"24"` | Major series to install, pinned; Ubuntu's `nodejs` is pinned out. Another installed series is refused. |
| `nodejs_npm_packages` | list of dict | `[]` | Global npm packages; each has `name` and an exact `version` (`x.y.z`), both required. |
| `nodejs_apt_url` | str | `"https://deb.nodesource.com/node_{{ nodejs_version }}.x"` | NodeSource repository URL of the series. |
| `nodejs_apt_suite` | str | `"nodistro"` | Suite of the repository. |
| `nodejs_apt_key_url` | str | `"https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key"` | Where the repository key is downloaded from. |
| `nodejs_apt_key_fingerprint` | str | `"6F71F525282841EEDAF851B42F59B5F99B1BE0B4"` | Fingerprint the key must carry; any other key is removed and the run fails. |

## php

PHP from packages.sury.org (Ubuntu 24.04 and 26.04) with one PHP-FPM master per pool. See the [php guide](/infra-collection/guide/php/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `php_versions` | list of dict | `[]` | Versions to install: `version` (required, `"major.minor"`) and `extensions` (package suffixes such as `intl`). A version that leaves the list stays installed, its `php<v>-fpm` service is stopped. |
| `php_cli_version` | str | first entry of `php_versions` | The version `php` on the shell runs. |
| `php_ini` | dict | `{}` | Settings for every version's CLI and FPM (`conf.d/90-noixdev.ini`). |
| `php_pools` | list of dict | `[]` | The complete list of pools: `name` (at most 64 characters) and `version` and `user` (required), `group` (never root), `pm` (`mode`, `max_children`, `start_servers`, `min_spare_servers`, `max_spare_servers`), `open_basedir`, `tmp_dir` (no links), `ini`, `env` (both never printed). A pool that leaves the list is stopped and its config removed. |
| `php_fpm_per_pool_service` | bool | `true` | `true` for one master per pool (`php-fpm@<name>`), `false` for classic mode (pools in the packages' `php<v>-fpm`). |
| `php_fpm_listen_group` | str | `"www-data"` | The group of every pool socket besides the pool user. |
| `php_fpm_restart_timeout` | int | `30` | One master per pool: seconds a pool's restart after a PHP update may take, and again the seconds it has to answer its ping, before the rolling restart stops. |
| `php_apt_url` | str | `"https://packages.sury.org/php/"` | The repository's URL; a mirror works (set `php_apt_key_url` too when the host reaches only the mirror). A value that points at the ondrej/php PPA is refused, and so is a URL that another source on the host already enables. |
| `php_apt_suite` | str | the host's release codename | Suite of the repository. |
| `php_apt_key_url` | str | `"https://packages.sury.org/php/apt.gpg"` | Where the key is downloaded from, on every run, also when `php_apt_url` names a mirror. A value that points at the PPA's key is refused. |
| `php_apt_key_fingerprint` | str | `"15058500A0235D97F5D10063B188E2B695BD4743"` | Fingerprint the key must carry; any other key, a file with another key besides it, and a key that has expired fail the run. The PPA's fingerprint is refused. |

## composer

Composer at a pinned version, with Composer 1 on request and per-user `auth.json`. See the [composer guide](/infra-collection/guide/composer/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `composer_version` | str | `"2.11.2"` | Composer 2 version. |
| `composer_sha256` | str | `"dd158c0afd41d15fac89e1b4e47b5d42911fe316c3687cd5edac98319b25d028"` | SHA-256 of that version's `composer.phar`, as published by getcomposer.org; change it with the version. |
| `composer1_enabled` | bool | `false` | Install Composer 1 as `/usr/local/bin/composer1`; `false` removes it. |
| `composer1_version` | str | `"1.10.27"` | Composer 1 version. |
| `composer1_sha256` | str | `"230d28fb29f3c6c07ab2382390bef313e36de17868b2bd23b2e070554cae23d2"` | SHA-256 of that version's `composer.phar`. |
| `composer_download_url` | str | `"https://getcomposer.org/download"` | Base URL of the downloads; the phar is `<base>/<version>/composer.phar`. |
| `composer_auth` | list of dict | `[]` | `auth.json` files, one per user: `user` (required, must exist), `auth` (the content, required unless `state` is `absent`) and `state` (`present` or `absent`). The role owns the whole file. |

## nginx

nginx from nginx.org, pinned to a stable series, with PHP, proxy and static sites. See the [nginx guide](/infra-collection/guide/nginx/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `nginx_version` | str | `"1.30"` | Stable series to install, `major.minor`. Quote it: an unquoted `1.30` becomes `"1.3"` in YAML. An installed nginx of another series is refused. |
| `nginx_apt_url` | str | `"https://nginx.org/packages/ubuntu"` | The repository URL. |
| `nginx_apt_suite` | str | the host's release codename | Suite of the repository. |
| `nginx_apt_key_url` | str | `"https://nginx.org/keys/nginx_signing.key"` | Where the repository key is downloaded from. |
| `nginx_apt_key_fingerprint` | str | `"8540A6F18833A80E9C1653A42FD21310B49F6B46"` | Fingerprint the key must carry; any other key is removed and the run fails. |
| `nginx_sites` | list of dict | `[]` | The complete list of sites; a site that leaves it loses its config (web root, logs and certificate stay). Keys: `name` and `domains` and `user` (required; not `www-data`), `redirect_domains`, `group` (not `www-data` or a privileged group such as `docker` or `sudo`), `php_pool` or `proxy` (one at most), `root` (required for `php_pool` and static sites), `php_front_controller` (`index.php`), `php_scripts`, `tls` (`letsencrypt`, `off` or `{cert, key}`), `hardening` (`true`), `hsts` (`true`), `headers`, `rate_limit`, `client_max_body_size` (`64m`), `basic_auth` (`{users: [{name, password}], allow: [...]}`), `anubis` (`false`), `varnish` (`false`), `user_includes` (`false`, not supported yet: `true` is refused), `waf` (`false`), `extra` (with `waf`: the public server block, before the WAF) and `inner_extra` (`""`, with `waf` or `varnish` only: the inner server block, behind the WAF and Varnish). Unknown keys are refused. |
| `nginx_http_extra` | str | `""` | Raw config at `http` level. Its `add_header` lines never reach a hardened site (it has headers of its own): set headers in a site's `headers`. |
| `nginx_real_ip_from` | list of str | `[]` | Proxies (addresses or CIDRs) whose `X-Forwarded-For` is trusted. Only proxies you control; a range of every address is refused. |
| `nginx_resolvers` | list of str | `["127.0.0.53"]` | DNS resolvers (`host` or `host:port`) for the OCSP responder of a `{cert, key}` site. The default is systemd-resolved's stub; other hosts set it. |
| `nginx_rate_limit_zones` | list of dict | `[{name: default, rate: 10r/s, burst: 20}]` | Zones per client address: `name` (`^[a-z0-9_]+$`, unique), `rate` (`10r/s`, `60r/m`) and `burst`. A request over the limit answers 429. |
| `nginx_error_pages` | bool | `true` | The noix error pages for nginx's own errors. Needs Docker; `false` removes the `error_page` lines (the exported files stay). |
| `nginx_error_pages_image` | str | `"noixdev/error-pages:1.0.0"` | The error pages image. |
| `nginx_error_pages_theme` | str | `"classic"` | The theme of the pages. |
| `nginx_error_pages_env` | dict | `{}` | The export's environment (`LANGUAGES`, `DEFAULT_LANGUAGE`, ...). `THEME` and `SHOW_DETAILS` are set by the role; `MAINTENANCE`, `MAINTENANCE_UNTIL`, `LISTEN` and `CONFIG_FILE` are ignored. Sites serve the default language only. |
| `nginx_error_pages_codes` | list of int | `[403, 404, 413, 414, 429, 500, 502, 503, 504]` | Status codes that get a noix page, 4xx and 5xx only; 401 is refused while a site has `anubis`. |
| `nginx_error_pages_dir` | path | `"/var/www/noix-error-pages"` | Where the pages are exported. A site root overlapping it is refused. |
| `nginx_error_pages_export_script` | path | `"/usr/local/sbin/noix-error-pages-export"` | The export script. |
| `nginx_anubis_port` | int | `8923` | The port on `127.0.0.1` Anubis answers on for sites with `anubis`; must equal the `anubis` role's `anubis_host_port` (kept in sync by hand). |
| `nginx_waf_port` | int | `8930` | The port on `127.0.0.1` the WAF answers on for sites with `waf`; must equal the `waf` role's `waf_host_port` (kept in sync by hand). |
| `nginx_inner_port` | int | `8931` | The port on `127.0.0.1` of the inner server blocks of the sites with `waf` or `varnish` (the `waf` role's default backend in host mode, the `varnish` role's `varnish_backend_port`). When a site has `waf` or `varnish`: neither 80 nor 443, and not `nginx_anubis_port` or `nginx_waf_port`. A host no such site lists answers 421 there. |
| `nginx_varnish_port` | int | `6081` | The port on `127.0.0.1` Varnish answers on for sites with `varnish`; must equal the `varnish` role's `varnish_port` (kept in sync by hand). Not `80`, `443` or another port of the role. |
| `nginx_varnish_read_timeout` | int | `90` | Seconds nginx waits for Varnish's answer on sites with `varnish` and without the WAF. Keep it above the `varnish` role's `varnish_connect_timeout` plus `varnish_first_byte_timeout`, so Varnish answers a slow app itself. |
| `nginx_user_includes` | bool | `false` | Deploy snippets for every site. Not supported yet: `true` is refused before any change. |
| `nginx_include_user` | str | `""` | The user whose snippets are included at `http` level. Not supported yet: a user name is refused before any change. |
| `nginx_acme_email` | str | `""` | The Let's Encrypt account address; required when a site uses `tls: letsencrypt`. The role passes `--agree-tos`, accepting the ACME CA's subscriber agreement on your behalf. |
| `nginx_acme_server` | str | `"https://acme-v02.api.letsencrypt.org/directory"` | The ACME directory (an `https` URL). certbot keeps it per certificate for the renewals; a certificate whose renewal config names another server is reissued from this one on the next run. |

## redis

Redis from packages.redis.io, as one instance or one per environment. See the [redis guide](/infra-collection/guide/redis/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `redis_version` | str | `"8"` | Major series to install, pinned; Ubuntu's Redis packages are pinned out. Another installed series, or a `redis-server` not from packages.redis.io, is refused. |
| `redis_apt_url` | str | `"https://packages.redis.io/deb"` | Repository URL. |
| `redis_apt_suite` | str | the host's release codename | Suite of the repository. |
| `redis_apt_key_url` | str | `"https://packages.redis.io/gpg"` | Where the repository key is downloaded from. |
| `redis_apt_key_fingerprint` | str | `"54318FA4052D1E61A6B6F7BB5F4349D6BF53AA0C"` | Fingerprint the key must carry. |
| `redis_bind_address` | str | `"127.0.0.1"` | Address of the default instance and of every port instance. |
| `redis_password` | str | `""` | `requirepass` of the default instance; empty for none. |
| `redis_maxmemory` | str | `""` | `maxmemory` of the default instance (for example `256mb`); empty for no limit. |
| `redis_maxmemory_policy` | str | `"noeviction"` | `maxmemory-policy` of the default instance (`noeviction`, `allkeys-lru`, `allkeys-lfu`, `allkeys-random`, `volatile-lru`, `volatile-lfu`, `volatile-random`, `volatile-ttl`). |
| `redis_persistence` | str | `"rdb"` | `rdb`, `aof` or `none`. |
| `redis_instances` | list of dict | `[]` | One instance per entry instead of the default instance: `name` (required), exactly one of `port` and `unixsocket`, and `password`, `maxmemory`, `maxmemory_policy`, `persistence`, `clients`. |

## varnish

Varnish Cache from Varnish Software's repository, as a cache in front of the nginx role's sites. See the [varnish guide](/infra-collection/guide/varnish/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `varnish_version` | str | `"9.1"` | Series to install, `major.minor`, pinned. An installed Varnish of another series, or Ubuntu's, is refused. |
| `varnish_apt_url` | str | `"https://packages.varnish-software.com/varnish/ubuntu"` | The repository URL. |
| `varnish_apt_suite` | str | the host's release codename | Suite of the repository. |
| `varnish_apt_key_url` | str | `"https://packages.varnish-software.com/varnish/varnish.pub.asc"` | Where the repository key is downloaded from. |
| `varnish_apt_key_fingerprint` | str | `"694566269779DFAC975ED9BDD0525EAE838B3344"` | Fingerprint the key must carry. |
| `varnish_port` | int | `6081` | The port Varnish listens on, on `127.0.0.1`; keep the nginx role's `nginx_varnish_port` equal to it. |
| `varnish_admin_port` | int | `6082` | The port of Varnish's admin interface, on `127.0.0.1`. |
| `varnish_backend_host` | str | `"127.0.0.1"` | The backend host, nginx's inner server. |
| `varnish_backend_port` | int | `8931` | The backend port, the nginx role's inner server. |
| `varnish_memory` | str | `"512M"` | Size of the cache in memory, a number and `k`, `m` or `g`. |
| `varnish_transient_memory` | str | `"128M"` | Size of the storage for short-lived and uncacheable answers, in the same form. |
| `varnish_grace_healthy` | int | `30` | Seconds a stale page is served, and refreshed in the background, while the app is healthy. |
| `varnish_grace_sick` | int | `21600` | Seconds a stale page is served while the site's health check says the app is down; a page stays in the cache this long beyond its own time. |
| `varnish_connect_timeout` | int | `2` | Seconds to connect to the backend. |
| `varnish_first_byte_timeout` | int | `60` | Seconds to wait for the first byte of the backend's answer. |
| `varnish_between_bytes_timeout` | int | `60` | Seconds to wait between two bytes of the backend's answer. |
| `varnish_sites` | list of dict | `[]` | The complete list of cached sites; a site that is not listed is not cached and its purge token stops working. Keys: `name` (required, the nginx site's), `profile` (`generic`, `shopware` or `typo3`), `purge_token` (required, at least 32 of `A-Za-z0-9._~-`, unique), `microcache` (`0` to `300` seconds, `0` with `shopware`), `health_path` and `health_host` (together), `debug_header` (`false`) and `strip_cookies` (`[]`). Unknown keys are refused. See [Sites](/infra-collection/guide/varnish/#sites). |
| `varnish_strip_cookies` | list of str | Google Analytics, Meta, Matomo, Hotjar, Microsoft and Anubis cookies | Cookie names removed from every request before the cache decides; a trailing `*` means "starts with". No consent cookies. See [Cookies and consent](/infra-collection/guide/varnish/#cookies-and-consent). |

## mariadb

MariaDB from mariadb.org with its databases and users. See the [mariadb guide](/infra-collection/guide/mariadb/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `mariadb_version` | str | `"11.8"` | Series (major.minor). Another installed series is refused. |
| `mariadb_apt_url` | str | `"https://deb.mariadb.org/{{ mariadb_version }}/ubuntu"` | Repository URL. |
| `mariadb_apt_suite` | str | the host's release codename | Suite of the repository. |
| `mariadb_apt_key_url` | str | `"https://mariadb.org/mariadb_release_signing_key.pgp"` | Where the repository key is downloaded from. |
| `mariadb_apt_key_fingerprint` | str | `"177F4010FE56CA3336300305F1656F24C74CD1D8"` | Fingerprint the key must carry. |
| `mariadb_bind_address` | str | `"127.0.0.1"` | The server listens on this address only (port 3306). |
| `mariadb_settings` | dict | `{}` | More settings under `[mysqld]`; `bind-address`, `port` and `socket` are refused. |
| `mariadb_databases` | list of dict | `[]` | Databases: `name`, `encoding` (`utf8mb4`), `collation` (`utf8mb4_unicode_ci`). |
| `mariadb_users` | list of dict | `[]` | Users: `name`, `password` (required), `host` (`localhost`), `privileges` (`"<db>.<table>:<privs>"`; `["<name>.*:ALL"]` when a database of that name is listed, otherwise required). |

## mysql

MySQL Community Server from MySQL's apt repository (amd64 only) with its databases and users. See the [mysql guide](/infra-collection/guide/mysql/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `mysql_version` | str | `"8.4"` | Series (major.minor). Another installed series is refused. |
| `mysql_apt_url` | str | `"https://repo.mysql.com/apt/ubuntu"` | Repository URL. |
| `mysql_apt_suite` | str | the host's release codename | Suite of the repository. |
| `mysql_apt_component` | str | `"mysql-{{ mysql_version }}-lts"` | Component of the series in the repository. |
| `mysql_apt_key_url` | str | `"https://repo.mysql.com/RPM-GPG-KEY-mysql-2025"` | Where the repository key is downloaded from. |
| `mysql_apt_key_fingerprint` | str | `"BCA43417C3B485DD128EC6D4B7B3B788A8D3785C"` | Fingerprint the key must carry. |
| `mysql_bind_address` | str | `"127.0.0.1"` | The server listens on this address only (port 3306 and the X protocol's 33060). |
| `mysql_settings` | dict | `{}` | More settings under `[mysqld]`; `bind-address`, `mysqlx-bind-address`, `port` and `socket` are refused. |
| `mysql_databases` | list of dict | `[]` | Databases: `name`, `encoding` (`utf8mb4`), `collation` (`utf8mb4_unicode_ci`). |
| `mysql_users` | list of dict | `[]` | Users: `name`, `password` (required), `host` (`localhost`), `privileges` (`"<db>.<table>:<privs>"`; `["<name>.*:ALL"]` when a database of that name is listed, otherwise required). |

## backrest

Backrest (a web UI and scheduler for restic) as a systemd service, backing up apps to one repository. See the [backrest guide](/infra-collection/guide/backrest/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `backrest_version` | str | `"1.14.1"` | Backrest release (no leading v). A release without a known SHA-256 is refused before any change, unless `backrest_sha256` provides one. |
| `backrest_sha256` | dict | `{}` | SHA-256 of the release archive by architecture (`x86_64`, `arm64`); overrides the role's own checksums. |
| `backrest_bind` | str | `"127.0.0.1:9898"` | Listen address of the web UI, `host:port`. Keep it on loopback or a private address. |
| `backrest_instance` | str | `"{{ inventory_hostname }}"` | Instance name Backrest records in its snapshots; do not change it later. |
| `backrest_users` | list of dict | none, required | Logins of the web UI, a non-empty list of `name` and `password_bcrypt` (the base64 of the bcrypt hash; see [The login](/infra-collection/guide/backrest/#the-login)). |
| `backrest_repo_uri` | str | none, required | restic repository URI, for example `s3:https://host/bucket/prefix`. |
| `backrest_repo_password` | str | none, required | Repository password. Without a copy outside the host and the vault the snapshots cannot be read. Keep it in a vault. |
| `backrest_repo_env` | dict | `{}` | Environment of restic for the repository, for example the S3 keys. Keep it in a vault. A value with `${...}` is refused. |
| `backrest_apps` | list of dict | `[]` | Apps to back up: `name` (required), `requires_path`, `paths`, `dump` (`{type: postgres, project, service, user, database}` or `{type: command, command, output}`). `dump.command` is one executable path without arguments; the output of a command dump must be a directory with something in it, and no path may lie in `backrest_dump_dir`. See [Apps](/infra-collection/guide/backrest/#apps). |
| `backrest_extra_paths` | list of path | `[]` | More paths to back up; one that is missing fails the backup, the rest is still saved. |
| `backrest_excludes` | list of str | `[]` | Exclude patterns of the plan. |
| `backrest_schedule` | str | `"0 2 * * *"` | Cron expression of the backup, five fields. |
| `backrest_retention` | dict | `{daily: 7, weekly: 4, monthly: 6}` | Snapshots to keep, with the keys `daily`, `weekly` and `monthly`. |
| `backrest_prune_schedule` | str | `"0 5 * * 0"` | Cron expression of the prune, five fields. |
| `backrest_check_schedule` | str | `"0 6 1 * *"` | Cron expression of the repository check, five fields. |
| `backrest_check_read_percent` | int | `5` | Share of the data in percent a check reads. |
| `backrest_dump_dir` | path | `"/var/lib/backrest-dumps"` | Directory of the database dumps (mode `0700`). |
| `backrest_dump_timeout` | int | `3600` | Seconds a dump may take. |
| `backrest_notify_type` | str | `"discord"` | Report type, `discord` or `healthchecks`. Generic webhooks are not supported. |
| `backrest_notify_url` | str | `""` | Report target (an http(s) URL without whitespace, quotes or backslashes); nothing is sent while it is empty. For `healthchecks` failures go to `/fail` and a complete backup pings the URL itself. Keep it in a vault. |
| `backrest_max_age_hours` | int | `25` | Oldest allowed age in hours of the last good backup before the role run fails. |
| `backrest_restart_wait` | int | `1800` | Seconds to wait for a running backup before a restart. |

## garage

Garage, an S3-compatible object store, as a single node in Docker Compose behind Traefik. See the [garage guide](/infra-collection/guide/garage/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `garage_version` | str | `"v2.6.0"` | Garage image tag (`vX.Y.Z`, no `latest`); v2.5.0 or newer within v2. Newer than the installed version is an update; older and v3 are refused before anything changes. |
| `garage_image` | str | `"dxflrs/garage"` | Garage image without its tag. |
| `garage_dir` | path | `"/opt/garage"` | Directory of the compose project (compose.yaml, `garage.toml` as root 0600, markers, `backups/`). Its basename is the compose project name. |
| `garage_data_dir` | path | `"/srv/garage/data"` | Directory of the objects' data blocks; can be a mountpoint on a large disk. Fixed once installed; not inside `garage_dir` or `garage_meta_dir`. |
| `garage_meta_dir` | path | `"/srv/garage/meta"` | Directory of the metadata database and its snapshots; can be a mountpoint on fast storage. Fixed once installed; not inside `garage_dir` or `garage_data_dir`. |
| `garage_db_engine` | str | `"lmdb"` | Metadata engine: `lmdb` or `sqlite`. Fixed once installed; a change is refused. |
| `garage_rpc_secret` | str | required | RPC secret, 64 hex characters (`openssl rand -hex 32`). Keep it in a vault. |
| `garage_admin_token` | str | required | Token of the admin API and the web interface, 32 or more characters of `A-Za-z0-9+/=._~-` (`openssl rand -base64 32`). Keep it in a vault. |
| `garage_region` | str | `"garage"` | S3 region the clients name. |
| `garage_zone` | str | `"dc1"` | Zone of the node in Garage's layout. |
| `garage_capacity` | str | `""` | Capacity of the node in the layout, bytes or a size (`500G`, `2TiB`); empty takes the size of the data partition once, when the node gets its role. A weight, not a quota. |
| `garage_hostname` | str | required | Host name of the S3 router. |
| `garage_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `garage_traefik_entrypoints` | list of str | required | Traefik entrypoints of the S3 router. |
| `garage_traefik_middlewares` | list of str | `[]` | Traefik middlewares (`name@provider`) of the S3 router. |
| `garage_traefik_priority` | int | `100` | Priority of the routers. |
| `garage_ui_hostname` | str | `""` | Host name of the web interface's router; empty: no router for the web interface and the admin API. |
| `garage_traefik_ui_entrypoints` | list of str | `[]` | Traefik entrypoints of the web interface's router; required with `garage_ui_hostname`, no fallback to the S3 entrypoints. |
| `garage_traefik_ui_middlewares` | list of str | `[]` | Traefik middlewares (`name@provider`) of the web interface's router, such as an IP allowlist. |
| `garage_admin_local_port` | int | `3903` | Port of the admin API on the host's `127.0.0.1`, for the role's own calls. |
| `garage_metadata_snapshot_interval` | str | `"6h"` | How often Garage writes a snapshot of its metadata into `<garage_meta_dir>/snapshots`; empty: off. |
| `garage_buckets` | list of dict | `[]` | Managed buckets: `name`, `quota_size`, `quota_objects`, `state` (`present` or `absent`). |
| `garage_keys` | list of dict | `[]` | Managed access keys: `name`, `id` (`GK` + 24 lowercase hex), `secret` (64 lowercase hex; keep it in a vault), `buckets` (`bucket`, `read`, `write`, `owner`), `create_bucket`, `state`. |
| `garage_backups_keep` | int | `3` | Number of backups (the metadata, compose file and `garage.toml`, taken before every update) kept in `<garage_dir>/backups`. |
| `garage_health_timeout` | int | `120` | Seconds to wait for the admin API and for Garage's `/health`. |

## hortix

Hortix, backups of labelled Docker containers, as hub, agent, all-in-one or standalone agent in Docker Compose. See the [hortix guide](/infra-collection/guide/hortix/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `hortix_mode` | str | `"all-in-one"` | `hub`, `agent`, `all-in-one` or `standalone`. |
| `hortix_version` | str | `"1.0.0-rc.1"` | Hortix image tag, `X.Y.Z` or `X.Y.Z-<pre>` (no `latest`, no `v`). A lower version than the installed one is refused before anything changes. |
| `hortix_image` | str | `"noixdev/hortix"` | Hortix image without its tag. |
| `hortix_dir` | path | `"/opt/hortix"` | Directory of the compose project: compose file, `hortix.yml`, `hortix.env` and `secrets/` (root, 0600). |
| `hortix_project` | str | `"hortix"` | Compose project name; the data volume is `<project>-data`. |
| `hortix_config` | dict | `{}` | Hortix's configuration file, written as it is. Secrets only as `<field>_file: /run/secrets/<name>` (from `hortix_secrets`) or `${NAME}` (from `hortix_env`). `hub.data_dir` and `agent.data_dir` must be `/var/lib/hortix` or unset. |
| `hortix_secrets` | dict | `{}` | Name to value; each one the file `/run/secrets/<name>` in the container. Names of `a-z0-9_.-`. Keep the values in a vault. |
| `hortix_env` | dict | `{}` | Name to value; the container's environment, for `${NAME}` in `hortix_config`. Not the `HORTIX_*` names the role sets itself (secret key, enrollment token, hub address, agent name, time zone, public addresses, `HORTIX_DATA_DIR`). |
| `hortix_timezone` | str | `""` | Time zone of the schedules (not on a hub). Empty: `agent.timezone` of `hortix_config`, else UTC. |
| `hortix_start_timeout` | int | `120` | Seconds a start may take until a hub answers or an agent keeps running (and an agent enrolls). |
| `hortix_secret_key` | str | `""` | hub and all-in-one, required: 64 hex characters (`openssl rand -hex 32`) that seal what the hub stores. A different key is refused. |
| `hortix_host` | str | `""` | Host name of the web interface through Traefik; empty: no route. |
| `hortix_traefik_network` | str | `"proxy"` | Traefik's Docker network. |
| `hortix_traefik_entrypoint` | str | `""` | Entrypoint of the web interface's router; required with `hortix_host`. |
| `hortix_traefik_middlewares` | list of str | `[]` | Traefik middlewares of the router. |
| `hortix_traefik_name` | str | `hortix_project` | Name of the Traefik router and service. |
| `hortix_public_url` | str | `"https://<hortix_host>"` | The address browsers use; empty without `hortix_host`. |
| `hortix_bind` | list of str | `[]` | Host addresses the web interface is published on: an address (port 8080) or `address:port`, IPv6 in brackets. |
| `hortix_grpc_bind` | list of str | `[]` | Host addresses the agent gateway is published on, in the same forms (port 8443). Required for a hub; on all-in-one only for agents of other hosts. Never behind a proxy that terminates TLS. |
| `hortix_grpc_public_addr` | str | `""` | `host:port` the agents dial; the hub's certificate names that host. Required with `hortix_grpc_bind`. |
| `hortix_agent_name` | str | `inventory_hostname` | agent and standalone: how the hub lists the host. |
| `hortix_hub_url` | str | `""` | agent, required: the hub's `hortix_grpc_public_addr`. |
| `hortix_enroll_token` | str | `""` | agent: a token from `hortix token create` on the hub, used for the first start only. |
| `hortix_enroll_hub` | str | `""` | agent: a hub or all-in-one host of the same inventory, set up by this role, where the role makes a token for the first start. |

## github_runner

Self-hosted GitHub Actions runners for an organization or a repository, as a fresh container per job or as persistent runners on the host. See the [github_runner guide](/infra-collection/guide/github-runner/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `github_runner_mode` | str | `"container"` | `container` (a fresh runner container per job) or `host` (persistent runners as systemd services). |
| `github_runner_state` | str | `"present"` | `absent` deletes this instance's runners at GitHub and removes everything the role put on the host for it. |
| `github_runner_instance` | str | `"default"` | Name of one runner set on the host, in every unit, path, container and network of it. Lowercase letters, digits and `-`. |
| `github_runner_scope` | str | `"org"` | `org` or `repo`. |
| `github_runner_org` | str | `""` | The organization, with `org`. |
| `github_runner_repo` | str | `""` | The repository as `owner/name`, with `repo`. |
| `github_runner_count` | int | `1` | Slots (container mode) or runners (host mode), 1 to 64. A lower count removes the ones above it. |
| `github_runner_name_prefix` | str | `"runner"` | Start of the runner names: `<prefix>-<inventory_hostname>-<instance>-<n>`, in container mode with a random suffix. |
| `github_runner_labels` | list of str | `[]` | Labels besides `self-hosted`, `linux` and `x64` or `arm64`, which the role always sets. Duplicates are dropped; at most 100 in total. |
| `github_runner_group` | str | `"Default"` | Runner group by name; it must exist at GitHub. At repo scope only `Default`. |
| `github_runner_url` | str | `"https://github.com"` | GitHub, or a GitHub Enterprise Server. |
| `github_runner_api_url` | str | `"https://api.github.com"` | Its REST API (`https://<server>/api/v3` on a GitHub Enterprise Server). |
| `github_runner_version` | str | `"2.339.1"` | Runner release: the image tag in container mode, the release tarball in host mode. A lower version than the installed one is refused. |
| `github_runner_image` | str | `"ghcr.io/actions/actions-runner"` | Runner image without its tag; a derived image with more tools can be named here. |
| `github_runner_docker` | str | `"none"` | `dind` (container mode: a Docker-in-Docker sidecar per slot) or `host` (host mode: the runner user in the `docker` group, root on the host). |
| `github_runner_dind_image` | str | `"docker:29.10.2-dind"` | Image of the sidecars. |
| `github_runner_dind_registry_mirrors` | list of str | `[]` | Registry mirrors of the sidecars; `http://` ones are also insecure registries. A mirror on a private address also needs `github_runner_allowed_networks`. |
| `github_runner_dind_address_pool` | str | `"198.18.0.0/15"` | The sidecars' own networks, a CIDR from /8 to /22. Must not overlap `github_runner_allowed_networks`. |
| `github_runner_allowed_networks` | list of str | `[]` | Container mode: CIDRs every job of every instance on the host may reach besides the internet and DNS. |
| `github_runner_stop_timeout` | str | `"1h"` | How long a busy runner gets to finish its job before it is removed: `<n>s`, `<n>m` or `<n>h`. |
| `github_runner_update_wait` | str | `"30m"` | How long a change waits for busy slots before it leaves them pending for the next run. |
| `github_runner_allow_downgrade` | bool | `false` | Allow a lower `github_runner_version` than the installed one. |
| `github_runner_self_update` | bool | `true` | Host mode: the runner updates itself and the pin is a minimum; `false` keeps it at exactly the pin (`--disableupdate`). |
| `github_runner_sudo` | bool | `false` | Host mode: passwordless `sudo` for the runner user; every job is then root on the host. |
| `github_runner_download_url` | str | GitHub's release URL | Host mode: where the release tarball is downloaded. |
| `github_runner_checksum` | str | `""` | Host mode: `sha256:<hex>` of the tarball; empty uses the checksum the role knows for its pinned version. |
| `github_runner_app_id` | str | `""` | GitHub App id. |
| `github_runner_app_private_key` | str | `""` | The App's private key (PEM). A secret: keep it in a vault. |
| `github_runner_app_installation_id` | str | `""` | The App's installation; looked up when empty. |
| `github_runner_token` | str | `""` | Instead of an App: a fine-grained personal access token. A secret: keep it in a vault. |
| `github_runner_cpus` | str | `""` | Container mode: CPU limit per runner container (and its sidecar); empty is none. |
| `github_runner_memory` | str | `""` | Container mode: memory limit per runner container (and its sidecar), such as `4g`; empty is none. |

## vaultwarden

Vaultwarden, a password vault for the official Bitwarden apps, in Docker Compose behind Traefik. See the [vaultwarden guide](/infra-collection/guide/vaultwarden/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `vaultwarden_version` | str | `"1.37.5"` | Vaultwarden image tag (`X.Y.Z`, no `v`, no `latest`, no variant); 1.37.0 or newer. Newer than the installed version is an update; older is refused before anything changes. |
| `vaultwarden_image` | str | `"docker.io/vaultwarden/server"` | Vaultwarden image without its tag. |
| `vaultwarden_dir` | path | `"/opt/vaultwarden"` | Directory of the compose project (compose.yaml, the secrets, markers). Its basename is the compose project name. |
| `vaultwarden_data_dir` | path | `"{{ vaultwarden_dir }}/data"` | Directory of the data (Vaultwarden's `/data` and, with `postgres`, the PostgreSQL data, plus `backups/`); can be a mountpoint of its own, such as a volume mounted with `base_mounts`. A path with a comma is refused. |
| `vaultwarden_data_dir_mountpoint` | bool | `false` | Fail every run unless `vaultwarden_data_dir` is a mountpoint. |
| `vaultwarden_hostname` | str | required | Host name of the Traefik routers. |
| `vaultwarden_url` | str | `"https://{{ vaultwarden_hostname }}"` | Origin the clients reach Vaultwarden at (`DOMAIN`), without a path. |
| `vaultwarden_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `vaultwarden_traefik_entrypoints` | list of str | `[]` | Traefik entrypoints of the vault router; empty uses Traefik's default ones. |
| `vaultwarden_traefik_middlewares` | list of str | `[]` | Traefik middlewares (`name@provider`) of the vault router: every path on `vaultwarden_hostname`, except `/admin` while the admin page is on. Not for a challenge middleware such as Anubis: the apps cannot solve it. |
| `vaultwarden_traefik_admin_entrypoints` | list of str | `"{{ vaultwarden_traefik_entrypoints }}"` | Traefik entrypoints of the `/admin` router. Together with `vaultwarden_traefik_admin_middlewares` they decide who reaches `/admin`, as the vault router does not serve it while the admin page is on. |
| `vaultwarden_traefik_admin_middlewares` | list of str | `[]` | Traefik middlewares (`name@provider`) of the `/admin` router. Put an IP allowlist here: with the admin page on, these and the admin entrypoints alone limit `/admin`. |
| `vaultwarden_traefik_priority` | int | `100` | Priority of the vault router; the admin router gets this plus 1. Keep it above catch-all routers. |
| `vaultwarden_database` | str | `"sqlite"` | Where the vault lives: `sqlite` (a file), `postgres` (a PostgreSQL container of the project) or `postgres_external` (a PostgreSQL server of your own). Fixed at install; the role does not move an installation between modes. |
| `vaultwarden_postgres_image` | str | `"docker.io/library/postgres:18"` | PostgreSQL image with its tag, major 18 or newer: older images keep the database on their own volume, outside `vaultwarden_data_dir`. Used with `postgres`; with `postgres_external` the role runs the client of the server's major from the same repository. |
| `vaultwarden_db_password` | str | required with PostgreSQL | Password of the PostgreSQL user (`postgres` and `postgres_external`). Keep it in a vault. |
| `vaultwarden_db_host` | str | required with `postgres_external` | Host name or address of the external PostgreSQL server (15 or newer). |
| `vaultwarden_db_port` | int | `5432` | Port of the external PostgreSQL server. |
| `vaultwarden_db_name` | str | `"vaultwarden"` | Name of the PostgreSQL database. |
| `vaultwarden_db_user` | str | `"vaultwarden"` | Name of the PostgreSQL user, which must own the database. |
| `vaultwarden_db_sslmode` | str | `"prefer"` | TLS to the external server: `disable`, `prefer` or `require`. |
| `vaultwarden_admin_token_hash` | str | `""` | Argon2id hash of the admin token, made with `docker run --rm -it vaultwarden/server:<version> /vaultwarden hash`; empty switches the admin page off. A plain token is refused. Keep it in a vault. |
| `vaultwarden_signups_allowed` | bool | `false` | Whether anyone can register (`SIGNUPS_ALLOWED`); invitations always work. |
| `vaultwarden_invitation_org_name` | str | `"Vaultwarden"` | Organisation name in invitation mails. |
| `vaultwarden_smtp` | dict | mail off | SMTP for invitations and verification; off while `host` is empty. Keys: `host`, `port` (`587`), `security` (`starttls`, `force_tls` or `off`; default `starttls`), `username`, `password` (required with a `username`; keep it in a vault), `from` (sender address, required with a host) and `from_name` (`Vaultwarden`). |
| `vaultwarden_push_installation_id` | str | `""` | Installation id for push notifications through Bitwarden's relay (from bitwarden.com/host); set together with the key, or neither. |
| `vaultwarden_push_installation_key` | str | `""` | Installation key for push notifications; set together with the id, or neither. Keep it in a vault. |
| `vaultwarden_push_region` | str | `"us"` | Region of Bitwarden's push relay: `us` or `eu`. |
| `vaultwarden_env` | dict | `{}` | More settings for the Vaultwarden container (`SENDS_ALLOWED`, `LOG_LEVEL`, ...); the settings the role sets itself, every `PUSH_*`, `SMTP_*`, `ROCKET_*` and `*_FILE` key and keys without a value are refused. YAML booleans become the strings `true` and `false`. |
| `vaultwarden_backups_keep` | int | `3` | Number of backups (a dump of the database, a copy of the data and the compose file, taken before every update) kept in `backups/` of `vaultwarden_data_dir`. |
| `vaultwarden_health_timeout` | int | `300` | Seconds to wait for Vaultwarden and its database to become healthy. |
| `vaultwarden_rollback_timeout` | int | `vaultwarden_health_timeout` | Seconds a rollback after a failed update waits for the previous version. |
| `vaultwarden_restore_interrupted` | bool | `false` | For one run only: after an update that did not finish (`vaultwarden_dir/update-in-progress`), restore the backup from before it and end the run. Refused when there is no such update; remove it after the run. |

## postal

Postal, a mail delivery platform, in Docker Compose behind Traefik. See the [postal guide](/infra-collection/guide/postal/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `postal_version` | str | `"3.5.0"` | Postal image tag (X.Y.Z, no v, no latest, stable or main); 3.0.0 or newer. |
| `postal_image` | str | `"ghcr.io/postalserver/postal"` | Postal image without its tag (linux/amd64 only). |
| `postal_dir` | path | `"/opt/postal"` | Directory of the compose project (compose.yaml, the config, markers). Its basename is the compose project name. |
| `postal_data_dir` | path | `"{{ postal_dir }}/data"` | Directory of the data (the own MariaDB, ClamAV and rspamd state, the backups); can be a mountpoint of its own. |
| `postal_data_dir_mountpoint` | bool | `false` | Fail every run unless postal_data_dir is a mountpoint. |
| `postal_web_hostname` | str | required | Host name of the web interface and the API, which Traefik routes (required). |
| `postal_smtp_hostname` | str | `"{{ postal_web_hostname }}"` | Host name of the SMTP service and its certificate (default postal_web_hostname). |
| `postal_web_protocol` | str | `"https"` | Protocol of the web interface as the users reach it. |
| `postal_dns_domain` | str | required | Domain the DNS names of Postal's records are derived from (required): mx., spf., rp., routes. and track. below it. |
| `postal_dns` | dict | `{}` | Overrides of the derived DNS settings: mx_records (a list), spf_include, return_path_domain, route_domain, track_domain, helo_hostname, dkim_identifier, dkim_key_size (1024, 2048, 3072 or 4096) and custom_return_path_prefix. |
| `postal_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `postal_traefik_address` | str | `"172.31.255.254"` | Traefik's fixed address on that network, the proxy whose X-Forwarded-For Postal trusts (the traefik role's traefik_address). |
| `postal_traefik_entrypoints` | list of str | `[]` | Traefik entrypoints of the API router and the tracking router; empty uses Traefik's default ones. |
| `postal_traefik_middlewares` | list of str | `[]` | Traefik middlewares (name@provider) of the API router. |
| `postal_traefik_ui_entrypoints` | list of str | `"{{ postal_traefik_entrypoints }}"` | Traefik entrypoints of the web interface router (default postal_traefik_entrypoints); on any other entrypoint the interface's paths have no router. |
| `postal_traefik_ui_middlewares` | list of str | `[]` | Traefik middlewares (name@provider) of the web interface router. |
| `postal_traefik_track_middlewares` | list of str | `[]` | Traefik middlewares (name@provider) of the tracking router, which already sets X-Postal-Track-Host. |
| `postal_traefik_track_cert_resolver` | str | `"http"` | Certificate resolver of the router of the customer tracking domains that Postal verified (HTTP-01: they are outside your DNS zone; the traefik role's resolver http). The track domain and postal_track_hostnames keep the entrypoint's certificates. |
| `postal_traefik_priority` | int | `100` | Priority of the routers; keep it above catch-all routers. |
| `postal_track_hostnames` | list of str | `[]` | More host names the tracking router serves beside the track domain, with the entrypoint's certificates. The customer tracking domains Postal verified are read on every run and get a router of their own. |
| `postal_database` | str | `"mariadb"` | mariadb (a container of the project) or mariadb_external (a MariaDB 10.6 or newer of your own). |
| `postal_mariadb_image` | str | `"docker.io/library/mariadb:11.8"` | MariaDB image of the own database. |
| `postal_mariadb_port` | int | `3307` | Port the own MariaDB publishes on 127.0.0.1. |
| `postal_mariadb_settings` | dict | `{}` | More settings of the own MariaDB server. |
| `postal_db_host` | str | required with `mariadb_external` | Host name or address of the external MariaDB (required with mariadb_external). |
| `postal_db_port` | int | `3306` | Port of the external MariaDB. |
| `postal_db_user` | str | `"postal"` | Database user, with all privileges on the main database and the message databases. |
| `postal_db_password` | str | required | Password of the database user (required; keep it in a vault). |
| `postal_db_name` | str | `"postal"` | The main database. |
| `postal_message_db_prefix` | str | `"postal"` | Prefix of the message databases (<prefix>-server-<id>). |
| `postal_signing_key` | str | `""` | The signing key (RSA PEM); empty generates one on a fresh install, a takeover needs it. Keep it in a vault. |
| `postal_rails_secret_key` | str | `""` | Rails' secret key; empty generates one on a fresh install, a takeover needs it. Keep it in a vault. |
| `postal_smtp_port` | int | `25` | Port of the receiving SMTP service on the host. |
| `postal_smtp_submission_port` | int | `587` | Port of the submission service; 0 switches it off. Not the same as postal_smtp_port. |
| `postal_smtp_tls` | str | `"traefik"` | STARTTLS: traefik (the certificate Traefik obtained for postal_smtp_hostname, copied by /usr/local/sbin/postal-smtp-cert on every run and twice a day by its systemd timer; the run waits up to postal_health_timeout for the first), files (postal_smtp_tls_cert and _key on the host) or off. A new certificate restarts smtp and submission. |
| `postal_traefik_acme_file` | path | `"/opt/traefik/acme/acme.json"` | Traefik's acme.json, where the certificate for postal_smtp_hostname is read (under any resolver; the one that expires last wins). |
| `postal_smtp_tls_cert` | path | `""` | Certificate (PEM, with its chain) on the host, with postal_smtp_tls files; copied on every run, a change restarts smtp and submission. |
| `postal_smtp_tls_key` | path | `""` | Its key (PEM) on the host, with postal_smtp_tls files. |
| `postal_max_message_size` | int | `14` | Largest message in MB. |
| `postal_smtp_proxy_protocol` | bool | `false` | Expect PROXY protocol v1 on the SMTP services. |
| `postal_smtp_log_connections` | bool | `false` | Log every SMTP connection. |
| `postal_use_ip_pools` | bool | `false` | Use IP pools (the addresses must exist on the host). |
| `postal_smtp_relays` | list of str | `[]` | Relays for outgoing mail, as smtp://host:port with an optional ?ssl_mode=. |
| `postal_allowed_request_destinations` | list of str | `[]` | Destinations that HTTP endpoints, routes and webhooks may reach although they are private. |
| `postal_settings` | dict | `{}` | The remaining postal.* keys of Postal's configuration, by name. |
| `postal_mail` | dict | `{}` | Postal's own mail: host (empty sends none), port, username, password, from_name and from_address. |
| `postal_oidc` | dict | `{}` | Single sign-on (Postal's oidc section); empty switches it off. |
| `postal_gelf` | dict | `{}` | Log shipping to Graylog: host, port and facility; empty switches it off. |
| `postal_logging_level` | str | `"info"` | Postal's logging level. |
| `postal_config_extra` | dict | `{}` | Sections of Postal's configuration that no variable covers, merged last; the sections and keys the role owns are refused. |
| `postal_spam` | str | `"none"` | none, or rspamd (a container of the project). |
| `postal_rspamd_image` | str | `"docker.io/rspamd/rspamd:4.3.0"` | rspamd image. |
| `postal_rspamd_port` | int | `11334` | Port rspamd publishes on 127.0.0.1. |
| `postal_rspamd_password` | str | `""` | rspamd's controller password, which Postal sends; no white space, $, double quote or backslash. Empty sets none: every client that reaches the controller on 127.0.0.1 or the project network is trusted. |
| `postal_clamav` | bool | `false` | Run ClamAV (a container of the project; about 1.5 GB of RAM more). |
| `postal_clamav_image` | str | `"docker.io/clamav/clamav:1.5.5-debian"` | ClamAV image. |
| `postal_clamav_port` | int | `3310` | Port ClamAV publishes on 127.0.0.1. |
| `postal_worker_replicas` | int | `1` | Replicas of the worker. |
| `postal_worker_threads` | int | `2` | Threads of each worker. |
| `postal_worker_health_port` | int | `9090` | Loopback port of the worker's health server. |
| `postal_smtp_health_port` | int | `9091` | Loopback port of the SMTP service's health server. |
| `postal_submission_health_port` | int | `9092` | Loopback port of the submission service's health server. |
| `postal_admin_email` | str | `""` | E-mail address of the first admin, created once on an install when Postal has no user; needs postal_admin_password. |
| `postal_admin_password` | str | `""` | Password of the first admin. |
| `postal_admin_first_name` | str | `""` | First name of the first admin. |
| `postal_admin_last_name` | str | `""` | Last name of the first admin. |
| `postal_import_dump` | path | `""` | Host path of a mariadb-dump --databases of the main and the message databases (.sql or .sql.gz), loaded once on an install into the own MariaDB when it holds none of them; the install then takes them over and needs postal_signing_key and postal_rails_secret_key. Refused with mariadb_external, whose server the operator loads. |
| `postal_backups_keep` | int | `3` | Backups before updates that are kept. |
| `postal_health_timeout` | int | `300` | Seconds to wait until Postal is healthy. |
| `postal_rollback_timeout` | int | `postal_health_timeout` | Seconds a rollback waits for the previous version (default postal_health_timeout). |
| `postal_restore_interrupted` | bool | `false` | For one run: restore the backup of an update that did not finish. |
| `postal_skip_arch_check` | bool | `false` | Tests only: run on a host that is not x86_64, where the image runs under emulation. |

## graylog

Graylog with its Data Node and MongoDB in Docker Compose behind Traefik. See the [graylog guide](/infra-collection/guide/graylog/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `graylog_version` | str | `"7.2.2"` | Graylog and Data Node image tag (`X.Y.Z`, no `v`, no `latest`); 7.0.0 or newer. A newer one updates; an older one is refused. |
| `graylog_mongodb_version` | str | `"8.0.38"` | MongoDB image tag (`X.Y.Z`, major 7 or 8). A newer one updates; an older one is refused. |
| `graylog_image`, `graylog_datanode_image`, `graylog_mongodb_image` | str | Docker Hub repositories | Images without their tags. |
| `graylog_dir` | path | `"/opt/graylog"` | Directory of the compose project (compose.yaml, the secrets, the versions file, markers). |
| `graylog_project` | str | `"graylog"` | Compose project name. |
| `graylog_data_dir` | path | `"{{ graylog_dir }}/data"` | The data (`mongodb`, `datanode`, `graylog`) and `backups/`; can be a mountpoint of its own. |
| `graylog_data_dir_mountpoint` | bool | `false` | Fail every run unless `graylog_data_dir` is a mountpoint. |
| `graylog_hostname` | str | required | Host name of the web interface's router. |
| `graylog_url` | str | `"https://{{ graylog_hostname }}"` | Origin the browsers see. |
| `graylog_traefik_network` | str | `"proxy"` | External network Traefik routes on. |
| `graylog_traefik_entrypoints` | list of str | `[]` | Entrypoints of the web interface's router; empty uses Traefik's default ones. |
| `graylog_traefik_middlewares` | list of str | `[]` | Middlewares of the web interface's router, an IP allowlist for example. |
| `graylog_traefik_priority` | int | `100` | Priority of the web interface's router. |
| `graylog_root_username` | str | `"admin"` | Root user of the web interface. |
| `graylog_root_password` | str | required | Its password. Changing it takes a run without an update. |
| `graylog_password_secret` | str | required | Secret of the server and the Data Node, 16 characters or more; another one than the installation's is refused. |
| `graylog_server_heap` | str | `"1g"` | JVM heap of the server (`512m`, `2g`). |
| `graylog_datanode_heap` | str | `"2g"` | JVM heap of the Data Node. |
| `graylog_mongodb_cache_gb` | float | `0.5` | MongoDB's cache in GB. |
| `graylog_inputs` | list of dict | GELF UDP 12201, syslog UDP 1514 | The inputs (`name`, `type`, `port`, `bind`, `traefik` with `hostname`, `entrypoints`, `middlewares`, `sni`, `token`, `options`); see the guide. |
| `graylog_input_title_prefix` | str | `"ansible: "` | Title prefix of the inputs the role manages. |
| `graylog_retention_days` | int | `30` | Indices (one a day) the default index set keeps. |
| `graylog_env` | dict | `{}` | More settings of the server as `GRAYLOG_*` variables; the ones the role sets itself are refused. |
| `graylog_update_backup_logs` | bool | `true` | Copy the Data Node's data before an update, so a rollback can restore it. |
| `graylog_backups_keep` | int | `2` | Backups before updates that are kept. |
| `graylog_health_timeout` | int | `600` | Seconds to wait until Graylog is healthy. |
| `graylog_rollback_timeout` | int | `"{{ graylog_health_timeout }}"` | Seconds a rollback waits for the previous versions. |
| `graylog_restore_interrupted` | bool | `false` | For one run: restore the backup of an update that did not finish. Refused without such an update. |

## syslog_forward

Forwards the host's logs (rsyslog) to syslog receivers. See the [syslog_forward guide](/infra-collection/guide/syslog-forward/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `syslog_forward_targets` | list of dict | `[]` | The receivers: `host` (required), `port` (`514`), `protocol` (`tcp`; `udp` or `tcp`), `tls` (`false`, TCP only), `ca_file` (`""` = the system's CA bundle; with TLS), `queue_size` (`10000`, TCP only, in memory), `queue_max_disk` (`512m`, TCP only, on disk). Empty removes the drop-in. |
| `syslog_forward_filter` | str | `"*.*"` | rsyslog selector of what is forwarded. |

## waf

A web application firewall per site, in front of Traefik routers or the host's nginx. See the [waf guide](/infra-collection/guide/waf/).

| Variable | Type | Default | Description |
|---|---|---|---|
| `waf_image` | str | `"owasp/modsecurity-crs:4.25.2-nginx-202611190211-lts@sha256:98d448750b86f5f94ca570590dd1461e3ab24efc97e7c41b271a55ac33b331fe"` | The WAF image with both a tag and an `@sha256:` digest (refused otherwise). The default is a long-term support line. |
| `waf_dir` | path | `"/opt/waf"` | Directory of the compose project (an absolute path without spaces, quotes or `.` and `..` parts); new settings are tried in `staged/` first. |
| `waf_mode` | str | `"traefik"` | `traefik` joins `waf_traefik_network` at `waf_traefik_address` and writes the service `waf` and the sites' routers `waf-<site>-<n>` to `waf_traefik_dynamic_dir/waf.yml`; `host` serves the [nginx](/infra-collection/guide/nginx/#waf) role's sites with `waf: true` on `127.0.0.1:waf_host_port` and writes no Traefik objects. One mode per host. One of: `traefik`, `host`. |
| `waf_traefik_network` | str | `traefik_network`, else `"proxy"` | Traefik mode: Traefik's Docker network; it must exist. |
| `waf_traefik_dynamic_dir` | path | `traefik_dir` + `/dynamic`, else `"/opt/traefik/dynamic"` | Traefik mode: Traefik's file provider directory; it must exist. The role writes `waf.yml` there. |
| `waf_traefik_address` | str | `"172.31.255.253"` | Traefik mode: the WAF's fixed IPv4 address on Traefik's network. Refused inside `traefik_network_range` or outside `traefik_network_subnet` when those are set, and when it is `waf_traefik_trusted`. |
| `waf_traefik_trusted` | str | `traefik_address`, else `"172.31.255.254"` | Traefik mode: the address (or CIDR) whose `X-Forwarded-For` the WAF believes: Traefik's. |
| `waf_host_port` | int | `8930` | Host mode: the WAF's port on `127.0.0.1`; the `nginx` role's `nginx_waf_port` must match it. |
| `waf_host_backend` | str | `"http://127.0.0.1:"` + `nginx_inner_port`, else `8931` | Host mode: the backend of a site that names none, nginx's inner listener. |
| `waf_paranoia` | int | `1` | The default blocking paranoia level of a site. One of: `1`, `2`, `3`, `4`. |
| `waf_anomaly_inbound` | int | `5` | The default inbound anomaly threshold of a site. |
| `waf_anomaly_outbound` | int | `4` | The default outbound anomaly threshold of a site. |
| `waf_request_body_limit` | int | `4194304` | The default number of request body bytes a site's requests are inspected up to (4 MiB). In mode `block` a larger body answers 413; in mode `detect` a request with a larger `Content-Length`, or a chunked one, passes without any inspection and is logged. A site that takes larger uploads raises its own `request_body_limit` and `waf_memory` with it. |
| `waf_arguments_limit` | int | `1000` | How many arguments (query string and body together) a request may have: the engine inspects none past this many, so a request with as many is refused (400) in mode `block` and logged in mode `detect`. |
| `waf_rules_before` | str | `""` | Raw rules before the rule set; an `Include` is refused. Rule IDs 5000000-5099999 are the role's, 9500000-9999999 the plugins'. |
| `waf_rules_after` | str | `""` | Raw rules after the rule set; an `Include` is refused. |
| `waf_cpus` | str | `"1.0"` | CPU limit of the container. |
| `waf_memory` | str | `"512M"` | Memory limit of the container. A worker inspecting a body needs about 45M plus 10 to over 40 times the body, depending on its content: size it for `waf_workers` × (45M + 45 × the largest `request_body_limit`), 450M with the defaults, see [Memory](/infra-collection/guide/waf/#request-bodies). |
| `waf_workers` | int | `2` | Worker processes in the container. |
| `waf_health_timeout` | int | `60` | Seconds to wait for the container's health check after a start. |
| `waf_sites` | list of dict | `[]` | The complete list of protected sites. Keys: `name` and `domains` (required), `backend` (required in traefik mode; host mode: `waf_host_backend`), `backend_fallback` (host mode only, none), `mode` (`detect`, `block` or `off`; `detect`), `paranoia` (`waf_paranoia`), `detection_paranoia` (`paranoia`), `anomaly_inbound` and `anomaly_outbound` (`waf_anomaly_inbound`, `waf_anomaly_outbound`), `allowed_methods` and `allowed_content_types` (`[]`), `request_body_limit` (`waf_request_body_limit`), `bypass_paths` (`[]`), `exclusions` (`[]`, each `{path, remove_tags, remove_ids, remove_targets}`), `plugins` (`[]`, names from `waf_plugins`, each once), `plugin_settings` (`{}`, a plugin name from `plugins` to a mapping of setting to value: a setting is lower-case letters, digits and `_`, not `enabled`; a value a whole number or a string of `[A-Za-z0-9_.:/-]`) and `routers` (traefik mode only, `[]`, each `{entrypoints, middlewares, rule, priority}`). Unknown keys are refused. |
| `waf_plugins` | list of dict | `[]` | Rule set plugins that sites load with `plugins`, see the [waf guide](/infra-collection/guide/waf/#plugins). Keys: `name` (required; `^[a-z0-9][a-z0-9-]*$`, at most 64 characters, unique, not `empty`), `url` (an `https://` link to a `.tar.gz` or `.tgz` archive) with `sha256` (64 lower-case hex digits), or `src` (a directory on the controller, relative to the playbook's `files/`). Exactly one of `url` and `src`; `sha256` is required with `url` and refused with `src`. Archives are kept in `waf_dir/plugin-cache/` by checksum. A plugin's rule IDs must lie in 9500000-9999999. Unknown keys are refused. |
