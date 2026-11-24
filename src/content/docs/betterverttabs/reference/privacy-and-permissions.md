---
title: Privacy and permissions
description: What BetterVertTabs stores, which Firefox permissions it asks for and why, and that it sends nothing anywhere.
sidebar:
  order: 2
---

## No data, no network

BetterVertTabs collects no data and makes no network requests. It has no account, no settings and no analytics. The only images it shows are the favicons Firefox already has.

## What it stores

| What | Where |
|---|---|
| A tile's original page | On the tab, through Firefox's session store |
| Whether a tile is closed | On the tab, through Firefox's session store |

Groups and pinned tabs are Firefox's own, so Firefox keeps them. Nothing else is stored. Your tabs, pinned tabs and groups stay when you remove the extension.

## Permissions

| Permission | Why |
|---|---|
| `tabs` | To list your tabs with their titles, addresses and favicons, and to open, move, pin, mute, unload and close them. |
| `tabGroups` | To show, create, rename, recolour, collapse and ungroup Firefox's tab groups. |
| `sessions` | To remember each tile's original page across restarts. |

When you install it, Firefox describes the `tabs` permission as access to your browser tabs.

## Source code

BetterVertTabs is open source under the MIT license. The code is on [GitHub](https://github.com/NoiXdev/BetterVertTabs).
