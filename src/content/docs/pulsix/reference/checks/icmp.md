---
title: Ping (ICMP) check
description: The ping check sends ICMP echo requests to a host and reports whether it answers, how many requests were lost and the round-trip time.
sidebar:
  label: Ping (ICMP)
  order: 73
---

The ping check sends a few ICMP echo requests ("pings") to the host's address and reports
whether any came back, how many were lost and how long the round trip took. Its plugin is
`icmp`, and it runs on the Pulsix server, so the host needs no agent. It is not set up
for new organizations. In the check form's plugin picker it is called *Ping (ICMP)*.

## When to use it

- To see whether a host, a switch, a printer or any other device is reachable at all.
- To watch packet loss and latency on the way to a host, for example a branch office
  router or a server at another provider.

It only sends echo requests and reads the replies. A host or firewall that drops pings
reads as down even when its services work; use a [TCP port
check](/pulsix/reference/checks/tcp/) for those.

## Platforms

The check runs on the **Pulsix server**, and with [vantage
points](/pulsix/reference/checks/vantage-points/) also on agents in your monitoring
groups. It pings without special privileges:

| Where it runs | What it needs |
|---|---|
| Pulsix server | Linux allows such pings only to the groups listed in the kernel setting `net.ipv4.ping_group_range`. The standard container setup allows it |
| Agent on Linux | The same setting must include the agent's group. Many current distributions allow every group by default |
| Agent on macOS | Nothing |
| Agent on Windows | Windows offers no ping without privileges, so the check shows *collection failed* from such an agent. Leave Windows hosts out of its vantage groups |

Where pinging is not allowed, the check shows *collection failed* with "icmp socket not
permitted: the kernel setting net.ipv4.ping_group_range must include the manager's group"
(the same text on an agent). What all checks from the Pulsix server share is on [Checks
from the Pulsix server](/pulsix/reference/checks/server-checks/).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `count` | *Pings per run* | number | 3 | 1 to 10 |
| `timeout_s` | *Timeout (seconds)* | number | 5 | 1 to 30 |
| `vantage_manager` | *Probe from the Pulsix server* | on/off | on | see [Vantage points](/pulsix/reference/checks/vantage-points/#parameters) |
| `vantage_groups` | *Probe from the agents of these groups* | list | none | at most 8 monitoring groups |
| `agents_per_group` | *Agents per group* | number | 3 | 1 to 10 |
| `fail_policy` | *The check is down when* | choice | `any` | `any`, `majority`, `all` |

**count** is how many echo requests one run sends. They go out up to 100 ms apart, all
within the first half of the timeout, and the check then waits for replies until every
request was answered or the timeout has passed.

**timeout_s** is how long one run waits in total. It is never longer than the check's
interval minus one second.

The target is the host's address. When it is a host name that resolves to both IPv4 and
IPv6 addresses, the check pings the IPv4 address. Only a reply from that address, to one
of this run's requests, counts.

The ping check takes no assertions; write [rules](/pulsix/user/rules-and-states/) on its
readings instead.

### In the web interface

Under **Checks → New check**:

- **Plugin:** *Ping (ICMP)*
- **Key:** `icmp`
- **Interval (seconds):** `60`
- **Binds to:** a monitoring group with your network devices
- **Pings per run:** `5`
- **Timeout (seconds):** `5`

Every host in the group with **monitored** on and an address is pinged.

### In agent.yaml

The ping check runs on the Pulsix server and cannot be defined in a host's `agent.yaml`;
the agent refuses such an entry with "the plugin runs on the server, not on the agent".

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `icmp.up` | the host | number, 1 or 0 | 1 when at least one reply came back, else 0 |
| `icmp.failure` | the host | word | `none` while up, otherwise why not: `dns`, `timeout`, `unreachable` or `error`; see [Failure reasons](/pulsix/reference/checks/server-checks/#failure-reasons) |
| `icmp.loss_pct` | the host | % (number) | Share of the requests that got no reply, 0 to 100 |
| `icmp.rtt_ms` | the host | milliseconds | Average round trip of the replies that came back; only while up |

- When requests went out and none came back, the check reads `icmp.up = 0` with
  `icmp.failure = timeout` and `icmp.loss_pct = 100`.
- When no request could be sent because the probing machine has no route to the target,
  the reason is `unreachable`. An "unreachable" message from a router on the way is not
  counted as a reply, so it reads `timeout`.
- When the host name does not resolve, the reason is `dns`, and `icmp.loss_pct` is
  absent: nothing was sent.
- `icmp.rtt_ms` is absent while the check is down.

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| Ping check down | `icmp.up < 1` | crit |

It has no duration and no clear value, so a single run without any reply raises a
critical alert that names the reason. You can change or disable it; see [Default
rules](/pulsix/reference/checks/server-checks/#default-rules). There are no rules on
loss or round trip.

## Errors

The check shows *collection failed*, and its state is *unknown* rather than down, when
it could not be made:

- "host has no address" or "target is not a valid address": give the host an address.
- "target address not allowed": the address is one the Pulsix server never checks; see
  [Addresses that are never checked](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked).
  From an agent, "target address not allowed by the agent's local policy" means the
  agent's own deny list refused it.
- "icmp socket not permitted: …": pinging is not allowed on the probing machine; see
  [Platforms](#platforms).
- "open icmp socket: …" followed by what the system answered: the probing machine could
  not open a socket for pinging at all.

See [Down is a reading](/pulsix/reference/checks/server-checks/#down-is-a-reading).

## Examples

**Packet loss on a line.** Ping a branch router with `count` `10`, and add a rule with
severity *warn* and a duration of 10 minutes:

```
icmp.loss_pct > 20
```

**Latency over time.** An expression rule with severity *warn*:

```
avg(icmp.rtt_ms, 15m) > 150
```

**Is it the device or our line?** Ping the devices of a remote site from the Pulsix
server and from two agents in another office, with *The check is down when* set to *most
probing points see it down*. One failing path then does not raise *Ping check down*; see
[Vantage points](/pulsix/reference/checks/vantage-points/).

## Related pages

- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/)
- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [TCP port check](/pulsix/reference/checks/tcp/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Rule expression syntax](/pulsix/reference/rule-expression-syntax/)
- [Monitoring: web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring)
