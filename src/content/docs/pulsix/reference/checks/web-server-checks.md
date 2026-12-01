---
title: "Web server checks: shared behaviour"
description: What the nginx, Apache, Caddy and PHP-FPM checks have in common - the status page URL, the login secret, what happens when a page cannot be read, and the fixed error reasons.
sidebar:
  label: Web server checks
  order: 50
---

Four checks read a web server's own status page:
[`nginx`](/pulsix/reference/checks/nginx/),
[`apache`](/pulsix/reference/checks/apache/) (Apache httpd),
[`caddy`](/pulsix/reference/checks/caddy/) and
[`phpfpm`](/pulsix/reference/checks/phpfpm/) (PHP-FPM). They report whether the server
answers, how many connections, workers or processes are busy, and how many requests it
serves. This page covers what the four share; each check's own page has its parameters,
its readings and the lines that switch its status page on.

- They run on the host's agent, on Linux, macOS and Windows, and request the page over
  HTTP or HTTPS, normally from the server on the host itself.
- Most of these pages are off by default. Until the page answers, the `….up` reading is
  0 with the reason. Each check's page has a section *Switching on the status page*.
- None of them is set up for you: add the ones you want to the hosts that run the
  server, or to a [monitoring group](/pulsix/user/monitoring/#monitoring-groups).
- They only read a page. Pulsix never changes anything in a web server, and only numbers
  from the page are reported, never its text. Names become items where a check reports
  per zone, upstream or pool.
- An agent older than these checks skips them: they show no readings until the agent is
  updated, and the rest of its checks keep running (see [Older
  agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

## The URL

Each check has a URL parameter for its page (`phpfpm` has a list, one pool per line).
The same rules apply to all of them:

- The URL starts with `http://` or `https://` and names a host. It may not contain a user
  name or password, a fragment (`#…`) or the `{address}` placeholder of the [HTTP
  check](/pulsix/reference/checks/http/). At most 500 bytes.
- The agent requests the URL exactly as written. It can name another host, but it is
  always the agent's host that sends the request.
- Left empty, the check reads its local default, which the check form shows greyed out
  in the field: `http://127.0.0.1/nginx_status`, `http://127.0.0.1/server-status?auto`,
  `http://127.0.0.1:2019/metrics`, and for `phpfpm` one pool at
  `http://127.0.0.1/status`.
- `apache` adds the query key `?auto`, and `phpfpm` adds `?json`, when the URL has no
  query key of that name. Everything else in the URL is left as written.
- Only an answer with status 200 counts as the page. Any other status is the
  [reason](#error-reasons) the page could not be read.
- Changing the URL starts the rates over, as for any edit of the check.

## Secret and TLS

Two more parameters are the same on all four checks; both are optional.

- **secret** names a secret in the host's `agent.yaml` that holds a login for HTTP basic
  authentication (`basic_auth_user` and `basic_auth_password`). Without one, no login is
  sent. A secret name is 1 to 64 characters: letters, digits, `.`, `_` and `-`. The login
  goes with every request of the check: to the `nginx` API page and the `caddy`
  upstream list too, and to every `phpfpm` pool read through a URL. The field table and an
  example are in [Secrets for the web server
  checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks).
- **verify_tls** applies to an `https` URL: whether the server's certificate is
  verified. On by default; switched off, any certificate is accepted.

A secret written for a database check is refused by these checks on purpose. Use a
secret of its own for each kind. The secret is looked up on each host the check runs on,
so a check bound to a monitoring group needs a secret of that name in the `agent.yaml` of
every host in it.

## When the page cannot be read

- **The page cannot be requested, or the answer is not the page the check expects.** The
  `….up` reading (`nginx.up`, `apache.up`, `caddy.up`, and `phpfpm.up` per pool) is
  **0**, and every other reading of it shows *collection failed* with the
  [reason](#error-reasons). For `phpfpm` this is per pool, and `phpfpm.pools_down` counts
  the pools that could not be read. A rule on `nginx.up`, `apache.up`, `caddy.up` or
  `phpfpm.pools_down` raises the alert.
- **The secret is missing.** A check whose secret is not in the host's `agent.yaml`
  shows *collection failed* on its `….up` reading (on `phpfpm.pools_down` for `phpfpm`)
  with "secret `<name>` is not defined in agent.yaml", followed in brackets by the reason
  when the whole file was refused. The check on the host page says *Secret `<name>` is
  not defined in agent.yaml on this host.* This is a configuration error: the reading is
  *unknown*, not 0.
- **A secret field is wrong.** No request is sent. The page counts as not read: `….up`
  is 0 and the other readings show "secret field `basic_auth_user` is required" or
  "secret field `<name>` is not known", never a value.
- **One reading cannot be taken.** A page that is read but leaves something out gives
  *collection failed* on that reading alone, and the rest keep reporting. Each check's
  page lists these texts. See also [When a reading cannot be
  taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).
- **Rates** (`…_per_s`) report nothing in the first round after the check starts, the
  agent restarts or the check is edited, and after the server's counters were reset: a
  restart of the server, or for `phpfpm` of the pool. The next round reports again (see
  [Rates](/pulsix/reference/checks/how-checks-work/#rates)).

## Error reasons

The reason a page could not be read is always one of a fixed set of texts, prefixed with
the plugin name, for example `nginx: connection refused`:

| Reason | Means |
|---|---|
| *connection refused* | Nothing listens at the address and port |
| *timed out* | The server did not answer within the [time limits](#time-and-size-limits) |
| *host not found* | The host name in the URL does not resolve |
| *TLS handshake failed* | Encryption could not be set up: a certificate the host does not trust or that names another host, a server without TLS behind an `https` URL, or a TLS version older than 1.2 |
| *connection failed* | The connection broke or could not be made for another reason |
| *authentication failed (HTTP 401)* | The page wants a login, and none was sent or it was refused |
| *permission denied (HTTP 403)* | The server refused the page to this client, for example because it allows other addresses only |
| *HTTP status* followed by the code | The server answered with another status, for example *HTTP status 404* for a wrong path or *HTTP status 301* for a redirect |
| *response too large* | The page is larger than the [size limit](#time-and-size-limits) |
| *unexpected response format* | The answer is not the status page of this server, for example an HTML error page or another server's page |
| *collection failed unexpectedly* | The check failed in some other way; it is shown on the `….up` reading (`phpfpm.pools_down` for `phpfpm`) |

Each check adds a few texts of its own, listed on its page, for example `caddy: HTTP
metrics are not enabled in Caddy`. The `phpfpm` check has further reasons for a pool it
[reads directly](/pulsix/reference/checks/phpfpm/#reading-a-pool-directly).

Neither the URL, nor a header, nor any text of the page is ever shown. On top of that the
agent replaces the value of every secret field with `[secret]` in anything it sends (see
[Secret values never leave the
host](/pulsix/reference/agent-configuration/#secret-values-never-leave-the-host)).

## Time and size limits

- A round, from the first request to the last answer, is limited to **10 seconds**.
- One request, from connecting to the last byte of the page, is limited to **5
  seconds**.
- When a check reads several pages, it reads them at the same time within the round:
  the status page and the two API pages of `nginx` with **api_url**, the metrics page
  and the upstream list of `caddy` with **upstreams_url**, and every pool of `phpfpm`.
- A page may be at most **4 MiB**, a `phpfpm` pool's page at most **1 MiB**. A larger
  one reads *response too large*. Some pages have tighter bounds of their own, and a page
  beyond them reads *unexpected response format*: the `nginx` status page 4 KiB, the
  `apache` status page 1 MiB, and one line of the metrics `caddy` reads 64 KiB.

## Good to know

- **Redirects are not followed.** A `301` or `302` shows as *HTTP status 301* or *HTTP
  status 302*. Write the URL as the server serves it, for example with the `https` scheme
  when the server redirects to it.
- **Proxy settings are ignored.** The agent does not use `HTTP_PROXY`, `HTTPS_PROXY` or
  `NO_PROXY` for these checks, so the login never goes to a proxy.
- **The page of a public site is a risk.** Nobody but the monitoring agent should read
  it. Restrict it to local requests as each check's page shows, or require a login and
  give the check a secret.
- **TLS.** An `https` URL needs TLS 1.2 or newer, and a certificate the host trusts
  unless **verify_tls** is off. A page on `127.0.0.1` over `https` fails verification
  when the certificate names a different host: use the name in the certificate in the
  URL, or switch **verify_tls** off. The login is sent over plain `http` as it is, so use
  an `https` URL whenever the page is not on the same host.
- **Watching a web server from another host.** Run the agent on a host that can reach
  it and put the server's address in the URL. The web server does not need an agent of
  its own.
- **In the server's log.** Every request carries the user agent `pulsix-agent` and uses
  a connection of its own, which is closed after the answer.
- **Rules apply to every key.** A rule on `nginx.up` judges every `nginx` check, and
  likewise for the other three. A second server of the same kind on one host can use any
  other key and is judged by the same rules (see [Rules and
  keys](/pulsix/reference/checks/how-checks-work/#rules-and-keys)).
- **Checks defined on the host.** A web server check can also live in the host's
  `agent.yaml` under `checks:`, next to its secret (see [Checks defined on the
  host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host)).

## Related pages

- [nginx check](/pulsix/reference/checks/nginx/)
- [Apache check](/pulsix/reference/checks/apache/)
- [Caddy check](/pulsix/reference/checks/caddy/)
- [PHP-FPM check](/pulsix/reference/checks/phpfpm/)
- [Secrets for the web server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks)
- [Watching web servers](/pulsix/user/monitoring/#watching-web-servers)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
