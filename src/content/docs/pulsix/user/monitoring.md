---
title: Monitoring and checks
description: Checks, the rule engine, discovery, monitoring groups and graphs.
sidebar:
  order: 5
---

## How monitoring is organized

1. **Check plugins** are built in: CPU, memory, disks, services, processes, SMART,
   containers, database servers, web servers, scripts, and remote checks (ping, TCP,
   HTTP, TLS, DNS, SNMP). See the
   [plugin reference](/pulsix/reference/check-plugins/).
2. **Check definitions** say which plugin runs with which parameters and how often,
   and are bound to a host, a monitoring group or the whole organization. Pulsix
   ships default sets (*Linux base*, *Windows base*, *macOS base*, *PostgreSQL*,
   *Web server*, …) that you can edit, copy or disable.
3. **Discovery** finds items automatically: mounts, services, interfaces, containers,
   databases. Each becomes its own line in the check table with inherited rules; you
   can ignore items or adjust them individually.
4. **Rules** turn metrics into states.

## Rules and states

States are *ok*, *warning*, *critical* and *unknown* (no data). A rule says: this
metric, this operator, this value, for this long, gives this state. Rules are
inherited along a fixed order, and the most specific wins:

```
item  >  host  >  monitoring group  >  organization default  >  plugin default
```

Every host page has an *Effective rules* view that shows, per item, which rule
applies and where it comes from.

The rule editor has two modes. **Form** covers the usual case (metric, operator,
value, duration, severity, an optional *clear below* value against flapping).
**Expression** is for combined conditions, for example
`avg(disk.used_pct, 5m) >= 90 or disk.days_until_full < 7`. Both produce the same
rule; you can switch back and forth.

## Web and port monitoring

Checks that talk to a service over the network are **synthetic checks**: HTTP and
HTTPS, TCP ports, TLS certificates, DNS and ping. They work for anything reachable,
whether or not the target runs an agent.

### Where a check runs

Each synthetic check has one or more **probes**, and every probe reports its own
result:

| Probe | Point of view |
|---|---|
| Manager | from the public internet |
| Zone worker | from that zone's network |
| Agent group | from the hosts of a monitoring group, one vantage point each |

The probe is part of every agent, so any monitored host can act as a vantage point
without installing anything else. That is how you tell "the site is down" apart from
"our office line is down".

Because several probes can disagree, each check has a **fail policy**: raise an alert
when any probe fails, when the majority fails, or only when all of them fail. An
optional confirmation step waits for a second probe to agree before opening an alert.

### What an HTTP check can assert

The request side takes the method, URL, headers (including references to stored
secrets), body, redirect handling, timeout and TLS verification. On the response side
you add as many **assertions** as you like, each with its own severity:

| Assertion | Example |
|---|---|
| Status code | equals `200`, or is in `200–299` |
| Response time | under 800 ms warning, under 2 s critical |
| Body text | contains "Willkommen", does not contain "Database error" |
| Regular expression | matches `order-\d{6}` |
| HTML selector | `form#login input[name=email]` exists |
| JSON path | `$.status` equals `ok`, `$.queue.depth` below 100 |
| Response header | `content-type` matches `^text/html` |
| Redirects and size | at most 2 redirects, body under 2 MB |
| TLS certificate | at least 21 days left, expected issuer, hostname matches |

Response time is recorded broken down into DNS lookup, connection, TLS handshake,
time to first byte and transfer, so a slow page can be traced to its cause. When an
alert opens it lists exactly which assertions failed and the values that were seen.

A **port check** verifies that a TCP port accepts connections and can optionally match
the banner the service sends, for example `^220 ` for SMTP.

## Monitoring groups

A monitoring group collects hosts by a **tag selector** (`role = db and env = prod
and zone in (fra, hel)`) plus manually added members and explicit exclusions, and
carries check definitions, rules, notification routes, maintenance windows and a
status-page mapping. New hosts with matching tags join automatically. Monitoring
groups are independent of inventory groups; use whichever fits, or both.

The selector syntax is documented in the
[reference](/pulsix/reference/selector-syntax/).

### Several groups per host, and nested groups

A host belongs to **as many groups as apply to it**. That is the normal case: a web
server can be in `production`, in `prod-web` and in `office-hours-paging` at once.

Groups can also have a **parent**, which is about inheritance, not exclusivity. A
child either selects within its parent's members (the usual case, `production` →
`prod-web`) or selects independently across the whole organization.

What inheritance does depends on the setting, and the difference matters:

| Setting | Behaviour |
|---|---|
| Alert rules | **Override.** The deepest group wins. Two groups at the same depth are decided by their priority; a tie that cannot be decided is flagged rather than resolved silently. |
| Check definitions | **Add up.** A host runs the checks of every group it belongs to. |
| Notification routes | **Add up**, deduplicated per channel, so a host never loses a notification by joining another group. |
| Maintenance windows | **Add up.** A window on a parent silences its children too. |

Every host page shows its **effective rules** with the group each one comes from, and
the full list of routes that would notify for it.

## Graphs

Every metric is stored as a time series. Host pages show CPU, memory, disk and
network for the last 24 hours by default, with any range up to the retention limit.
Dashboards show fleet-wide load and a state heat map of all hosts.

## Custom checks

The *script* plugin runs a command on the host and reads either the classic
plugin protocol (exit code 0/1/2/3 plus performance data, compatible with existing
`check_*` plugins) or a JSON document with several items and metrics. Scripts are
configured in the interface or in the agent's local configuration; credentials are
referenced by name from the local secrets file.

:::note[Availability]
Agent, checks, discovery, rules and graphs ship with v0.3.
:::
