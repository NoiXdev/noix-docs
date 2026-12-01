---
title: Network check
description: The network check reports traffic, error and drop rates for each of the host's network interfaces.
sidebar:
  label: Network
  order: 13
---

The network check reports, for each network interface, the bytes received and sent per
second, and the receive and send errors and dropped packets per second. Its plugin is
`network`, and it runs on the host's own agent. Every new organization starts with it,
checking every 60 seconds, on every real interface the host has. In the check form's
plugin picker it is called *Network*.

## When to use it

- To see how much traffic a host handles, and to notice a link that is full.
- To raise an alert on errors or drops, which point to a bad cable, a duplex mismatch or
  an overloaded interface.

The check only reads the interfaces' own counters. It does not test whether the host can
be reached; for that, use the [ping](/pulsix/reference/checks/icmp/) or
[TCP](/pulsix/reference/checks/tcp/) check.

## Platforms

The check runs on Linux, macOS and Windows and reports the same six readings on each.
What differs is which interfaces it leaves out by default; see [Which interfaces are
found](#which-interfaces-are-found). Nothing needs to be installed.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `interfaces` | Interfaces (one per line, empty means every real interface) | list (one entry per line in the form) | empty: every real interface that is up, see below | interface names; no entry may be empty or only spaces |

#### interfaces

- **Empty** (the default) means every interface the agent finds, with the rules in
  [Which interfaces are found](#which-interfaces-are-found).
- **A list** means exactly those interfaces, written as the system names them (`eth0`,
  `bond0`, `en0`, `Ethernet`). A listed interface is reported even if it is one the
  default would leave out, such as a bridge or the loopback interface.
- A listed interface the host does not have shows *collection failed*.
- An interface name longer than 512 bytes, or containing a control character, is never
  reported.

### Which interfaces are found

Without an **interfaces** list, the check reports every interface that is **up**, except
the loopback interface and those whose name starts with one of these:

| System | Left out by default (name starts with) |
|---|---|
| Linux | `veth`, `docker`, `br-`, `virbr`, `cni`, `flannel`, `cali`, `vxlan`, `kube-`, `tun`, `tap`, `vnet`, `podman`, `lxcbr`, `lxdbr`, and the Proxmox VE guest firewall links `fwbr`, `fwpr`, `fwln` |
| macOS | `lo`, `utun`, `awdl`, `llw`, `gif`, `stf`, `bridge`, `anpi`, `ap` |
| Windows | `Loopback`, `isatap`, `Teredo`, `6TO4`, `Local Area Connection*` (the asterisk is part of the name) |

These are the virtual interfaces that containers, bridges, tunnels and virtual machines
create. An interface that is down is not reported until it is up again.

### In the web interface

To watch only the uplinks of a group of routers, add a check:

- **Plugin:** *Network*
- **Key:** `network`
- **Interfaces:**
  ```
  bond0
  eth0
  ```
- **Interval (seconds):** `30`
- **Binds to:** the group

With the key `network`, this replaces the check every organization starts with on the
group's hosts. Give it a key of its own, such as `network-uplink`, and it runs next to it.

### In agent.yaml

```yaml
checks:
  local-uplink:
    plugin: network
    interval_seconds: 30
    params:
      interfaces:
        - bond0
        - eth0
```

To watch every interface, leave `params` out. The rules for checks on the host are in
[Agent configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `net.rx_bytes_per_s` | each interface (item = interface name) | bytes/s (number) | Bytes received per second |
| `net.tx_bytes_per_s` | each interface | bytes/s (number) | Bytes sent per second |
| `net.rx_errors_per_s` | each interface | count/s (number) | Receive errors per second |
| `net.tx_errors_per_s` | each interface | count/s (number) | Send errors per second |
| `net.rx_drops_per_s` | each interface | count/s (number) | Received packets dropped per second |
| `net.tx_drops_per_s` | each interface | count/s (number) | Outgoing packets dropped per second |

All six are **rates**: the change of the interface's counters since the check's own
previous reading of that interface, divided by the time in between, whatever the
interval. So the readings are averages over the interval, and an interface reports
nothing in the round after any of these:

- the check started, the agent restarted or the check was edited;
- the interface was not measured in the previous round: missing, not listed yet, or
  down (without an **interfaces** list, an interface that is down is not measured);
- one of its counters went backwards, for example because the interface was re-created.

The round after that reports again. Several `network` checks watching the same interface
each measure over their own interval. See [Rates](/pulsix/reference/checks/how-checks-work/#rates).

Each interface is also a discovered item, which can be ignored without stopping its
readings; see [Items and decisions](/pulsix/user/items/).

## Default rules

No default rules. Useful rules:

| Condition | Severity | Meaning |
|---|---|---|
| `net.rx_errors_per_s > 0 or net.tx_errors_per_s > 0`, for 10 minutes | warn | The interface keeps producing errors |
| `net.rx_drops_per_s > 100`, for 10 minutes | warn | The host keeps dropping incoming packets |
| `net.tx_bytes_per_s > 100000000`, for 15 minutes | warn | More than about 100 MB/s sent for a long time |

## Errors

- A listed interface the host does not have shows *collection failed* on its six
  readings with the reason `network: interface "eth9": not found in the interface counters`. Check the name with `ip link` (Linux), `ifconfig` (macOS) or
  `Get-NetAdapter` (Windows).
- If the host's interface counters cannot be read at all, the check reports nothing that
  round, and the agent notes the reason in its own log. The next good round still
  reports rates, measured over the longer stretch.

See [When a reading cannot be taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**Errors on a server's uplink.** Keep the default check and add an expression rule on
`net.rx_errors_per_s`, bound to the server's item `eth0` (see [Where a rule
applies](/pulsix/user/rules-and-states/#where-a-rule-applies)):

```
net.rx_errors_per_s > 1
```

with a duration of 5 minutes and severity *warn*.

**A saturated 1 Gbit/s link.** 1 Gbit/s is 125 000 000 bytes per second. An expression
rule with severity *warn* matches at 90 % for a quarter of an hour:

```
avg(net.rx_bytes_per_s, 15m) > 112500000
```

## Related pages

- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Items and decisions](/pulsix/user/items/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [SNMP check](/pulsix/reference/checks/snmp/), for the interfaces of switches and routers
- [Proxmox VE check](/pulsix/reference/checks/proxmox/)
