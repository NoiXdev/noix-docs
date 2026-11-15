---
title: anubis
description: The anubis role runs Anubis, a proof-of-work bot filter, in front of single Traefik routers, a whole Traefik entrypoint or mailcow's nginx, with its own policy, a persistent signing key and new settings tried in a throwaway container first.
sidebar:
  order: 18
---

The `anubis` role runs one [Anubis](https://anubis.techaro.lol/) container and wires it in front of web applications. A browser that reaches a protected host without Anubis's cookie gets a page that solves a small proof of work and then goes on to the page it asked for. Clients that do not look like browsers (such as `curl`) pass without a challenge. Anubis only answers checks and proxies nothing (`TARGET` is a blank), so your applications stay where they are.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

The container is the compose project `anubis` in `anubis_dir` (`/opt/anubis`), with the service and container name `noixdev-anubis`. That is its only DNS name on its networks, `http://noixdev-anubis:8923`. It runs read-only, without capabilities and with no published port. The role renders its policy and signing key and health-checks it on every run.

There are two modes:

- **`traefik`** (the default): the container joins Traefik's network and the role writes a middleware, `anubis@file`, that you add to single routers or to a whole entrypoint. One Anubis serves any number of hosts on any number of domains.
- **`nginx`**: for nginx's `auth_request`. The container joins its own internal network, which the nginx container joins too. The [mailcow](/infra-collection/guide/mailcow/#anubis) role uses it for mailcow's web UI.

A host runs **one mode**. The container is `noixdev-anubis` in both, and `anubis_networks` applies to nginx mode only, so Traefik routers and mailcow's nginx cannot share one host's Anubis. Put them on separate hosts.

Statements on this page marked "Anubis v1.28.2 behaviour" or "Traefik behaviour" describe that software as observed; the role's tests do not check them, and a new release may change them.

## What a run does

1. Checks the settings, the networks and `anubis_redirect_domains` before it changes anything.
2. Creates `anubis_dir` and generates the signing key once (see [The signing key](#the-signing-key)).
3. Renders the new policy and compose file to `anubis_dir/staged/`. If they differ from the running ones, it first tries them in a throwaway container without a network (`noixdev-anubis-check`). Only when that gets healthy do the new files replace the running ones and the container is recreated. Otherwise the run fails with "Anubis is not healthy with the new settings" and Anubis's log, and the running Anubis, its files and the Traefik file stay as they were. The container carries the SHA-256 of `policy.yaml` and of the key file as labels (`noixdev.infra.anubis.policy-sha256`, `noixdev.infra.anubis.key-sha256`, never the key itself), so a run that stopped after putting new files in place is finished by the next run: it recreates the container.
4. Starts Anubis and waits up to `anubis_health_timeout` seconds for its health check. A stopped container is started again; one that does not get healthy fails the run.
5. Traefik mode: writes `anubis.yml` to `anubis_traefik_dynamic_dir`. This happens only once Anubis is healthy, so after a failed first install the routers that name `anubis@file` find no middleware (404, Traefik behaviour) instead of a dead one (500). nginx mode: creates the network `anubis_nginx_network` (internal) when it is missing and removes `anubis.yml` only if it carries the role's marker line (a file of that name from elsewhere stays).

A run with nothing to do changes nothing.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `anubis_mode` | `traefik` | `traefik`, `nginx` or `host`. |
| `anubis_redirect_domains` | `[]` | **Required.** Hosts a solved challenge may redirect to. See [Redirect domains](#redirect-domains). |
| `anubis_traefik_entrypoints` | `[]` | Traefik mode, required: every entrypoint with a router that uses `anubis@file`. |
| `anubis_traefik_network` | `traefik_network`, else `proxy` | Traefik mode: Traefik's Docker network; it must exist. |
| `anubis_traefik_dynamic_dir` | `traefik_dir` + `/dynamic`, else `/opt/traefik/dynamic` | Traefik mode: Traefik's file provider directory; it must exist. |
| `anubis_nginx_network` | `noixdev-anubis` | nginx mode: Anubis's own network, created by the role. |
| `anubis_networks` | `[]` | nginx mode: further existing networks to join. |
| `anubis_host_port` | `8923` | Host mode: the port on `127.0.0.1` Anubis is published on. |
| `anubis_policy_allow` | `[]` | Bot rules (usually `ALLOW`) placed before Anubis's default bot list. See [The policy](#the-policy). |
| `anubis_difficulty` | `4` | Leading zeros of the proof of work. |
| `anubis_impressum` | `{}` | Anubis's imprint block (`footer`, `page.title`, `page.body`). |
| `anubis_private_key` | `""` | Signing key, 64 hex digits. Empty: generated once on the host. |
| `anubis_env` | `{}` | Extra container environment, such as `COOKIE_SECURE` or `SLOG_LEVEL`. |
| `anubis_image` | `ghcr.io/techarohq/anubis:v1.28.2` | Anubis image. |
| `anubis_cpus`, `anubis_memory` | `0.5`, `256M` | Container limits. |
| `anubis_health_timeout` | `60` | Seconds to wait for the health check. |

See the [variable reference](/infra-collection/reference/variables/#anubis) for the full list. `anubis_env` cannot set `BIND`, `METRICS_BIND`, `TARGET`, `PUBLIC_URL`, `REDIRECT_DOMAINS`, `DIFFICULTY`, `ED25519_PRIVATE_KEY_HEX`, `ED25519_PRIVATE_KEY_HEX_FILE` or `HS512_SECRET`; the role refuses them, and names with `=` or whitespace or values with line breaks.

`anubis_env` values end up in `compose.yaml` (mode `0600`) and reach the throwaway check container through a `0600` env file that is removed afterwards. They are never on a command line or in the run's log, also not with `-v`. A secret among them belongs in a vault (Ansible Vault or your secret store), not in plain group variables.

## Traefik mode

Run the [traefik](/infra-collection/guide/traefik/) role first. The role writes these objects to `anubis.yml` in Traefik's file provider directory (so `traefik_dynamic_files` cannot contain a file of that name):

| Object | What it does |
|---|---|
| middleware `anubis@file` | The one name to use. A chain of the three below, in this order. |
| `anubis-strip` | Deletes a client-sent `X-Original-Uri` and `X-Forwarded-Uri`, the paths Anubis checks, so a client cannot pick which path is judged. |
| `anubis-challenge` | An `errors` middleware that turns Anubis's 401 into the challenge page, shown at the URL that was requested. |
| `anubis-check` | A `forwardAuth` to Anubis's check, with `trustForwardHeader` so the client address set by the entrypoint reaches it. |
| router `anubis-<entrypoint>` | One per entry of `anubis_traefik_entrypoints`: `PathPrefix(`/.within.website/`)` at priority `100000`, to Anubis. These are Anubis's own paths (page, assets, `pass-challenge`), served on every host of that entrypoint and never checked against themselves. |

### Per router or per entrypoint

Add `anubis@file` to a single router, so only that router is protected:

```yaml
- hosts: edge
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_entrypoints:
          - { name: web, port: 80, redirect_to: websecure }
          - { name: websecure, port: 443, tls: true, as_default: true }
    - role: noixdev.infra.anubis
      vars:
        anubis_traefik_entrypoints: [websecure]
        anubis_redirect_domains: [www.example.test, shop.example.test]
```

```yaml
# a container's labels
labels:
  - traefik.enable=true
  - traefik.http.routers.shop.rule=Host(`shop.example.test`)
  - traefik.http.routers.shop.middlewares=anubis@file
```

Or give the middleware to an entrypoint, so every router on it is protected, including routers of containers you add later. Only do that on an entrypoint without routers whose clients get a 401, see [Apps that answer 401](#apps-that-answer-401):

```yaml
traefik_entrypoints:
  - name: websecure
    port: 443
    tls: true
    as_default: true
    middlewares: [anubis@file]
```

On an entrypoint it works behind the error pages middlewares of the traefik role. Every entrypoint that has a router using `anubis@file` must be in `anubis_traefik_entrypoints` (each one of `traefik_entrypoints` when that is set), because it needs the `/.within.website/` router. Entrypoints are TLS entrypoints in practice, see [TLS and cookies](#tls-and-cookies).

The `anubis-<entrypoint>` routers have no `tls` section of their own: **the entrypoint must set TLS at entrypoint level**, as the traefik role does for `tls: true`. On a Traefik that enables TLS per router only, HTTPS requests for `/.within.website/` miss these routers and the challenge can never be solved.

The challenge is a **401** page at the requested URL (the address in the browser does not change); once solved, the browser goes back there. A request with a body (a `POST` without a cookie) gets the challenge too and ends on a `GET` of the URL, so the body is lost (Traefik and Anubis v1.28.2 behaviour): give API and webhook paths an `ALLOW` rule.

### Apps that answer 401

`anubis-challenge` turns **every 401 from behind `anubis@file`** into the challenge page: the 401s of the backend and of the router's own middlewares (such as Traefik's `basicAuth`), also on paths your `ALLOW` rules let through and for clients Anubis lets pass (such as `curl`). The client gets Anubis's answer with status 401: a browser the challenge page (solving it does not help, the next 401 is replaced again), a client Anubis lets pass a short page that points back at the same URL. The backend's `WWW-Authenticate` header and body are gone. The role's tests pin this with a `basicAuth` router.

So:

- **Routers whose legitimate clients get a 401 must not use `anubis@file`**: container registries (`docker login` and pulls need the registry's `WWW-Authenticate`), Basic auth (the browser never shows its login prompt), token APIs and single-page apps that answer 401 to a missing or expired session. An `ALLOW` rule does not help, because the 401 comes after Anubis.
- **Entrypoint mode only suits entrypoints that carry no such router.** An entrypoint middleware cannot be left out per router; put such apps on another entrypoint, or use per-router mode and leave them out.
- **nginx mode is not affected**: nginx passes upstream 401s through (see [mailcow](/infra-collection/guide/mailcow/#anubis)).

A redirect mode with its own Anubis host (Anubis's `PUBLIC_URL` setup, where the check answers a redirect instead of a 401) would avoid this. It is **not part of the role yet**.

## The policy

The role renders `policy.yaml` from, in this order:

1. A rule that lets Anubis's own assets, `pass-challenge` and imprint paths through. It deliberately does not match `/.within.website/` itself or Anubis's check path.
2. Your `anubis_policy_allow` rules.
3. Anubis's default bot list (`import: (data)/meta/default-config.yaml`). It weighs browsers high, `curl` and similar clients at 0 and denies an empty User-Agent.

`status_codes` are `CHALLENGE: 200` and `DENY: 403`: proxies read a 200 from the check as "pass", so `DENY` must not be 200.

### Thresholds and difficulty

The role has one tier, unlike Anubis's graded defaults (a meta refresh for weight 1 to 9, difficulty 2 for browsers, more above that):

| Client weight | Action |
|---|---|
| 0 or less (`curl`, most HTTP libraries) | allowed, no challenge |
| above 0 (browsers) | challenge with the `fast` algorithm at difficulty `anubis_difficulty` (default `4`) |

### Allow rules

Rules are Anubis bot rules. Give every client that cannot solve a challenge an `ALLOW` rule by path: webhooks, APIs, and in nginx mode mail and calendar clients. In Traefik mode that only works for paths that never answer 401 to those clients; registries and other apps that do stay out of `anubis@file`, see [Apps that answer 401](#apps-that-answer-401).

```yaml
anubis_policy_allow:
  - name: webhooks
    action: ALLOW
    path_regex: ^/hooks/
  - name: status-api
    action: ALLOW
    path_regex: ^/api/status$
```

A rule that names a path is matched against **both** the request path and Anubis's own check path, `/.within.website/x/cmd/anubis/api/check`. A pattern that also matches that path, such as `.*` or `^/\.within`, lets every request through. The role does not look inside your regular expressions, so test a new rule (with a browser User-Agent and no cookie) before you rely on it.

`curl` passes by the default policy, so a quick test with `curl` shows nothing; use `curl -A 'Mozilla/5.0 ...'` to see a rule work.

Rules for mailcow's mail clients are in [the mailcow guide](/infra-collection/guide/mailcow/#anubis).

## Redirect domains

`anubis_redirect_domains` is **required** in both modes and the role stops without it. After a solved challenge Anubis's `pass-challenge` sends the browser to the address in the request. Without a list of allowed hosts that is an open redirect: anyone could build a link that solves a challenge on your host and then lands on a site of their choice.

List every host name Anubis protects:

```yaml
anubis_redirect_domains:
  - www.example.test
  - "*.apps.example.test"      # every subdomain
  - admin.example.test:8443    # a host on another port than 80 or 443 with its port
```

Each entry has at least one dot. `*.example.test` covers the subdomains; a bare `*` or `*.*` is refused. A host that is missing shows the challenge, but `pass-challenge` then answers 400.

## TLS and cookies

Anubis's cookies are `Secure`, and the role leaves `COOKIE_SECURE` at Anubis's default. Protect TLS entrypoints. A browser on plain HTTP drops the cookie and is challenged again on every visit. To allow plain HTTP anyway, set `anubis_env: { COOKIE_SECURE: "false" }`.

## The signing key

Anubis signs its cookies with an ed25519 key.

- With `anubis_private_key` empty (the default) the role generates the key **once** on the host, in `anubis_dir/ed25519.key` (mode `0600`, owned by the container's user). The key is written by the host's Python, so it never passes through Ansible, and it is never logged. A later run keeps it, also when it was written from `anubis_private_key` earlier.
- With `anubis_private_key` set (64 hex digits, keep it in a vault) the role writes that key. A different value replaces the running key, after the new settings have passed the throwaway check.
- A restart or a recreate of the container keeps the key, so cookies stay valid. **A new key ends every cookie that was issued**: every client solves the challenge again.

Anubis keeps open challenges in memory, so a restart interrupts a challenge that is being solved at that moment; the page just asks again (Anubis v1.28.2 behaviour).

## Fail closed

Anubis decides every request that is routed through it, the paths your `ALLOW` rules let pass too. While it is down:

- every router that uses `anubis@file` answers a bare **500**, also behind error pages that replace only 502 to 504, and also for `curl` and for clients with a valid cookie;
- Anubis's own paths under `/.within.website/` answer **500** on an entrypoint with `anubis@file` (the entrypoint's chain runs on the `anubis-<entrypoint>` router too, and its check fails first) and **502** (or the error page for 502) on an entrypoint where only single routers use it;
- in nginx mode every checked request answers 500 and `/.within.website/` answers 502 (see [mailcow](/infra-collection/guide/mailcow/#anubis)).

This is on purpose: a filter that lets everything through when it fails is no filter. The cost is that a stopped Anubis takes every protected site down, so **monitor it**: the container's health check (`docker inspect noixdev-anubis`), or an HTTP check that expects a 200 or a challenge instead of a 500 on a protected host. The role's own next run fails with "Anubis is not healthy" and starts a stopped container. The container restarts itself (`restart: unless-stopped`).

## nginx mode

```yaml
- role: noixdev.infra.anubis
  vars:
    anubis_mode: nginx
    anubis_redirect_domains: [mail.example.test]
```

The role creates the Docker network `anubis_nginx_network` (default `noixdev-anubis`) as an **internal** bridge network and joins Anubis to it, plus the networks in `anubis_networks`. An existing network of that name that is not internal is refused, so remove it or name another one. Internal means that Anubis has no internet access there and that the network never becomes the gateway of the nginx container that joins it, which would change the address Docker gives its published ports.

The nginx container joins the network and asks `http://noixdev-anubis:8923` through `auth_request`; the mailcow role does that for you. Nothing else connects Anubis to nginx.

**Only containers that you trust like the nginx container itself may join this network.** Every member reaches nginx's listeners on it, including internal ones (such as mailcow's rspamd and auth listeners), and 80 and 443 from a private address whose `X-Forwarded-For` mailcow's nginx believes.

## Host mode

```yaml
- role: noixdev.infra.anubis
  vars:
    anubis_mode: host
    anubis_host_port: 8923
    anubis_redirect_domains: [shop.example.test]
```

Host mode is for the [`nginx`](/infra-collection/guide/nginx/#anubis) role's sites with `anubis: true`, where nginx runs on the host itself. The container publishes `127.0.0.1:anubis_host_port` and nothing else, joins none of the other modes' networks (only Compose's own project network, which the published port needs) and writes no Traefik objects; the role's own `anubis.yml` of Traefik mode is removed. nginx asks `http://127.0.0.1:<anubis_host_port>` through `auth_request`. The `nginx` role's `nginx_anubis_port` must be the same number; the two are kept in sync by hand. While Anubis is down every checked request fails closed. The challenge is a 401, so a site cannot also use Basic auth, and the `nginx` role refuses 401 among its error page codes while a site uses Anubis.

## The client address

Anubis binds its cookie to the client address and matches IP rules against it. It reads `X-Real-IP` first.

- **Traefik** sets `X-Real-Ip` itself from the connection, dropping a value the client sent, and `anubis-check` passes it on. A client's own `X-Forwarded-For`, `X-Real-Ip`, `X-Forwarded-Host` or `X-Forwarded-Proto` therefore changes nothing.
- **A CDN or proxy in front of Traefik changes the client address.** Traefik then sees the proxy's address, so all users share one cookie binding and IP rules match the proxy. Traefik must trust the proxy's `X-Forwarded-For` through `forwardedHeaders.trustedIPs` on the entrypoint; the traefik role does not set that option. A proxy that Traefik trusts does pass a client's `X-Forwarded-Uri` through, which is why `anubis-strip` deletes it.
- **nginx / mailcow** uses the address that connected to nginx, never `X-Forwarded-For`. A mailcow behind a reverse proxy is refused, see [mailcow](/infra-collection/guide/mailcow/#anubis).

A client whose address changes (mobile networks, a dual-stack client that flips between IPv4 and IPv6) is challenged again. The role's tests show that for nginx mode; behind Traefik it is Anubis v1.28.2 behaviour.

## Gotchas

- **Cookies are per host and bound to the client address.** The cookie is set for the host name only (no `Domain`, checked by the role's tests), so `www.example.test` and `example.test` are solved separately, and one solve does not carry over to another host. A cookie copied to another client address is challenged again (tested in nginx mode; behind Traefik, Anubis v1.28.2 behaviour). The signing key is the same for every host.
- **An empty User-Agent gets 403.** That is Anubis's default policy. A default `curl` User-Agent passes without a challenge, so `curl` is not a test of a rule: send a browser User-Agent.
- **One or two Anubis calls per request.** Every request costs a local call to Anubis; in nginx mode an internal redirect (and SOGo's auth check) runs the check again.
- **WebSockets** are ordinary requests when they start: the handshake is checked like any other request, so a browser that has passed the challenge connects. A WebSocket client that is not a browser cannot solve a challenge and needs an `ALLOW` rule for its path. WebSockets are not covered by the role's tests.
- **Webhooks and API clients need `ALLOW` rules.** They are not browsers and, with a browser-like User-Agent, would be challenged. Registries and anything else that answers 401 to its clients do not belong behind `anubis@file` at all, see [Apps that answer 401](#apps-that-answer-401).
- **Changing cookie settings logs everyone out once.** The cookie name has a suffix derived from Anubis's settings (Anubis v1.28.2 behaviour).
- **A broken policy cannot take Anubis down.** The new settings are tried in the throwaway container first, so a bad policy or `anubis_env` fails the run and leaves the running Anubis serving.
- **Switching between modes.** Moving a host from `traefik` to `nginx` removes the role's `anubis.yml`; the Traefik routers that still name `anubis@file` then find no middleware (404, Traefik behaviour), so remove them first.
- **Everything is in `anubis_dir`**: `compose.yaml` (mode `0600`), `policy.yaml`, `ed25519.key` and `staged/`. Back up `ed25519.key` if a changed key would cost you a mass re-challenge.
