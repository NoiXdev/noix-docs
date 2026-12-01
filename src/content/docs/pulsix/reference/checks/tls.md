---
title: TLS certificate check
description: The TLS certificate check completes a TLS handshake with a host and reports whether its certificate is trusted, who issued it and how many days it has left.
sidebar:
  label: TLS certificate
  order: 76
---

The TLS certificate check connects to a port on the host's address, completes a TLS
handshake and reports on the certificate the service presents: whether it is trusted
and matches the name, who issued it and how many days are left until it expires. Its
plugin is `tls`, and it runs on the Pulsix server, so the host needs no agent. It is not
set up for new organizations. In the check form's plugin picker it is called *TLS
certificate*.

## When to use it

- To be warned before a certificate expires, on a website, a mail server, an LDAP or
  database server, or an appliance's admin page.
- To see that a certificate is trusted and matches the name clients use.
- To check the TLS version and cipher a service offers, with [assertions](#assertions).

It only completes the handshake and sends nothing over the connection. It speaks TLS
from the first byte, so it does not work with services that switch to TLS on request
(`STARTTLS`, as on mail port 25 or 587); use their TLS port, such as 465 or 993.

## Platforms

The check runs on the **Pulsix server**, and with [vantage
points](/pulsix/reference/checks/vantage-points/) also on agents in your monitoring
groups, on Linux, macOS and Windows alike. It needs no privileges.

The certificate is checked against the trusted root certificates of the machine the
check runs on: the Pulsix server's, or the probing agent's. A certificate from your own
certificate authority is trusted only where that authority is installed.

The check accepts TLS 1.0 to 1.3, so old appliances (printers, UPS cards, switches) are
read rather than reported as down. What all checks from the Pulsix server share is on
[Checks from the Pulsix server](/pulsix/reference/checks/server-checks/).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `port` | *Port* | number | 443 | 1 to 65535 |
| `server_name` | *Server name (SNI)* | text | the host's address | not blank; at most 500 bytes; may contain `{address}` |
| `timeout_s` | *Timeout (seconds)* | number | 10 | 1 to 30 |
| `assertions` | *Assertions (one per line, name=assertion)* | list | none | at most 32 entries of 512 bytes; see [Assertions](#assertions) |
| `vantage_manager` | *Probe from the Pulsix server* | on/off | on | see [Vantage points](/pulsix/reference/checks/vantage-points/#parameters) |
| `vantage_groups` | *Probe from the agents of these groups* | list | none | at most 8 monitoring groups |
| `agents_per_group` | *Agents per group* | number | 3 | 1 to 10 |
| `fail_policy` | *The check is down when* | choice | `any` | `any`, `majority`, `all` |

**server_name** is the name sent to the service during the handshake (SNI), which picks
the certificate on a server with several sites, and the name the certificate must match
for `tls.cert_valid` to be 1. Empty means the host's address. `{address}` is replaced
with the host's address, an IPv6 address without brackets. Set it when the host's
address is an IP address or an internal name and the certificate is issued for another
name, for example `www.example.com`.

**timeout_s** covers connecting and the handshake. It is never longer than the check's
interval minus one second.

### In the web interface

Under **Checks → New check**:

- **Plugin:** *TLS certificate*
- **Key:** `tls`
- **Interval (seconds):** `3600`
- **Binds to:** the host
- **Port:** `443`
- **Server name (SNI):** `www.example.com`

An hourly interval is enough for expiry; use a shorter one if you also want *TLS check
down* to notice an outage quickly. Assertions are edited as rows or, with *Edit as
text*, one entry per line.

### In agent.yaml

The TLS certificate check runs on the Pulsix server and cannot be defined in a host's
`agent.yaml`; the agent refuses such an entry with "the plugin runs on the server, not
on the agent".

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `tls.up` | the host | number, 1 or 0 | 1 when the TLS handshake completed, else 0 |
| `tls.failure` | the host | word | `none` while up, otherwise why not: `dns`, `refused`, `timeout`, `unreachable`, `reset`, `tls` or `error`; see [Failure reasons](/pulsix/reference/checks/server-checks/#failure-reasons) |
| `tls.handshake_ms` | the host | milliseconds | Time of the handshake alone, without connecting; only while up |
| `tls.cert_valid` | the host | number, 1 or 0 | 1 when the certificate chain is trusted, is within its validity period and matches **server_name**, else 0; only while up |
| `tls.cert_expiry_days` | the host | days | Days until the certificate expires, with fractions; negative once it has expired; only while up |
| `tls.cert_issuer` | the host | word | Who issued the certificate: its issuer's common name, else its organization, else its full name, at most 128 bytes; only while up |
| `tls.assertion` | each assertion (item = its name) | word | `pass`, or the entry's severity (`warn` or `crit`) when it failed |
| `tls.assertion_actual` | each assertion (item = its name) | word | What was seen: a number, a text in quotes, or `absent` |

- A certificate that is not trusted, has expired or does not match the name does **not**
  make the check down: the handshake completed, `tls.up` is 1, and `tls.cert_valid` is
  0. The check is there to watch the certificate. The [HTTP
  check](/pulsix/reference/checks/http/) judges certificates the other way round.
- `tls.cert_expiry_days` and `tls.cert_issuer` describe the service's own certificate
  (the first one it sends), also when the chain is not trusted.
- A service that completes the handshake without sending a certificate reads
  `tls.cert_valid = 0`, and `tls.cert_expiry_days` and `tls.cert_issuer` are absent.
- While the check is down, every reading but `tls.up` and `tls.failure` is absent; on
  the host page they go stale until it is up again.

## Assertions

**assertions** states what a good handshake looks like, one entry per line, each with a
name and an optional `@warn`. The syntax, the operators and how results are reported
are on [Assertions](/pulsix/reference/checks/assertions/). The TLS certificate check
knows these subjects:

| Subject | Kind | What it is |
|---|---|---|
| `handshake_ms` | number | Time of the handshake alone, in milliseconds |
| `cert_valid` | number | 1 when the chain verifies, as `tls.cert_valid`, else 0 |
| `cert_days` | number | Days until the certificate expires, as `tls.cert_expiry_days` |
| `cert_issuer` | text | Who issued the certificate, as `tls.cert_issuer` |
| `cert_subject` | text | Whom the certificate is for, named the same way: the common name, else the organization, else the full name, cut to 128 bytes |
| `cert_sans` | text | The names in the certificate: its DNS names, then its IP addresses, in the certificate's order, joined with ", ". *absent* when it has none |
| `version` | number | The TLS version agreed: `1.0`, `1.1`, `1.2` or `1.3` |
| `cipher` | text | The cipher suite's standard name, such as `TLS_AES_128_GCM_SHA256` |

Numbers take `<` `<=` `>` `>=` `==` `!=` and `in a..b`; texts take `==` `!=` `contains`
`!contains` `matches` `!matches`.

```
renew=cert_days > 21 @warn
trusted=cert_valid == 1
modern=version >= 1.2
issuer=cert_issuer == "Example Internal CA"
names=cert_sans contains "www.example.com"
```

- `cert_issuer` and `cert_subject` are cut to 128 bytes before they are compared, so
  `==` against a longer name never holds; use `contains` or `matches`.
- `version` is a number, so `version >= 1.2` works; it is *absent* for a protocol
  version other than these four.
- Without a certificate, `cert_days`, `cert_issuer`, `cert_subject` and `cert_sans`
  cannot be judged and show the error "the server sent no certificate".
- Assertions are judged only while the check is up. A check that is down alerts through
  *TLS check down* instead.
- In `tls.assertion_actual`, times are whole milliseconds, days have one decimal and a
  version has one decimal (`1.3`).

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| TLS check down | `tls.up < 1` | crit |
| TLS assertion failed | an assertion reports `warn` (`tls.assertion` is `warn`) | warn |
| TLS assertion failed (critical) | an assertion reports `crit` (`tls.assertion` is `crit`) | crit |

None of them has a duration or a clear value. See [Default
rules](/pulsix/reference/checks/server-checks/#default-rules) and [Assertions: default
rules](/pulsix/reference/checks/assertions/#default-rules).

There is **no default rule on expiry or trust**. Add the ones you want, either as
assertions (above) or as rules, for example:

```
tls.cert_expiry_days < 14
```

with severity *warn*, and `tls.cert_valid < 1` with severity *crit*.

## Errors

The check shows *collection failed*, and its state is *unknown* rather than down, when
it could not be made:

- "host has no address" or "target is not a valid address": give the host an address.
- "target address not allowed": the address is one the Pulsix server never checks; see
  [Addresses that are never checked](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked).
  From an agent, "target address not allowed by the agent's local policy" means the
  agent's own deny list refused it.

A service that does not speak TLS on the port, or refuses every version and cipher the
check offers, reads `tls.up = 0` with the reason `tls`.

An assertion that cannot be judged shows an error on its own two readings, not a
failure; see [When an assertion cannot be
judged](/pulsix/reference/checks/assertions/#when-an-assertion-cannot-be-judged).

## Examples

**Expiry warning for every website of a group.** Bind the check to the group, leave
**server_name** empty (the hosts' addresses are their names), and add two rules:

```
tls.cert_expiry_days < 21
```

with severity *warn*, and `tls.cert_expiry_days < 5` with severity *crit*.

**A mail server's certificate.** **Port** `993` (IMAP over TLS), **server_name**
`mail.example.com`, and the assertion `trusted=cert_valid == 1`.

**An appliance with its own certificate.** A UPS card with a self-signed certificate
always reads `tls.cert_valid = 0`. Watch only its expiry with
`renew=cert_days > 30 @warn`, and add no rule on `tls.cert_valid`.

## Related pages

- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/)
- [Assertions](/pulsix/reference/checks/assertions/)
- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [HTTP check](/pulsix/reference/checks/http/)
- [TCP port check](/pulsix/reference/checks/tcp/)
- [Monitoring: web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring)
