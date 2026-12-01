---
title: nginx check
description: The nginx check reads the server's stub_status page and reports whether nginx answers, its connections and its request rate, and with nginx Plus each server zone and upstream.
sidebar:
  label: nginx
  order: 51
---

The `nginx` check reads nginx's own status page (`stub_status`) and reports whether the
server answers, its connections by state, and the request, accept and drop rates. With
nginx Plus it can also read the API and report each server zone and each upstream. It
runs on the host's agent and is not set up for new organizations. Name in the check
form's plugin picker: *nginx*.

What the four web server checks share — the URL rules, the login secret, what happens
when the page cannot be read, the error reasons and the time and size limits — is on
[Web server checks](/pulsix/reference/checks/web-server-checks/).

## When to use it

- To know that nginx answers on the host itself, apart from an outside [HTTP
  check](/pulsix/reference/checks/http/) that also depends on the network and DNS.
- To see how busy the server is: open, reading, writing and waiting connections, and
  requests per second.
- To notice nginx refusing clients: `nginx.connections_dropped_per_s` above 0.
- With nginx Plus, to watch each server zone (requests, 4xx and 5xx answers, traffic)
  and each upstream (servers up and unavailable, failures).

The check only reads the page. It does not report per site (virtual host) without
nginx Plus, and never reports the page's text.

## Platforms

Linux, macOS and Windows; the check behaves the same everywhere. It needs nginx with the
`stub_status` module, which the usual packages include. The page is off until you switch
it on (see [Switching on the status page](#switching-on-the-status-page)). The zone and
upstream readings need nginx Plus with its API.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, the hosts or
groups it is bound to, on or off) are described in [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `url` | Status page URL | text | `http://127.0.0.1/nginx_status` | An `http://` or `https://` URL with a host; no user name, password, fragment or `{address}`; at most 500 bytes |
| `secret` | Secret (optional) | text | none (no login) | The name of a secret in the host's `agent.yaml`: 1 to 64 letters, digits, `.`, `_` or `-` |
| `verify_tls` | Verify the TLS certificate | on/off | on | on or off |
| `api_url` | nginx Plus API URL (optional) | text | none (the API is not read) | As for `url`; the API base with its version, for example `http://127.0.0.1/api/9` |

- **url** is the `stub_status` page. See [The URL](/pulsix/reference/checks/web-server-checks/#the-url).
- **secret** and **verify_tls** are described under [Secret and
  TLS](/pulsix/reference/checks/web-server-checks/#secret-and-tls). The login is sent to
  the status page and to the API.
- **api_url** switches on the [nginx Plus readings](#nginx-plus-zones-and-upstreams).
  The agent reads `<api_url>/http/server_zones` and `<api_url>/http/upstreams`. Leave it
  empty for nginx without Plus.

### In the web interface

Add a check with the plugin *nginx* to the hosts that run nginx, or to a monitoring
group. With the status page at the default address, no field needs a value. For a page
on another port behind a login:

- Key: `nginx`
- Status page URL: `http://127.0.0.1:8080/nginx_status`
- Secret (optional): `status-login`
- Verify the TLS certificate: on (it only matters for an `https` URL)
- nginx Plus API URL (optional): empty, or `http://127.0.0.1:8080/api/9` for nginx Plus

### In agent.yaml

The check can also be defined on the host itself, under `checks:` in `agent.yaml` (see
[Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host) for the rules):

```yaml
secrets:
  status-login:
    basic_auth_user: pulsix
    basic_auth_password: "correct horse battery staple"
checks:
  local-nginx:
    plugin: nginx
    interval_seconds: 60
    params:
      url: http://127.0.0.1:8080/nginx_status
      secret: status-login
      api_url: http://127.0.0.1:8080/api/9
```

Leave out `secret` when the page needs no login, and `api_url` without nginx Plus.

### Secret

Optional. When the page asks for a login (HTTP basic authentication), a secret in the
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
| `nginx.up` | the host | 1 or 0 | 1 when the status page was read, 0 when not |
| `nginx.connections_active` | the host | count | Open client connections, including those waiting |
| `nginx.connections_reading` | the host | count | Connections where nginx is reading the request |
| `nginx.connections_writing` | the host | count | Connections where nginx is sending the answer |
| `nginx.connections_waiting` | the host | count | Idle keep-alive connections |
| `nginx.requests_per_s` | the host | per second | Requests per second |
| `nginx.connections_accepted_per_s` | the host | per second | Accepted connections per second |
| `nginx.connections_dropped_per_s` | the host | per second | Connections per second that were accepted but not handled, for example because a limit was reached. Above 0 means nginx is refusing clients |

The three rates report nothing in the first round and after nginx's counters were reset
(see [Rates](/pulsix/reference/checks/how-checks-work/#rates)). When the status page
cannot be read, `nginx.up` is 0 and the other seven show *collection failed* with the
reason.

### nginx Plus: zones and upstreams

With **api_url** set, the check also reports each server zone as an item `zone:<name>`
and each upstream as an item `upstream:<name>`. Without **api_url** these readings are
not asked for.

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `nginx.api_up` | the host | 1 or 0 | 1 when both API pages were read, 0 when not |
| `nginx.api_items_unreported` | the host | count | Zones and upstreams left out beyond the 64 of each |
| `nginx.zone_processing` | each zone (`zone:<name>`) | count | Requests in progress |
| `nginx.zone_requests_per_s` | each zone | per second | Requests per second |
| `nginx.zone_responses_4xx_per_s` | each zone | per second | Answers with a 4xx status per second |
| `nginx.zone_responses_5xx_per_s` | each zone | per second | Answers with a 5xx status per second |
| `nginx.zone_received_bytes_per_s` | each zone | bytes/s | Bytes received from clients per second |
| `nginx.zone_sent_bytes_per_s` | each zone | bytes/s | Bytes sent to clients per second |
| `nginx.upstream_peers` | each upstream (`upstream:<name>`) | count | Servers in the upstream |
| `nginx.upstream_peers_up` | each upstream | count | Servers in the state `up` |
| `nginx.upstream_peers_unavailable` | each upstream | count | Servers in the state `unavail` or `unhealthy`. Servers that are draining, switched off or being checked count in neither this nor the one above |
| `nginx.upstream_active` | each upstream | count | Active connections to its servers |
| `nginx.upstream_requests_per_s` | each upstream | per second | Requests to its servers per second |
| `nginx.upstream_responses_5xx_per_s` | each upstream | per second | Answers with a 5xx status from its servers per second |
| `nginx.upstream_fails_per_s` | each upstream | per second | Failed attempts to reach its servers per second |

- **At most 64 of each.** Zones and upstreams are taken in name order; those beyond the
  64th, and any whose item name would be longer than 512 bytes or contain a control
  character, count in `nginx.api_items_unreported`.
- **Rates.** A zone's or upstream's rates report nothing in its first round. An
  upstream's rates also start over when its set of servers changes, because the sums
  jump when a server comes or goes.
- **The two sources fail apart.** When the status page cannot be read, `nginx.up` is 0
  and the API readings still report. When the API cannot be read, `nginx.api_up` is 0,
  `nginx.api_items_unreported` shows the reason, and so does every reading of the zones
  and upstreams the check reported before; `nginx.up` keeps reporting.
- **Keep the status page.** The status page in **url** is still read; nginx Plus offers
  it too, so keep a `stub_status` location next to the `api` one, both reachable from
  this host only.
- An agent older than these readings ignores **api_url** and reports the status page
  only (see [Older agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

## Switching on the status page

Add this `location` inside the `server` block that answers `http://127.0.0.1/`, then
reload nginx. It makes the page answer local requests only:

```nginx
location = /nginx_status {
    stub_status;
    allow 127.0.0.1;
    allow ::1;
    deny all;
}
```

If the page lives in another server block or on another port, change **url** to match.

For nginx Plus, add the API in the same way, read-only and local:

```nginx
location /api/ {
    api;
    allow 127.0.0.1;
    allow ::1;
    deny all;
}
```

and set **api_url** to `http://127.0.0.1/api/9`, with the API version your nginx Plus
offers. Zones are reported only for `server` blocks that have a `status_zone`, and
upstreams only when they have a shared memory `zone`.

## Default rules

No default rules. Rules you might add:

- `nginx.up < 1` — nginx does not answer on its status page; critical.
- `nginx.connections_dropped_per_s > 0` — nginx is refusing clients; warning.
- `nginx.upstream_peers_unavailable > 0` — with nginx Plus, a server of an upstream is
  unavailable; warning.

## Errors

The reasons a page cannot be read are listed under [Error
reasons](/pulsix/reference/checks/web-server-checks/#error-reasons), for example `nginx:
connection refused`. For this check in particular:

- *unexpected response format* — the answer is not a `stub_status` page: the URL points
  at another page (often the site's own page or an HTML error page), or the page is
  larger than 4 KiB. For **api_url** it means the pages under it are not the nginx Plus
  API, for example because the version is missing from the URL.
- *HTTP status 404* — no `location` answers at that path; check the path in **url** or
  in **api_url**.
- *permission denied (HTTP 403)* — the `allow` lines do not include the address the
  agent connects from.

## Examples

**nginx on the host, default page.** Switch the status page on as shown above, add a
check with the plugin *nginx* and no parameters, and add the rule `nginx.up < 1`
(critical). If nginx stops, the rule raises an alert with the reason, for example
`nginx: connection refused`.

**A load balancer with nginx Plus.** Set **api_url** to `http://127.0.0.1/api/9` and add
`nginx.upstream_peers_unavailable > 0` (warning) to hear when a backend server drops out,
and `nginx.zone_responses_5xx_per_s > 1` (warning, for 5 minutes) for a zone that starts
failing.

**Defined on the host.** A host provisioned with its configuration can carry the check
in `agent.yaml`, as in [In agent.yaml](#in-agentyaml), so it runs before Pulsix knows the
host.

## Related pages

- [Web server checks: shared behaviour](/pulsix/reference/checks/web-server-checks/)
- [Watching web servers](/pulsix/user/monitoring/#watching-web-servers)
- [Secrets for the web server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks)
- [PHP-FPM check](/pulsix/reference/checks/phpfpm/)
- [HTTP check](/pulsix/reference/checks/http/)
- [Rules and states](/pulsix/user/rules-and-states/)
