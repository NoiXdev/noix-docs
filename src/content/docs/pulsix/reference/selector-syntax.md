---
title: Tag selector syntax
description: The expression language that selects hosts by tags and by kind.
sidebar:
  order: 3
---

Selectors pick hosts for monitoring groups, host filters and status-page sources.

```
expr  := cond ( "and" cond )*
cond  := key "=" value
       | key "!=" value
       | key "in" "(" value ( "," value )* ")"
       | key "exists"
key   := [a-z0-9_.-]+  |  host.kind
value := bare word | "quoted string"
```

Besides tags, a condition can name a property of the host itself. Today there is one:
`host.kind`, whether the host is a [server or a
client](/pulsix/user/hosts/#servers-and-clients). It takes `=`, `!=` and `in` with the
values `server` and `client`; `host.kind exists` is not allowed, because every host has
a kind. `kind = client` still means a tag named `kind`.

Examples:

| Selector | Matches |
|---|---|
| `role = db` | hosts tagged `role=db` |
| `role = db and env = prod` | both tags present with these values |
| `zone in (fra, hel)` | either zone |
| `os = debian and arch != arm64` | Debian hosts that are not arm64 |
| `backup exists` | hosts that have a `backup` tag with any value |
| `host.kind = client` | every client — notebooks and desktops |
| `role = db and host.kind = server` | database hosts that are servers |

Keywords are case-insensitive; keys and values are matched exactly. There is no
`or`: create a second group instead.

A selector may have up to 32 conditions and be up to 4096 characters long; a longer
one is refused when you save it. Fact tags and manual tags are merged before
matching; a manual tag overrides a fact tag with the same key.

Tag keys may not start with `host.`: that prefix is kept for host properties. A host
that already carries such a tag has to have it renamed before its tags can be saved
again. The fleet overview's tag filter does not take `host.` keys either; to filter by
kind there, filter by a monitoring group whose selector uses `host.kind`.
