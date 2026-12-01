---
title: Caddy check
description: The caddy check reads Caddy's metrics page and reports whether the server answers, its requests in flight, its request and 5xx rates, and the health of each reverse-proxy upstream.
sidebar:
  label: Caddy
  order: 53
---

The `caddy` check reads Caddy's metrics page and reports whether the server answers,
the requests it is serving right now, and the request and 5xx rates. With the admin
endpoint's upstream list it also reports each reverse-proxy upstream: healthy or not,
requests in flight and failures. It runs on the host's agent and is not set up for new
organizations. Name in the check form's plugin picker: *Caddy*.

What the four web server checks share — the URL rules, the login secret, what happens
when the page cannot be read, the error reasons and the time and size limits — is on
[Web server checks](/pulsix/reference/checks/web-server-checks/).

## When to use it

- To know that Caddy answers on the host itself, apart from an outside [HTTP
  check](/pulsix/reference/checks/http/) that also depends on the network and DNS.
- To follow requests per second and notice a rise in answers with a 5xx status.
- With **upstreams_url**, to hear when a reverse-proxy backend turns unhealthy.

The check only reads the pages. It does not report per site or per route, and never
reports the pages' text.

## Platforms

Linux, macOS and Windows; the check behaves the same everywhere. It needs Caddy 2.6 or
newer. The admin endpoint serves the metrics page by default, but the request readings
exist only when the HTTP metrics are switched on in Caddy (see [Switching on the status
page](#switching-on-the-status-page)).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, the hosts or
groups it is bound to, on or off) are described in [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `url` | Metrics URL | text | `http://127.0.0.1:2019/metrics` | An `http://` or `https://` URL with a host; no user name, password, fragment or `{address}`; at most 500 bytes |
| `secret` | Secret (optional) | text | none (no login) | The name of a secret in the host's `agent.yaml`: 1 to 64 letters, digits, `.`, `_` or `-` |
| `verify_tls` | Verify the TLS certificate | on/off | on | on or off |
| `upstreams_url` | Upstream list URL (optional) | text | none (the list is not read) | As for `url`; for example `http://127.0.0.1:2019/reverse_proxy/upstreams` |

- **url** is the metrics page: the admin endpoint's `/metrics` by default. A `metrics`
  handler served by a site works as well. See [The
  URL](/pulsix/reference/checks/web-server-checks/#the-url).
- **secret** and **verify_tls** are described under [Secret and
  TLS](/pulsix/reference/checks/web-server-checks/#secret-and-tls). The login is sent to
  the metrics page and to the upstream list.
- **upstreams_url** switches on the [upstream readings](#upstreams). Leave it empty when
  Caddy proxies to nothing you want to watch.

### In the web interface

Add a check with the plugin *Caddy* to the hosts that run Caddy, or to a monitoring
group. With the HTTP metrics on and the admin endpoint at its default address, no field
needs a value. To watch the upstreams as well:

- Key: `caddy`
- Metrics URL: empty (the admin endpoint)
- Upstream list URL (optional): `http://127.0.0.1:2019/reverse_proxy/upstreams`

### In agent.yaml

The check can also be defined on the host itself, under `checks:` in `agent.yaml` (see
[Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host) for the rules):

```yaml
checks:
  local-caddy:
    plugin: caddy
    interval_seconds: 60
    params:
      url: http://127.0.0.1:2019/metrics
      upstreams_url: http://127.0.0.1:2019/reverse_proxy/upstreams
```

Add `secret: <name>` when the pages need a login.

### Secret

Optional. When the pages ask for a login (HTTP basic authentication), a secret in the
host's `agent.yaml` holds it and **secret** names it:

```yaml
secrets:
  status-login:
    basic_auth_user: pulsix
    basic_auth_password: "correct horse battery staple"
```

`basic_auth_user` is required, `basic_auth_password` may be empty, and other fields are
refused. The full reference is [Secrets for the web server
checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `caddy.up` | the host | 1 or 0 | 1 when the metrics page was read, 0 when not |
| `caddy.requests_in_flight` | the host | count | Requests being served right now |
| `caddy.requests_per_s` | the host | per second | Requests per second |
| `caddy.errors_5xx_per_s` | the host | per second | Answers with a status of 500 to 599 per second |

- **How requests are counted.** Caddy counts a request once for every handler it passes
  through. The check takes the largest count among the handlers of a server, which is
  the outermost one and sees every request, and adds the servers up.
- **The HTTP metrics must be on.** Without them `caddy.up` is 1 and the other three show
  *collection failed* with "HTTP metrics are not enabled in Caddy".
- **A page served by a site.** When the metrics page is served by a site's `metrics`
  handler instead of the admin endpoint, the agent's own request is counted too, so
  `caddy.requests_in_flight` is at least 1.
- **Rates.** The two rates report nothing in the first round and after Caddy's counters
  were reset, for example by a restart or a reload that drops a handler (see
  [Rates](/pulsix/reference/checks/how-checks-work/#rates)).
- When the metrics page cannot be read, `caddy.up` is 0 and the other three show
  *collection failed* with the reason.

### Upstreams

With **upstreams_url** set to the admin endpoint's upstream list, each reverse-proxy
upstream becomes an item `upstream:<address>`. Without **upstreams_url** these readings
are not asked for.

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `caddy.admin_up` | the host | 1 or 0 | 1 when the upstream list was read, 0 when not |
| `caddy.upstreams_unhealthy` | the host | count | Reported upstreams that Caddy considers unhealthy |
| `caddy.upstreams_unreported` | the host | count | Upstreams left out beyond 64 |
| `caddy.upstream_healthy` | each upstream (`upstream:<address>`) | 1 or 0 | 1 when healthy, 0 when not |
| `caddy.upstream_requests` | each upstream | count | Requests in flight to it |
| `caddy.upstream_fails` | each upstream | count | Failures currently counted against it |

- **At most 64.** Upstreams are taken in address order, each address once; those beyond
  the 64th, and any whose item name would be longer than 512 bytes or contain a control
  character, count in `caddy.upstreams_unreported`.
- **Health comes from the metrics page** the check already reads, so it only means
  something when active or passive health checks are configured in Caddy. Failures are
  counted only with passive health checking (`fail_duration`). An upstream the metrics
  page says nothing about reads "not reported by the server" on `caddy.upstream_healthy`;
  when that is true of every reported upstream, `caddy.upstreams_unhealthy` reads the
  same.
- **Dynamic upstreams.** Upstreams whose addresses come from a dynamic source (DNS
  lookups, service discovery) appear as new items whenever their addresses change, count
  toward the host's item limit until they expire (see
  [Items](/pulsix/reference/checks/how-checks-work/#items)), and read "not reported by
  the server" for health.
- **The two sources fail apart.** When the upstream list cannot be read,
  `caddy.admin_up` is 0, `caddy.upstreams_unhealthy` and `caddy.upstreams_unreported`
  show the reason, and so does every reading of the upstreams the check reported before;
  `caddy.up` keeps reporting. When the metrics page cannot be read, `caddy.up` is 0, and
  `caddy.upstream_healthy` and `caddy.upstreams_unhealthy` show its reason while the
  request and failure counts of each upstream keep reporting.
- An agent older than these readings ignores **upstreams_url** and reports the metrics
  page only (see [Older agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

## Switching on the status page

The admin endpoint listens on `localhost:2019` by default and serves `/metrics`. The HTTP
request metrics must be switched on in the global options block of the Caddyfile. How
depends on the version. Reload Caddy afterwards.

Caddy 2.6 to 2.8:

```caddyfile
{
    servers {
        metrics
    }
}
```

Caddy 2.9 and newer:

```caddyfile
{
    metrics
}
```

To serve the page from a site instead, add a `metrics` handler bound to local requests:

```caddyfile
:8081 {
    bind 127.0.0.1
    metrics /metrics
}
```

and use `http://127.0.0.1:8081/metrics` as **url**. The upstream list is served by the
admin endpoint only.

## Default rules

No default rules. Rules you might add:

- `caddy.up < 1` — Caddy does not answer on its metrics page; critical.
- `caddy.errors_5xx_per_s > 1` — Caddy answers with server errors; warning, for example
  for 5 minutes.
- `caddy.upstreams_unhealthy > 0` — a reverse-proxy upstream is unhealthy; warning. A
  good first rule when **upstreams_url** is set.

## Errors

The reasons a page cannot be read are listed under [Error
reasons](/pulsix/reference/checks/web-server-checks/#error-reasons), for example `caddy:
connection refused`. For this check in particular:

- *HTTP metrics are not enabled in Caddy* — on the three request readings; switch the
  metrics on as shown above.
- *not reported by the server* — on `caddy.upstream_healthy` (and
  `caddy.upstreams_unhealthy`): the metrics page has no health figure for the upstream.
  Configure health checks in Caddy.
- *unexpected response format* — the metrics page is not in the metrics format (for
  example an HTML page), is empty, or has a line of the request metrics longer than
  64 KiB; for
  **upstreams_url**, the answer is not the upstream list.
- *connection refused* on the default URL — the admin endpoint is switched off or
  listens elsewhere; set **url** to where it listens.

## Examples

**Caddy as a reverse proxy.** Switch the HTTP metrics on, add a check with the plugin
*Caddy*, set **upstreams_url** to `http://127.0.0.1:2019/reverse_proxy/upstreams`, and
configure health checks for the `reverse_proxy`. Add `caddy.up < 1` (critical) and
`caddy.upstreams_unhealthy > 0` (warning).

**A site's metrics handler.** With the admin endpoint off, serve the metrics on
`127.0.0.1:8081` as shown above and set **url** to `http://127.0.0.1:8081/metrics`.

## Related pages

- [Web server checks: shared behaviour](/pulsix/reference/checks/web-server-checks/)
- [Watching web servers](/pulsix/user/monitoring/#watching-web-servers)
- [Secrets for the web server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks)
- [Items and decisions](/pulsix/user/items/)
- [HTTP check](/pulsix/reference/checks/http/)
- [Rules and states](/pulsix/user/rules-and-states/)
