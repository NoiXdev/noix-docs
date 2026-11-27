---
title: SNMP checks
description: Watch switches, printers, UPSs and other devices that cannot run an agent, over SNMP v2c or v3.
sidebar:
  order: 2.6
---

The `snmp` check asks a device for values over SNMP. It is for equipment that cannot run
an agent: switches, routers, firewalls, printers, UPSs. The Pulsix server itself sends the
requests to the host's **address**, so the host needs **monitored** switched on and an
address, and no agent. It reports whether the device answers, how fast, its uptime, the
values of the objects (OIDs) you list and, if you ask, the status, throughput and errors
of every network interface.

The check needs a [secret](/pulsix/user/organization-secrets/) that holds the device's
credentials. Create it first under *Settings → Organization → Secrets*, then name it in
the check.

It is a check definition like any other, bound to the organization, a monitoring group or
a host, with an interval; its readings go through the same
[rules](/pulsix/user/rules-and-states/), alerts and graphs. Traps, walking an arbitrary
part of the device's tree, MIB files and symbolic names, SNMP v1 and writing to a device
are not supported.

## Versions and the secret

Choose the version with the **version** parameter; the secret's fields depend on it.

| Version | Fields of the secret |
|---|---|
| `v2c` (default) | **community**: the community string |
| `v3` | **username**, **auth_protocol** (`SHA`, `SHA-256` or `SHA-512`) and **auth_password**, at least 8 characters; optionally **priv_protocol** (`AES` or `AES-256`) and **priv_password**, at least 8 characters |

With a privacy protocol and password, v3 runs authenticated and encrypted; without them,
authenticated only. A user without authentication (no auth and no privacy) is not
supported. Give both privacy fields or neither. `AES-256` is the variant many agents call
`AES-256` (the Blumenthal key extension), not the `AES-256-C` some vendors offer.

A missing or invalid field is reported as an error on every reading, naming the secret and
the field and never a value.

## Parameters

| Parameter | Values | Default |
|---|---|---|
| **secret** | The name of a secret of this organization | required |
| **version** | `v2c` or `v3` | `v2c` |
| **port** | 1 to 65535 | 161 |
| **timeout_seconds** | 1 to 30, for each request | 5 |
| **oids** | Up to 32 objects to read, one per line, as `name=OID` | none |
| **interfaces** | Report the device's network interfaces | off |
| **assertions** | Statements about the values, one per line, see [Assertions](#assertions) | none |

A check needs at least one entry in **oids** or **interfaces** switched on.

### OIDs

An entry is a name, `=`, and the object's numeric identifier, for example
`battery=1.3.6.1.2.1.33.1.2.4.0`.

- The name has 1 to 64 letters, digits, `_`, `.` or `-`, and each name is used once in a
  check. It becomes the item of the readings.
- The OID is numbers separated by dots, with an optional leading dot, 2 to 128 numbers,
  each at most 4294967295. Symbolic names such as `sysDescr.0` are not understood.
- The first number is 0, 1 or 2, and after 0 or 1 the second number is at most 39.
  Devices cannot be asked for anything else.

An entry whose name is valid but whose OID SNMP cannot send shows as an error on its own
item and does not affect the others.

## Readings

| Reading | Reported per | Meaning |
|---|---|---|
| `snmp.up` | the host | 1 when the device answered the first request, 0 when it did not |
| `snmp.response_ms` | the host | The round trip of the first request alone. For v3 it leaves out the exchange that sets up the session |
| `snmp.uptime_seconds` | the host | How long the device says it has been running |
| `snmp.value` | OID name | A number: integers, counters, gauges and time ticks. A counter is reported as the raw value it has |
| `snmp.text` | OID name | A text value: a string, an OID or an IP address. Cleaned of control characters and cut at 512 bytes; `(empty)` when empty |
| `snmp.if.status` | interface | `up`, `down` or `admin_down` |
| `snmp.if.in_bps` | interface | Bits per second received |
| `snmp.if.out_bps` | interface | Bits per second sent |
| `snmp.if.errors` | interface | Errors per second, received and sent together |

`snmp.text` and `snmp.if.status` are words and have no graph; the others are numbers.

## Interfaces

With **interfaces** on, the check reports every interface in the device's interface table.

- An interface is named by the device's `ifName`, else its `ifDescr`, else `if<index>`
  (for example `if4`). When several interfaces share a name, each gets ` (<index>)`
  added, as in `Port (3)`.
- At most 128 interfaces are reported per poll, the ones with the lowest index first. The
  rest are skipped, and the server logs that at most once an hour for each check.
- Status: `up` when the interface works, `admin_down` when somebody switched it off on the
  device, and `down` when it is switched on but not working (no link, for instance).
- An interface that disappears from the device (a tunnel or a dial-up session that ended,
  a module that was removed) or that the device renames stays listed as a *stale* item
  until it is [forgotten](/pulsix/user/items/#forgetting-an-item), by the automatic expiry
  or by hand. The same happens when a name gets an index added because a second interface
  of that name appeared: the old name goes stale and the interface reports under the new
  one.
- Each interface name counts towards the host's limit of
  [4096 distinct readings](/pulsix/user/items/#discovery), up to four per interface. A
  device whose interfaces come and go often can reach it; readings past the limit are
  dropped. Forgetting stale interfaces frees their share.

## Throughput and error rates

`snmp.if.in_bps`, `snmp.if.out_bps` and `snmp.if.errors` are worked out from the device's
counters between two polls, so they have limits:

- **The first poll gives no rate**; rates appear from the second poll on. After a restart
  of the Pulsix server, or when another server takes over, they start over.
- **A counter that went backwards gives no rate for that poll**, and so does a device
  that rebooted (its uptime went backwards). The next poll measures normally.
- **A failed poll** (the device did not answer) is bridged: the next successful poll
  measures across the gap, unless the device rebooted in between.
- Bits per second come from the device's 64-bit counters when it has them, else from its
  32-bit counters. A 32-bit counter that wrapped around once between two polls is handled.
- **A cleared counter on a 32-bit interface can look like a wrap.** The result is one
  false spike for that poll. When the rate of such a wrap is higher than the speed the
  interface advertises, the poll drops the rate (and the error rate with it). The
  speed is used only for this: rates that did not involve a 32-bit wrap are never held
  against it, because devices often advertise less than an interface carries. What stays
  undetectable is a clear on a 32-bit interface whose speed is unknown or whose false
  value stays under the speed (from about 1 Gbit/s at a 60 second interval).
- **Two wraps of a 32-bit counter within one interval read as one.** For fast links,
  prefer devices with 64-bit counters or a shorter interval.
- A cleared error counter gives no error rate for that one poll.

## Errors and "down"

A device that does not answer the first request reports `snmp.up = 0`, like the other
checks from the server, so a rule on it raises an alert. Some failures are not "the device
is down" and are reported as an error on the readings instead, with a fixed text:

| Cause | What you see |
|---|---|
| The address is one the server does not check (see [Checks from the Pulsix server](/pulsix/reference/check-plugins/#checks-from-the-pulsix-server)) | An error on every reading |
| The secret does not exist | `secret "<name>" is not defined`, on every reading; the host page warns before the first poll |
| A field of the secret is missing or invalid | An error naming the secret and the field |
| An OID the device does not have | `the device has no such object` on that item; `snmp.up` stays 1 |
| A request below the level the user needs on the device | `snmp.up` 1, and `the device answered with error AuthorizationError` on each value |

A v3 device that does not accept the credentials (unknown user, wrong password or wrong
privacy password) reads `snmp.up = 0`, so the default rule *SNMP device unreachable*
raises a critical alert. Most devices do not say why they ignore a request once the
session is set up, and a request that was lost looks exactly the same, so Pulsix asks
once more before it judges. If that request gets no answer either, the failure reason is
`auth_or_lost`: the credentials were not accepted, or the requests were lost. Check the
secret first; if it is right, the next poll is normally fine. The reason is `auth` only
when the device says outright that it refuses the credentials. With v2c, a wrong
community string is not answered by most devices, so it reads as `snmp.up = 0` as well.

## Assertions

**assertions** states what good values look like, with the same syntax and `@warn`
severity as [web checks](/pulsix/reference/check-plugins/#assertions). Each statement
reports pass, warn or crit under its name (`snmp.assertion` and
`snmp.assertion_actual`), together with the value seen.

| Subject | What it is |
|---|---|
| `value("name")` | The value of an **oids** entry, by its name |
| `response_ms` | The device's response time |
| `uptime` | The device's uptime in seconds |

```
charging=value("battery_status") == 2
load=value("ups_load") < 80 @warn
fresh=uptime > 3600
```

- `value("name")` compares a number or a text, whichever you write: `== 2` compares
  numbers, `== "online"` text. `<`, `>` and `in a..b` always compare numbers,
  `contains` and `matches` always text. Write a number in double quotes to compare it
  as text, so a device's `2.0` does not equal `"2"`; the row editor accepts the quotes.
- Text from the device that is a number (such as `0.15`) can be compared as a number.
  Other text under a number comparison shows the statement as unknown, with a hint to
  quote the value.
- A value the device does not have fails every statement and shows *absent*.
- Whole numbers are compared exactly as text and always shown exactly. As a number, a
  very large counter (above about 9 × 10^15) is compared approximately, so compare such
  counters as text, in quotes, when every digit matters.
- A time value (TimeTicks) read with `value("name")` is in hundredths of a second:
  `value("x") > 360000` means more than an hour. `uptime` is in seconds. A device's
  uptime starts again at 0 after about 497 days and then reads like a restart once, so
  use `uptime` for "not restarted in the last hour" (`uptime > 3600`), not to alert on
  long uptimes.
- Text is compared as the host page shows it (cleaned, at most 512 bytes); the value
  shown is cut to 128 bytes. The device's credentials are never part of a value or a
  message.
- An assertion's name must differ from every **oids** name, and `value("x")` must name
  one of them. Interface status is not a subject; use the interface rules.

## Default rules

New and existing organizations get these rules, which you can edit or delete:

| Rule | When | Severity |
|---|---|---|
| SNMP device unreachable | `snmp.up` is below 1 | critical |
| Interface down | `snmp.if.status` is `down` | warning |
| SNMP assertion failed | an assertion reports `warn` | warning |
| SNMP assertion failed (critical) | an assertion reports `crit` | critical |

Existing organizations receive them with an upgrade, unless a rule of the same name is
already there. They judge nothing until an `snmp` check reports. "Interface down" is for an interface
that is switched on but not working; one that somebody switched off on the device is
`admin_down` and does not trigger it. Use a [maintenance
window](/pulsix/user/maintenance-windows/) for planned work.

### Unused ports and "Interface down"

Many switches leave every port switched on, including the ones with nothing plugged in.
Such a port is `down`, so "Interface down" warns about **every unused port** from the
first poll: a 48-port switch with 20 empty ports gives 20 warnings. Choose one of these:

- **Switch the unused ports off on the device.** They then report `admin_down`, which
  the rule does not judge, and a port you plug in later has to be switched on there
  first. This also keeps unused ports closed, which is good practice anyway.
- **Ignore the ports' items** with an [item decision](/pulsix/user/items/#ignoring-an-item)
  on the switch's host, one port at a time or with a pattern. Their traffic and status
  are still recorded; they only have no state.
- **Narrow the rule.** Bind "Interface down" to the ports that matter, such as the
  uplinks, as [rules bound to one item](/pulsix/user/rules-and-states/#where-a-rule-applies),
  and delete the organization-wide rule or bind it to a monitoring group of devices on
  which every port counts.

Existing hosts get no SNMP check by themselves; add one to a host or a monitoring group.

## Examples

### A switch and its ports

Create a secret `switch-ro` with the field `community`. Add an `snmp` check to the switch's
host with:

```text
secret: switch-ro
version: v2c
interfaces: on
```

Every port becomes an item with its status and, from the second poll, its traffic and
errors. A rule on `snmp.if.in_bps` scoped to the item of an uplink warns when it passes
the figure you choose. Ports that are switched on but unused raise "Interface down"
warnings; see [Unused ports and "Interface down"](#unused-ports-and-interface-down).

### A UPS value by OID

Create a secret `ups-v3` with the fields `username`, `auth_protocol` (`SHA-256`),
`auth_password`, `priv_protocol` (`AES`) and `priv_password`. Add a check with:

```text
secret: ups-v3
version: v3
oids:
  battery_minutes=1.3.6.1.2.1.33.1.2.3.0
  battery_status=1.3.6.1.2.1.33.1.2.1.0
```

`battery_minutes` is a number (`snmp.value`, item `battery_minutes`); a rule can warn when
it falls below 15. The OIDs belong to the standard UPS-MIB; other devices have their own,
which the manufacturer's MIB file lists.
