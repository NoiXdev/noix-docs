---
title: traefik
description: The traefik role runs a standalone Traefik with DNS-01 or HTTP-01 certificates and a read-only Docker socket proxy as one compose project.
sidebar:
  order: 4
---

The `traefik` role runs Traefik and a read-only Docker socket proxy as one compose project. Containers join the shared network and opt in with `traefik.enable=true`. Traefik never sees the Docker socket itself; it talks to the proxy, which allows only reads of containers and networks.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

## What it does

- Creates the project directory (`traefik_dir`, `/opt/traefik`) with a `0700` `acme` directory for certificates.
- Writes the DNS provider environment to `dns.env` with mode `0600`, and never logs its contents.
- Writes the static configuration, the compose file, and the files you give in `traefik_dynamic_files` for the file provider.
- Writes your redirects from `traefik_redirects` to `dynamic/redirects.yml`, and leaves hand-written `custom-*.yml` files next to it alone; see [Redirects](#redirects).
- Starts the project with Docker Compose. A change of the static configuration or the DNS environment restarts Traefik.
- Creates a shared network (`proxy`, `172.31.255.0/24`) and gives Traefik a fixed address on it (`172.31.255.254`), outside the range Docker assigns from, so a backend can trust exactly that address.

Certificates come from ACME. By default the role uses the DNS-01 challenge, which allows wildcard certificates and needs no port open to the internet. With `traefik_acme_challenge: http` it uses HTTP-01 instead; see [HTTP-01 certificates](#http-01-certificates).

## Entrypoints

`traefik_entrypoints` is a list of dicts with these keys:

| Key | Meaning |
|---|---|
| `name` | Entrypoint name. |
| `port` | Container port, and host port unless `host_port` is set. |
| `host_port` | Port published on the host (default: `port`). Lets two entrypoints share a host port on different `bind` addresses. A redirect to such an entrypoint goes to its `host_port`. |
| `bind` | Host addresses to publish on. Empty publishes on all. |
| `protocol` | `tcp` (default) or `udp`. |
| `tls` | Terminate TLS with the certificate resolver. |
| `as_default` | Routers without an explicit entrypoint use this one. |
| `redirect_to` | Redirect HTTP on this entrypoint to another entrypoint. |
| `middlewares` | Middlewares every router on this entrypoint gets, for example `[name@file]`. Not allowed together with `redirect_to`. |
| `responding_timeouts` | Optional dict with the keys `read`, `write` and `idle`, each a Traefik duration such as `600s` (`0s` means no limit). Rendered as `transport.respondingTimeouts` of this entrypoint only; other entrypoints keep Traefik's defaults. `read` limits reading a request, so large uploads (for example image pushes to a registry) need a long value; `write` limits writing the response, so large downloads (image pulls) need a long value or `0s`. |

The default is `web` on port 80, redirecting to `websecure` on port 443, which terminates TLS and is the default.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `traefik_image` | pinned `traefik` v3 tag | Traefik image. |
| `traefik_acme_email` | empty | ACME account e-mail; required when an entrypoint has `tls` on. |
| `traefik_acme_ca_server` | Let's Encrypt production | ACME directory. Use the staging directory for tests. |
| `traefik_acme_challenge` | `dns` | `dns` (DNS-01) or `http` (HTTP-01). Also the name of the cert resolver. |
| `traefik_acme_http_entrypoint` | `web` | HTTP-01 only. Entrypoint that answers the challenge; it must listen on host port 80. |
| `traefik_acme_http_resolver` | `false` | With DNS-01, adds a second resolver `http` (HTTP-01) for routers that name it. See [HTTP-01 next to DNS-01](#http-01-next-to-dns-01). |
| `traefik_dns_provider` | `hetzner` | lego DNS provider of the DNS-01 challenge. |
| `traefik_dns_env` | `{}` | Environment of the DNS provider, usually an API token. |
| `traefik_cert_domains` | `[]` | Certificates to request: `main` and `sans`. |
| `traefik_network` | `proxy` | Shared network name that other roles join. |
| `traefik_network_ipv6_subnet` | empty | IPv6 subnet of the shared network, so IPv6 clients reach Traefik with their real address; `auto` takes the network as Docker made it. See [IPv6 clients](#ipv6-clients). |
| `traefik_access_log` | `false` | Write an access log to stdout. CrowdSec reads it with [`crowdsec_traefik`](/infra-collection/guide/crowdsec/#reading-traefiks-access-log). |
| `traefik_docker_allow_empty_services` | `false` | Keep the routers of containers without a healthy server instead of letting them disappear. See [Error pages](#error-pages). |
| `traefik_error_pages_enabled` | `false` | Route errors to an error pages service. See [Error pages](#error-pages). |
| `traefik_redirects` | `[]` | Redirects from one host or path to a URL. See [Redirects](#redirects). |
| `traefik_dynamic_files` | `{}` | File-provider files, name to YAML content. |

All variables: [traefik in the reference](/infra-collection/reference/variables/#traefik).

## Example

```yaml
- hosts: edge
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_acme_email: ops@example.com
        traefik_dns_provider: hetzner
        traefik_dns_env:
          HETZNER_API_TOKEN: "{{ vault_dns_token }}"
        traefik_cert_domains:
          - main: example.com
            sans: ["*.example.com"]
        traefik_dynamic_files:
          headers.yml:
            http:
              middlewares:
                secure-headers:
                  headers:
                    stsSeconds: 31536000
```

Another container uses Traefik by joining the `proxy` network and setting labels such as `traefik.enable=true` and a router rule. The [portainer](/infra-collection/guide/portainer/) and [pulsix_manager](/infra-collection/guide/pulsix-manager/) roles do this for you when you set their `*_host` variable.

## HTTP-01 certificates

With `traefik_acme_challenge: http` Traefik proves control of a name by answering a request on port 80, so no DNS API token is needed. Traefik requests one certificate per router host, when a router first uses the name. The resolver is named after the challenge: `http` here, `dns` by default.

```yaml
- hosts: edge
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_acme_email: ops@example.com
        traefik_acme_challenge: http
        traefik_acme_http_entrypoint: web
```

The default entrypoints already fit: `web` listens on host port 80 and redirects to `websecure`.

Requirements, which the role checks before it changes anything:

- `traefik_acme_http_entrypoint` names an existing entrypoint whose host port is 80 (`host_port`, or `port` when `host_port` is not set).
- `traefik_cert_domains` contains no wildcard. HTTP-01 cannot issue them; use the DNS-01 challenge for wildcards.

Each host must also resolve publicly to this server, and port 80 must be reachable from the internet. An entrypoint on a private address cannot answer the challenge.

### HTTP-01 next to DNS-01

Hosts outside your DNS provider's zone, such as the customer tracking domains of [postal](/infra-collection/guide/postal/), cannot get a DNS-01 certificate. With `traefik_acme_http_resolver: true` and the default `dns` challenge, the role adds a second resolver named `http` (HTTP-01 on `traefik_acme_http_entrypoint`, the same account and storage file). The entrypoints keep the `dns` resolver; only routers that name `http` in `tls.certresolver` use it. It needs `traefik_acme_email` and the HTTP entrypoint on host port 80, and each such host must resolve publicly to this server. With `traefik_acme_challenge: http` it changes nothing, as that resolver already is `http`.

## Error pages

With `traefik_error_pages_enabled: true` the role routes errors to an error pages service that serves `/<code>.html`. By default it also runs that service: the [error-pages](/error-pages/) container (`traefik_error_pages_image`, default `noixdev/error-pages:1`) as the compose service `error-pages` in the Traefik project, with the alias `error-pages` on the shared network. It runs read-only as user 65532, without capabilities, with the image's healthcheck, CPU and memory limits (`traefik_error_pages_cpus`, `traefik_error_pages_memory`) and a volume on `/data` for maintenance mode.

The container's environment is `traefik_error_pages_env`. It replaces the defaults as a whole (theme `glass`, languages `en,de`), so list every variable you want. See the [error-pages configuration](/error-pages/admin/configuration/) for the options.

To run the service somewhere else, set `traefik_error_pages_container: false` and point `traefik_error_pages_url` at it. The default URL is the bundled container, `http://error-pages:8080`.

### What gets routed

The role writes `dynamic/error-pages.yml` for the file provider with:

- the middleware `error-pages-errors`, an `errors` middleware that asks the service for `/{status}.html` for every status in `traefik_error_pages_status` (default `["502-504"]`);
- the middleware `error-pages-compress`, limited to `traefik_error_pages_compress_types`, unless `traefik_error_pages_compress` is `false`. Each page is 100-200 KB, so keep it on;
- a router `error-pages-<name>` for each entry of `traefik_error_pages_routes`, answering with one fixed page through a `replacePath` middleware, so a visitor cannot pick another page by path;
- the service `error-pages`.

Every router on the entrypoints listed in `traefik_error_pages_entrypoints` gets `error-pages-compress` and `error-pages-errors`, before the entrypoint's own `middlewares`. Those entrypoints must exist and must not redirect.

Each route has these keys:

| Key | Meaning |
|---|---|
| `name` | Required. `[a-z0-9-]+`, unique. |
| `entrypoints` | Required. Entrypoints the router listens on. |
| `rule` | Router rule. Default `HostRegexp(`.+`)`. |
| `priority` | Higher wins. Default `1`. |
| `page` | A status code or `internal`. Default `404`. The page is requested as `/<page>.html`. |

A catch-all route with the lowest priority answers unknown hosts with the 404 page. A route with `page: internal` and a higher priority is a guard: it answers a name that must not be served on an entrypoint with the "internal only" page.

### Example

```yaml
- hosts: edge
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_acme_email: ops@example.com
        traefik_dns_env:
          HETZNER_API_TOKEN: "{{ vault_dns_token }}"
        traefik_cert_domains:
          - main: example.com
            sans: ["*.example.com"]
        traefik_entrypoints:
          - name: web
            port: 80
            redirect_to: websecure
          - name: websecure
            port: 443
            bind: [192.0.2.10]
            tls: true
            as_default: true
          - name: internal
            port: 8443
            host_port: 443
            bind: [198.51.100.10]
            tls: true
        traefik_docker_allow_empty_services: true
        traefik_error_pages_enabled: true
        traefik_error_pages_entrypoints: [websecure, internal]
        traefik_error_pages_routes:
          - name: catchall
            entrypoints: [websecure, internal]
          - name: admin-guard
            entrypoints: [websecure]
            rule: Host(`admin.example.com`)
            priority: 100
            page: internal
```

Here `websecure` is public and `internal` shares host port 443 on a private address. The guard answers `admin.example.com` on the public entrypoint with the internal-only page, and the catch-all answers every other unknown host with 404.

### Unhealthy backends

With `traefik_docker_allow_empty_services: true` a container without a healthy server keeps its router, so a request is not handled by the catch-all and answered with a misleading 404. The role's variable description says the router answers 503. With Traefik 3.7 it answers **500** instead, and the default `502-504` status list does not catch that. You can add `500` to `traefik_error_pages_status`, but then every 500 from every application is replaced by the error page and the application's own error body is lost. Add it only if you accept that. See also [the error-pages Traefik guide](/error-pages/admin/installation/traefik/#unhealthy-and-starting-containers-allowemptyservices).

### Maintenance mode

The container's volume holds the maintenance flag. Switch it with the container's own command. The container name is `<compose project>-error-pages-1`, so `traefik-error-pages-1` with the default `traefik_project`:

```sh
docker exec traefik-error-pages-1 /error-pages maintenance on
docker exec traefik-error-pages-1 /error-pages maintenance off
docker exec traefik-error-pages-1 /error-pages maintenance status
```

### Disabling

Set `traefik_error_pages_enabled: false` (the default). The role removes `dynamic/error-pages.yml` after Traefik has restarted without the middlewares, and stops writing the container. Remove the entrypoint `middlewares` and any router labels of your own that refer to `error-pages-*@file`.

## Redirects

Redirects work in three ways, and you can use them side by side on one host. Traefik reads both live: adding, changing or removing a redirect restarts no container, neither Traefik nor an app.

- **From Ansible**: list them in `traefik_redirects`. The role writes them to `<traefik_dir>/dynamic/redirects.yml`.
- **By hand on the host**: put a file named `custom-*.yml` into `<traefik_dir>/dynamic/`, for example `custom-redirects.yml`. The role never writes, changes or removes such a file.
- **By users without root**: members of `traefik_redirects_group` edit a list with the `traefik-redirects` command, which checks it before it goes live. See [For users without root](#for-users-without-root).

### From Ansible

```yaml
traefik_redirects:
  # Every path and query on the old hosts goes to the same path on the new one.
  - name: old-domain
    from: [old.example.test, www.old.example.test]
    to: https://example.test
  # www to the bare domain.
  - name: www-to-apex
    from: www.example.test
    to: https://example.test
  # One legacy page; the query is kept.
  - name: about-page
    from: example.test
    path: /about.html
    to: https://example.test/about
  # Everything below /shop to one page, temporarily.
  - name: old-shop
    from: example.test
    path_prefix: /shop
    to: https://shop.example.test/
    permanent: false
    keep_path: false
```

| Key | Default | Meaning |
|---|---|---|
| `name` | required | `[a-z0-9-]+`, unique. Router and middleware are named `redirect-<name>`. |
| `from` | required | One host name or a list of host names. |
| `to` | required | The `http://` or `https://` URL to send to, in printable ASCII: percent-encode anything else, such as umlauts. No `?` or `#` in it while `keep_path` is on. |
| `path` | none | Only this exact path. Not together with `path_prefix`. ASCII letters, digits and `._~!&()*+,;=:@/-` only; a path with other characters, such as umlauts, needs a [hand-written file](#by-hand-on-the-host). |
| `path_prefix` | none | Only paths that start with it, with the same characters as `path`. A string prefix: `/old` also matches `/older`, and with `keep_path` sends it to `to` plus `er`; write `/old/` to match only below it. |
| `permanent` | `true` | `true` answers 301 (308 for methods other than GET and HEAD), `false` 302 (307). |
| `keep_path` | `true` | Append what follows the matched part, and the query, to `to`. With `path`, only the query. `false` sends every match to `to` as it is. |
| `entrypoints` | Traefik's default entrypoints | Entrypoints from `traefik_entrypoints`. By default plain HTTP is first sent to HTTPS by its entrypoint, then redirected. |
| `priority` | `10000` | Above the apps' routers, so a legacy path on a live site wins over the app. At most `1000000`, so Traefik's own ACME challenge router stays on top. |

The role checks every entry before it changes anything and names the entry it refuses. An empty list removes `redirects.yml`.

### By hand on the host

Only root can write to `<traefik_dir>/dynamic/`; the role creates it for `root:root`. Anyone who can use Docker on the host can become root, so the same goes for them. A copyable file with a host redirect and a legacy path:

```yaml
# /opt/traefik/dynamic/custom-redirects.yml
http:
  routers:
    custom-old-domain:
      rule: "Host(`old.example.test`) || Host(`www.old.example.test`)"
      priority: 10000
      middlewares: [custom-old-domain]
      service: noop@internal
    custom-legacy-page:
      rule: "Host(`example.test`) && Path(`/about.html`)"
      priority: 10000
      middlewares: [custom-legacy-page]
      service: noop@internal
  middlewares:
    custom-old-domain:
      redirectRegex:
        regex: "^https?://[^/]+(.*)$"
        replacement: "https://example.test${1}"
        permanent: true
    custom-legacy-page:
      redirectRegex:
        regex: "^https?://[^/]+[^?]*(\\?.*)?$"
        replacement: "https://example.test/about${1}"
        permanent: true
```

- **Name the file `custom-*.yml`** and put it directly into `dynamic/`. Traefik watches only that directory; files in a subdirectory are read only when Traefik starts.
- **Don't start router or middleware names with `redirect-`.** Those belong to `traefik_redirects`; Traefik reports a name defined twice in its log and drops it.
- **A file Traefik cannot read stops the whole directory.** Nobody checks a hand-written file before Traefik reads it. If its YAML is broken, Traefik keeps the configuration it had and ignores every later change in `dynamic/`, the role's files included. After a restart it loads nothing from `dynamic/`: all redirects, the error pages middlewares and `anubis@file` are gone, and routers that use them fail. Check the log right after saving a file:

  ```sh
  docker logs --since 1m traefik 2>&1 | grep -i error
  ```

  A mistake that is valid YAML (a misspelt key, a missing middleware) affects only the routers that use it; Traefik reports it in the same log.

### For users without root

Set `traefik_redirects_group` and the role creates that group and installs the `traefik-redirects` command. Its members manage a list of redirects without being root and without sudo of their own:

```yaml
traefik_redirects_group: traefik-redirects
```

Add the users to the group on the host; they have it from their next login:

```sh
usermod -aG traefik-redirects alice
```

A member has four commands:

| Command | What it does |
|---|---|
| `traefik-redirects show` | Prints the list. |
| `traefik-redirects edit` | Opens the list in `$VISUAL`, `$EDITOR` or nano, as the member. After saving and closing, it checks the list and puts it live; if the list has mistakes, it names them and offers to edit again. The first edit starts from a commented example. |
| `traefik-redirects apply FILE` | Checks FILE and makes it the new list. |
| `traefik-redirects check FILE` | Only checks FILE. |

The entries are those of [`traefik_redirects`](#from-ansible), with the same keys and the same checks:

```yaml
- name: old-shop
  from: shop.example.test
  path_prefix: /old/
  to: https://example.test/shop/
```

A session where the first save had `to: example.test/shop/`, without `https://`:

```text
$ traefik-redirects edit
redirect old-shop: to must be an http(s) URL with a host, without spaces, quotes, backticks or $, and without ? or # unless keep_path is false.
Edit again? [Y/n] y
Applied 1 redirects.
```

The list is `/etc/traefik-redirects/redirects.yml`; Traefik reads it as `<traefik_dir>/dynamic/group-redirects.yml`, with routers and middlewares named `user-redirect-<name>`. A list with mistakes changes nothing. If someone else changed the list while you were editing, the command says so, changes nothing and offers to start again from the current list.

Every change is logged with the member's name, the redirects added, changed and removed:

```sh
journalctl -t traefik-redirects
```

The previous list is kept as `/etc/traefik-redirects/redirects.yml.prev`.

- **What members can do**: send redirects for any host Traefik serves, with a priority up to `1000000`, so a member's redirect can take over a live site's host. Give the group to people you would let change the sites' routing.
- **What they cannot do**: they get passwordless sudo for exactly one root command, `/usr/local/sbin/traefik-redirects-apply`, without arguments; the editor runs as the member, never as root. Other files in `dynamic/`, `traefik_redirects` and Traefik itself are out of their reach.
- **Keep the two lists apart**: a member's redirect and an entry of `traefik_redirects` for the same host and path compete by priority. Use different hosts or paths for the two.
- **The role keeps the list**: every run renders it again, so a newer role version changes the generated file too. If the list no longer passes the checks of a newer version, the run warns and leaves the live file as it was until a member fixes the list.
- **Turning it off**: set `traefik_redirects_group` back to empty. The role removes the command and the sudo rule; the list and its redirects stay live. Delete `group-redirects.yml` by hand to remove them.

### `redirects.yml` belongs to the role

The role's file starts with the line `# Managed by Ansible (traefik_redirects); hand-written redirects go in custom-*.yml`, and the role removes or overwrites only a file with that line. If there is a `redirects.yml` of your own, the role stops before any change and asks you to rename it to `custom-redirects.yml`. `traefik_dynamic_files` cannot contain `redirects.yml`, `group-redirects.yml` or `custom-*` names.

## IPv6 clients

The shared network is IPv4 only by default. Traefik still answers on the host's IPv6 address, but Docker hands those connections to its userland proxy, so Traefik sees the network's gateway (`172.31.255.1` with the defaults) as the client, not the real address. The access log, rate limits and [CrowdSec](/infra-collection/guide/crowdsec/#reading-traefiks-access-log) then see every IPv6 client as one address.

Give the network an IPv6 subnet, and Docker forwards IPv6 like IPv4 (ip6tables), keeping the client's address:

```yaml
traefik_network_ipv6_subnet: fd00:172:31:255::/64
```

A private (ULA) /64 is enough, written any way you like (the role compares it in Docker's own form); the containers on the network get addresses from it, the host's public IPv6 address stays where it is. It needs Docker 27 or later with ip6tables on (the default; not `"ip6tables": false` in `daemon.json`). Requests the userland proxy still carries, such as those to `127.0.0.1` or `[::1]` on the host itself, keep showing the gateway.

### Switching an existing host

Docker cannot add IPv6 to a network in place, and other projects' containers are attached to Traefik's. When the network exists with another IPv6 setting than `traefik_network_ipv6_subnet` asks for (in either direction), the role stops before it changes anything and says so. To switch:

1. Take down every compose project attached to the network, Traefik's included, with `docker compose down` (volumes stay). `docker network inspect proxy` lists the containers; use your `traefik_network`. Only stopping them is not enough: a stopped container keeps the old network and does not start on the new one.
2. Remove the network if it still exists: `docker network rm proxy`.
3. Run the playbook with `traefik_network_ipv6_subnet` set; the traefik role creates the network dual stack and starts Traefik.
4. Bring the other projects up again (`docker compose up -d`, or rerun their roles or Portainer stacks); they join the new network.

The sites behind Traefik are down from step 1 until step 4.

### IPv6 from the Docker daemon

Docker can give every new network IPv6 on its own, with a subnet from its own private pool, when `daemon.json` says so (the [docker role](/infra-collection/guide/docker/) writes it from `docker_daemon_extra`):

```yaml
docker_daemon_extra:
  default-network-opts:
    bridge:
      com.docker.network.enable_ipv6: "true"
```

On such a host the network Traefik's compose file creates is dual stack even when `traefik_network_ipv6_subnet` is empty, and the next run stops, because the network has IPv6 the setting does not ask for. Set the value `auto`:

```yaml
traefik_network_ipv6_subnet: auto
```

With `auto`, Docker decides and the role accepts: the network stays as it is, IPv4 only or dual stack with whatever subnet Docker gave it, and the run reports which (for example `proxy: dual stack, fd12:3456:789a:1::/64 (from Docker)`). The compose file is the same as with an empty value, so switching from empty to `auto` recreates nothing and stops nothing. Docker 27 or later with ip6tables on is still what gives Traefik the real addresses of IPv6 clients; `auto` does not check it.

Do not pin the subnet Docker chose instead. A set `traefik_network_ipv6_subnet` writes the IPv6 settings into the compose file, Compose then sees a changed network and tries to recreate it: that fails while another project's container is attached, and leaves Traefik stopped, with every site behind it down. For the same reason, keep a subnet you set yourself rather than switching it to `auto`.

`auto` is written in lower case; any other spelling is refused like any value that is not a subnet. With [CrowdSec on Traefik's access log](/infra-collection/guide/crowdsec/#reading-traefiks-access-log), the subnet is not known in advance, so the default `crowdsec_traefik_networks` holds the IPv4 subnet only. To keep the IPv6 gateway from being banned, set the list to both subnets, the IPv4 one included: a set list replaces the default.

## Bot protection with Anubis

The [anubis](/infra-collection/guide/anubis/) role writes the middleware `anubis@file` to `anubis.yml` in Traefik's dynamic directory (the name is reserved, so `traefik_dynamic_files` cannot contain it). Give it to a whole entrypoint through `middlewares`, and every router on that entrypoint is protected by a proof-of-work challenge. Every 401 from behind it is replaced by Anubis's answer, such as the challenge page (`WWW-Authenticate` and body included), so keep registries, Basic auth and token APIs off such an entrypoint, see [Apps that answer 401](/infra-collection/guide/anubis/#apps-that-answer-401):

```yaml
- hosts: edge
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_entrypoints:
          - { name: web, port: 80, redirect_to: websecure }
          - name: websecure
            port: 443
            tls: true
            as_default: true
            middlewares: [anubis@file]
    - role: noixdev.infra.anubis
      vars:
        anubis_traefik_entrypoints: [websecure]
        anubis_redirect_domains: ["*.example.test"]
```

Or leave `middlewares` out and add `anubis@file` to single routers (a label such as `traefik.http.routers.shop.middlewares=anubis@file`). Apply `traefik` first: `anubis` needs Traefik's network and its dynamic directory (it follows `traefik_network` and `traefik_dir`), and TLS set on the entrypoint (`tls: true`), since its `/.within.website/` routers have no `tls` section of their own. On an entrypoint it works behind the error pages middlewares, and while Anubis is down the protected routers answer a bare 500, which the default error pages (`502-504`) do not replace. See the [anubis guide](/infra-collection/guide/anubis/).

## Gotchas

- **Traefik needs Docker on the host.** Apply `docker` first.
- **`traefik_acme_email` is required with TLS.** The role stops with a message when an entrypoint has `tls: true` and the e-mail is empty.
- **Pick the DNS provider and its variables together** (DNS-01 only). `traefik_dns_provider` is a lego provider code, and `traefik_dns_env` holds that provider's variable names. See the lego documentation for them. Keep the values in a vault.
- **Test with the ACME staging directory first.** Let's Encrypt rate-limits failed validations on the production directory.
- **`traefik_network_range` must not contain `traefik_address`.** The fixed address is deliberately outside the pool Docker assigns from.
- **Access logs go to stdout.** CrowdSec reads them from there with `crowdsec_traefik`; see [crowdsec](/infra-collection/guide/crowdsec/#reading-traefiks-access-log).
- **IPv6 clients show up as the gateway** unless the network has an IPv6 subnet; see [IPv6 clients](#ipv6-clients).
- **The MTU of the compose networks is `traefik_mtu`.** Match it to `docker_mtu` on networks that need less than 1500.
- **`anubis.yml` is reserved** for the [anubis](/infra-collection/guide/anubis/) role: `traefik_dynamic_files` cannot contain a file of that name when you use it.
- **`error-pages.yml` is reserved.** `traefik_dynamic_files` cannot contain a file of that name while error pages are enabled.
- **`redirects.yml` and `custom-*` are reserved.** The first is the role's file for `traefik_redirects`, the second for your hand-written files; see [Redirects](#redirects).
