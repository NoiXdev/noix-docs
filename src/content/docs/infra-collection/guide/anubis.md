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

- **`traefik`** (the default): the container joins Traefik's network and the role writes a middleware, `anubis@file`, that you add to single routers or to a whole entrypoint. One Anubis serves any number of hosts on any number of domains. By default the challenge is shown on the protected host itself; with [redirect mode](#redirect-mode) the visitor is sent to a separate Anubis host instead, which lets apps that answer 401 sit behind Anubis.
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
| `anubis_traefik_entrypoints` | `[]` | Traefik mode, required: every entrypoint with a router that uses `anubis@file`. In redirect mode: the entrypoints that serve the Anubis host. |
| `anubis_public_url` | `""` | Traefik mode: switches on [redirect mode](#redirect-mode). The Anubis host's URL, `https://host[:port]` without a path. Empty: the challenge is shown on the protected host. |
| `anubis_cookie_domain` | `""` | Redirect mode, required: the domain the pass cookie is valid for, such as `example.test`. Refused without `anubis_public_url`. |
| `anubis_traefik_network` | `traefik_network`, else `proxy` | Traefik mode: Traefik's Docker network; it must exist. |
| `anubis_traefik_dynamic_dir` | `traefik_dir` + `/dynamic`, else `/opt/traefik/dynamic` | Traefik mode: Traefik's file provider directory; it must exist. |
| `anubis_nginx_network` | `noixdev-anubis` | nginx mode: Anubis's own network, created by the role. |
| `anubis_networks` | `[]` | nginx mode: further existing networks to join. |
| `anubis_host_port` | `8923` | Host mode: the port on `127.0.0.1` Anubis is published on. |
| `anubis_policy_allow` | `[]` | Bot rules (usually `ALLOW`) placed before Anubis's default bot list. See [The policy](#the-policy). |
| `anubis_difficulty` | `4` | Leading zeros of the proof of work. |
| `anubis_impressum` | `{}` | Anubis's imprint block (`footer`, `page.title`, `page.body`). |
| `anubis_private_key` | `""` | Signing key, 64 hex digits. Empty: generated once on the host. Required in redirect mode. |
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
  vars:
    traefik_entrypoints:
      - { name: web, port: 80, redirect_to: websecure }
      - { name: websecure, port: 443, tls: true, as_default: true }
  roles:
    - noixdev.infra.docker
    - noixdev.infra.traefik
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

- **In the default same-host mode, routers whose legitimate clients get a 401 must not use `anubis@file`**: container registries (`docker login` and pulls need the registry's `WWW-Authenticate`), Basic auth (the browser never shows its login prompt), token APIs and single-page apps that answer 401 to a missing or expired session. An `ALLOW` rule does not help, because the 401 comes after Anubis.
- **In the default same-host mode, entrypoint mode only suits entrypoints that carry no such router.** An entrypoint middleware cannot be left out per router; put such apps on another entrypoint, or use per-router mode and leave them out.
- **nginx mode is not affected**: nginx passes upstream 401s through (see [mailcow](/infra-collection/guide/mailcow/#anubis)).

[Redirect mode](#redirect-mode) avoids all of this: the visitor is sent to a separate Anubis host instead of getting a 401, so `anubis-challenge` is not used and a 401 from behind `anubis@file` reaches the client unchanged, with its `WWW-Authenticate` header and body. Apps that answer 401 to their clients can sit behind `anubis@file` there.

## Redirect mode

Redirect mode is for apps that answer 401 to legitimate clients: container registries, Basic auth, token APIs and single-page apps. In the default mode `anubis@file` replaces such a 401 with the challenge page, see [Apps that answer 401](#apps-that-answer-401). In redirect mode a visitor without a cookie is sent (a 307) to a separate **Anubis host**, such as `https://anubis-a.example.test`, solves the challenge there and is sent back. The cookie is valid for a whole cookie domain, so the protected apps recognise it. Because the check no longer answers with a 401, the backend's 401 and its `WWW-Authenticate` header reach the client untouched, and these apps can use `anubis@file`.

What a visitor sees: a browser without a cookie lands on the Anubis host's challenge page, solves it, and returns to the page it asked for. With the cookie nothing is shown. Clients that do not look like browsers, such as `curl` or `docker`, pass without a challenge, as before.

It is off by default. **Without `anubis_public_url` nothing changes**: the same-host mode described above stays the default, and its files and container are the same as before.

### Example for two servers

Each server serves its own Anubis host. Servers stay independent: one that is down does not stop visitors of the other from solving. Both share one signing key and one cookie domain, so a cookie earned on one server is accepted on the other, provided both use the same `anubis_difficulty`: the pass cookie names the rule it was issued for, so with different difficulties visitors solve the challenge again on every change of server (Anubis v1.28.2 behaviour).

Server A:

```yaml
- hosts: server_a
  become: true
  vars:
    traefik_entrypoints:
      - { name: web, port: 80, redirect_to: websecure }
      - { name: websecure, port: 443, tls: true, as_default: true }
  roles:
    - noixdev.infra.docker
    - noixdev.infra.traefik
    - role: noixdev.infra.anubis
      vars:
        anubis_public_url: https://anubis-a.example.test
        anubis_cookie_domain: example.test
        anubis_private_key: "{{ vault_anubis_private_key }}"
        anubis_traefik_entrypoints: [websecure]
        anubis_redirect_domains:
          - registry.example.test
          - "*.apps.example.test"
```

`traefik_entrypoints` is a play variable (or a group variable) here, not set in the `traefik` role's `vars:`: the `anubis` role cannot see variables that are set for another role only, and its checks of the entrypoints would then run against that role's defaults instead of your entrypoints.

Server B is the same with `anubis_public_url: https://anubis-b.example.test` and its own `anubis_redirect_domains`. The `anubis_private_key` is the same vault variable on both. A router uses the middleware as before:

```yaml
# a container's labels
labels:
  - traefik.enable=true
  - traefik.http.routers.registry.rule=Host(`registry.example.test`)
  - traefik.http.routers.registry.middlewares=anubis@file
```

What the variables do here:

- `anubis_public_url` is `https://host[:port]` without a path or trailing slash. `http://` is refused: a browser drops Anubis's `Secure` cookie there and would loop.
- `anubis_cookie_domain` is the domain the pass cookie is valid for: no port, at least one dot. Use the narrowest domain that covers your protected apps.
- `anubis_redirect_domains` lists the protected hosts, as in [Redirect domains](#redirect-domains).
- `anubis_traefik_entrypoints` names the entrypoints that **serve the Anubis host**. The role adds a router there for the Anubis host and `/.within.website/`. Routers on other entrypoints can use `anubis@file` without being listed. On the Anubis host only `/.within.website/` is routed, so other paths there answer 404.

### Before you switch it on

The role creates neither DNS records nor certificates. Before the first run:

1. Point the Anubis host's DNS name at the server.
2. Make sure Traefik has a valid certificate for it.
3. Give the Anubis host the same address families as every protected host: if a protected host has an AAAA record, the Anubis host needs one too (and an A record if the protected host has one). Anubis ties the pass cookie to the visitor's address (Anubis v1.28.2 behaviour), so a dual-stack browser that solves over IPv4 and returns over IPv6 is challenged again and loops.

Protected apps must be served over HTTPS as well: on a plain-HTTP entrypoint the browser never sends the `Secure` cookie and is sent to the Anubis host again and again. The role cannot see an app's scheme.

### What the role refuses

Each refusal stops the run before anything changes, with a message that names the variable:

- `anubis_public_url` with `anubis_mode` other than `traefik`.
- An `anubis_public_url` that is malformed or does not use `https`.
- A missing `anubis_cookie_domain`, a malformed one, or one set while `anubis_public_url` is empty.
- A missing `anubis_private_key`. Servers that share a cookie domain must share the key; a key generated per host would make them delete each other's cookies.
- An Anubis host outside the cookie domain: its name must equal `anubis_cookie_domain` or end in `.` and the cookie domain.
- An `anubis_redirect_domains` entry outside the cookie domain, compared the same way after dropping a leading `*.` and a `:port`. The browser never sends the cookie to such a host and would be sent to the Anubis host after every solve.
- `COOKIE_DOMAIN` or `COOKIE_DYNAMIC_DOMAIN` in `anubis_env`.
- An `anubis_public_url` or `anubis_cookie_domain` with a line break, and a port in `anubis_public_url` outside 1 to 65535.
- An entry of `anubis_traefik_entrypoints` that lists `anubis@file` among its `middlewares` in `traefik_entrypoints`: the Anubis host would check itself and redirect to itself forever.
- A TCP entrypoint that publishes the port of `anubis_public_url` (`host_port`, else `port`; 443 when the URL has no port) and lists `anubis@file`, whether `anubis_traefik_entrypoints` names it or not. The Anubis host arrives on that port, so it would redirect to itself. This catches an entrypoint on a container port such as 8443 that is published as 443.
- An `anubis_traefik_entrypoints` that names none of the entrypoints publishing that port: the Anubis host would have no router where its requests arrive. If no entrypoint publishes the port (a load balancer maps it), this check passes.

The entrypoint checks need `traefik_entrypoints` as a **play or group variable**. Set in the `traefik` role's `vars:` it is invisible to the `anubis` role, and without it the role cannot see the entrypoints: then keep `anubis@file` off any entrypoint that serves the Anubis host yourself.

Host names are compared in lower case.

### Limits and security

- **One cookie domain per server.** Several servers can share one domain, but one server has one.
- **The pass cookie reaches every host under the cookie domain**, also hosts without Anubis, and scripts on those hosts can read it. Pick the narrowest domain that covers the protected apps. A public suffix such as `co.uk` is rejected by browsers; the role does not check for it.
- **The signing key is shared.** Every server with the same cookie domain holds the same `anubis_private_key`, and anyone with it can forge passes for all of them. Keep it in a vault. Two servers with one cookie domain and different keys would delete each other's cookies: an Anubis that cannot verify a cookie clears it (Anubis v1.28.2 behaviour).
- **HTTPS only.** The Anubis host and the protected apps must use HTTPS.
- **Do not put `anubis@file` on an entrypoint that serves the Anubis host.** The Anubis host would check itself and redirect to itself forever.
- **A `POST` without a cookie loses its body.** The visitor is redirected to the challenge and ends on a `GET` of the original URL. Give API and webhook paths an `ALLOW` rule, as in [Allow rules](#allow-rules).
- **A CDN or proxy in front of Traefik is not tested with redirect mode.** Do not rely on it. See also [The client address](#the-client-address).

The role's policy leaves out the rule that lets Anubis's own paths pass in redirect mode, because on a protected host those paths go to the app and the rule would let visitors reach it without solving. The Anubis host answers its own paths itself.

### Switching

**From same-host to redirect mode:** set the three variables above after DNS and the certificate of the Anubis host are in place. Old and new parts work together while the run is in progress. **Every visitor solves the challenge once more**, because the cookie name changes with the cookie domain (Anubis v1.28.2 behaviour).

**Back to same-host mode:** remove `anubis_public_url` and `anubis_cookie_domain` (the key may stay). The files and the container are the ones of same-host mode again. Between the restart of the container and the update of Traefik's file, a browser without a cookie can see Anubis's plain 401 for a moment. In the same seconds, requests for Anubis's own paths on an app host can reach the backend: the restored policy rule lets them pass, and the old routers do not catch them yet. Routers of apps that answer 401 must leave `anubis@file` first, see [Apps that answer 401](#apps-that-answer-401).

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

Rules are Anubis bot rules. Give every client that cannot solve a challenge an `ALLOW` rule by path: webhooks, APIs, and in nginx mode mail and calendar clients. In same-host Traefik mode that only works for paths that never answer 401 to those clients; registries and other apps that do stay out of `anubis@file` there, see [Apps that answer 401](#apps-that-answer-401). In [redirect mode](#redirect-mode) they can use it.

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

Each entry has at least one dot. `*.example.test` covers the subdomains; a bare `*` or `*.*` is refused. A host that is missing shows the challenge, but `pass-challenge` then answers 400. In [redirect mode](#redirect-mode) every entry must also lie within `anubis_cookie_domain`.

## TLS and cookies

Anubis's cookies are `Secure`, and the role leaves `COOKIE_SECURE` at Anubis's default. Protect TLS entrypoints. A browser on plain HTTP drops the cookie and is challenged again on every visit. To allow plain HTTP anyway, set `anubis_env: { COOKIE_SECURE: "false" }`.

## The signing key

Anubis signs its cookies with an ed25519 key.

- With `anubis_private_key` empty (the default, not allowed in [redirect mode](#redirect-mode)) the role generates the key **once** on the host, in `anubis_dir/ed25519.key` (mode `0600`, owned by the container's user). The key is written by the host's Python, so it never passes through Ansible, and it is never logged. A later run keeps it, also when it was written from `anubis_private_key` earlier.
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

- **Cookies are per host and bound to the client address.** The cookie is set for the host name only (no `Domain`, checked by the role's tests), so `www.example.test` and `example.test` are solved separately, and one solve does not carry over to another host. A cookie copied to another client address is challenged again (tested in nginx mode; behind Traefik, Anubis v1.28.2 behaviour). The signing key is the same for every host. In [redirect mode](#redirect-mode) the cookie is valid for the whole cookie domain instead.
- **An empty User-Agent gets 403.** That is Anubis's default policy. A default `curl` User-Agent passes without a challenge, so `curl` is not a test of a rule: send a browser User-Agent.
- **One or two Anubis calls per request.** Every request costs a local call to Anubis; in nginx mode an internal redirect (and SOGo's auth check) runs the check again.
- **WebSockets** are ordinary requests when they start: the handshake is checked like any other request, so a browser that has passed the challenge connects. A WebSocket client that is not a browser cannot solve a challenge and needs an `ALLOW` rule for its path. WebSockets are not covered by the role's tests.
- **Webhooks and API clients need `ALLOW` rules.** They are not browsers and, with a browser-like User-Agent, would be challenged. In same-host Traefik mode, registries and anything else that answers 401 to its clients do not belong behind `anubis@file`; in [redirect mode](#redirect-mode) they can, see [Apps that answer 401](#apps-that-answer-401).
- **Changing cookie settings logs everyone out once.** The cookie name has a suffix derived from Anubis's settings (Anubis v1.28.2 behaviour).
- **A broken policy cannot take Anubis down.** The new settings are tried in the throwaway container first, so a bad policy or `anubis_env` fails the run and leaves the running Anubis serving.
- **Switching between modes.** Moving a host from `traefik` to `nginx` removes the role's `anubis.yml`; the Traefik routers that still name `anubis@file` then find no middleware (404, Traefik behaviour), so remove them first.
- **Everything is in `anubis_dir`**: `compose.yaml` (mode `0600`), `policy.yaml`, `ed25519.key` and `staged/`. Back up `ed25519.key` if a changed key would cost you a mass re-challenge.
