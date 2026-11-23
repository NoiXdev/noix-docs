---
title: waf
description: The waf role runs a web application firewall in front of web apps behind Traefik or the host's nginx, per site, logging first and blocking once the log is clean, with path-scoped exclusions and a report of what it matched.
sidebar:
  order: 33
---

The `waf` role runs a web application firewall in front of your web apps. It knows each protected site by its domains, checks every request of that site against a rule set of known attacks (SQL injection, cross-site scripting, shell commands, protocol abuse and more) and passes what it lets through to the site's backend. You protect site by site, and every new site starts by **logging only**: you read what it would have blocked, add exclusions where your app's normal traffic looks like an attack, and then switch the site to blocking.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

The WAF is one container per host, `noixdev-waf`, in the compose project `waf` in `waf_dir` (`/opt/waf`). It runs read-only, without capabilities, and is health-checked on every run.

There are two modes, one per host:

- **`traefik`** (the default): the WAF sits between [Traefik](/infra-collection/guide/traefik/) and your containers. It joins Traefik's network at a fixed address, publishes no port, and the role writes Traefik routers (per entry of a site's `routers`) that send the site's hosts to the WAF. See [Traefik mode](#traefik-mode).
- **`host`**: the WAF sits between the host's own [nginx](/infra-collection/guide/nginx/) and the sites' content. It listens on `127.0.0.1` only, for the `nginx` role's sites with `waf: true`. See [Host mode](#host-mode).

## What a run does

1. Checks every setting before it changes anything. Each refusal names the variable and the site.
2. Traefik mode: checks that Traefik's file provider directory and network exist (run the `traefik` role first).
3. Renders the new settings to `waf_dir/staged/`. If they differ from the running ones, it first tests them in a throwaway container without a network (`noixdev-waf-check`). Only when that test passes do they replace the running files and the WAF reloads (or is recreated, when the image or the container limits changed). A failed test leaves the running WAF and its files as they were and fails the run with the error.
4. Starts the WAF, waits up to `waf_health_timeout` seconds for its health check, and then until it serves the new settings.
5. Reports the versions of the rule set and the engine it found in `waf_image`, such as `has the Core Rule Set 4.25.2 and ModSecurity 3.0.17`, so you see what an image update changed.
6. Traefik mode: writes `waf.yml` to Traefik's file provider directory, only once the WAF serves the sites, so a new router never points at a WAF that does not know its site yet. Host mode: removes a `waf.yml` the role wrote in Traefik mode (only its own file, recognised by its marker line).
7. Installs the report, `/usr/local/sbin/noix-waf-report`.

A run with nothing to do changes nothing. A run with `--check` shows what would change and changes nothing; it does not test new settings in the throwaway container. It needs a host where the WAF ran once, and it compares the new settings with the staged ones in `waf_dir/staged/`, so a change that was staged but never applied (after a refused test, say) does not show.

The `traefik` and `nginx` roles are unchanged for setups that do not use the WAF: without the `waf` role Traefik's files stay as they are, and an nginx site without `waf: true` is rendered as before.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `waf_sites` | `[]` | The complete list of protected sites, see [Sites](#sites). |
| `waf_mode` | `traefik` | `traefik` or `host`. One mode per host. |
| `waf_paranoia` | `1` | The default paranoia level of a site, 1 to 4. Level 1 hardly ever matches normal traffic; level 3 matches a lot of it and needs many exclusions. |
| `waf_anomaly_inbound` | `5` | The default inbound anomaly threshold of a site. |
| `waf_anomaly_outbound` | `4` | The default outbound anomaly threshold of a site. |
| `waf_request_body_limit` | `4194304` | The default number of bytes of a request body a site's requests are inspected up to (4 MiB). See [Request bodies](#request-bodies). |
| `waf_arguments_limit` | `1000` | How many arguments (query string and body together) a request may have. See [Request bodies](#request-bodies). |
| `waf_plugins` | `[]` | Rule set plugins that sites can load, see [Plugins](#plugins). |
| `waf_rules_before` | `""` | Raw rules before the rule set, see [Own rules](#own-rules). |
| `waf_rules_after` | `""` | Raw rules after the rule set. |
| `waf_traefik_network` | `traefik_network`, else `proxy` | Traefik mode: Traefik's Docker network; it must exist. |
| `waf_traefik_dynamic_dir` | `traefik_dir` + `/dynamic`, else `/opt/traefik/dynamic` | Traefik mode: Traefik's file provider directory; it must exist. The role writes `waf.yml` there. |
| `waf_traefik_address` | `172.31.255.253` | Traefik mode: the WAF's fixed IPv4 address on Traefik's network. It must lie inside `traefik_network_subnet` and outside `traefik_network_range` (the range Docker hands out) when those are set; with the `traefik` role's defaults it sits next to Traefik's own `.254`. |
| `waf_traefik_trusted` | `traefik_address`, else `172.31.255.254` | Traefik mode: the address (or CIDR) whose `X-Forwarded-For` the WAF believes: Traefik's. |
| `waf_host_port` | `8930` | Host mode: the WAF's port on `127.0.0.1`; the `nginx` role's `nginx_waf_port` must match it. |
| `waf_host_backend` | `http://127.0.0.1:` + `nginx_inner_port`, else `8931` | Host mode: the backend of a site that names none, nginx's inner listener. |
| `waf_image` | `owasp/modsecurity-crs:4.25.2-nginx-202611190211-lts@sha256:98d448750b86f5f94ca570590dd1461e3ab24efc97e7c41b271a55ac33b331fe` | The WAF image, with both a tag and an `@sha256:` digest (one alone is refused). The default is a long-term support line with security support until Q3 2027. |
| `waf_dir` | `/opt/waf` | Directory of the compose project. |
| `waf_cpus`, `waf_memory` | `"1.0"`, `512M` | Container limits. Inspected bodies need memory, see Memory under [Request bodies](#request-bodies). |
| `waf_workers` | `2` | Worker processes in the container. |
| `waf_health_timeout` | `60` | Seconds to wait for the container's health check after a start. |

See the [variable reference](/infra-collection/reference/variables/#waf) for the full list.

## Sites

`waf_sites` is the **complete** list. A site that leaves it is no longer known to the WAF, and its routers leave `waf.yml`. Each entry takes exactly these keys; another key is refused.

| Key | Default | Meaning |
|---|---|---|
| `name` | required | `^[a-z0-9-]+$`, at most 64 characters, unique. The report lists events by this name. |
| `domains` | required | Lower-case host names. A domain belongs to one site. A request belongs to the site whose domain is in its `Host` header (in any case, with or without a port or a trailing dot). |
| `backend` | Traefik mode: required; host mode: `waf_host_backend` | Where the WAF sends what it lets through: an `http://` or `https://` URL with a host and an optional port, no path. Traefik mode: a name or address on Traefik's network, such as `http://app:8080`. Host mode: on `127.0.0.1` or `[::1]`, not on `waf_host_port`. An `https://` backend's certificate is not verified, so use it on the loopback or an internal network only. |
| `backend_fallback` | none | Host mode only: another loopback URL with the backend's scheme, used while the backend does not answer. See [Host mode](#host-mode). |
| `mode` | `detect` | `detect` logs what matches and blocks nothing; `block` answers 403 to a request over the anomaly threshold; `off` forwards without any inspection, for emergencies. An unquoted `off` (which YAML reads as `false`) means `off` too. |
| `paranoia` | `waf_paranoia` | The blocking paranoia level, 1 to 4. |
| `detection_paranoia` | `paranoia` | The level up to which rules run and log, at least `paranoia`. With `paranoia: 1` and `detection_paranoia: 2` the site blocks as at level 1 and logs what level 2 would add. |
| `anomaly_inbound` | `waf_anomaly_inbound` | Each matching rule adds to a request's score (a critical match adds 5); in `block`, a request that reaches this score answers 403. A whole number above 0. |
| `anomaly_outbound` | `waf_anomaly_outbound` | The same for responses. A whole number above 0. |
| `allowed_methods` | `[]` | Methods allowed besides `GET`, `HEAD`, `POST` and `OPTIONS`, such as `[PUT, PATCH, DELETE]` for a REST API. Letters, digits, `_` and `-`. |
| `allowed_content_types` | `[]` | Request content types allowed besides `application/x-www-form-urlencoded`, `multipart/form-data`, `text/xml`, `application/xml`, `application/soap+xml` and `application/json`, such as `[application/octet-stream]`. Lower-case `type/subtype`. |
| `request_body_limit` | `waf_request_body_limit` | Bytes of a request body that are inspected, see [Request bodies](#request-bodies). |
| `bypass_paths` | `[]` | Path prefixes forwarded without any inspection, see [Exclusions](#exclusions). Not `/` (that is `mode: off`). |
| `exclusions` | `[]` | Rules switched off for a path prefix, see [Exclusions](#exclusions). |
| `plugins` | `[]` | Names from `waf_plugins` that this site loads, each once, see [Plugins](#plugins). |
| `plugin_settings` | `{}` | Settings of the listed plugins for this site, see [Plugins](#plugins). |
| `routers` | `[]` | Traefik mode only: the Traefik routers the role writes for the site, see [Traefik mode](#traefik-mode). |

A full entry, with every key:

```yaml
waf_sites:
  - name: registry
    domains: [registry.example.test]
    backend: http://registry-app:8080
    mode: detect
    paranoia: 1
    detection_paranoia: 1
    anomaly_inbound: 5
    anomaly_outbound: 4
    allowed_methods: [PUT, PATCH, DELETE]
    allowed_content_types: [application/octet-stream]
    request_body_limit: 4194304
    bypass_paths: [/v2/]
    exclusions:
      - path: /webhook/
        remove_tags: [attack-rce]
        remove_ids: [913100]
        remove_targets:
          - {id: 932160, target: "ARGS:cmd"}
    plugins: [my-rules]
    plugin_settings:
      my-rules:
        greeting: hi
    routers:
      - entrypoints: [websecure]
        middlewares: [anubis@file]
        rule: Host(`registry.example.test`)
        priority: 1000
```

(`backend_fallback` is host mode only and is left out here; `my-rules` is a plugin from [Plugins](#plugins).) Most sites need far less: a `name`, its `domains`, the `backend` and one router.

## Traefik mode

Run the [traefik](/infra-collection/guide/traefik/) role first. The WAF joins Traefik's network at `waf_traefik_address` and the role writes these objects to `waf.yml` in Traefik's file provider directory (so `traefik_dynamic_files` cannot contain a file of that name):

| Object | What it does |
|---|---|
| service `waf` | The WAF, with the client's `Host` passed through: the WAF picks the site by it. |
| router `waf-<site>-<n>` | One per entry of a site's `routers` (`n` from 1), to the service `waf`. |

Each entry of `routers` takes:

| Key | Default | Meaning |
|---|---|---|
| `entrypoints` | required | The entrypoints of the router, each one of `traefik_entrypoints` when that is set. |
| `middlewares` | `[]` | Middlewares that run before the WAF, such as `[anubis@file]`. |
| `rule` | `` Host(`d1`) || Host(`d2`) `` of the site's domains | The router's rule. |
| `priority` | `1000` | Above Traefik's default priorities (the rule's length) and above the usual priorities of app labels, below the `/.within.website/` routers of Anubis (100000). |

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
    - role: noixdev.infra.waf
      vars:
        waf_sites:
          - name: shop
            domains: [shop.example.test, www.shop.example.test]
            backend: http://shop:8080
            routers:
              - entrypoints: [websecure]
```

The app's own router (its container labels) can stay: the role's router outranks it for the same host, so the requests go through the WAF. **That router's middlewares then no longer run**, because Traefik picks one router per request: put the middlewares the app relies on (an IP allowlist, Basic auth, Anubis) into the WAF router's `middlewares`.

The role's routers have no `tls` section of their own: the entrypoint must set TLS at entrypoint level, as the `traefik` role does for `tls: true`.

**A router of your own.** Instead of a role-written router, a router you control can send its requests to the WAF by naming the service `waf@file`. The WAF still needs a `waf_sites` entry for its `Host`, without `routers`:

```yaml
# a container's labels
labels:
  - traefik.enable=true
  - traefik.http.routers.shop.rule=Host(`shop.example.test`)
  - traefik.http.routers.shop.service=waf@file
```

A site without `routers` is reached only through such a router. A request whose `Host` no site lists gets 421 from the WAF.

**Order with Anubis.** A router's `middlewares` run before its service, so with `middlewares: [anubis@file]` the [Anubis](/infra-collection/guide/anubis/) check comes first and only solved or allowed requests reach the WAF. Anubis's own `/.within.website/` routers outrank the WAF's routers and never go through the WAF. Entrypoint middlewares (the error pages, an entrypoint-wide `anubis@file`) run before the router's.

**The client address.** The WAF believes `X-Forwarded-For` from `waf_traefik_trusted` (Traefik) only, so its rules and its log see the client's address and nobody else can choose it. It passes `Host` and the `X-Forwarded-*` headers Traefik set to the backend unchanged. The backend sees the connection come from `waf_traefik_address`: an app that trusts a proxy by its address must trust that one.

## Host mode

For the `nginx` role's sites on the same host. The WAF uses the host's network and listens on `127.0.0.1:waf_host_port` (8930) only. Run the `waf` role before the `nginx` role:

```yaml
- role: noixdev.infra.docker
- role: noixdev.infra.waf
  vars:
    waf_mode: host
    waf_sites:
      - name: shop
        domains: [shop.example.test]
- role: noixdev.infra.nginx
  vars:
    nginx_sites:
      - name: shop
        domains: [shop.example.test]
        user: app_prod
        php_pool: production
        root: /srv/shop/public
        waf: true
```

A site with `waf: true` runs its checks in its public server block (TLS, rate limit, Basic auth, hardening, headers, Anubis) and then sends every request to the WAF. The WAF sends what it lets through to the site's inner server block on nginx's loopback listener `127.0.0.1:8931` (the default `backend`), which serves the site's content. So the order is: nginx's checks and Anubis, then the WAF, then the app. See [the nginx guide](/infra-collection/guide/nginx/#waf) for what changes on the nginx side.

- **List every domain of the nginx site** in the WAF site's `domains`: a request for a domain the WAF does not know gets 421. Redirect domains never reach the WAF.
- **`nginx_waf_port` must match `waf_host_port`**, and the `nginx` role's `nginx_inner_port` is the default backend. They default to 8930 and 8931. The WAF's health check also listens on the host's `127.0.0.1:8932`. These three ports must be free on the host.
- The `nginx` role refuses the run before any change while the WAF does not answer on `127.0.0.1:nginx_waf_port`, or answers that no `waf_sites` entry lists a site's first domain.
- The WAF believes `X-Forwarded-For` from `127.0.0.1`, and so does nginx's inner block. Any process on the host can connect to these loopback ports and choose the client address the WAF and the app see.
- `routers` are refused in host mode, and the role writes no Traefik objects.

**A fallback backend.** `backend_fallback` (host mode only, none by default) is a second loopback URL, used while the `backend` does not answer: the connection is refused or times out (after 60 seconds), never because of an HTTP status the backend answers. A backend that did not answer is tried again after 5 seconds. Use it for a cache between the WAF and nginx's inner listener: while the cache is stopped, the WAF sends the requests straight to the inner listener, so they are still inspected and still served.

```yaml
waf_sites:
  - name: shop
    domains: [shop.example.test]
    backend: http://127.0.0.1:8940          # a cache in front of the inner listener
    backend_fallback: http://127.0.0.1:8931  # nginx's inner listener
```

## Log first, then block

A new site starts in `mode: detect`. The WAF inspects every request, logs what matches and blocks nothing, so you see what the site would refuse before it refuses anything.

1. Add the site with the default `mode: detect` and run the role.
2. Let the site run with normal traffic for a while: a day, or long enough that the usual features (logins, uploads, forms, webhooks, API calls) have been used.
3. Read the report: `sudo noix-waf-report --since 24h shop` (see [The report](#the-report)).
4. For every rule that matches normal traffic, add an [exclusion](#exclusions) for its path, allow a method or content type, or raise the site's `request_body_limit` (and `waf_memory` with it). Run the role and read the report again.
5. Once the report shows only attacks (or no events), switch the site to `mode: block` and run the role.

In `block`, a request that reaches the site's anomaly threshold answers 403 and never reaches the backend. The 403 is the WAF's own; it passes Traefik and nginx unchanged. If a blocking site breaks something urgent, set it back to `detect` (or `off`, which forwards without inspection) and run the role.

## The report

`noix-waf-report` reads the WAF's log and lists, per site, the rules that matched, how often, their message and up to three example requests of each:

```bash
sudo noix-waf-report                    # every site, the last 24 hours
sudo noix-waf-report --since 7d shop    # only the site shop, the last 7 days
```

`--since` takes a duration such as `24h` (the default), `30m`, `7d` or `1h30m`. The output looks like this (shortened):

```text
site shop (3 events)
  932160 2 Remote Command Execution: Unix Shell Code Found
    GET /?exec=/bin/bash
    GET /search?exec=/bin/bash
  5099903 1 Request body over the inspection limit, not inspected (mode block answers 413)
    POST /upload
```

Each rule line is the rule ID, the number of events and the rule's message. An event without a matching rule (an error the backend answered, such as a 502) shows as `-` with `answered <status>, no rule matched`. Events the WAF cannot assign to a site show under `(none)`, with the host in the example. With no events the report prints `no events`. It only reads the log; exit code 0 means a report (or `no events`), 1 that the log could not be read, 2 bad arguments.

The report reads what `docker logs noixdev-waf` still holds. Docker rotates container logs (see the [docker](/infra-collection/guide/docker/) role's log settings), so a long `--since` may reach back less far than you asked. You can read the raw log the same way: `docker logs noixdev-waf` has one JSON line per event.

## What the log holds

An event is a request that matched a logging rule, or that answered an error (4xx except 404, or 5xx). Its log line has the client address, the method and the URI, the status, and the matched rules with their messages.

- **No request headers and no request bodies** are logged, so passwords, cookies and API keys sent in headers or bodies never reach the log as a whole.
- **The URI is logged with its query string.** A token or password in a query string (`/reset?token=...`) is in the log. Keep secrets out of URLs.
- **What a rule matched is copied into the log entry** (shortened): a query, form or JSON value that trips a rule, or the `Referer` header. A password field that happens to look like SQL injection ends up in the log.
- **Headers and cookies whose names contain** `auth`, `cookie`, `sess`, `sid`, `token`, `secret`, `key`, `pass`, `jwt`, `csrf`, `xsrf`, `remember`, `sign`, `cred` or `front` (in any case), such as `Authorization`, `Cookie`, `X-Api-Key` and session cookies, **are not inspected at all**, so no rule can copy their values into the log. This is a deliberate trade-off: an attack hidden in such a header or cookie is not detected. Their names are still inspected, and every other header and cookie is.

## Exclusions

There are two ways to make the WAF accept an app's normal traffic, both per path prefix:

- **`bypass_paths`**: the path is forwarded without any inspection (and without a body limit). For paths whose traffic cannot be inspected sensibly, such as a registry's blob uploads.
- **`exclusions`**: the path is still inspected, but without the rules you name. For a path where one or two rules match normal traffic.

Each entry of `exclusions` takes a `path` and any of:

| Key | Meaning |
|---|---|
| `remove_tags` | Rules with these tags do not run, such as `[attack-rce]` or `[attack-sqli]` (`[A-Za-z0-9_/.-]`). |
| `remove_ids` | Rules with these IDs do not run, such as `[932160]`. |
| `remove_targets` | A rule no longer looks at one target, the narrowest exclusion: `{id: 932160, target: "ARGS:cmd"}` stops rule 932160 from inspecting the parameter `cmd`, and the rule still checks everything else. |

Rule IDs and tags come from the OWASP Core Rule Set; the report shows the IDs that matched. Exclude as narrowly as you can: a target before a rule, a rule before a tag, one path before the whole site.

How paths work:

- A path starts with `/` and is a **prefix**: `/webhook/` covers `/webhook/abc`. Without the trailing slash, `/webhook` also covers `/webhooks`.
- `path: /` in `exclusions` applies to the whole site. `bypass_paths` cannot be `/`; that is `mode: off`.
- Paths are matched on the normalized path: a crafted `/v2/../admin` is `/admin`, so it never gets the bypass or exclusion of `/v2/`. A path with `.` or `..` segments, `//`, whitespace, quotes, braces or semicolons is refused.
- The backend gets the path as the client sent it. So a bypass or exclusion answers **400** to a request whose raw path does not itself start with the prefix, such as `/a/%2e%2e/v2/x` or `/%76%32/x` (both `/v2/x` once normalized), or that has a `..` segment (also encoded, or as `..;` or `..%3b`). Normal clients never send such paths; a client that percent-encodes a character of the prefix itself (`%24` for a `$` in it) is refused too. On a `detect` site, a chunked or over-limit request passes before these checks, like any of its requests: detect refuses nothing.
- A path is listed once per site, across `bypass_paths` and `exclusions`. An exclusion's path keeps the site's `request_body_limit`.

**A container registry** (such as Harbor). The registry API under `/v2/` carries image layers as `PATCH` and `PUT` uploads with `application/octet-stream`; inspecting them makes no sense. Bypass it, and the web UI and its API stay inspected:

```yaml
- name: registry
  domains: [registry.example.test]
  backend: http://registry-app:8080
  bypass_paths: [/v2/]
  routers:
    - entrypoints: [websecure]
```

A registry's clients get 401s with a `WWW-Authenticate` header as part of their login; do not put `anubis@file` in front of a registry in Anubis's default mode (see [Apps that answer 401](/infra-collection/guide/anubis/#apps-that-answer-401)).

**Webhooks** (such as n8n's). A webhook's caller is a server, not a browser, so it gets a router of its own without Anubis, and its payloads often look like attacks to the rules (JSON with shell commands or SQL in it). Start in `detect`, read the report, and add an exclusion for the webhook paths with the IDs the report shows for them, not guessed ones:

```yaml
- name: n8n
  domains: [n8n.example.test]
  backend: http://n8n:5678
  exclusions:
    - path: /webhook/
      remove_ids: [932160]   # the IDs your report lists for /webhook/
  routers:
    - entrypoints: [websecure]
      middlewares: [anubis@file]
    - entrypoints: [websecure]
      rule: Host(`n8n.example.test`) && (PathPrefix(`/webhook/`) || PathPrefix(`/webhook-test/`))
      priority: 1001
```

The second router has a higher priority, so the webhook paths take it and skip Anubis; everything else takes the first. Both go through the WAF.

**Uploads.** A site that accepts large uploads gets a higher `request_body_limit`, up to what the site accepts at all, or a `bypass_paths` entry for its upload path. See [Request bodies](#request-bodies).

**Methods and content types.** In `block`, a method other than `GET`, `HEAD`, `POST` and `OPTIONS` is refused (rule 911100), and so is a request content type outside the allowed list (rule 920420), such as `application/octet-stream`. Allow them per site with `allowed_methods` and `allowed_content_types`:

```yaml
allowed_methods: [PUT, PATCH, DELETE]
allowed_content_types: [application/octet-stream]
```

**The `Expect` header.** Already at paranoia level 1, rule 920450 refuses requests with an `Expect` header. Some clients send `Expect: 100-continue` with large uploads (`curl` does for large bodies, and so do some SDKs). Either the client drops the header (`curl -H 'Expect:'`), or the site switches the rule off, preferably for the upload path only:

```yaml
exclusions:
  - path: /api/upload/
    remove_ids: [920450]
```

The same rule also checks a few other headers the rule set restricts (such as `Proxy` and `Content-Encoding`); with the exclusion they are not checked on that path either.

## Plugins

The rule set has plugins: packages of extra rules, most of them **exclusions for one app**. The Nextcloud plugin, for example, knows which requests a Nextcloud normally makes that look like attacks, and removes the rules that would match them. Without it, you reach `block` for such an app only after you have written every exclusion yourself from the report. A plugin is a set of up to three files, `<name>-config.conf`, `<name>-before.conf` and `<name>-after.conf`, which the WAF reads before, around and after the rule set's own rules.

The role ships no plugins and picks none for you. You list the plugins of a host in `waf_plugins`, and each site turns on the ones it needs. **A plugin is off for every site that does not list it.** This holds even for a plugin that would run by default: for the other sites the role removes its rules, so a Nextcloud plugin cannot loosen the checks of your registry. A request whose `Host` matches no site runs no plugin rule either.

Each entry of `waf_plugins` takes exactly these keys; another key is refused.

| Key | Meaning |
|---|---|
| `name` | Required. The plugin's own name, the prefix of its file names and settings. Lower-case letters, digits and `-` (`^[a-z0-9][a-z0-9-]*$`), at most 64 characters, unique, and not `empty`. |
| `url` | An `https://` URL of a `.tar.gz` or `.tgz` archive, with `sha256`. Only these two archive formats are supported. |
| `sha256` | The SHA-256 of the archive: 64 lower-case hex digits. Required with `url`, refused with `src`. |
| `src` | A directory on the Ansible controller with the plugin's files. Looked up like a role's `src`: a relative path starts in the playbook's `files/` directory. |

Give each plugin exactly one of `url` (with `sha256`) and `src`.

### A release, pinned by URL and checksum

Official plugins are GitHub repositories with release tags. Point `url` at the release's archive and pin it with its SHA-256:

```yaml
waf_plugins:
  - name: nextcloud-rule-exclusions
    url: https://github.com/coreruleset/nextcloud-rule-exclusions-plugin/archive/refs/tags/v1.7.1.tar.gz
    sha256: 654277708505cd3fb7ce3845f529c3b89f3d5001ea18eb59dcbdd4682a74dcbd
```

For another version, download its archive once yourself and hash it:

```sh
curl -fsSL https://github.com/coreruleset/nextcloud-rule-exclusions-plugin/archive/refs/tags/v1.7.1.tar.gz | sha256sum
```

The role downloads the archive on the host, checks it against `sha256` and keeps it in `waf_dir/plugin-cache/<sha256>.tar.gz`. A later run with the same checksum downloads nothing, and an archive that does not have the checksum is refused, not loaded. To update a plugin, change `url` and `sha256` together. With `--check` the role downloads nothing: a plugin that is not in the cache yet shows as a change.

The files are read from the `plugins/` directory of the archive if it has one of the three, else from the archive's top level. GitHub's archives wrap everything in one directory (`<repo>-<version>/`); that one directory is fine. Other files in the archive (README, tests, data files) are not used, and a plugin that needs one of them, such as a word list it reads with `@pmFromFile`, fails the test and is not applied.

### Your own plugin

`src` takes a directory of your playbook with the plugin's files, for rules of your own that you want to switch per site:

```yaml
waf_plugins:
  - name: my-rules
    src: waf/my-rules     # files/waf/my-rules/ next to the playbook
```

The role reads `my-rules-config.conf`, `my-rules-before.conf` and `my-rules-after.conf` from `<src>/plugins/` if that directory has one of them, else from `<src>` itself; there is no wrapper directory. At least one of the three files must exist, and nothing else in the directory is used.

### Turning a plugin on for a site

A site lists the plugins it wants in `plugins` and sets them in `plugin_settings`: the plugin's name, then the setting, then its value.

```yaml
waf_sites:
  - name: cloud
    domains: [cloud.example.test]
    backend: http://nextcloud:80
    mode: detect
    plugins: [nextcloud-rule-exclusions]
    plugin_settings:
      nextcloud-rule-exclusions:
        ios_workaround_enabled: 1
    routers:
      - entrypoints: [websecure]
```

`plugins` takes names from `waf_plugins`, each once. `plugin_settings` takes a mapping per plugin the site lists. A setting is the part of the plugin's variable after `<name>-plugin_` (`ios_workaround_enabled` for `tx.nextcloud-rule-exclusions-plugin_ios_workaround_enabled`), in lower-case letters, digits and `_`. `enabled` is not a setting: listing the plugin is what enables it. A value is a whole number or a string of letters, digits and `_.:/-`. The plugin's own documentation lists its settings.

Start the site in `detect`, as always, read the [report](#the-report), and switch it to `block` once the log is clean.

### Settings for some clients only

`plugin_settings` applies to every request of a site. Some settings must hold for some clients only. The Nextcloud plugin's `server_crawler_rules_enabled`, for example, is meant for the Nextcloud server's own requests to itself and should be set for that address only. For this, put a rule that sets the plugin's variable into `waf_rules_before`, which runs before the plugin's files:

```yaml
waf_rules_before: |
  SecRule REMOTE_ADDR "@ipMatch 192.0.2.10" \
    "id:10100,phase:1,pass,nolog,t:none,\
    setvar:tx.nextcloud-rule-exclusions-plugin_server_crawler_rules_enabled=1"
```

`192.0.2.10` is the address the server's own requests come from. Add a rule on `REQUEST_HEADERS:Host` as a chain when the WAF protects several sites. The rule only sets the variable: the plugin still runs only for the sites that list it.

Some plugins check only whether a setting **is set**, not its value: for them any value, `0` included, turns the feature on. The role does not refuse such a value, because it cannot know what a plugin's settings mean. Set a setting only when you want its feature.

### What a plugin file may contain

A plugin's rules run inside the WAF for the sites that list it, so the role reads every file and refuses what a plugin must not do:

- Only `SecRule`, `SecAction` and `SecMarker`. Every other directive is refused, such as `Include`, `SecRuleRemoveById`, `SecDefaultAction`, `SecRuleEngine` or `SecAuditLogParts`. Comments and blank lines are fine, and a line ending in `\` continues a directive.
- One directive per line, the continued lines included: a word of `Sec` and letters, `Include` or `IncludeOptional` (in any case) after the first word is refused. Words inside double quotes are not read, so a `msg` may say `secret` or `security`. A word glued right after a closing quote counts as a directive and is refused. A quoted string that holds `\"` is read in full, so a word in it is refused too. A word that only contains one, such as `REQUEST_HEADERS:X-SecFoo` or `tx.secret`, is fine.
- `SecMarker` takes one name.
- No comment inside a continued directive: a line starting with `#` right after a line that ends in `\` is refused.
- No `%{REQUEST_HEADERS…}` or `%{REQUEST_COOKIES…}` macro (such as `logdata:'%{REQUEST_HEADERS.authorization}'`) and no `FULL_REQUEST` target, in any case, as they could copy a credential into the log. A rule may still look at a single header such as `REQUEST_HEADERS:User-Agent`, and use `%{REQUEST_HEADERS_NAMES}`, `%{MATCHED_VAR}` or `%{tx.…}`.
- No `ctl:auditEngine` and no `ctl:auditLogParts` in an action (in any case), as they could put request headers and bodies into the log. Other `ctl` actions, such as `ctl:ruleRemoveById`, are allowed: that is how the exclusion plugins work.
- Every rule has exactly one `id`, and every `id` lies in **9500000 to 9999999**, the range the rule set's plugin registry reserves for plugins. The rules that follow a `chain` need no `id`, the first rule does.
- Every plugin has at least one rule with an `id`, and two plugins do not share rule IDs: their ranges, from the lowest to the highest ID, may not overlap.
- A `chain` has to be continued by a following rule.
- A comment that ends in `\` and is followed by a directive is refused, because ModSecurity would read the directive as part of the comment. A run of commented-out lines that all end in `\`, as Nextcloud's own plugin has, is fine.

The role leaves the headers and cookies that carry credentials out of every plugin rule with an `id`, as it does for the rule set's rules (see [What the log holds](#what-the-log-holds)), and the checks above refuse the macros and the target that would copy them into the log. Beyond these checks, what a plugin does is its own business on the sites that list it: it can still log other request data there, such as a query string or a form field. Load only plugins you trust with that.

### A plugin that does not load

The role refuses before it changes the running WAF when `waf_plugins` or a site's `plugins` or `plugin_settings` are wrong, when an archive cannot be downloaded, or when a plugin's files break the rules above; each message names the plugin or the site. A wrong key, name, source, checksum or site setting is refused with `waf: waf_plugins ...` or `waf: site <site> ...`, two plugins with overlapping rule IDs with `waf: plugins <a> and <b> have overlapping rule IDs (...)`, a failed download, a `src` that is not found or a plugin file that breaks the rules above with `waf: plugin <name>: ...`, and a download that fails without naming an archive with `waf: plugins: ...`. A plugin that passes those checks but that the engine cannot load fails the test in the throwaway container: the run fails with the engine's error, and the running WAF and its files stay as they were. Remove a plugin from `waf_plugins` and its files and rules are gone from the WAF on the next run.

## Request bodies

`request_body_limit` (default `waf_request_body_limit`, 4 MiB) is how much of a request body the WAF inspects. It is not a size limit for the site: what a site accepts at all stays with the proxy in front (the nginx site's `client_max_body_size`, Traefik) and the app.

- **`block`:** a body over the limit answers **413**, with a `Content-Length` or chunked alike, so nothing passes uninspected. Exclusion paths keep the limit.
- **`detect`:** chunked requests and requests over the limit are **logged, not inspected**. This is deliberate. A request whose `Content-Length` is over the limit passes **without any inspection** and is logged as its own event (rule 5099903, `Request body over the inspection limit, not inspected (mode block answers 413)`), so the report shows which uploads would get 413 after the switch. A request with a **chunked** body (no `Content-Length`, of any size) passes the same way, logged as rule 5099911. For both, no rule runs at all, neither the rule set's (scanners, protocol, URI, query string, arguments, body) nor the role's; the WAF only logs the event. So a chunked `POST /?exec=/bin/bash` on a `detect` site shows up only as 5099911, not as an attack: **a client can hide its query string attacks from the report by sending a chunked body**, and a site whose clients upload chunked can start answering 403 to them after the switch to `block`, where they are inspected in full. The engine would read such a body whole into memory, so one large upload could otherwise take the WAF down for every site.
- **Bypassed paths:** never inspected and never limited by the WAF.

An nginx site's `client_max_body_size` is `64m` by default, so on such a site in `block` the WAF's 4 MiB is the smaller limit. Set the site's `request_body_limit` to what its uploads need and raise `waf_memory` with it (see Memory below), or bypass the upload path.

**Memory.** The WAF spools request bodies to disk (`waf_dir/spool`), not to memory. But the engine holds a body it inspects in memory, and how much it needs depends on the content: measured with a 12 MiB body, about 130 MiB for an upload or a multipart file, 200 to 250 MiB for a plain form field or a JSON string, and **about 585 MiB for a form field of mixed characters that matches many rules**, which anyone can send. Each worker inspects one body at a time beside about 45 MiB it needs anyway. So size `waf_memory` for `waf_workers` × (45M + 45 × the largest `request_body_limit`). The defaults fit: 2 × (45M + 45 × 4M) = 450M, within `waf_memory: 512M`. **A site that takes larger uploads raises its own `request_body_limit` and `waf_memory` with the formula**: a 10 MiB limit, say, needs 2 × (45M + 450M) = 990M, so `waf_memory: 1G`. Below the formula, **a single crafted body near the limit can exceed the memory limit.** The kernel then kills that worker, nginx starts a new one within a second, and the requests in flight on the killed worker fail, for every site. Raise `waf_memory`, or lower `request_body_limit` (by that formula, a 1 MiB limit needs about 90 MiB per worker), to match.

**Bodies the WAF cannot read whole are refused.** In `block` (and logged in `detect`):

- A request with `waf_arguments_limit` (1000) arguments or more, counted over the query string and the body (rule 5099907, 400). The engine inspects no argument past that many, so an attack after a thousand dummy arguments would pass every rule. A legitimately huge form or JSON body (a workflow export, say) shows up in `detect`: raise `waf_arguments_limit` for the host.
- A multipart body that fails strict parsing (rule 5099908, 400): data before the first or after the last boundary, lines that end without a carriage return, broken quoting or headers. Multipart parsers differ, so the app's could see parts the WAF did not. A line that looks like another boundary is refused as well (rule 5099909).
- A request the engine could not finish, such as a rule that hit the engine's regex limit (rule 5099910).
- A JSON or XML body that cannot be parsed (rule 5099901, 400).

## Own rules

`waf_rules_before` and `waf_rules_after` take raw rules for what the site settings cannot say: the first before the rule set and the sites' settings, the second after them. They apply to every site; a rule of your own can check the `Host` header to apply to one. An `Include` is refused, so the WAF's configuration stays in the role's files. That is not a boundary for what your rules read: operators such as `@pmFromFile` and `@ipMatchFromFile`, and `SecRemoteRules`, still read a file in the container or a URL, which is up to you.

- Use rule IDs that neither the rule set nor the role uses, for example from 10000 to 99999. **IDs 5000000 to 5099999 are the role's own**: never use them for your rules. IDs 9500000 to 9999999 belong to plugins, see [Plugins](#plugins).
- Your rules do not get the credential exclusions above: a rule of yours that looks at request headers can copy an `Authorization` value into the log.
- An event of your rule names its site only when the rule has a `severity` or the answer is an error; otherwise the report lists it under `(none)`.

## Fail closed

While the WAF is stopped, its sites fail; they are never served uninspected:

- Traefik mode: nothing answers on the WAF's address, so Traefik's connection attempt times out (after about 5 seconds) and the site answers **504**.
- Host mode: nothing listens on `127.0.0.1:waf_host_port`, and the nginx site answers **502**.

The next run starts the WAF again. A stopped container is started on every run, and the run waits for its health check.

## What the role refuses

Before it changes anything, the role refuses: a site key it does not know; a missing or duplicate site name; a domain that is not a lower-case host name or that two sites list; a missing `backend` in Traefik mode, or one that is not an `http(s)://` URL without a path; in host mode a `backend` or `backend_fallback` that is not on the loopback, is the WAF's own port, or (the fallback) has another scheme than the backend or is the backend itself; `backend_fallback` in Traefik mode and `routers` in host mode; a `mode` other than `detect`, `block` or `off`; a paranoia level outside 1 to 4, or a `detection_paranoia` below `paranoia`; thresholds, a body limit or `waf_arguments_limit` that are not whole numbers above 0; a method that is not a token or a content type that is not `type/subtype`; invalid paths (see [Exclusions](#exclusions)); tags outside `[A-Za-z0-9_/.-]`, rule IDs that are not whole numbers, targets with quotes, backslashes or line breaks; a router without `entrypoints`, or with an entrypoint that `traefik_entrypoints` does not list; a `waf_image` without both a tag and a digest; a `waf_traefik_address` inside `traefik_network_range`, outside `traefik_network_subnet` or equal to `waf_traefik_trusted`; `waf_rules_before` or `waf_rules_after` with an `Include`; a plugin with an invalid or duplicate `name`, with both or neither of `url` and `src`, a `url` that is not an `https://` link to a `.tar.gz` or `.tgz` archive, or a `sha256` that is not 64 lower-case hex digits (or one given with `src`); an archive that does not download or does not have its `sha256` (`waf: plugin <name>: the archive at <url> does not have sha256 <sha256>`); a site that lists a plugin `waf_plugins` does not have, or lists one twice, or has `plugin_settings` for a plugin it does not list or a setting or value that is not allowed; a plugin without its files, or with a file that breaks the rules under [What a plugin file may contain](#what-a-plugin-file-may-contain), such as `SecRuleRemoveById is not allowed in a plugin (only SecRule, SecAction and SecMarker)`; two plugins with overlapping rule IDs; a missing Traefik file provider directory or network in Traefik mode; and a host without Docker. Each message names the variable and the site.

## Limits

- **Per site only.** There is no entrypoint-wide mode: a router without a `waf_sites` entry and a WAF router (or `waf@file`) is not inspected.
- **Response bodies are not inspected.** The WAF inspects requests; what an app answers passes unread.
- **nginx: a `location` in a site's `extra` is not behind the WAF.** `extra` stays in the public server block, before the WAF; see [the nginx guide](/infra-collection/guide/nginx/#waf).
- **In `block`, a body over the site's `request_body_limit` answers 413**, see [Request bodies](#request-bodies).
- **No built-in application rule packages.** The role ships no plugins. Load the rule set's own (such as the Nextcloud exclusions), see [Plugins](#plugins), or add exclusions for an app's normal traffic yourself, from the report.
- **In `detect`, a request with a chunked body or one over the site's `request_body_limit` is not inspected at all**, only logged, see [Request bodies](#request-bodies).
- **With `waf_memory` below the formula, a single crafted body near the inspection limit can kill a worker.** The defaults fit; a raised `request_body_limit` needs a raised `waf_memory`, see Memory under [Request bodies](#request-bodies).
- **One mode per host**: Traefik routers and the host's nginx cannot share one host's WAF.

## Gotchas

- **The app's router loses its middlewares.** In Traefik mode the role's router replaces the app's own router for the site's hosts: move the app router's middlewares into the WAF router's `middlewares`.
- **A middleware that does not exist drops the WAF router.** When a router's `middlewares` names one Traefik does not know (a typo, or `anubis@file` after Anubis was removed), Traefik leaves the router out, and the app's own router for the same host, if it has one, serves the site **without the WAF**. Traefik's log and dashboard name the broken router. Point the app's own router at `waf@file` (see [A router of your own](#traefik-mode)), or remove it, so a broken WAF router means no answer instead of an uninspected one.
- **A domain missing from `domains`** gets 421 from the WAF, in both modes.
- **A blocked request is a 403 from the WAF**, not from your app. When an app suddenly answers 403, look into the report first.
- **Clients that send `Expect: 100-continue`** are refused in `block`, see the `Expect` header under [Exclusions](#exclusions).
- **Uploads over 4 MiB** answer 413 in `block` unless the site's `request_body_limit` or a bypass covers them.
- **A long `--since`** reaches back only as far as Docker's rotated log.
