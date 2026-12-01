---
title: Checks from the Pulsix server
description: What the checks that look at a host from outside have in common, from the target address to the failure reasons, refused addresses and default rules.
sidebar:
  label: From the Pulsix server
  order: 70
---

Six checks do not run on the host. The Pulsix server itself connects to the host, the
way a visitor would, and reports what it saw:
[`icmp`](/pulsix/reference/checks/icmp/) (ping), [`tcp`](/pulsix/reference/checks/tcp/)
(a port), [`http`](/pulsix/reference/checks/http/) (a website or API),
[`tls`](/pulsix/reference/checks/tls/) (a certificate), [`dns`](/pulsix/reference/checks/dns/)
(a name lookup) and [`snmp`](/pulsix/reference/checks/snmp/) (a device over SNMP). This
page covers what they share; each check's own page has its parameters and readings.

- They need no agent, so they also watch a switch, a printer, an appliance or a website:
  any host with **monitored** switched on and an **address**. A host that has an agent
  gets them as well, next to its agent's checks.
- They are check definitions like any other: bound to the organization, a [monitoring
  group](/pulsix/user/monitoring/#monitoring-groups) or a host, with an interval, and
  their readings go through the same [rules](/pulsix/user/rules-and-states/), alerts and
  graphs. The fields every check has are described in [How checks
  work](/pulsix/reference/checks/how-checks-work/#check-definitions).
- By default a check runs from the Pulsix server alone. All of them except `snmp` can
  also be probed from agents in other networks; see [Vantage
  points](/pulsix/reference/checks/vantage-points/).
- `tcp`, `http`, `tls`, `dns` and `snmp` take **assertions**, statements about a good
  result with a severity each; see [Assertions](/pulsix/reference/checks/assertions/).

## The target

The target of a check is the host's **address**: an IP address or a host name.

- In the parameters `url` (`http`), `name` (`dns`) and `server_name` (`tls`), the text
  `{address}` is replaced with it. One definition bound to a whole monitoring group
  therefore checks every host in it, for example with the URL `https://{address}/health`.
- A host without an address shows *collection failed* with "host has no address". An
  address that is neither an IP address nor a valid host name shows "target is not a
  valid address".
- A host name is looked up where the check runs: on the Pulsix server, or on the agent
  that probes as a vantage point. A name that does not resolve reads as down with the
  reason `dns`.
- Each check has a **timeout_s** parameter. A check never waits longer than its interval
  minus one second, whatever the timeout says: a 10-second check with a timeout of 30
  gives up after 9 seconds.

## Down is a reading

A refused connection, a timeout or no reply is a result, not a gap. The check reports
`<plugin>.up = 0` (for example `http.up = 0`), so a rule on it raises an alert, and
`<plugin>.failure` says why (see [Failure reasons](#failure-reasons)). The readings that
only exist when the target answered, such as `tcp.connect_ms`, are simply absent; on the
host page they go stale until the check is up again. A check that is up reports
`<plugin>.up = 1` and `<plugin>.failure = none`.

A check that **could not be made at all** is different. It shows *collection failed* on
every reading, with the reason, and its state is *unknown* rather than down, so a rule
on `….up` does not fire. This happens when:

- the host has no address, or no valid one (see [The target](#the-target));
- the address is one that is [never checked](#addresses-that-are-never-checked);
- a secret the check names does not exist (`http`, `snmp`);
- the system does not allow the check to ping (`icmp`).

See [When a reading cannot be
taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken) for how
Pulsix shows such a reading.

## Failure reasons

Every one of these checks reports a word reading `<plugin>.failure` next to
`<plugin>.up`: `none` while the check is up, otherwise one of the words below. It is a
fixed list; no error text from the target is kept.

| Reason | Meaning | Checks |
|---|---|---|
| `dns` | the target's name did not resolve | `icmp`, `tcp`, `http`, `tls`, `snmp` |
| `refused` | the connection was refused | `tcp`, `http`, `tls`, `dns`, `snmp` |
| `timeout` | no answer within the timeout | all |
| `unreachable` | no route to the network or host | all |
| `reset` | the connection was reset or closed early | `tcp`, `http`, `tls` |
| `tls` | the TLS handshake failed | `http`, `tls` |
| `certificate` | the certificate did not verify (only with **verify_tls** on) | `http` |
| `protocol` | the answer was not valid HTTP | `http` |
| `redirects` | more redirects than the check follows | `http` |
| `nxdomain` | the name does not exist, or has no record of the type asked | `dns` |
| `servfail` | the DNS server answered with an error | `dns` |
| `auth` | the device refused the SNMP v3 credentials and said so | `snmp` |
| `auth_or_lost` | the device set up the SNMP v3 session but did not answer the request: it did not accept the credentials, or the requests were lost | `snmp` |
| `error` | any other failure | all |

Notes:

- `unreachable` is reported for `icmp` only when the probing machine itself has no
  route. An "unreachable" message sent back by a router on the way reads `timeout`.
- The `dns` check does not look up the target's name to connect to it, so it never
  reports `dns`: a name that does not resolve is `nxdomain`, `servfail` or `timeout`.
- Where the Pulsix server or a probing agent runs on Windows, a closed UDP port is not
  reported as such, so `dns` and `snmp` read `timeout` instead of `refused`.
- A check that could not be made at all (no address, a missing secret, an address that
  is not allowed) is still *collection failed*, not a failure reason; see [Down is a
  reading](#down-is-a-reading).
- The reason shows next to the check on the host page and on the alert that
  `<plugin>.up` raises; see [The reason on an
  alert](/pulsix/user/alerting/#the-reason-on-an-alert).

## Addresses that are never checked

The Pulsix server refuses to connect to some addresses, so a check cannot be used to
reach the server itself or its surroundings:

- its own loopback addresses (`127.0.0.0/8`, `::1`);
- link-local addresses (`169.254.0.0/16`, `fe80::/10`);
- unspecified, multicast and broadcast addresses;
- the metadata addresses of cloud providers;
- every network your administrator lists in
  [`PULSIX_PROBE_DENY_CIDRS`](/pulsix/admin/configuration/environment-variables/).

The rule applies to every address a host name resolves to, to the targets of redirects
and to the DNS server a `dns` check names. An IPv6 address that carries an IPv4 address
is judged by that IPv4 address as well. Such a check shows *collection failed* with
"target address not allowed". It never reads as down, so a check cannot tell open ports
from closed ones on an address it may not reach.

Private networks are allowed: watching your own network is the point.

Agents probing as [vantage points](/pulsix/reference/checks/vantage-points/) apply their
own, shorter list: see [Things to know](/pulsix/reference/checks/vantage-points/#things-to-know)
there.

## Things to know

- **`tls` and `http` judge a certificate differently.** `tls` reports a certificate it
  does not trust as up, with `tls.cert_valid` 0: it is there to watch the certificate.
  `http` with **verify_tls** on refuses such a certificate, which reads `http.up = 0`
  with the reason `certificate`; switch it off to check a service with a certificate of
  its own.
- **Alert rules apply to every key.** A rule on `http.up` judges every `http` check, and
  likewise for the other plugins. A second `http` check on the same host under another
  key gets the same rules; the form only suggests the plugin name as the key. See [Rules
  and keys](/pulsix/reference/checks/how-checks-work/#rules-and-keys).
- **`icmp` needs permission to ping.** The Pulsix server pings without special
  privileges, which Linux allows only to the groups listed in the kernel setting
  `net.ipv4.ping_group_range`. The standard container setup allows it; where it is not
  allowed, `icmp` shows *collection failed* naming that setting. See the [Ping
  check](/pulsix/reference/checks/icmp/#platforms).
- **`snmp` has failures that are not "down".** A device that does not answer reads
  `snmp.up = 0`, but a missing secret or an OID the device does not have are errors on
  the readings. See the [SNMP check](/pulsix/reference/checks/snmp/).
- **Nothing is set up for you.** New organizations get no checks of this kind; add the
  ones you want. Existing hosts get no SNMP check by themselves.
- **Not in `agent.yaml`.** These checks cannot be defined in a host's `agent.yaml`; the
  agent refuses such an entry with "the plugin runs on the server, not on the agent".
  Define them under **Checks** instead.

## Default rules

Every organization has a critical rule on each check's `….up` reading, so a failing
check raises an alert that names the reason:

| Rule | Condition | Severity |
|---|---|---|
| Ping check down | `icmp.up < 1` | crit |
| TCP check down | `tcp.up < 1` | crit |
| HTTP check down | `http.up < 1` | crit |
| TLS check down | `tls.up < 1` | crit |
| DNS check down | `dns.up < 1` | crit |
| SNMP device unreachable | `snmp.up < 1` | crit |

They have no duration and no clear value: the alert opens on the first failed attempt
and closes with the first successful one. They match nothing in an organization without
a check of that plugin. Upgrading Pulsix adds them to existing organizations too, and a
check that is failing then alerts on the next evaluation. Delete or disable a rule you
do not want, or give it a duration to ride out a single failed attempt.

A check that is *collection failed* is *unknown*, so these rules do not fire on it.

Further default rules judge the checks' assertions (*Web assertion failed*, *TCP
assertion failed* and so on); see [Assertions](/pulsix/reference/checks/assertions/#default-rules).
The `snmp` check also has *Interface down*; see the [SNMP
check](/pulsix/reference/checks/snmp/).

## Related pages

- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [Assertions](/pulsix/reference/checks/assertions/)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Monitoring: web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring)
- [Alerting: the reason on an alert](/pulsix/user/alerting/#the-reason-on-an-alert)
- [Environment variables](/pulsix/admin/configuration/environment-variables/)
