---
title: DNS check
description: The DNS check looks up a name and reports whether it resolves, how long the lookup took and whether the answer is the one expected.
sidebar:
  label: DNS
  order: 77
---

The DNS check looks up a name for one record type and reports whether it resolved, how
long that took and, if you name one, whether the expected answer was among the records.
Its plugin is `dns`, and it runs on the Pulsix server, so the host needs no agent. It is
not set up for new organizations. In the check form's plugin picker it is called *DNS*.

## When to use it

- To see that your public names (a website, a mail exchanger) resolve, and to the right
  addresses.
- To watch a DNS server of your own: whether it answers, and how fast.
- To notice when a record changes unexpectedly, with **expect** or
  [assertions](#assertions).

It asks one question per run and changes nothing. It does not look up reverse (PTR),
SRV or SOA records.

## Platforms

The check runs on the **Pulsix server**, and with [vantage
points](/pulsix/reference/checks/vantage-points/) also on agents in your monitoring
groups, on Linux, macOS and Windows alike. It needs no privileges. Without a **server**,
it asks the resolver of the machine it runs on: the Pulsix server's, or the probing
agent's, which may give different answers inside a company network. What all checks
from the Pulsix server share is on [Checks from the Pulsix
server](/pulsix/reference/checks/server-checks/).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `name` | *Name to resolve* | text | `{address}` | a DNS name, at most 253 bytes; may contain `{address}` |
| `type` | *Record type* | choice | `A` | `A`, `AAAA`, `CNAME`, `MX`, `TXT`, `NS` |
| `server` | *DNS server* | text | the resolver of the machine the check runs on | an IP address with an optional port; an IPv6 address with a port in brackets |
| `expect` | *Expected answer* | text | none | not empty when set; at most 500 bytes |
| `timeout_s` | *Timeout (seconds)* | number | 5 | 1 to 30 |
| `assertions` | *Assertions (one per line, name=assertion)* | list | none | at most 32 entries of 512 bytes; see [Assertions](#assertions) |
| `vantage_manager` | *Probe from the Pulsix server* | on/off | on | see [Vantage points](/pulsix/reference/checks/vantage-points/#parameters) |
| `vantage_groups` | *Probe from the agents of these groups* | list | none | at most 8 monitoring groups |
| `agents_per_group` | *Agents per group* | number | 3 | 1 to 10 |
| `fail_policy` | *The check is down when* | choice | `any` | `any`, `majority`, `all` |

**name** is the name looked up. A DNS name is labels of letters, digits, hyphens and
underscores separated by dots, each label 1 to 63 bytes, with an optional trailing dot.
`{address}` is replaced with the host's address, so the default looks up the host's
own name. A name without `{address}` is the same for every host the check is bound to;
the host only decides where the result is shown.

An `A` or `AAAA` lookup of an IP address asks no server and could never fail, so it is
refused with "name is an address". A host whose address is an IP address therefore
needs a **name** of its own.

**type** is the record type asked for:

| Type | The answers are |
|---|---|
| `A` | IPv4 addresses (only IPv4 is asked) |
| `AAAA` | IPv6 addresses (only IPv6 is asked) |
| `CNAME` | the canonical name. A name without a CNAME record that does have addresses answers with its own name |
| `MX` | the mail servers' names, without their preference |
| `TXT` | the text records, each as received |
| `NS` | the name servers' names |

**server** is the DNS server to ask, as an IP address, for example `192.0.2.53`,
`192.0.2.53:5353`, `2001:db8::53` or `[2001:db8::53]:5353`. The port defaults to 53. It
cannot contain `{address}`. A server address that is [never
checked](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked) is
refused with "target address not allowed".

**expect** is an answer that must be among the records. It is compared without regard
to case, spaces around it or a trailing dot, and an IPv6 address matches in any
spelling (`2001:db8::1` equals `2001:0db8:0:0:0:0:0:1`). A missing answer is not a
failure: the name resolved, `dns.up` is 1 and `dns.answer_match` is 0.

**timeout_s** is how long the lookup may take. It is never longer than the check's
interval minus one second.

### In the web interface

Under **Checks → New check**:

- **Plugin:** *DNS*
- **Key:** `dns-www`
- **Interval (seconds):** `300`
- **Binds to:** the host that serves the website
- **Name to resolve:** `www.example.com`
- **Record type:** `A`
- **Expected answer:** `192.0.2.10`

Assertions are edited as rows or, with the **Rows** | **Text** switch, one entry per line.

### In agent.yaml

The DNS check runs on the Pulsix server and cannot be defined in a host's `agent.yaml`;
the agent refuses such an entry with "the plugin runs on the server, not on the agent".

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `dns.up` | the host | number, 1 or 0 | 1 when the name resolved to at least one record of the type, else 0 |
| `dns.failure` | the host | word | `none` while up, otherwise why not: `nxdomain`, `servfail`, `timeout`, `refused`, `unreachable` or `error`; see [Failure reasons](/pulsix/reference/checks/server-checks/#failure-reasons) |
| `dns.resolve_ms` | the host | milliseconds | Time the lookup took; only while up |
| `dns.answer_match` | the host | number, 1 or 0 | 1 when **expect** is among the answers, else 0; only with **expect** and while up |
| `dns.assertion` | each assertion (item = its name) | word | `pass`, or the entry's severity (`warn` or `crit`) when it failed |
| `dns.assertion_actual` | each assertion (item = its name) | word | What was seen: a number, a text in quotes, or `absent` |

- `nxdomain` covers both a name that does not exist and a name without a record of the
  type asked: an `AAAA` check of a name with only IPv4 addresses reads `dns.up = 0`.
- `servfail` means the server answered with an error, such as a refusal to answer or a
  failure of its own.
- `refused` and `unreachable` are reported when the check could not reach the **server**
  it names.
- While the check is down, `dns.resolve_ms`, `dns.answer_match` and the assertion
  readings are absent; on the host page they go stale until it is up again.

## Assertions

**assertions** states what a good answer looks like, one entry per line, each with a
name and an optional `@warn`. The syntax, the operators and how results are reported
are on [Assertions](/pulsix/reference/checks/assertions/). The DNS check knows these
subjects:

| Subject | Kind | What it is |
|---|---|---|
| `resolve_ms` | number | Time the lookup took, in milliseconds |
| `answer_count` | number | Number of answers |
| `answers` | text | All answers, sorted and joined with ", ". Names (`CNAME`, `MX`, `NS`) in lower case without the trailing dot; addresses and text records as received |
| `answer("value")` | present or not | Whether one answer equals the value, compared like **expect**. Takes only `exists` and `!exists`; the value is 1 to 256 bytes |

Numbers take `<` `<=` `>` `>=` `==` `!=` and `in a..b`; `answers` takes `==` `!=`
`contains` `!contains` `matches` `!matches`.

```
ip=answer("192.0.2.1") exists
old=answer("198.51.100.7") !exists
two=answer_count >= 2
fast=resolve_ms < 100 @warn
mx=answers == "mx1.example.com, mx2.example.com"
spf=answers contains "v=spf1"
```

- `answers` is sorted, so an assertion on it does not depend on the order the server
  sends.
- Assertions are judged only while the check is up. A check that is down alerts through
  *DNS check down* instead.
- In `dns.assertion_actual`, times are whole milliseconds; `answer("…")` shows the
  matching answer, or `absent`.

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| DNS check down | `dns.up < 1` | crit |
| DNS assertion failed | an assertion reports `warn` (`dns.assertion` is `warn`) | warn |
| DNS assertion failed (critical) | an assertion reports `crit` (`dns.assertion` is `crit`) | crit |

None of them has a duration or a clear value. See [Default
rules](/pulsix/reference/checks/server-checks/#default-rules) and [Assertions: default
rules](/pulsix/reference/checks/assertions/#default-rules). There is no rule on
`dns.answer_match`; add one if you use **expect** without assertions.

## Errors

The check shows *collection failed*, and its state is *unknown* rather than down, when
it could not be made:

- "host has no address" or "target is not a valid address": **name** contains
  `{address}`, and the host has no usable address.
- "name is an address": an `A` or `AAAA` lookup of an IP address; set **name** to a
  host name.
- "target address not allowed": the **server** is an address the Pulsix server never
  checks; see [Addresses that are never
  checked](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked).
  From an agent, "target address not allowed by the agent's local policy" means the
  agent's own deny list refused it.

An assertion that cannot be judged shows an error on its own two readings, not a
failure; see [When an assertion cannot be
judged](/pulsix/reference/checks/assertions/#when-an-assertion-cannot-be-judged).

## Examples

**The website points to the right server.** **Name** `www.example.com`, **type** `A`,
**expect** `192.0.2.10`, and a rule with severity *crit*:

```
dns.answer_match < 1
```

**Your own DNS server answers.** Bind the check to the DNS server's host, set **server**
to its IP address, for example `192.0.2.53`, and **name** to a name it serves, such as
`intranet.example.com`. A server that stops answering raises *DNS check down* with the
reason `timeout` or `refused`. Add `fast=resolve_ms < 50 @warn` to hear about slow
answers.

**Mail exchangers unchanged.** **Name** `example.com`, **type** `MX`, and the assertion

```
mx=answers == "mx1.example.com, mx2.example.com"
```

## Related pages

- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/)
- [Assertions](/pulsix/reference/checks/assertions/)
- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [HTTP check](/pulsix/reference/checks/http/)
- [Monitoring: web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring)
