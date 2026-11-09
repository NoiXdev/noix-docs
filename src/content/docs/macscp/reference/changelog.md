---
title: Changelog
description: Release history for macSCP — links to the canonical CHANGELOG on GitHub.
sidebar:
  order: 5
---

The canonical changelog is maintained in the macSCP repository with [Conventional Commits](https://www.conventionalcommits.org/) and [Semantic Versioning](https://semver.org/). It is generated automatically, and the app itself reads it for the [What's new](/macscp/getting-started/updating/) pane.

**View the full changelog on GitHub:**
[CHANGELOG.md](https://github.com/NoiXdev/macSCP/blob/main/CHANGELOG.md)

## Unreleased

Finished and merged, but not in a release yet. One page marks a passage this way: [Troubleshooting](/macscp/reference/troubleshooting/).

| Area | Change |
|---|---|
| Renames | A refused rename or move no longer claims the destination already exists. The server does not say which of its conditions failed, so the message says that instead of naming a cause — up to and including v1.6.0 it pointed at the destination, which is often free. |
| Messages | A damaged answer about **one** file or folder now says so, instead of reporting that the folder listing could not be read — up to and including v1.6.0 both cases shared the folder-listing sentence. On S3-compatible storage, a damaged folder listing met while deleting or renaming now reads as that same plain sentence in your language rather than as a general protocol error, and `macscp-cli` prints the identical sentence. |
| FTP and FTPS | A new connection type: [FTP and FTPS](/macscp/guide/ftp/) with three security modes (none, explicit FTPS, implicit FTPS), a start folder, download resume and a pool of transfer connections sized by **Maximum concurrent transfers**. An FTP session survives a session export and a login-set export; Cyberduck FTP bookmarks import, on explicit FTPS; `macscp-cli sessions add --kind ftp` creates one. From this release on, an import skips entries of a connection type it does not know and says how many it skipped; v1.6.0 and earlier refuse a file that contains an FTP session. |

## v1.6.0 (2026-10-01)

What this release added, by area. Every page in these docs describes the released app, except where a passage is marked as coming in the next release.

| Area | Highlights |
|---|---|
| Keys | [PEM private keys](/macscp/guide/authentication/#pem-private-keys) connect directly; an unreadable one offers **Convert key…** (a converted copy) or **Copy command**; the key manager converts PEM files on import; converting a key for a login-set session offers to [update the login set](/macscp/guide/authentication/#login-sets). |
| Port forwarding | A [failed forwarding names its cause](/macscp/guide/tunnels/#state-and-failures) in the app's language; failed connections through a running forwarding are counted (**Active · N connections failed**, **Last failure**); forwardings work on servers without SFTP; a damaged forwarding list is never overwritten. |
| Notifications | [macOS notifications](/macscp/guide/notifications/) for a lost connection, a failed transfer and a failed port forwarding, switchable under Settings → General. |
| Windows | The main window [remembers its size](/macscp/guide/windows-and-tabs/#window-size); the Settings window can be resized; [tabs are titled](/macscp/guide/windows-and-tabs/#tab-titles) by the session they show or edit. |
| Connecting | The host-key question and failures you must read are never hidden behind the session overview and stay until dismissed; [Resolve…](/macscp/getting-started/first-connection/#resolving-a-host-name) swaps a host name for one of its addresses; a server without SFTP ends the attempt instead of hanging. |
| Transfers | The toolbar's Upload and Download [ask first](/macscp/guide/transfers/#the-toolbar-asks-first) for several items or a folder; a cancelled S3 or WebDAV transfer reads as cancelled; a resumed S3 download is refused when the server ignores the requested range; [a failed transfer says why in your language](/macscp/guide/transfers/#the-queue), as one sentence with no English line after it, and the same sentences appear above a folder that could not be opened. |
| Terminal | [Copy on select and paste on right-click](/macscp/guide/terminal/#copy-and-paste-with-the-mouse), snippets on Option-right-click; the [terminal type](/macscp/guide/terminal/#terminal-type) as a setting with a per-session override. |
| Groups | [New group](/macscp/guide/sessions/#groups) inside a folder and in the session editor; group pickers show the full path. |
| Diagnostics | Sessions behind a jump host are [diagnosed through the jump host](/macscp/guide/diagnostics/#sessions-behind-a-jump-host); [address names](/macscp/guide/diagnostics/#address-names) with a resolve-back check; a [throughput test](/macscp/guide/diagnostics/#the-throughput-test); a changed host key is reported without fingerprints. |
| Command line | [`diagnose --scope throughput`](/macscp/reference/command-line/#diagnose) with `--payload-mib`, jump-host rows and new JSON keys; `tunnels start` reports `failed=N` / `failedConnections` and [`reasonIsGeneric`](/macscp/reference/command-line/#tunnels-start-output); PEM keys and managed key passphrases. |
| Security | [Credentials typed into an endpoint address](/macscp/reference/security/#credentials-in-a-server-address) are never shown, logged or put into share links; an S3 endpoint with an `@` after the server name is refused. |

## Current release

The latest release is **v1.6.0** (2026-10-01). Key additions in recent releases:

| Version | Highlights |
|---|---|
| 1.6.0 | Port forwarding, macOS notifications, diagnostics through a jump host, terminal themes and emulation types, an internet speed test, PEM private keys, resumed downloads tied to the object they started on, and failure messages in German, French and Polish |
| 1.5.0 | Shell completion for the command-line tool, one copyable line per shell |
| 1.4.0 | Connection diagnostics (resolve, reachability, ping, dial, route trace, protocol checks), `macscp-cli` (sessions, tunnels, diagnose, shell completion), Cyberduck import, checksum column, Type column, tunnels with autostart, multiple windows with tab moves, session overview, snippets with variables and Run, What's new pane |
| 1.3.0 | Multi-line snippets with declared variables and dry run, tab reordering and context menu, session groups with nesting, liveness probing with reconnect offer, remote checksums, tag filter |

:::note
This page summarizes recent releases for quick reference. For the complete history with commit links, see the [CHANGELOG on GitHub](https://github.com/NoiXdev/macSCP/blob/main/CHANGELOG.md).
:::
