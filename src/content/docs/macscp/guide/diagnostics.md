---
title: Connection diagnostics
description: Measure the path to a server step by step — resolve, reachability, ping, dial, trace, and protocol checks.
sidebar:
  order: 8
---

When a connection misbehaves, the connection diagnostics measure the path to the server step by step and report where it breaks.

## Where to open it

- From an open tab's toolbar.
- From a saved session's context menu.
- Straight from a failed connection's error message.

## The steps

| Step | What it measures |
|---|---|
| **Name lookup** | Resolves the host name. |
| **Reachability** | Asks the network whether the host is reachable at all. |
| **Ping** | Sends an ICMP echo — without needing administrator rights. |
| **Connect** | The connection attempt itself. |
| **Route trace** | Follows the IPv4 route hop by hop, on unprivileged sockets. |
| **Protocol-specific** | S3 and WebDAV get their own checks — for example the server's claims and an S3 key's access level, as contributions to the report. |

Run **everything at once** or **just one step**. Rows appear as steps finish, and the running line names the step in flight; the route trace renders as a table.

## The report

A diagnosis ends with its sheet or its tab, and a cancelled report says it was cancelled. Copy the report as **plain text or Markdown**. A report names no credentials: no password, no key, no session secret reaches the text.

## The diagnostic log

For bug reports, macSCP can write a **diagnostic log**: choose the level in **Settings → General**, and the app writes it off the caller's path — listings, connects, SFTP requests and transfers included. The settings show the folder and a way to find it.

:::tip
The CLI can run the same measurement from a terminal: `macscp-cli diagnose <session>`, narrowed with `--scope ping|trace|dial|contributions`. See [Command line](/macscp/reference/command-line/).
:::
