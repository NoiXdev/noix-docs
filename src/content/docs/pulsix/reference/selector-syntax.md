---
title: Tag selector syntax
description: The expression language that selects hosts by tags, by kind and by where they come from.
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
key   := [a-z0-9_.-]+  |  host.kind  |  host.source  |  host.tf_group
value := bare word | "quoted string"
```

Besides tags, a condition can name a property of the host itself:

- `host.kind`, whether the host is a [server or a
  client](/pulsix/user/hosts/#servers-and-clients). It takes `=`, `!=` and `in` with the
  values `server` and `client`; `host.kind exists` is not allowed, because every host has
  a kind.
- `host.source`, where the host comes from: `manual` for a host created in Pulsix,
  `terraform` for a [host from Terraform](/pulsix/user/terraform/hosts/). It takes `=`,
  `!=` and `in` with these two values; `host.source exists` is not allowed, because every
  host has a source.
- `host.tf_group`, the groups the Terraform state gives a host from Terraform. A host has
  several, so `host.tf_group = web` and `host.tf_group in (web, db)` match a host with any
  of those groups, `host.tf_group != web` matches a host without the group `web` (every
  manual host among them, since a manual host has no state groups), and
  `host.tf_group exists` matches a host with at least one state group.

`kind = client` still means a tag named `kind`. The state groups are the ones the state
gives the host, also those Pulsix cannot turn into inventory groups; a host's inventory
groups are not tags.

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
| `host.source = terraform` | every host from Terraform |
| `host.tf_group = web` | hosts from Terraform whose state gives them the group `web` |
| `role = db and host.source = manual` | database hosts created in Pulsix |

Keywords are case-insensitive; keys and values are matched exactly. There is no
`or`: create a second group instead.

A selector may have up to 32 conditions and be up to 4096 characters long; a longer
one is refused when you save it. Fact tags and manual tags are merged before
matching; a manual tag overrides a fact tag with the same key.

Tag keys may not start with `host.`: that prefix is kept for host properties. A host
that already carries such a tag has to have it renamed before its tags can be saved
again. The fleet overview's tag filter does not take `host.` keys either; to filter by
kind or source there, filter by a monitoring group whose selector uses `host.kind`,
`host.source` or `host.tf_group`.
