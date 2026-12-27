---
title: Assertions
description: State what a good response looks like on the HTTP, TCP, DNS, TLS and SNMP checks, and get pass, warn or crit for each statement.
sidebar:
  label: Assertions
  order: 72
---

An **assertion** is one statement about what a check from the Pulsix server saw: "the
status is 200", "the certificate is valid for more than 14 days", "the UPS load is below
80". Each statement reports *pass*, or the severity you gave it when it fails, together
with the value that was seen. Five checks take them, each in the parameter
**assertions** (*Assertions (one per line, name=assertion)* in the check form). The
syntax, the operators and the results are the same everywhere; only the **subjects**,
the things a statement can look at, belong to each check.

| Check | Subjects | Listed on |
|---|---|---|
| `http` | `status`, `response_ms`, `ttfb_ms`, `size`, `redirects`, `cert_days`, `cert_issuer`, `body`, `header("Name")`, `json("$.path")`, `html("selector")`, `html("selector") count` | [HTTP check](/pulsix/reference/checks/http/#assertions) |
| `tcp` | `connect_ms`, `response_ms`, `response` | [TCP check](/pulsix/reference/checks/tcp/#assertions) |
| `dns` | `resolve_ms`, `answer_count`, `answers`, `answer("value")` | [DNS check](/pulsix/reference/checks/dns/#assertions) |
| `tls` | `handshake_ms`, `cert_valid`, `cert_days`, `cert_issuer`, `cert_subject`, `cert_sans`, `version`, `cipher` | [TLS check](/pulsix/reference/checks/tls/#assertions) |
| `snmp` | `value("name")`, `response_ms`, `uptime` | [SNMP check](/pulsix/reference/checks/snmp/#assertions) |

The `icmp` check takes no assertions.

## Syntax

One assertion per line:

```text
name=subject operator operand
name=subject operator operand @warn
```

```text
ok=status == 200
fast=response_ms < 800 @warn
cert=cert_days > 14 @warn
version=json("$.version") matches "^2\\."
ssh=response matches "^SSH-2\\.0"
busy=value("ups_load") < 80
```

- **name** is 1 to 64 letters, digits, `_`, `.` or `-`. It becomes the item the two
  readings of the assertion are reported on, so each name is used once in a check. On
  the `http` check it must also differ from every **json_values** name, on the `snmp`
  check from every **oids** name.
- **subject** is what the statement looks at, from the check's list above. Some take a
  quoted argument: `header("Cache-Control")`, `json("$.status")`, `html("h1")`,
  `answer("192.0.2.1")`, `value("ups_load")`.
- **operator** and **operand**: see [Operators](#operators). `exists` and `!exists`
  take no operand.
- **severity**: a failed assertion reports `crit`. Write `@warn` at the end to report
  `warn` instead; `@crit` is accepted and means the default. Nothing else may follow the
  operand.

Limits: at most 32 assertions per check and 512 bytes per line. A line must be valid
UTF-8 and may not contain control characters such as a tab; inside a string, write `\t`
or `\n` instead. A line that does not follow the syntax is refused when you save the
check, with the reason.

In the check form, assertions are edited as rows with the columns *Name*, *Subject*,
*Operator*, *Value* and *Severity*. *Add assertion* adds a row, the remove button at a
row's end removes it, and a count says how many there are of the most allowed, for
example *2 of 32*. The **Rows** | **Text** switch shows the same list as text, one line
per assertion as above, and back. Text that does not follow the syntax stays in the
text view, which names the line to correct, and the check is not saved until it is
corrected, so nothing is lost. A stored list that cannot be read as rows (for example
one written by a newer version) opens as plain text with the reason under it; it, too,
must be corrected before the check is saved, and *Edit as rows* appears once it can be
read.

When a save is refused because of one assertion, the reason shows on that assertion's
row and the cursor goes to it.

## Operators

| Operator | Holds when | Operand |
|---|---|---|
| `<` `<=` `>` `>=` | the number is smaller, at most, larger, at least | a number |
| `==` `!=` | the value equals, does not equal the operand | a number, or a string for text |
| `in` | the number lies in the range, both ends included | a range `a..b` |
| `contains` `!contains` | the text holds, does not hold the operand | a string |
| `matches` `!matches` | the regular expression finds, does not find a match in the text | a string |
| `exists` `!exists` | the header, JSON value, element or answer is there, is not there | none |

Which operators a subject takes depends on its kind:

- **Numeric subjects** (times, counts, `status`, `size`, `cert_days`, `cert_valid`,
  `version`, `uptime`, `html("…") count`) take `<`, `<=`, `>`, `>=`, `==`, `!=` and
  `in`.
- **Text subjects** (`body`, `cert_issuer`, `response`, `answers`, `cipher`, …) take
  `==`, `!=`, `contains`, `!contains`, `matches` and `!matches`.
- `header("…")`, `json("…")` and `html("…")` of the `http` check take the text
  operators and also `exists` and `!exists`.
- `answer("…")` of the `dns` check takes only `exists` and `!exists`.
- `value("…")` of the `snmp` check takes every numeric and text operator: `== 2`
  compares numbers, `== "online"` text. See the [SNMP check](/pulsix/reference/checks/snmp/#assertions).

The operands:

- **A number** is decimal, with an optional sign and fraction: `200`, `-5`, `0.5`. Not
  `1e3`, `.5` or `1,000`.
- **A range** is two numbers joined by `..`, without spaces, the first not larger than
  the second: `200..299`.
- **A string** is written like a JSON string, in double quotes. A quote inside it is
  `\"`, a backslash `\\`. So the regular expression `^2\.` is written `"^2\\."`; a
  single `\.` is refused, because `\.` is not an escape JSON knows.

Text comparisons are case-sensitive. `contains` looks for the operand anywhere in the
text.

**Regular expressions** (`matches`, `!matches`) find a match anywhere in the text unless
you anchor them with `^` and `$`; `(?i)` at the start makes one ignore case. They run
without backtracking, so lookahead, lookbehind and backreferences are not available. A
pattern is at most 256 bytes and must not be too large once compiled (at most 1 000
instructions); a larger one is refused with "the pattern is too complex". Every check
also has a budget for the work its patterns may do on one response; a pattern that
would exceed it is not run, see [When an assertion cannot be
judged](#when-an-assertion-cannot-be-judged).

**When nothing is found**, the value seen is `absent`. For a text (a header the
response does not have, a JSON path or selector that matches nothing, an answer that is
not there, a server that sent no line), `exists` fails, `!exists` and `!=` pass, and
every other operator fails. A number that could not be measured (such as the reply time
of a server that sent nothing) and a value the SNMP device does not have fail every
operator, `!=` included.

## Results

Each assertion gives two readings, both words, with the assertion's name as the item:

| Reading | Value |
|---|---|
| `<plugin>.assertion` | `pass`, or the assertion's severity (`warn` or `crit`) when it failed |
| `<plugin>.assertion_actual` | what was seen: a number as is, a text in double quotes (at most 128 bytes), or `absent` when nothing was found |

So an `http` check reports `http.assertion` and `http.assertion_actual`, a `tcp` check
`tcp.assertion` and `tcp.assertion_actual`, and so on. Times are shown in whole
milliseconds, `cert_days` with one decimal, a TLS `version` as `1.2` or `1.3`. Each
check's page lists the values that are special to it.

On the host page, the assertions of a check are listed in one table, *Assertions of*
the check, in the order you wrote them, with the columns *Name*, *Assertion*,
*Severity*, *Status*, *Seen*, *Last result* and *Actions*. The status is *pass*, *warn*
or *crit*, *not evaluated* when the assertion could not be judged (the reason is under
*Seen*), or *no result* when nothing has come in yet. The actions are **Ignore** (or
**Watch**), **Rules**, which shows the rules that judge the row, and **Forget** once its
readings are stale. The assertions are not listed again among the check's other values.

An alert raised by a failed assertion names the statement and what was seen, for
example `status == 200 — saw 503`.

## When an assertion cannot be judged

Assertions are judged only while the check is **up**. A check that is down reports its
failure reason instead (see [Down is a
reading](/pulsix/reference/checks/server-checks/#down-is-a-reading)), raises its own
*check down* alert, and its assertion rows go stale until it is up again.

An assertion that cannot be judged on an up check is not a failure: both of its
readings carry an error, the row shows *not evaluated* with the reason, and a rule on it
goes *unknown*. This happens when:

| Text | Meaning |
|---|---|
| the assertion is not valid | The line could not be read, for example on an agent that does not know a newer part of the syntax yet |
| the pattern takes too much work for this response | The check's regular expressions would together do more work on this response than allowed. Use a shorter or simpler pattern, or fewer patterns on long texts |
| the vantage point that answered did not evaluate this assertion; update its agent | See [Older agents as probing points](#older-agents-as-probing-points) |

Each check adds its own cases, such as a body that is too long or a certificate asked of
a plain `http://` URL; its page lists them. A check that could not be attempted at all
(a missing secret, an address that is not allowed) shows its error on every assertion,
as on all its other readings.

## Default rules

Every organization has two rules for each check that takes assertions. They judge the
`warn` and `crit` results, so a failed assertion alerts with the severity you gave it.

| Rule | Condition | Severity |
|---|---|---|
| Web assertion failed | `http.assertion` is `warn` | warning |
| Web assertion failed (critical) | `http.assertion` is `crit` | critical |
| TCP assertion failed | `tcp.assertion` is `warn` | warning |
| TCP assertion failed (critical) | `tcp.assertion` is `crit` | critical |
| DNS assertion failed | `dns.assertion` is `warn` | warning |
| DNS assertion failed (critical) | `dns.assertion` is `crit` | critical |
| TLS assertion failed | `tls.assertion` is `warn` | warning |
| TLS assertion failed (critical) | `tls.assertion` is `crit` | critical |
| SNMP assertion failed | `snmp.assertion` is `warn` | warning |
| SNMP assertion failed (critical) | `snmp.assertion` is `crit` | critical |

Existing organizations received them with an upgrade, unless they already had a rule of
the same name. They judge nothing until a check with assertions reports. You can edit,
disable or delete them like any other rule; see [Rules and
states](/pulsix/user/rules-and-states/#starter-rules).

## Older agents as probing points

The `http`, `tcp`, `dns` and `tls` checks can also be probed from agents in your
monitoring groups (see [Vantage points](/pulsix/reference/checks/vantage-points/)). An
agent from a release before assertions on that check ignores them and reports only the
check's other readings. Pulsix notices such an agent once it has answered twice without
evaluating the assertions, counting only answers from about half an hour after the
assertions were set or changed (or after the Pulsix server started), so an agent that
simply has not received the change yet is never blamed. It then shows each assertion as
*the vantage point that answered did not evaluate this assertion; update its agent*.
Update the agent to have the assertions judged.

An agent that knows assertions but not a newer part of a subject, such as a newer CSS
selector form, reports that assertion as *the assertion is not valid* until it is
updated, rather than judging it differently. `snmp` checks always run from the Pulsix
server, so this never concerns them.

## Related pages

- [HTTP check](/pulsix/reference/checks/http/#assertions),
  [TCP check](/pulsix/reference/checks/tcp/#assertions),
  [DNS check](/pulsix/reference/checks/dns/#assertions),
  [TLS check](/pulsix/reference/checks/tls/#assertions),
  [SNMP check](/pulsix/reference/checks/snmp/#assertions) — the subjects of each check
- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/)
- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Alerting: the reason on an alert](/pulsix/user/alerting/#the-reason-on-an-alert)
- [Items and decisions](/pulsix/user/items/)
