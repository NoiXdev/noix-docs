---
title: Rule expression syntax
description: The expression language used by expression-mode rules.
sidebar:
  order: 3.5
---

Expression mode writes out a [rule's](/pulsix/user/rules-and-states/#expression-mode)
condition instead of filling in the form. An expression evaluates to true or false for
one host at one point in time; a rule's severity triggers whenever it does.

```
expr     := or_expr
or_expr  := and_expr ( "or" and_expr )*
and_expr := unary ( "and" unary )*
unary    := "not" unary | compare
compare  := sum ( ( ">" | ">=" | "<" | "<=" | "==" | "!=" ) sum )?
          | metric "in" "(" string ( "," string )* ")"
sum      := term ( ( "+" | "-" ) term )*
term     := factor ( ( "*" | "/" ) factor )*
factor   := number | string | metric | "(" expr ")" | "-" factor
          | ( "avg" | "min" | "max" | "rate" ) "(" metric "," duration ")"
          | "fact" "(" string ")"
metric   := [a-z0-9_]+ "." [a-z0-9_]+
duration := number ( "s" | "m" | "h" )
```

`and` binds tighter than `or`, so `a > 1 or b > 2 and c > 3` reads as `a > 1 or (b > 2
and c > 3)`. Use parentheses wherever that is not what you mean.

## Examples

| Expression | Matches when |
|---|---|
| `disk.used_pct >= 90 or disk.inodes_used_pct >= 90` | either figure for a mount reaches 90 % |
| `avg(cpu.used_pct, 10m) > fact("cpu_count") * 0.8` | the 10-minute average processor usage passes 80 % of the host's own core count |
| `service.state in ("failed", "inactive")` | a unit is in either state |
| `not (mem.used_pct < 50)` | memory usage is 50 % or more |

## Metrics

A bare name such as `disk.used_pct` is the metric's current value. The [check
plugins reference](/pulsix/reference/check-plugins/) lists every metric that exists
today. A rule may only name metrics that belong to the same check as the rule's own
metric — naming one from another check is refused when you save the rule, because it
would never be able to match.

## Window functions

`avg`, `min` and `max` take a metric and a time window (`10m`, `1h`, …) and return
that aggregate over the window, up to a cap of 24 hours. `rate` returns the change per
second between the first and last reading in the window — useful for "how fast is
this filling up" rather than "how full is it right now".

A window with no reading in it, or with only one, is not an error: the rule simply
does not match for that tick.

A rule may use at most 16 distinct time windows. If evaluating a rule on a host keeps
failing, Pulsix tries that host again after 60 seconds.

## Facts

`fact("name")` reads a fact the agent reported about the host, such as its processor
count. A fact is text; `fact(...)` only works as a number where the host's own value
happens to parse as one. A fact that does not parse, or that a given host does not
report at all, makes the rule not match on that host — the same as a metric with no
current value, never an error and never a severity.

## What gets refused

- An expression that is too long, or nested too deeply, is refused when saved.
- A metric from a different check than the rule's own.
- A clear value on a rule whose metric is a word (`in`/`==`/`!=` against a label such
  as `service.state`) — there is no "below" for a label to clear past.
- Dividing by zero is not an error either: like a missing value, it simply means the
  rule does not match on that tick.
