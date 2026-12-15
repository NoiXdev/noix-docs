---
title: TCP port check
description: The TCP port check connects to a port on a host and reports whether it accepts connections, how long that took and what the service answers.
sidebar:
  label: TCP port
  order: 74
---

The TCP port check opens a connection to a port on the host's address and reports
whether the port accepted it and how long that took. It can also send a few bytes and
look at what the service answers first. Its plugin is `tcp`, and it runs on the Pulsix
server, so the host needs no agent. It is not set up for new organizations. In the check
form's plugin picker it is called *TCP port*.

## When to use it

- To see whether a service listens: SSH, a mail server, a database port, a game server,
  a message broker.
- To check the greeting a service sends, such as `SSH-2.0-…` or `220 mail.example.com`,
  or the answer to a short command such as `PING`.
- To measure the time it takes to connect, with [assertions](#assertions) or rules.

It opens one connection per run and closes it again. It speaks no protocol beyond what
you put in **send**; for websites and HTTP APIs use the [HTTP
check](/pulsix/reference/checks/http/), for certificates the [TLS certificate
check](/pulsix/reference/checks/tls/).

## Platforms

The check runs on the **Pulsix server**, and with [vantage
points](/pulsix/reference/checks/vantage-points/) also on agents in your monitoring
groups, on Linux, macOS and Windows alike. It needs no privileges. What all checks from
the Pulsix server share is on [Checks from the Pulsix
server](/pulsix/reference/checks/server-checks/).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `port` | *Port* | number | none, required | 1 to 65535 |
| `send` | *Send after connecting* | text | nothing | at most 500 bytes |
| `expect` | *Expected in the response* | text | none | not empty when set; at most 500 bytes |
| `timeout_s` | *Timeout (seconds)* | number | 5 | 1 to 30 |
| `assertions` | *Assertions (one per line, name=assertion)* | list | none | at most 32 entries of 512 bytes; see [Assertions](#assertions) |
| `vantage_manager` | *Probe from the Pulsix server* | on/off | on | see [Vantage points](/pulsix/reference/checks/vantage-points/#parameters) |
| `vantage_groups` | *Probe from the agents of these groups* | list | none | at most 8 monitoring groups |
| `agents_per_group` | *Agents per group* | number | 3 | 1 to 10 |
| `fail_policy` | *The check is down when* | choice | `any` | `any`, `majority`, `all` |

**port** has no default: every check names its port.

**send** is written to the service right after connecting. In the form, write `\r\n` for
a line break, `\t` for a tab and `\\` for a backslash; most line-based services expect
their command to end with `\r\n`. A failed write does not make the check down: the port
accepted the connection.

**expect** is text looked for in what the service sends first, after **send** if set.
The check reads until the text appears, the service closes the connection, 4 KiB have
arrived or the timeout has passed, and reports `tcp.banner_match`. The comparison is
exact, with case. A greeting that does not match is not a failure: the port is up, and
`tcp.banner_match` is 0. A service that sends nothing makes the check wait for the whole
timeout.

**timeout_s** covers the whole run: connecting, sending and reading. It is never longer
than the check's interval minus one second.

The target is the host's address. When it is a host name, it is looked up where the
check runs, and the lookup counts toward `tcp.connect_ms`.

### In the web interface

Under **Checks → New check**:

- **Plugin:** *TCP port*
- **Key:** `ssh`
- **Interval (seconds):** `60`
- **Binds to:** a monitoring group
- **Port:** `22`
- **Expected in the response:** `SSH-`

Assertions are edited as rows (name, subject, operator, value, severity) or, with *Edit
as text*, one entry per line.

### In agent.yaml

The TCP port check runs on the Pulsix server and cannot be defined in a host's
`agent.yaml`; the agent refuses such an entry with "the plugin runs on the server, not
on the agent".

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `tcp.up` | the host | number, 1 or 0 | 1 when the port accepted the connection, else 0 |
| `tcp.failure` | the host | word | `none` while up, otherwise why not: `dns`, `refused`, `timeout`, `unreachable`, `reset` or `error`; see [Failure reasons](/pulsix/reference/checks/server-checks/#failure-reasons) |
| `tcp.connect_ms` | the host | milliseconds | Time to open the connection; only while up |
| `tcp.banner_match` | the host | number, 1 or 0 | 1 when **expect** was found in the answer, else 0; only with **expect** and while up |
| `tcp.assertion` | each assertion (item = its name) | word | `pass`, or the entry's severity (`warn` or `crit`) when it failed |
| `tcp.assertion_actual` | each assertion (item = its name) | word | What was seen: a number, a text in quotes, or `absent` |

- A connection the service resets or closes while the check reads stays up; what arrived
  until then is judged.
- While the check is down, `tcp.connect_ms`, `tcp.banner_match` and the assertion
  readings are absent; on the host page they go stale until it is up again.

## Assertions

**assertions** states what a good connection looks like, one entry per line, each with a
name and an optional `@warn`. The syntax, the operators and how results are reported
are on [Assertions](/pulsix/reference/checks/assertions/). The TCP port check knows
these subjects:

| Subject | Kind | What it is |
|---|---|---|
| `connect_ms` | number | Time to open the connection, in milliseconds |
| `response_ms` | number | Time from the start of the connection until the first line of the answer arrived (or **expect** was found, when that comes later), in milliseconds. *absent* when nothing arrived |
| `response` | text | The first line the service sends (after **send**, if set), without its line break, from the first 4 KiB. *absent* when nothing arrived |

Numbers take `<` `<=` `>` `>=` `==` `!=` and `in a..b`; texts take `==` `!=` `contains`
`!contains` `matches` `!matches`. A text is written in double quotes as a JSON string,
so a backslash in a pattern is doubled:

```
ssh=response matches "^SSH-2\\.0"
fast=connect_ms < 200 @warn
smtp=response contains "ESMTP"
```

- An assertion on `response` or `response_ms` makes the check read until the first line
  ended (and **expect** was found, if set), within 4 KiB and the timeout.
- If nothing arrives, `response` and `response_ms` are *absent*: a limit such as
  `response_ms < 500` fails and shows `absent`.
- Assertions are judged only while the check is up. A check that is down alerts through
  *TCP check down* instead.
- In `tcp.assertion_actual`, times are whole milliseconds and a text is quoted, at most
  128 bytes.

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| TCP check down | `tcp.up < 1` | crit |
| TCP assertion failed | an assertion reports `warn` (`tcp.assertion` is `warn`) | warn |
| TCP assertion failed (critical) | an assertion reports `crit` (`tcp.assertion` is `crit`) | crit |

None of them has a duration or a clear value. The alert of an assertion rule names the
assertion and what was seen. See [Default
rules](/pulsix/reference/checks/server-checks/#default-rules) and [Assertions: default
rules](/pulsix/reference/checks/assertions/#default-rules). There is no rule on
`tcp.banner_match`; add one if you use **expect** without assertions.

## Errors

The check shows *collection failed*, and its state is *unknown* rather than down, when
it could not be made:

- "host has no address" or "target is not a valid address": give the host an address.
- "target address not allowed": the address is one the Pulsix server never checks; see
  [Addresses that are never checked](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked).
  From an agent, "target address not allowed by the agent's local policy" means the
  agent's own deny list refused it.

An assertion that cannot be judged shows an error on its own two readings, not a
failure; see [When an assertion cannot be
judged](/pulsix/reference/checks/assertions/#when-an-assertion-cannot-be-judged).

## Examples

**SSH answers with the right protocol.** **Port** `22` and the assertion

```
ssh=response matches "^SSH-2\\.0"
```

A server that accepts the connection but sends something else raises *TCP assertion
failed (critical)*.

**Redis answers a command.** **Port** `6379`, **send** `PING\r\n`, **expect** `+PONG`,
and a rule with severity *crit*:

```
tcp.banner_match < 1
```

**Slow connections.** The assertion `fast=connect_ms < 200 @warn` raises *TCP assertion
failed* when connecting takes 200 ms or more.

## Related pages

- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/)
- [Assertions](/pulsix/reference/checks/assertions/)
- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [TLS certificate check](/pulsix/reference/checks/tls/)
- [HTTP check](/pulsix/reference/checks/http/)
- [Monitoring: web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring)
