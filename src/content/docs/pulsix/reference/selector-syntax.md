---
title: Tag selector syntax
description: The expression language that selects hosts by tags.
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
key   := [a-z0-9_.-]+
value := bare word | "quoted string"
```

Examples:

| Selector | Matches |
|---|---|
| `role = db` | hosts tagged `role=db` |
| `role = db and env = prod` | both tags present with these values |
| `zone in (fra, hel)` | either zone |
| `os = debian and arch != arm64` | Debian hosts that are not arm64 |
| `backup exists` | hosts that have a `backup` tag with any value |

Keywords are case-insensitive; keys and values are matched exactly. There is no
`or`: create a second group instead.

A selector may have up to 32 conditions and be up to 4096 characters long; a longer
one is refused when you save it. Fact tags and manual tags are merged before
matching; a manual tag overrides a fact tag with the same key.
