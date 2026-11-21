---
title: varnish
description: The varnish role installs Varnish Cache from Varnish Software's repository as a cache in front of the nginx role's sites, with profiles for Shopware 6.7 and TYPO3, stale pages while the app is down and per-site purges.
sidebar:
  order: 30.5
---

The `varnish` role installs Varnish Cache of one series from Varnish Software's repository and puts it between the [`nginx`](/infra-collection/guide/nginx/) role's sites and their app. Under traffic peaks Varnish answers the pages it has, so PHP only builds what is new. Several customers can share one host: every site has its own objects, and a purge or ban acts on one site only, with that site's own token. A run with nothing to do changes nothing.

**Fresh servers only, Ubuntu 24.04 and 26.04.** On any other release the run stops before it changes anything. An installed Varnish that is Ubuntu's, or of another series than `varnish_version`, is refused before any change.

The cache is an optimization, never a gate: what Anubis, the rate limit, Basic auth and the WAF check is still checked for every request, and a stopped Varnish never takes a site down.

## How a request flows

```
visitor → nginx (TLS, Anubis, rate limit, Basic auth) → WAF (if on) → Varnish → nginx's inner server → the app
```

- Varnish listens on `127.0.0.1:6081` only. Apart from [purges and bans](#purging-and-banning), it answers nginx and nothing else: the role creates a key once per host (`/etc/varnish/noixdev-front.key`, root only), and nginx sends it with every request of a cached site. Any other process on the host that talks to the port gets 403, so another customer's app on the same host cannot fill your site's cache with its own pages. The one exception is one internal check of the nginx role, which Varnish answers itself; it never reaches an app and is never cached.
- nginx tells Varnish which site a request is for. Varnish never needs the site's domains; it uses the site's `name`.
- What Varnish does not have, it asks nginx's inner server for (`127.0.0.1:8931`), which runs the site's PHP, static files or proxy as before.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `varnish_sites` | `[]` | The complete list of cached sites, see [Sites](#sites). |
| `varnish_version` | `"9.1"` | The series, `major.minor`. Quote it. |
| `varnish_port` | `6081` | The port on `127.0.0.1` Varnish listens on. |
| `varnish_memory` | `512M` | The size of the cache in memory (a number and `k`, `m` or `g`). When it is full, the least recently used objects make room. |
| `varnish_transient_memory` | `128M` | Memory for short-lived and uncacheable answers, so they cannot grow without limit. |
| `varnish_grace_healthy`, `varnish_grace_sick` | `30`, `21600` | Seconds a stale page is served while the app is healthy, and while it is down. See [Stale pages](#stale-pages-and-health-checks). |
| `varnish_strip_cookies` | analytics, tracking and Anubis cookies | Cookies removed from every request before the cache decides, see [Cookies](#cookies-and-consent). |
| `varnish_backend_port` | `8931` | nginx's inner server. |
| nginx: `varnish` (per site), `nginx_varnish_port` | `false`, `6081` | The switch in the nginx site, and the port nginx sends it to. Keep `nginx_varnish_port` equal to `varnish_port`. |
| nginx: `nginx_varnish_read_timeout` | `90` | Seconds nginx waits for Varnish's answer on a site without the WAF; keep it above `varnish_connect_timeout` plus `varnish_first_byte_timeout`, see [Enabling a site](#enabling-a-site). |

All variables: [varnish in the reference](/infra-collection/reference/variables/#varnish).

## Enabling a site

A site is cached when two things are true: its nginx site has `varnish: true`, and `varnish_sites` has an entry with the same `name`. Run the roles in this order on the host: `php`, then `varnish`, then `nginx` (with the [WAF](#with-the-waf): `php`, `varnish`, `waf`, `nginx`). nginx reads the key Varnish created, and checks that Varnish answers.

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
    - role: noixdev.infra.varnish
      vars:
        varnish_sites:
          - name: shop
            profile: shopware
            purge_token: "{{ vault_varnish_shop_token }}"
            health_path: /health
            health_host: shop.example.test
    - role: noixdev.infra.nginx
      vars:
        nginx_acme_email: admin@example.test
        nginx_sites:
          - name: shop
            domains: [shop.example.test]
            user: app_prod
            php_pool: production
            root: /srv/shop/public
            varnish: true
```

- The nginx run is refused before any change while a site has `varnish: true` and nothing answers on `127.0.0.1:nginx_varnish_port`, or the key file is missing: run the `varnish` role first.
- A site with `varnish: true` that is missing from `varnish_sites` is not cached: every request goes through Varnish to the app, cleaned as for a cached site (the host name in lower case without a port, the [tracking parameters](#tracking-parameters) of every profile removed, the query sorted); its cookies stay. A `varnish_sites` entry without an nginx site does nothing.
- Sites without `varnish: true` are not touched; their config stays exactly as it was.
- While Varnish is stopped, nginx serves the site from the inner server itself, uncached (with the WAF, the WAF does, see [With the WAF](#with-the-waf)). Anubis, the rate limit and Basic auth stay in place.
- On a site without the WAF, nginx waits up to `nginx_varnish_read_timeout` seconds (default 90) for Varnish. Keep it above Varnish's backend timeouts (`varnish_connect_timeout` plus `varnish_first_byte_timeout`): then a page the app is too slow for gets Varnish's answer (an error, or a stale page), and the app gets the request once.
- WebSocket connections of a cached site go through Varnish straight to the app; they are never cached.
- A location in the nginx site's `inner_extra` with its own `proxy_set_header` or `fastcgi_param` must set `proxy_set_header X-Noix-Front "";` (or `fastcgi_param HTTP_X_NOIX_FRONT "";`) itself. Otherwise Varnish's key reaches that app, and with it the app could fill the cache of every other site on the host. An `inner_extra` location without its own gets none of the `proxy_set_header` or `fastcgi_param` lines of `nginx_http_extra`: the site's inner server sets its own.
- `PURGE` and `BAN` sent to the site's domains are answered by nginx with 405; they never reach Varnish that way (see [Purging and banning](#purging-and-banning)).

## Sites

`varnish_sites` is the **complete** list. A site that leaves it is no longer cached, and its purge token stops working at once (see [Limits](#limits)).

| Key | Default | Meaning |
|---|---|---|
| `name` | required | The nginx site's name; `^[a-z0-9_-]+$`, at most 64 characters, unique. |
| `profile` | `generic` | `generic`, `shopware` or `typo3`, see [Profiles](#profiles). |
| `purge_token` | required | At least 32 characters of `A-Z`, `a-z`, `0-9`, `.`, `_`, `~` and `-`. Every site needs its own. Keep it in a vault. |
| `microcache` | `0` | Seconds, `0` to `300`; `0` is off. Not with `shopware`. See [Microcache](#microcache). |
| `health_path` | `""` | A path the role checks the app's health with, such as `/health`; empty for none. |
| `health_host` | `""` | The host name the health check asks for; required with `health_path`. |
| `debug_header` | `false` | Adds `X-Cache` to the site's answers, see [Reading the cache status](#reading-the-cache-status). |
| `strip_cookies` | `[]` | More cookie names removed for this site, on top of `varnish_strip_cookies`; a trailing `*` means "starts with". |

Every setting is checked before any change: an unknown key, a malformed or repeated name, an unknown profile, a missing, short or malformed token, two sites with the same token, a microcache outside `0` to `300` or set with `shopware`, a `health_path` that does not start with `/` or has spaces, quotes or backslashes, a `health_path` without `health_host` (or the other way round), and a malformed memory size all stop the run with a message that names the entry. Tokens never appear in the output.

## What is cached

**The app decides.** Varnish stores an answer only when the app makes it cacheable: `Cache-Control` with `max-age` or `s-maxage`, or an `Expires` header, and no `private`, `no-cache` or `no-store`. It keeps the answer for the app's time (`s-maxage` before `max-age`). The `Cache-Control` the browser gets is the one the app sent (the `shopware` profile excepted, see below).

**A page without caching headers is not cached.** A response with no `max-age` or `s-maxage` in `Cache-Control` and no `Expires` goes to the app every time, unless the site sets a [microcache](#microcache). Many apps send no such headers by default: check what yours sends before you expect hits.

**Never stored**, whatever the app or the microcache says:

- responses with `Set-Cookie` (a session start is never handed to the next visitor);
- 5xx responses;
- responses with `Vary: *`.

For such an answer, Varnish sends the requests for that URL straight to the app for the next 10 seconds, without making them wait for each other.

**Requests that always go to the app:** methods other than `GET` and `HEAD`, requests with an `Authorization` header (nginx passes a visitor's Basic auth credentials on, so a logged-in visitor of a Basic auth site is never served from the cache), and, outside the `shopware` profile, every request that still has a cookie after the cookies of [Cookies and consent](#cookies-and-consent) are removed.

**One object per page and site.** Two sites never share an object, even for the same URL. The host name counts in lower case and without a port, and the query string counts sorted and without the [tracking parameters](#tracking-parameters).

**The app never sees what is removed**, on cached pages or not: the tracking parameters are removed from every request, and the stripped cookies from a listed site's requests (on a `generic` site from every request, `POST` included). An app that reads them on the server, to attribute an order to a campaign for example, gets none of them; keep such cookies out of `varnish_strip_cookies` and `strip_cookies`.

Many visitors asking for the same missing page at once cause one request to the app; the others wait for its answer.

### Cookies and consent

Before the cache decides, the role removes the cookies of `varnish_strip_cookies` and of the site's `strip_cookies` from the request. The app never sees them. The defaults are analytics and tracking cookies that only the browser's scripts read, and Anubis's own cookies (Anubis has checked the request in nginx already):

- Google Analytics and Ads: `_ga`, `_ga_*`, `_gid`, `_gat*`, `_gcl_*`;
- Meta: `_fbp`, `_fbc`;
- Matomo: `_pk_*`, `mtm_*`;
- Hotjar: `_hj*`;
- Microsoft: `_uetsid`, `_uetvid`, `_clck`, `_clsk`;
- Anubis: `techaro.lol-anubis-auth*`, `techaro.lol-anubis-cookie-verification*`, `techaro.lol-anubis-original-referer*`.

A trailing `*` means "starts with"; every other name matches as a whole.

**Consent cookies are not stripped by default.** Cookiebot, Usercentrics, Borlabs, Klaro and the like store the visitor's choice in a cookie. Removing it is right only when the app reads consent in the browser. An app that decides on the server, by the consent cookie, whether a page carries tracking would otherwise hand a page with tracking to a visitor who said no. The role cannot know which kind your app is, so it leaves them. A visitor with a consent cookie therefore gets every page from the app, and the hit rate stays low. When you know your app reads consent in the browser only, add the cookie to the site:

```yaml
varnish_sites:
  - name: portal
    purge_token: "{{ vault_varnish_portal_token }}"
    strip_cookies: [CookieConsent, borlabs-cookie]
```

### Tracking parameters

Query parameters that only the browser's scripts read are removed from the URL before the cache lookup, so `/?utm_source=newsletter` and `/` are one page. Only whole parameter names match.

- **Every profile:** a common list of names no app uses for its content, such as `utm_source`, `utm_medium`, `utm_campaign`, `gclid`, `fbclid`, `msclkid`, `mtm_campaign`, `pk_campaign` and `_ga`.
- **`shopware` sites, in addition:** the rest of Shopware's list, short names such as `kw`, `pa`, `si`, `pp` and `campaignid`. They are left alone on other sites, where an app may use `kw` for a search term or `pp` for a page.

The full lists are `varnish_tracking_parameters_common` and `varnish_tracking_parameters_shopware` in the role's `vars/main.yml`.

## Profiles

### generic

For any app. The rules of [What is cached](#what-is-cached) apply as they are: any cookie left after stripping passes, and only what the app makes cacheable is stored.

### typo3

Like `generic`. TYPO3's session cookies (`fe_typo_user` of a logged-in visitor, `be_typo_user` of an editor) always pass, even if `strip_cookies` names them. The page tags of the response's `X-Cache-Tags` header are kept for [bans by tag](#purging-and-banning). See [TYPO3](#typo3-1) for the app's side.

### shopware

Shopware 6.7's own Varnish rules, in the role's frame. Unlike the other profiles, a cookie does not make a request pass:

- a page is stored per Shopware context (the `sw-cache-hash` cookie or header, else the currency of `sw-currency`), not per session;
- a logged-in visitor or one with a filled cart does not get a stored page that Shopware marked as changing for that state;
- `/checkout`, `/account`, `/admin` and `/api` always go to the shop;
- `/media`, `/thumbnail`, `/theme` and `/bundles` are one object for every visitor, without cookies;
- the cart widget of a visitor without a cart is answered by Varnish;
- ESI fragments and Shopware's bypass header work as in Shopware's own setup;
- browsers get `Cache-Control: no-store` for pages that the shop did not mark `private`, outside the asset paths (`/theme`, `/media`, `/thumbnail`, `/bundles`) and the Store API (`/store-api`), which keep the shop's, so a browser never keeps a page that a purge would change.

**Set-Cookie is never stored, on shop pages too.** Shopware's own Varnish setup removes `Set-Cookie` from cacheable pages and stores them. This role does not: with several customers on one host, a stored cookie would hand one visitor's session to the next. A shop that sets cookies on otherwise cacheable pages (a session started on the first visit, for example) therefore gets fewer hits than Shopware's own Varnish setup would give: each such answer goes to the shop and is not stored. Check with the [cache status](#reading-the-cache-status) which pages hit.

`microcache` is refused with `shopware`: a shop must not serve stale carts or prices.

## Shopware 6.7

Turn on Shopware's reverse proxy cache with xkey tags, pointed at the site's own credentials (in `config/packages/shopware.yaml`):

```yaml
shopware:
  http_cache:
    reverse_proxy:
      enabled: true
      use_varnish_xkey: true
      hosts:
        - 'http://shop:<token>@127.0.0.1:6081'
```

and in the shop's `.env`:

```bash
SHOPWARE_HTTP_CACHE_ENABLED=1
SYMFONY_TRUSTED_PROXIES=127.0.0.1
```

- `shop` is the site's `name` and `<token>` its `purge_token`. The token's characters need no escaping in the URL.
- Shopware then purges changed products and categories by their tags and clears the whole site with a ban of `/`.
- The hops in front of the shop are all on `127.0.0.1`, and nginx hands PHP the visitor's address and scheme itself. Do not set `SYMFONY_TRUSTED_PROXIES=REMOTE_ADDR`: it would trust the forwarded headers of whoever connects.

## TYPO3

With the extension [nxvarnish](https://github.com/netlogix/nxvarnish):

- set `varnishHost` in the extension's configuration (Admin Tools → Settings → Extension Configuration) to `http://portal:<token>@127.0.0.1:6081`, with the site's `name` and `purge_token`;
- set `config.sendCacheHeaders = 1` in the site's TypoScript, so TYPO3 sends `Cache-Control` with a lifetime for its cacheable pages. Without it TYPO3 sends no caching headers and nothing is cached.

nxvarnish tags each page in `X-Cache-Tags` and, when content changes, bans by those tags (`.*` for all) on that site.

## Microcache

`microcache: <seconds>` (1 to 300) caches anonymous pages for a short time even when the app does not allow it. Under a peak, ten seconds of microcache turn thousands of requests into one per URL every ten seconds.

It applies to a `GET` or `HEAD` without any cookie left after stripping and without `Authorization`, whose answer is a 200, 301 or 404 that the app did not make cacheable: no `max-age`, `s-maxage` or `Expires`, or `private`, `no-cache` or `no-store`. Such an answer is kept for `microcache` seconds.

What it does not do:

- it never stores an answer with `Set-Cookie`, a 5xx or `Vary: *`, nor one with `Surrogate-Control: no-store`, a header meant for the cache itself; the app's `Cache-Control` (`private`, `no-cache`, `no-store`) does not keep an answer out;
- it never shortens what the app made cacheable: those pages keep the app's time;
- it gets **no stale time**: once the microcache seconds are over, the page comes from the app again, also while the app is down;
- it is not available with `shopware`.

Use it only when a page is the same for every visitor without a cookie. An app that shows something per visitor without a cookie (by address, say) would show one visitor's page to the next for those seconds.

## Stale pages and health checks

A stored page stays in the cache for 6 hours beyond its own time (`varnish_grace_sick`). How much of that is used depends on the app's health:

- **While the app is healthy**, a page up to 30 seconds past its time (`varnish_grace_healthy`) is served at once and refreshed in the background. A visitor never waits for the refresh.
- **While the app is down**, stale pages are served for up to 6 hours.
- A background refresh that fails (a 5xx, or no answer) is dropped, and the stale page stays.

Whether the app is down is known only for a site with `health_path`: Varnish asks for `health_path` with `health_host` as the host name every 5 seconds, through nginx and the app, so a stopped PHP pool counts as down, not just a stopped nginx. Only a 200 counts as healthy, and the site is down after 3 failures of the last 5 checks. The check says it comes over HTTPS, so the app does not redirect it. Without `health_path` the site always counts as healthy, and only the 30 seconds apply.

A page with a [microcache](#microcache) gets no stale time.

## Purging and banning

Invalidation goes straight to Varnish on `127.0.0.1:6081`, from the host itself, never through nginx: a deploy runs it on the host (`ssh web.example.test curl ...`). Every request needs the site's `name` and `purge_token`, in one of two ways:

- **Basic auth** with the user set to the site's name and the password set to its token, as `curl -u shop:<token>` and a URL with `shop:<token>@` send it. The header must start with exactly `Basic ` (lower-case `basic` is refused);
- **the headers** `X-Noix-Site: shop` and `X-Purge-Token: <token>`.

Each request acts on that site's objects only, whatever the URL's host says:

| Request | Removes |
|---|---|
| `PURGE <url>` | That URL, on every domain of the site and in every variant. The URL is cleaned like a visitor's ([tracking parameters](#tracking-parameters), sorted query). |
| `PURGE` with `xkey: <tag> <tag>` | The objects the app tagged with any of the tags in its `xkey` response header (Shopware with `use_varnish_xkey`). |
| `BAN <regex>` | The objects whose URL matches the regex; `BAN /` is the whole site. |
| `BAN` with `X-Cache-Tags: <regex>` | The objects whose `X-Cache-Tags` match the regex (TYPO3 with nxvarnish); `.*` is the whole site. |

```bash
# the whole site, after a deploy
curl -u shop:<token> -X BAN http://127.0.0.1:6081/

# one page
curl -u shop:<token> -X PURGE 'http://127.0.0.1:6081/products/42?color=red'

# every URL that contains /products/
curl -u shop:<token> -X BAN http://127.0.0.1:6081/products/

# by tag
curl -u shop:<token> -X PURGE -H 'xkey: product-42 category-7' http://127.0.0.1:6081/
curl -u portal:<token> -X BAN -H 'X-Cache-Tags: ;pages_12;' http://127.0.0.1:6081/

# with the headers instead of Basic auth
curl -H 'X-Noix-Site: shop' -H 'X-Purge-Token: <token>' -X BAN http://127.0.0.1:6081/
```

`-u` and `-H` put the token on the command line, where other users of the host can see it in the process list. On a shared host, read it from a file only root can read: `curl --netrc-file /root/.varnish-shop -X BAN http://127.0.0.1:6081/`, with the line `machine 127.0.0.1 login shop password <token>` in that file.

The answers:

| Status | When |
|---|---|
| 200 | Purged or banned. |
| 400 | Invalid input: a regex with characters outside `A-Za-z0-9_.:;,\|/*+?^$()[]{}\-` or longer than 1024, a tag outside `A-Za-z0-9_.:-` or longer than 256 (tags one space apart), a URL with a quote, backslash or space, or an empty `xkey` or `X-Cache-Tags`. |
| 401 | Missing or wrong credentials, and a site that is not (or no longer) in `varnish_sites`. |
| 403 | The request came through nginx or the WAF: invalidation goes straight to Varnish from the host. nginx itself answers `PURGE` and `BAN` on a cached site's domains with 405 before they get that far. |

### Limits

- **All bans share one list.** Every `BAN` and every `PURGE` of a URL adds an entry to the one ban list Varnish keeps for every site of the host; it checks stored objects against the list in the background and drops entries once nothing older is left to check. Frequent bans (one per saved record, a deploy every minute) grow the list and cost every site on the host. Prefer `PURGE` by tag for single changes; it does not use the list.
- **A removed site's objects stay in memory until they expire** (their own time plus 6 hours, or until memory runs short). They are never served again, since the site's requests now pass, but its token stops working at once, so they can no longer be banned either. **Ban the whole site before you remove it** from `varnish_sites`.

## Reading the cache status

Each cached site's access log, `/var/log/nginx/<name>.access.log`, has a `cache=` field at the end of the line:

| Value | Meaning |
|---|---|
| `HIT` | From the cache. |
| `MISS` | Not in the cache; the app answered and the answer may now be stored. |
| `PASS` | Not cacheable: it went to the app (a cookie, a POST, `private`, `Set-Cookie` ...). |
| `SYNTH` | Answered by Varnish itself (an error, or the Shopware cart widget). |
| `...+grace` | A stale page was served, for example `HIT+grace` while the app is down. |
| `-` | No status came back: Varnish was stopped and nginx (or the WAF's fallback) served the site from the inner server, or the WAF refused the request before it reached Varnish. |

```bash
awk '{print $NF}' /var/log/nginx/shop.access.log | sort | uniq -c
```

The status never reaches visitors, unless the site sets `debug_header: true`: then every answer carries `X-Cache` with the same value (`curl -sI https://shop.example.test/ | grep -i x-cache`). Everyone sees it, so turn it off again after testing.

## With the WAF

The WAF sits before Varnish, so every request is inspected before the cache answers it, and a request the WAF blocks (in its `block` mode) never reaches the cache. A site with both has `waf: true` and `varnish: true` in nginx. The WAF's site points its `backend` at Varnish and its `backend_fallback` at nginx's inner server:

```yaml
waf_sites:
  - name: shop
    domains: [shop.example.test]
    backend: http://127.0.0.1:6081
    backend_fallback: http://127.0.0.1:8931
```

nginx cannot see the WAF's settings, so the two are kept in sync by hand. If Varnish is down, the WAF falls back to the app directly, with no cache, and still inspects every request.

- Run the roles as `php`, `varnish`, `waf`, `nginx`: nginx checks that both the WAF and Varnish answer before it changes anything.
- The WAF passes on what nginx tells Varnish (which site a request is for, and the host's key), so the cache works behind it as without it; the key never appears in the WAF's logs or reports.
- The WAF waits up to an hour for an answer, so Varnish's own timeouts and grace decide what visitors get; the WAF switches to the app directly only when Varnish refuses the connection.
- The `cache=` field works as without the WAF: Varnish's status comes back through the WAF. It is `-` for a request the WAF blocked, and while the WAF falls back because Varnish is down.

## Installing and updating

The role adds Varnish Software's repository with its signing key (the fingerprint must match `varnish_apt_key_fingerprint`), pins `varnish` and `varnish-modules` to the series of `varnish_version` (Ubuntu's own packages of these names are never installed), and adds the repository to unattended-upgrades, so updates within the series arrive on their own. A new series is a deliberate step: the pin and the refusal of another installed series keep a run from moving it. Without the repository's package lists the install fails; it never falls back to Ubuntu's `varnish`.

- A change to the cache rules (a site, a cookie list, the backend, the grace times) is compiled first. One that does not compile fails the run before the running one is touched. Otherwise it is loaded without a restart, and the cache is kept.
- A change of `varnish_port`, `varnish_admin_port` or the memory sizes restarts Varnish, and the cache starts empty.
- Delete `/etc/varnish/noixdev-front.key` to get a new key on the next run. Run `varnish` and `nginx` back to back then: until nginx has the new key, Varnish answers every request of the cached sites with 403 (`cache=SYNTH` in the log); nginx does not fall back on a 403.

## Gotchas

- **Only what the app allows.** A site with no hits usually has an app that sends no `max-age`, sends `private`, or sets a cookie on every page. Read the `cache=` field first.
- **Basic auth sites are not cached for their visitors**: nginx passes the visitor's `Authorization` on to Varnish, so every logged-in request goes to the app. Addresses in `basic_auth.allow` send no credentials: their requests can be cached, and the cached pages go to visitors nginx let in, never to anyone else.
- **Grace means a page may be up to 30 seconds old** after its time ends, while it is refreshed. Purge after a deploy when old pages matter.
- **Memory is shared.** All sites of the host share `varnish_memory`; a large site pushes out the less used pages of the others.
- **The tokens live in Varnish's config on the host**, readable by root and Varnish only. Treat a site's token like a deploy key: whoever has it can empty that site's cache.
