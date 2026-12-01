---
title: Apache check
description: The apache check reads Apache httpd's mod_status page and reports whether the server answers, its busy and idle workers against the limit, and its request and traffic rates.
sidebar:
  label: Apache
  order: 52
---

The `apache` check reads Apache httpd's own status page (`mod_status`) and reports
whether the server answers, how many workers are busy and idle, how close it is to its
worker limit, and the request and byte rates. It runs on the host's agent and is not set
up for new organizations. Name in the check form's plugin picker: *Apache httpd*.

What the four web server checks share — the URL rules, the login secret, what happens
when the page cannot be read, the error reasons and the time and size limits — is on
[Web server checks](/pulsix/reference/checks/web-server-checks/).

## When to use it

- To know that Apache answers on the host itself, apart from an outside [HTTP
  check](/pulsix/reference/checks/http/) that also depends on the network and DNS.
- To see Apache running out of workers before requests start to queue:
  `apache.workers_busy_max_pct`.
- To follow requests and traffic per second.

The check only reads the page. Figures per site (virtual host) are not available from
the status page, and the page's text is never reported.

## Platforms

Linux, macOS and Windows; the check behaves the same everywhere. It needs Apache httpd
2.4 with `mod_status`. The page is off until you switch it on (see [Switching on the
status page](#switching-on-the-status-page)). The two rates need `ExtendedStatus On`,
which is the default since Apache 2.3.6.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, the hosts or
groups it is bound to, on or off) are described in [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `url` | Status page URL | text | `http://127.0.0.1/server-status?auto` | An `http://` or `https://` URL with a host; no user name, password, fragment or `{address}`; at most 500 bytes |
| `secret` | Secret (optional) | text | none (no login) | The name of a secret in the host's `agent.yaml`: 1 to 64 letters, digits, `.`, `_` or `-` |
| `verify_tls` | Verify the TLS certificate | on/off | on | on or off |

- **url** is the `mod_status` page. The agent reads its machine-readable form and adds
  the query key `auto` when the URL has none of that name, so
  `http://127.0.0.1/server-status` works as well. See [The
  URL](/pulsix/reference/checks/web-server-checks/#the-url).
- **secret** and **verify_tls** are described under [Secret and
  TLS](/pulsix/reference/checks/web-server-checks/#secret-and-tls).

### In the web interface

Add a check with the plugin *Apache httpd* to the hosts that run Apache, or to a
monitoring group. With the status page at the default address, no field needs a value.
For a page served over HTTPS under the host's name:

- Key: `apache`
- Status page URL: `https://www.example.com/server-status`
- Secret (optional): `status-login`
- Verify the TLS certificate: on

### In agent.yaml

The check can also be defined on the host itself, under `checks:` in `agent.yaml` (see
[Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host) for the rules):

```yaml
checks:
  local-apache:
    plugin: apache
    interval_seconds: 60
    params:
      url: http://127.0.0.1/server-status
```

Add `secret: status-login` when the page needs a login, and `verify_tls: false` only for
an `https` page whose certificate the host cannot verify.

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
| `apache.up` | the host | 1 or 0 | 1 when the page was read, 0 when not |
| `apache.workers_busy` | the host | count | Workers serving a request |
| `apache.workers_idle` | the host | count | Workers waiting for one |
| `apache.workers_busy_pct` | the host | % | Busy workers as a percentage of busy plus idle ones. 100 means no started worker is free |
| `apache.requests_per_s` | the host | per second | Requests per second |
| `apache.bytes_per_s` | the host | bytes/s | Bytes sent per second |
| `apache.workers_max` | the host | count | The most workers the server may run (`MaxRequestWorkers`), as its status page shows it |
| `apache.workers_busy_max_pct` | the host | % | Busy workers against that limit. 100 means every allowed worker is busy and new requests queue |

- **Which percentage to alert on.** `apache.workers_busy_pct` is measured against the
  workers Apache has started, so it can read 100 while Apache could still start more.
  `apache.workers_busy_max_pct` is the one to alert on, for example above 90.
- **After a graceful reload** — especially one that lowers the limit — the status page
  can keep showing the old, higher limit until the worker processes started before are
  replaced; a full restart corrects it. Until then `apache.workers_busy_max_pct` reads
  lower than it is, never above 100.
- **The limit comes from the page's scoreboard.** A page without a scoreboard shows
  *collection failed* on `apache.workers_max` and `apache.workers_busy_max_pct` with
  "not reported by the server (no Scoreboard)"; the rest keeps reporting.
- **Rates.** `apache.requests_per_s` and `apache.bytes_per_s` report nothing in the first
  round and after Apache's counters were reset, for example by a restart (see
  [Rates](/pulsix/reference/checks/how-checks-work/#rates)). The status page counts
  traffic in whole kilobytes, so `apache.bytes_per_s` is exact to 1024 bytes per
  interval. With
  `ExtendedStatus Off` both show *collection failed* with "not reported by the server
  (ExtendedStatus Off)" and the rest keeps reporting.
- When the page cannot be read, `apache.up` is 0 and the other seven show *collection
  failed* with the reason.

## Switching on the status page

With `mod_status` loaded (`a2enmod status` on Debian and Ubuntu), add this to the server
configuration and reload Apache. It makes the page answer local requests only:

```apache
<Location "/server-status">
    SetHandler server-status
    Require local
</Location>
ExtendedStatus On
```

## Default rules

No default rules. Rules you might add:

- `apache.up < 1` — Apache does not answer on its status page; critical.
- `apache.workers_busy_max_pct > 90` — almost every allowed worker is busy, new requests
  will soon queue; warning.

## Errors

The reasons a page cannot be read are listed under [Error
reasons](/pulsix/reference/checks/web-server-checks/#error-reasons), for example `apache:
connection refused`. For this check in particular:

- *unexpected response format* — the answer is not the status page in its
  machine-readable form: the URL points at another page, the page lacks the
  `BusyWorkers` or `IdleWorkers` line, or it is larger than 1 MiB. On
  `apache.workers_busy_pct` alone it means the page reported no workers at all; on the
  two limit readings, a scoreboard line the check cannot read.
- *not reported by the server (ExtendedStatus Off)* — on the two rates; set
  `ExtendedStatus On`.
- *not reported by the server (no Scoreboard)* — on `apache.workers_max` and
  `apache.workers_busy_max_pct`; the page has no scoreboard line.
- *permission denied (HTTP 403)* — `Require local` or another rule refuses the address
  the agent connects from.

## Examples

**Apache on the host.** Switch the status page on as shown above, add a check with the
plugin *Apache httpd* and no parameters, and add `apache.up < 1` (critical) and
`apache.workers_busy_max_pct > 90` (warning, for 5 minutes).

**A page behind a login.** Put the login into a secret `status-login` in the host's
`agent.yaml`, set **secret** to `status-login` and **url** to the HTTPS address of the
page. A wrong password reads `apache: authentication failed (HTTP 401)`.

## Related pages

- [Web server checks: shared behaviour](/pulsix/reference/checks/web-server-checks/)
- [Watching web servers](/pulsix/user/monitoring/#watching-web-servers)
- [Secrets for the web server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks)
- [PHP-FPM check](/pulsix/reference/checks/phpfpm/)
- [HTTP check](/pulsix/reference/checks/http/)
- [Rules and states](/pulsix/user/rules-and-states/)
