---
title: PHP-FPM check
description: The phpfpm check reads the status page of each PHP-FPM pool and reports whether it answers, its processes, its listen queue and its request, max-children and slow-request rates.
sidebar:
  label: PHP-FPM
  order: 54
---

The `phpfpm` check reads the status page of one or more PHP-FPM pools and reports, per
pool, whether it answers, its active and idle processes, the requests waiting for a free
process, and the request, max-children and slow-request rates; for the host, how many
pools could not be read. It reads a pool through the web server in front of it or
[directly from the pool's own address](#reading-a-pool-directly). It runs on the host's
agent and is not set up for new organizations. Name in the check form's plugin picker:
*PHP-FPM*.

What the four web server checks share — the URL rules, the login secret, what happens
when a page cannot be read, the error reasons and the time and size limits — is on
[Web server checks](/pulsix/reference/checks/web-server-checks/).

## When to use it

- To know that each PHP-FPM pool answers, apart from the web server in front of it.
- To see a pool running out of processes: requests waiting in `phpfpm.listen_queue`, or
  the pool hitting `pm.max_children`.
- To follow requests per second and slow requests per pool.

The check only reads the status page. It never runs a PHP script, and never reports the
page's text or the pool's own name.

## Platforms

Linux, macOS and Windows; the check behaves the same everywhere. It needs PHP-FPM 7.4 or
newer with `pm.status_path` set in each pool (see [Switching on the status
page](#switching-on-the-status-page)). A pool read through a URL also needs a web server
that passes the status path on to the pool; a pool [read
directly](#reading-a-pool-directly) does not. A pool on a `unix:` socket can only be read
on the host that has the socket.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, the hosts or
groups it is bound to, on or off) are described in [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `urls` | Status pages (one per line, one pool each) | list (one entry per line in the form) | empty: one pool at `http://127.0.0.1/status` | At most 16 entries of at most 500 bytes each. Each one is an `http://` or `https://` URL with a host and no user name, password, fragment or `{address}`, or a pool address `fcgi://HOST:PORT/PATH` or `unix:SOCKET:PATH` |
| `secret` | Secret (optional) | text | none (no login) | The name of a secret in the host's `agent.yaml`: 1 to 64 letters, digits, `.`, `_` or `-` |
| `verify_tls` | Verify the TLS certificate | on/off | on | on or off |

- **urls** lists the pools, one per line. Each entry is one pool and the
  [item](/pulsix/reference/checks/how-checks-work/#items) its readings are reported on,
  exactly as written. An entry is either:
  - the URL of the pool's status page as the web server serves it. The agent adds the
    query key `json` when the URL has none of that name. See [The
    URL](/pulsix/reference/checks/web-server-checks/#the-url).
  - the pool's own address with its status path, read with no web server in between:
    see [Reading a pool directly](#reading-a-pool-directly).

  URL lines and direct lines can be mixed. An entry listed twice is read once.
- **secret** and **verify_tls** are described under [Secret and
  TLS](/pulsix/reference/checks/web-server-checks/#secret-and-tls). They apply to the URL
  lines only; the login is sent to every pool read through a URL.

### In the web interface

Add a check with the plugin *PHP-FPM* to the hosts that run PHP-FPM, or to a monitoring
group. With one pool whose status page the web server serves at
`http://127.0.0.1/status`, no field needs a value. For two pools:

- Key: `phpfpm`
- Status pages (one per line, one pool each):

  ```text
  http://127.0.0.1/status
  unix:/run/php/php8.3-fpm-shop.sock:/status
  ```

### In agent.yaml

The check can also be defined on the host itself, under `checks:` in `agent.yaml` (see
[Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host) for the rules):

```yaml
checks:
  local-phpfpm:
    plugin: phpfpm
    interval_seconds: 60
    params:
      urls:
        - http://127.0.0.1/status
        - fcgi://127.0.0.1:9001/status
        - unix:/run/php/php8.3-fpm-shop.sock:/status
```

Add `secret: <name>` when the URL lines need a login.

### Secret

Optional, and for URL lines only. When the status pages ask for a login (HTTP basic
authentication), a secret in the host's `agent.yaml` holds it and **secret** names it:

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
| `phpfpm.pools_down` | the host | count | How many of the listed pools could not be read in this round |
| `phpfpm.up` | each pool (item = the entry in **urls**) | 1 or 0 | 1 when the pool's page was read, 0 when not |
| `phpfpm.processes_active` | each pool | count | Processes serving a request |
| `phpfpm.processes_idle` | each pool | count | Processes waiting for one |
| `phpfpm.processes_total` | each pool | count | Processes started |
| `phpfpm.processes_busy_pct` | each pool | % | Active processes as a percentage of the processes started. It is not measured against `pm.max_children`, which the page does not state |
| `phpfpm.listen_queue` | each pool | count | Requests waiting for a free process. Above 0 means the pool is out of processes |
| `phpfpm.requests_per_s` | each pool | per second | Requests per second |
| `phpfpm.max_children_reached_per_s` | each pool | per second | Times per second the pool wanted more than `pm.max_children` processes. Above 0 means the limit is too low |
| `phpfpm.slow_requests_per_s` | each pool | per second | Requests per second slower than the pool's `request_slowlog_timeout` |

- **Pools fail one by one.** A pool that cannot be read has `phpfpm.up` 0 and its other
  readings show *collection failed* with the reason; the other pools keep reporting, and
  `phpfpm.pools_down` counts it. A rule on `phpfpm.pools_down` covers every pool.
- **The pool's name.** The name the pool gives itself on the page is not reported; the
  entry in **urls** names it.
- **Rates.** The three rates report nothing in a pool's first round, and start over when
  the pool was restarted or reloaded or one of its counters fell (see
  [Rates](/pulsix/reference/checks/how-checks-work/#rates)). A pool that could not be read
  for a round keeps its baseline.
- **Page size.** Each pool's page is read up to 1 MiB. That is enough for a status page
  with the process list (the query key `full`) of about 2,500 processes; without it the
  page is far smaller.
- `phpfpm.processes_busy_pct` shows *collection failed* with "unexpected response
  format" when the pool reports no processes at all.
- A missing secret is shown on `phpfpm.pools_down`, not per pool.

## Switching on the status page

Turn the status page on in each pool, for example in
`/etc/php/8.3/fpm/pool.d/www.conf`, then reload PHP-FPM:

```ini
pm.status_path = /status
```

PHP-FPM does not answer HTTP itself. Either [read the pool
directly](#reading-a-pool-directly), or have the web server in front of it pass that path
on. With nginx, restricted to local requests (adjust the socket to your PHP-FPM):

```nginx
location = /status {
    allow 127.0.0.1;
    allow ::1;
    deny all;
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME $fastcgi_script_name;
    fastcgi_pass unix:/run/php/php8.3-fpm.sock;
}
```

Use the URL of that location, for example `http://127.0.0.1/status`. A server with
several pools needs one `pm.status_path` and one location per pool, and each URL is
listed in **urls**.

## Reading a pool directly

The agent can also ask the pool itself, with no web server location in between. Write
the pool's listen address and its status path as one line in **urls**:

```text
fcgi://127.0.0.1:9000/status
unix:/run/php/php8.3-fpm.sock:/status
```

- `fcgi://HOST:PORT/PATH` for a pool listening on a TCP port. The host is an IPv4
  address, an IPv6 address in brackets (`fcgi://[::1]:9000/status`) or a host name; the
  port is 1 to 65535.
- `unix:SOCKET:PATH` for a pool listening on a socket. The socket path is absolute, at
  most 103 bytes, and contains no `:`.
- Port and path are always written out. The path must be the pool's `pm.status_path`
  exactly: `/` followed by at most 254 letters, digits, `_`, `/` or `-` — no dot and no
  query; the agent asks for the right format itself.
- A path that is not the pool's status path reads "HTTP status 404" (or "permission
  denied (HTTP 403)" under some pool settings), and nothing on the host is run.
- The agent's user must be allowed to open the socket (usually by being in the pool's
  `listen.group`, or through `listen.mode`), or, for a TCP pool, be allowed by
  `listen.allowed_clients`.
- **secret** and **verify_tls** do not apply to direct lines.
- Reasons a direct line can show besides those under [Error
  reasons](/pulsix/reference/checks/web-server-checks/#error-reasons): "socket not
  found" (no socket at that path), "permission denied" (the agent may not open the
  socket) and "request rejected" (the pool refused the request, for example because it
  is overloaded).
- An agent older than this form shows such a pool as down with "connection failed" until
  it is updated.

## Default rules

No default rules. Rules you might add:

- `phpfpm.pools_down > 0` — a PHP-FPM pool cannot be read; critical.
- `phpfpm.listen_queue > 0` — requests wait for a free PHP-FPM process; warning.
- `phpfpm.max_children_reached_per_s > 0` — a pool hit `pm.max_children`; warning.

## Errors

The reasons a page cannot be read are listed under [Error
reasons](/pulsix/reference/checks/web-server-checks/#error-reasons), for example `phpfpm:
connection refused`, and the further ones of a direct line under [Reading a pool
directly](#reading-a-pool-directly). For this check in particular:

- *unexpected response format* — the answer is not a PHP-FPM status page in its JSON
  form: the URL points at another page, or the web server answers the path itself
  instead of passing it on to PHP-FPM.
- *HTTP status 404* — the web server has no location for that path, or the path is not
  the pool's `pm.status_path`.
- *response too large* — the page is larger than 1 MiB, usually a process list
  (`full`) of a very large pool.

## Examples

**One pool behind nginx.** Set `pm.status_path = /status` in the pool, add the nginx
location shown above, add a check with the plugin *PHP-FPM* and no parameters, and add
`phpfpm.pools_down > 0` (critical) and `phpfpm.listen_queue > 0` (warning, for 2
minutes).

**Several pools without a web server location.** List each pool's own address:

```text
unix:/run/php/php8.3-fpm.sock:/status
unix:/run/php/php8.3-fpm-shop.sock:/status
fcgi://127.0.0.1:9002/status
```

Put the agent's user into each socket's `listen.group`. Each line becomes an item, so
`phpfpm.max_children_reached_per_s > 0` tells you which pool needs a higher
`pm.max_children`.

## Related pages

- [Web server checks: shared behaviour](/pulsix/reference/checks/web-server-checks/)
- [Watching web servers](/pulsix/user/monitoring/#watching-web-servers)
- [Secrets for the web server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks)
- [nginx check](/pulsix/reference/checks/nginx/)
- [Apache check](/pulsix/reference/checks/apache/)
- [Items and decisions](/pulsix/user/items/)
