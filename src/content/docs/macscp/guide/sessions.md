---
title: Saved sessions
description: The session sidebar — groups, tags, the session overview, export and import.
sidebar:
  order: 2
---

Sessions are the entries in the left-hand sidebar: saved connections you can reconnect with one click. Sessions live next to your documents — passwords and passphrases stay in the macOS Keychain, everything else on your machine.

## The session sidebar

- **Double-click** a session to connect.
- **Rename inline**, nest **groups** (folders can have a parent, and you drag them into order), and filter by a set of **tags** with the filter bar — the bar can be switched off.
- Search the session tree with the filter field.
- A **compact mode** (a setting) changes row density only.
- "Move to…" moves a folder without dragging.

## The session overview

A single click on a session shows its details before you connect:

- **Connection facts** — protocol, host, and the like, derived from what is stored.
- **Recent connections** — the session's own connection history.
- **Snippets** — the session's snippets with a one-click Run; running one connects, opens the terminal, and sends the command.
- Three actions for the session, including export.

## Duplicate and organize

- Duplicating a session carries references, not secrets — the duplicate points at the same keychain entry rather than copying a password around.
- A name that would replace another session warns you first.
- Sessions export and import with their **nesting** carried along.

## Import from Cyberduck

macSCP can bring in your existing Cyberduck bookmarks — see [Import from Cyberduck](/macscp/guide/import/).

## Where your data lives

Per-session audit logs are stored in `~/Library/Application Support/macSCP/audit/`, one file per saved connection. Deleting a saved connection deletes its log. Settings → Manage Data shows the folders the app uses.
