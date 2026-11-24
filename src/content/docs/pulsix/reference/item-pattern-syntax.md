---
title: Item pattern syntax
description: The glob-like pattern used to match item names in a decision.
sidebar:
  order: 3.6
---

A [decision](/pulsix/user/items/) can name one item exactly, or write a pattern that
matches several at once.

```
pattern := segment*
segment := "*" | literal
literal := any character other than "*"
```

`*` stands for any run of characters, including none; every other character matches
itself. A pattern must match an item's **whole name**, not just the start or the end.

## Examples

| Pattern | Matches | Does not match |
|---|---|---|
| `/mnt/scratch-*` | `/mnt/scratch-db`, `/mnt/scratch-` | `/mnt/scratch`, `/mnt/old/scratch-db` |
| `*-tmp` | `backup-tmp`, `-tmp` | `backup-tmp2` |
| `sshd` | `sshd` only | `sshd2`, `sshd.service` |
| `*` | every item the decision's scope can see | — |

## What gets refused

A decision marked as an **exact name** but containing a `*` is refused: the character
almost certainly means a pattern was intended, and silently matching nothing would be
unkind. Write it as a pattern decision instead.

## Before it matches anything

A pattern decision does not take effect sight unseen. Saving one previews how many
items in its scope match today, with a second, explicit confirmation above a couple
of hundred — see [Items and decisions](/pulsix/user/items/#patterns).
