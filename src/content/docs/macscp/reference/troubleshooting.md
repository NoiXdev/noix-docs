---
title: Troubleshooting
description: Known limitations of macSCP and what to do when a connection misbehaves.
sidebar:
  order: 4
---

## Known limitations

- **RSA keys against a server that accepts only SHA-256 signatures.** macSCP signs and verifies RSA keys with the SHA-512 variant; a server restricted to the SHA-256 one still refuses them, whether the key comes from a file or an agent.
- **Several identities in your agent.** They are offered as separate login attempts (at most six per connection). On a server running fail2ban with its default `maxretry = 5`, a single connect attempt can therefore trip the jail and get your address banned.
- **Where the audit log lives.** Per-session audit logs are stored in `~/Library/Application Support/macSCP/audit/`, one file per saved connection. Deleting a saved connection deletes its log.
- **No FTP or SMB/AFP support yet.** SFTP, S3-compatible storage, and WebDAV are the three protocols macSCP speaks today.
- **Cyberduck import does not yet cover WebDAV bookmarks.** SFTP and S3-compatible bookmarks import; WebDAV ones are not recognised.
- **The network route trace covers IPv4 only.** An IPv6 route is not traced.

## A connection fails

Run the [connection diagnostics](/macscp/guide/diagnostics/) — from the tab's toolbar, the session's context menu, or the failed connection's error message. They tell you whether the name resolved, whether the host was reachable, whether the route got through, and where exactly the attempt broke. Copy the report as plain text or Markdown if you need to ask about it.

## The host key changed

This is a hard stop by design — a changed host key is exactly what a man-in-the-middle attack looks like. Verify the key out of band (the server's console, your hoster's status page), then update it in **Sessions → Known Hosts** (⌘⇧K). The CLI reports it as exit code 12.

## A transfer stalls

Open the transfer row: its tooltip or right-click menu shows the full source and destination path (a setting shows them permanently in every row). Cancel the row or the whole queue and reconnect — the queue keeps the remaining transfers after a connection loss and resumes when the tab reconnects.

## The CLI cannot find `~/.local/bin`

`macscp-cli` is only on your `PATH` if that folder is in it. See [Installing the shortcut](/macscp/reference/command-line/#installing-the-shortcut) — and use **Settings → Command Line → Repair** if the shortcut points at an old app copy.

## Reporting a bug

Turn on the diagnostic log in **Settings → General**, reproduce the problem, quit cleanly (so the log is flushed), and send the log with your report on the [issue tracker](https://github.com/NoiXdev/macSCP/issues). Include the connection diagnostics report — copy it as text from the panel.
