---
title: Status pages
description: Public status pages with components, incidents, maintenance and subscriptions.
sidebar:
  order: 7
---

A status page tells the outside world how your services are doing, without revealing
anything about the hosts behind them.

:::caution[Not available yet]
Status pages are not in the app yet. This page describes how they will work; the
settings navigation has no *Status pages* entry until they ship.
:::

## Creating a page

A new page takes a slug (`<slug>.<status domain>`), optionally
a custom domain (verified by CNAME), a logo and colours, and whether visitors may
subscribe by e-mail.

## Components

Components are what visitors see, each with a public display name:

| Source | Example |
|---|---|
| Monitoring group | `prod-databases` shown as "Database cluster" |
| Host | `s3-gw-01` shown as "Object storage" |
| Single check | the HTTP check on `api.example.com/health` shown as "API" |

A component's state is the worst state of its source. Hosts and groups can also opt
in from their own page (*Show on status page*); they then appear here for naming and
ordering.

Visitors see the current state, 90-day history bars and an uptime percentage per
component. Hostnames, addresses, metric values and check names are never shown.

## Incidents

An incident has a title, affected components, a status (investigating, identified,
monitoring, resolved) and timestamped updates written in Markdown. Create one from
the page's admin view, from an alert (*Create incident*), or from a host or group
page. One incident can be published to several pages.

## Scheduled maintenance

Public [maintenance windows](/pulsix/user/maintenance-windows/) appear
under *Scheduled maintenance* with the title and text you entered.

## Subscribers

With subscriptions enabled, visitors enter an e-mail address, confirm it, and receive
incident updates and maintenance announcements.

:::note[Availability]
Status pages ship with v0.5.
:::
