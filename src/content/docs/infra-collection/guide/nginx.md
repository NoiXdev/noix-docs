---
title: nginx
description: The nginx role installs nginx from nginx.org pinned to a stable series and serves PHP, proxy and static sites with Let's Encrypt, hardening, Basic auth, rate limits, error pages, optional Anubis and an optional WAF.
sidebar:
  order: 30
---

The `nginx` role installs nginx of one stable series from nginx.org's own repository and serves the sites you list in `nginx_sites`. A site is a PHP site (fastcgi to a pool of the [`php`](/infra-collection/guide/php/) role), a proxy site or a static site. Every site gets TLS (Let's Encrypt by default), security headers, blocked paths and its own logs. A run with nothing to do changes nothing.

**Fresh servers only, Ubuntu 24.04 and 26.04.** The role installs nginx; it does not take over an existing setup. On any other release the run stops before it changes anything. An installed nginx of another series than `nginx_version`, or one that is not nginx.org's (Ubuntu's `nginx` or `nginx-common`), is refused before any change: `nginx: installed nginx <version> is series <installed>, nginx_version is <pin>; a series change is a separate, deliberate step`.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `nginx_version` | `"1.30"` | The stable series, `major.minor`. **Quote it**: an unquoted `1.30` is a number in YAML and becomes `"1.3"`. |
| `nginx_sites` | `[]` | The complete list of sites on the host, see [Sites](#sites). |
| `nginx_acme_email` | `""` | The Let's Encrypt account address; required when a site uses `tls: letsencrypt`. |
| `nginx_real_ip_from` | `[]` | Proxies (addresses or CIDRs) whose `X-Forwarded-For` is trusted, see [Basic auth](#basic-auth). |
| `nginx_rate_limit_zones` | one zone `default`, `10r/s`, burst `20` | Zones a site names in `rate_limit`. |
| `nginx_resolvers` | `[127.0.0.53]` | DNS resolvers for OCSP stapling of `{cert, key}` sites, see [TLS](#tls). |
| `nginx_http_extra` | `""` | Raw config at `http` level. |
| `nginx_error_pages` | `true` | The noix error pages. They need Docker, see [Error pages](#error-pages). |
| `nginx_anubis_port` | `8923` | The port on `127.0.0.1` Anubis answers on, see [Anubis](#anubis). |
| `nginx_waf_port` | `8930` | The port on `127.0.0.1` the WAF answers on, see [WAF](#waf). |
| `nginx_inner_port` | `8931` | The loopback port of the inner server blocks of the sites with `waf` or `varnish`, see [WAF](#waf) and [Varnish](#varnish). |
| `nginx_varnish_port` | `6081` | The port on `127.0.0.1` Varnish answers on, see [Varnish](#varnish). |
| `nginx_varnish_read_timeout` | `90` | Seconds nginx waits for Varnish's answer, see [Varnish](#varnish). |

See the [variable reference](/infra-collection/reference/variables/#nginx) for the full list.

```yaml
- hosts: web
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.php
      vars:
        php_versions:
          - version: "8.3"
        php_pools:
          - name: production
            version: "8.3"
            user: app_prod
    - role: noixdev.infra.nginx
      vars:
        nginx_version: "1.30"
        nginx_acme_email: admin@example.test
        nginx_sites:
          - name: shop
            domains: [shop.example.test]
            redirect_domains: [www.shop.example.test]
            user: app_prod
            php_pool: production
            root: /srv/shop/public
            rate_limit: default
          - name: app
            domains: [app.example.test]
            user: app_node
            proxy: http://127.0.0.1:3000
```

## Installing and updating

The role adds nginx.org's repository with its signing key (the fingerprint must match `nginx_apt_key_fingerprint`, otherwise the key file is removed and the run fails), pins the package to the series and installs it. Three apt pins keep it there: Ubuntu's `nginx`, `nginx-*` and `libnginx-*` packages are never installed, nginx.org's versions of `nginx_version` win, and any other version is never installed. If the repository cannot be reached there is no candidate and the install fails; it never falls back to Ubuntu's nginx.

The nginx.org origin joins unattended-upgrades, so updates within the series arrive on their own. A new series is a deliberate step: the pin and the refusal above keep a run from moving it.

**Updates that ship a new `nginx.conf`.** The role writes `/etc/nginx/nginx.conf` itself, and the package ships the same path as a configuration file, so a locally changed file meets a new packaged one on an update. The role's tests do not run an update of this kind, so this is what to check rather than something the role guarantees:

- After an update, `nginx -t` and `systemctl status nginx` show whether nginx runs on a good config, and `/var/log/unattended-upgrades/` shows whether the update was installed or held back.
- If nginx is listed as not upgraded, install it by hand with the installed `nginx.conf` kept (`apt-get install --only-upgrade nginx -o Dpkg::Options::=--force-confold`).
- Then run the role again. It writes its own `nginx.conf` back, tests the config with `nginx -t` and reloads nginx.

## Sites

`nginx_sites` is the **complete** list. Pass every site of the host in one call. A site that leaves the list loses its config (`/etc/nginx/sites/<name>.conf`); its web root, logs and certificate stay, so removing a site never deletes data. A Let's Encrypt certificate that stays (of a removed site, or of one switched to `tls: off` or `{cert, key}`) is still renewed by `certbot.timer`, and each renewal fails, because its challenge no longer reaches a site: delete it with `certbot delete --cert-name <name>`. Each site logs to `/var/log/nginx/<name>.access.log` and `<name>.error.log`.

| Key | Default | Meaning |
|---|---|---|
| `name` | required | `^[a-z0-9_-]+$`, at most 64 characters, unique. |
| `domains` | required | Lower-case host names; the first is the canonical name. A domain belongs to one site. |
| `redirect_domains` | `[]` | Answer with a 301 to the canonical name. |
| `user` | required | The site's system user. It must exist and must not be root; the role does not create users. |
| `group` | the user's primary group | The site's group (never gid 0). |
| `php_pool` | none | A pool of the `php` role, see [Backends](#backends). |
| `proxy` | none | An `http(s)` upstream URL. |
| `root` | none | The document root, an absolute path. Required for `php_pool` and for static sites. |
| `php_front_controller` | `index.php` | The one script that handles routes. |
| `php_scripts` | `[]` | Other `.php` files below the root that run, such as `setup/install.php`. |
| `tls` | `letsencrypt` | `letsencrypt`, `off` or `{cert, key}`, see [TLS](#tls). |
| `hardening` | `true` | Headers and blocked paths, see [Hardening](#hardening). |
| `hsts` | `true` | The HSTS header (with `hardening` and TLS). |
| `headers` | `{}` | Headers added or replaced; an empty value removes one. |
| `rate_limit` | none | The name of a zone of `nginx_rate_limit_zones`. |
| `client_max_body_size` | `64m` | Largest request body. |
| `basic_auth` | none | See [Basic auth](#basic-auth). |
| `anubis` | `false` | See [Anubis](#anubis). |
| `waf` | `false` | The WAF inspects every request, see [WAF](#waf). |
| `varnish` | `false` | See [Varnish](#varnish). |
| `user_includes` | `false` | Deploy snippets, not supported yet: `true` is refused. |
| `extra` | `""` | Raw config inside the site's server block (with `waf`, the public one, before the WAF). |
| `inner_extra` | `""` | With `waf` or `varnish` only: raw config inside the site's inner server block, behind the WAF and Varnish. Refused on a site with neither. |

An entry takes exactly these keys; an unknown key is refused and the message names the entry. The role checks the entries itself, so each message names the site.

The role refuses, before it changes anything: a missing or unknown `user` or `group`, a user or group that is root, the user or group `www-data` (the nginx workers), a privileged group (`root`, `sudo`, `admin`, `wheel`, `adm`, `shadow`, `disk`, `kmem`, `docker`, `lxd`, `incus-admin`, `libvirt`, `systemd-journal`) as a site's group, a site with both `php_pool` and `proxy`, a site without a backend and without a `root`, a domain that two sites list, a `root`, `proxy`, `php_pool` or script path with spaces, quotes, `;`, `{`, `}`, `$` or `.` and `..` parts, and a `rate_limit` that names no zone.

`www-data` (the nginx workers) joins each site's group and leaves a group that no listed site uses any more. **Web roots must therefore be group-readable** (`g+rX`), and a site's files should not be world-readable. A link is followed only when its owner is the owner of its target (`disable_symlinks if_not_owner`). nginx checks every part of the path, the root's own path included, so a site user cannot point a link at another site's files, below the root or in the path to it. A deploy's `current -> releases/N` link works when the site user owns the link and the release. A root reached through a link of one owner to a tree of another (a root-owned `/srv/app` pointing at a site user's directory, say) is not served (404 or 403): use the real path, or a link of the same owner.

Unknown host names get no site: port 80 closes the connection (444) and port 443 rejects the TLS handshake.

## Backends

A site has one backend at most.

- **`php_pool`** passes requests to the socket `/run/php/<php_pool>.sock`, the path the [`php`](/infra-collection/guide/php/) role gives a pool of that name. Only `php_front_controller` (`index.php`) and the paths in `php_scripts` go to PHP. Any other `.php`, `.phtml` or `.phar` file answers 404, so an upload directory never runs code. Files that exist are served directly, and everything else falls back to the front controller. The socket belongs to the pool user and `php_fpm_listen_group` of the `php` role (`www-data` by default), so nginx's workers can reach it.
- **`proxy`** sends everything to the upstream with WebSocket upgrades and `X-Forwarded-*` headers (`X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-Port`).
- **Neither** serves `root` as static files; a request for a missing file answers 404.

## TLS

- **`letsencrypt`** (the default) needs `nginx_acme_email`. The role installs certbot from Ubuntu's archive and gets one certificate per site, named after the site (`/etc/letsencrypt/live/<name>/`), for its domains and redirect domains. The challenge is HTTP-01 through a webroot (`/var/lib/noixdev/acme`), served on port 80 for every TLS site. A site first gets its HTTP block, then its certificate, then its TLS block. A run asks again only when the certificate is missing, its names differ from the site's, or its renewal config names another ACME server than `nginx_acme_server`. `certbot.timer` renews, and a deploy hook (`/etc/letsencrypt/renewal-hooks/deploy/noixdev-nginx`) tests the config and reloads nginx. `nginx_acme_server` changes the ACME directory; certbot renews each certificate from the server it came from, so the next run reissues every certificate of another server from `nginx_acme_server`. A switch from Let's Encrypt's staging directory to production thus replaces the staging certificates. The role passes `--agree-tos` to certbot: with `tls: letsencrypt` it accepts the ACME CA's subscriber agreement (Let's Encrypt's by default) on your behalf.
- **A failed request** does not stop the other sites. The run goes on, then fails at the end naming each site and domain that failed, and the next run asks again. A site that has a certificate already (and asked for one with new names) keeps its TLS block with that certificate. A site without one serves only its HTTP block: the ACME challenge and a redirect to HTTPS, none of its content.
- **Switching a site that serves content to `letsencrypt`** (from `off` or `{cert, key}`, or under a new `name`) leaves it with only that HTTP block until its certificate is there, and for good if the request fails. Make sure its domains point to the host first. Where the site must not go down, get the certificate before the switch: while the site still has `{cert, key}`, its port 80 already answers the challenge path, so `certbot certonly --webroot -w /var/lib/noixdev/acme --cert-name <name> -d <domains and redirect domains> --server <nginx_acme_server>` issues it, and the switch then finds it and writes the TLS block at once.
- **`{cert, key}`** serves a certificate you provide (absolute paths of existing files). The site gets OCSP stapling; nginx asks the responder through `nginx_resolvers`, which defaults to `127.0.0.53` and so **assumes systemd-resolved**. A host with another resolver sets it (`host` or `host:port`). An empty list makes nginx use the responder's addresses from its last config load and log `no resolver defined` on each update.
- **`off`** serves HTTP only, without a redirect. (YAML reads an unquoted `off` as `false`; the role accepts both.)

With TLS, port 80 answers the ACME path and a 301 to HTTPS for everything else. The protocols are TLS 1.2 and 1.3 with Mozilla's intermediate ciphers, session tickets are off, and HTTP/2 is on.

## Hardening

Globally: `server_tokens off`, workers as `www-data`, and the default server above. Per site, `hardening: true` (the default) adds:

- the headers `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `X-Frame-Options: SAMEORIGIN`, and `Strict-Transport-Security: max-age=31536000` (no `includeSubDomains`) on TLS sites;
- 404 for dotfiles and dot-directories (`.env`, `.git`, ...) except `/.well-known/`, for `composer.json` and `composer.lock`, for `*.sql`, `*.bak`, `*.swp` and their compressed copies (`.gz`, `.bz2`, `.xz`, `.zst`, `.zip`, `.7z`, `.lz4`, `.lzma`, such as `dump.sql.gz`), in any case, and for names ending in `~`.

To turn parts off: `hsts: false` drops the HSTS header; `headers` replaces a header by name (in any case) or removes it with an empty value (`headers: {X-Frame-Options: ""}`); `hardening: false` drops the headers and the blocked paths together. Put a site's headers in its `headers`: nginx passes `add_header` lines of an outer level only to a server block that has none of its own, and every hardened site has its own, so an `add_header` in `nginx_http_extra` never reaches it.

`rate_limit` names a zone of `nginx_rate_limit_zones` (`name`, `rate` such as `10r/s` or `60r/m`, `burst`). The zone counts per client address; a request over rate and burst answers **429**.

## Basic auth

```yaml
nginx_real_ip_from: [203.0.113.0/24]   # your load balancer, if any
nginx_sites:
  - name: staging
    domains: [staging.example.test]
    user: app_staging
    root: /srv/staging/public
    basic_auth:
      users:
        - {name: ada, password: "{{ vault_staging_password }}"}
      allow: [192.0.2.0/24]
```

`basic_auth` protects the whole site except the ACME challenge, which port 80 answers. The role hashes the passwords as SHA-512 crypt (the salt is taken from the site and user name, so a rerun changes nothing) into `/etc/nginx/noixdev/htpasswd/<site>` (`root:www-data`, `0640`). **The Ansible controller needs `passlib`** (`pip install passlib`); without it the run stops before any change. A site that drops `basic_auth` or leaves the list loses its file. Passwords are handled in `no_log` tasks only and never appear in a message.

Basic auth sends the password with every request, readable to anyone on the way: use it with TLS, and with `tls: off` only behind a TLS proxy (listed in `nginx_real_ip_from`).

With `allow`, those addresses pass without a password and everyone else must log in (`satisfy any`); without `allow` every address needs a password. User names have no `:` and no control characters and are listed once; passwords are one-line strings (quote a number).

The addresses are those nginx sees. Behind a load balancer or CDN, list its addresses in `nginx_real_ip_from`: nginx then takes the client address from `X-Forwarded-For`. **Only list proxies you control**: a client behind a listed range can forge the address that allow lists and rate limits see. A range of every address (`/0`) is refused.

A site cannot have both `basic_auth` and `anubis`; the run is refused. Anubis would turn Basic auth's 401 into its challenge page, and a browser could never log in.

## Error pages

With `nginx_error_pages: true` (the default) every site answers nginx's **own** errors with the noix error pages: a blocked path, a request body over `client_max_body_size`, a rate limit, a pool that does not answer. The codes are `nginx_error_pages_codes` (`403, 404, 413, 414, 429, 500, 502, 503, 504`). What an application answers passes unchanged, so a 404 from `index.php` shows the app's page.

**They need Docker on the host.** The role runs `nginx_error_pages_image` once in Docker and writes static files to `nginx_error_pages_dir` (`/var/www/noix-error-pages`), again only when the image, theme, environment or codes change. Because the default is `true`, **every nginx host needs Docker unless it sets `nginx_error_pages: false`**. Run the [`docker`](/infra-collection/guide/docker/) role first; before it changes anything, the role checks for the CLI, the compose plugin and a daemon that answers and stops otherwise. With `false` there are no `error_page` lines and the exported files stay.

- Only the export's default language is served. Set the languages in `nginx_error_pages_env` (`LANGUAGES`, `DEFAULT_LANGUAGE`, ...); `THEME` is `nginx_error_pages_theme`, `SHOW_DETAILS` is always `false`, and `MAINTENANCE`, `MAINTENANCE_UNTIL`, `LISTEN` and `CONFIG_FILE` are ignored.
- A site's web root that overlaps `nginx_error_pages_dir` (either one inside the other) is refused: the export writes as root, and a root belongs to the site's user.
- Anubis's own 403 (its DENY page) is replaced by the noix 403 page.

## Anubis

A site with `anubis: true` is checked by [Anubis](/infra-collection/guide/anubis/) before its content is served. Anubis runs on the same host through the `anubis` role in mode `host`:

```yaml
- role: noixdev.infra.docker
- role: noixdev.infra.anubis
  vars:
    anubis_mode: host
    anubis_host_port: 8923
    anubis_redirect_domains: [shop.example.test]
- role: noixdev.infra.nginx
  vars:
    nginx_anubis_port: 8923
    nginx_sites:
      - name: shop
        domains: [shop.example.test]
        user: app_prod
        root: /srv/shop/public
        anubis: true
```

- Mode `host` publishes Anubis on `127.0.0.1:anubis_host_port` (default `8923`) and nowhere else. **`nginx_anubis_port` must match `anubis_host_port`; the two are kept in sync by hand.** Both default to `8923`.
- nginx asks Anubis with `auth_request` for every request of the site. A browser without Anubis's cookie gets the challenge page at the URL it asked for with status **401**. Anubis's own paths (`/.within.website/`) and the ACME path are never checked, so certificates keep renewing. What nginx answers before the check (the hardening's 404s, redirects) is never checked either.
- **The role refuses 401 in `nginx_error_pages_codes` while any site has `anubis`**: the challenge is a 401 and a noix page would replace it.
- The run is refused before any change when nothing answers on `127.0.0.1:nginx_anubis_port`, so run the `anubis` role first. While Anubis is down every checked request answers 500 (fail closed).
- nginx sets the client address Anubis sees (`$remote_addr`, which is the address `nginx_real_ip_from` yields); a client's own `X-Real-Ip` or `X-Forwarded-For` never reaches it.
- Anubis's cookies are `Secure`, so a browser sends them back over HTTPS only. A site with `anubis` and `tls: off` works only behind a TLS proxy; reached over plain HTTP, it shows the challenge again on every request.
- One mode per host: Traefik routers, an nginx in a container (mailcow's) and the host's nginx cannot share one host's Anubis.

## WAF

A site with `waf: true` is inspected by the [WAF](/infra-collection/guide/waf/) before its content is served. The WAF runs on the same host through the `waf` role in mode `host`, which runs before this role:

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

Such a site has two server blocks:

- **The public block** (port 443, or 80 with `tls: off`) keeps TLS, the rate limit, Basic auth, the hardening, the headers, Anubis and the error pages for nginx's own answers, and logs each request once. Then it sends every request to the WAF on `127.0.0.1:nginx_waf_port`, with its body streamed and WebSocket upgrades. The WAF's answers, its 403 too, pass unchanged. While the WAF does not answer, the site answers **502**, never its content.
- **The inner block** on the shared loopback listener `127.0.0.1:nginx_inner_port` gets what the WAF lets through and serves the content: PHP, the proxy or the static files, with their error pages. Only the WAF reaches it. PHP sees the client's address (from `X-Forwarded-For` of the loopback), `HTTPS` and `SERVER_PORT` of the public block; a proxy backend gets the public block's `X-Forwarded-*` headers unchanged. nginx's own redirects (a directory without its `/`) name no host or port, so they never point at the loopback.

The port 80 blocks (ACME challenges, the redirect to HTTPS) and the redirect domains are not sent to the WAF.

- **`nginx_waf_port` must match the `waf` role's `waf_host_port`**, both `8930` by default. `nginx_inner_port` (`8931`) is the `waf` role's default backend. When a site uses `waf`, `nginx_anubis_port`, `nginx_waf_port` and `nginx_inner_port` must be three different ports, and `nginx_inner_port` neither 80 nor 443; the run is refused otherwise.
- The run is refused before any change when the WAF does not answer on `127.0.0.1:nginx_waf_port`, or answers that no `waf_sites` entry lists the site's first domain. The WAF's site must list every domain of the nginx site.
- **`extra` stays in the public block, before the WAF.** A `location` in `extra` is not behind the WAF, and the public block of a waf site has no `root`, so a `location` there that serves files from the site's root does not work. Directives for the content belong in `inner_extra`, the raw config of the inner block: `fastcgi_read_timeout`, `fastcgi_buffers`, a `location` for a PHP route or for static files.
- **Requests that take longer than 60 seconds** need a timeout on both hops: `proxy_read_timeout` in `extra` (the hop to the WAF) and, for PHP, `fastcgi_read_timeout` in `inner_extra` (or `proxy_read_timeout` there for a proxy site).
- A site's `client_max_body_size` applies in both blocks. In `block` mode the WAF answers 413 to a body over its own inspection limit (12.5 MiB by default), see [Request bodies](/infra-collection/guide/waf/#request-bodies).
- Waf sites answer `/.noix-front-probe` with 204. It is the role's check through the WAF and never reaches the app.
- A site without `waf` is rendered exactly as before; without any waf site there is no inner listener.

## Varnish

A site with `varnish: true` is cached by the [`varnish`](/infra-collection/guide/varnish/) role on the same host. The site also needs an entry with the same `name` in `varnish_sites`; the [varnish guide](/infra-collection/guide/varnish/) covers what is cached and how to purge it.

```yaml
nginx_sites:
  - name: shop
    domains: [shop.example.test]
    user: app_prod
    php_pool: production
    root: /srv/shop/public
    varnish: true
```

- Run the roles in this order: `php`, then `varnish`, then `nginx`. The run is refused before any change while a site has `varnish: true` and nothing answers on `127.0.0.1:nginx_varnish_port`, or Varnish's key file (`/etc/varnish/noixdev-front.key`) is missing or not the one the `varnish` role creates.
- **`nginx_varnish_port` must match the `varnish` role's `varnish_port`; the two are kept in sync by hand.** Both default to `6081`.
- nginx's checks (Anubis, the rate limit, Basic auth) run first, for every request; Varnish only sees what they let through.
- On a site without the WAF, nginx waits up to `nginx_varnish_read_timeout` seconds (default `90`) for Varnish. Keep it above the `varnish` role's `varnish_connect_timeout` plus `varnish_first_byte_timeout` (`2` + `60` by default), so a page the app is too slow for gets Varnish's answer and the app gets the request once.
- While Varnish is stopped, nginx serves the site itself, uncached.
- The site's access log gets a `cache=` field at the end of each line: `HIT`, `MISS`, `PASS`, `SYNTH`, `+grace` for a stale page, `-` when Varnish did not answer.
- `PURGE` and `BAN` sent to the site's domains answer 405: they go to Varnish from the host, see [Purging and banning](/infra-collection/guide/varnish/#purging-and-banning).
- Sites without `varnish: true` are unchanged.

## IPv6

The role listens on `[::]` only when the host has an IPv6 address beyond link-local ones (`fe80::/10`). A host with only link-local IPv6 gets no `[::]` listeners. Docker's bridge gets a link-local address when its first container starts (the error pages export); ignoring it keeps the listeners from changing on the next run.

## Deploy snippets

Letting deploy users add small nginx snippets for their own site is planned and **not available yet**. The role refuses `user_includes: true` on a site, `nginx_user_includes: true` and a non-empty `nginx_include_user` with `deploy snippets are not supported yet by this version of the role`. Until then, use a site's `extra` (inside its server block) and `inner_extra` (with `waf` or `varnish`), `headers`, and `nginx_http_extra` (at `http` level). Headers go in a site's `headers`, not in `nginx_http_extra`, see [Hardening](#hardening).

## Safe config changes

Every change to the config is tested with `nginx -t` before nginx reloads. The global files and the sites are tested together, so a rate limit zone or an `nginx_http_extra` definition can leave in the same run as the site that stops using it. A config nginx rejects is never left in place: the run puts the previous files back and fails naming nginx's error, with the file and line. A reload keeps the master process and replaces the workers, so connections finish.

The role's own files are `/etc/nginx/nginx.conf`, `conf.d/00-default.conf` (the package's `conf.d/default.conf` is removed) and `/etc/nginx/noixdev/`; each site is `/etc/nginx/sites/<name>.conf`. They are overwritten on every run, so put your own config in `extra`, `inner_extra`, `headers` or `nginx_http_extra`.
