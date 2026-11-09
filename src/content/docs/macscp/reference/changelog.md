---
title: Changelog
description: Release history for macSCP — links to the canonical CHANGELOG on GitHub.
sidebar:
  order: 5
---

The canonical changelog is maintained in the macSCP repository with [Conventional Commits](https://www.conventionalcommits.org/) and [Semantic Versioning](https://semver.org/). It is generated automatically, and the app itself reads it for the [What's new](/macscp/getting-started/updating/) pane.

**View the full changelog on GitHub:**
[CHANGELOG.md](https://github.com/NoiXdev/macSCP/blob/main/CHANGELOG.md)

## v1.7.0 (2026-11-09)

What this release added, by area.

| Area | Highlights |
|---|---|
| FTP and FTPS | A new connection type: [FTP and FTPS](/macscp/guide/ftp/) with three security modes (none, explicit FTPS, implicit FTPS), a start folder, [download resume](/macscp/guide/ftp/#parallel-transfers) and a pool of transfer connections sized by **Maximum concurrent transfers**. A failure is classified and [shown as a sentence in your language](/macscp/guide/ftp/#when-something-fails); the permission editor is offered only on a connection whose server supports it. |
| S3 connection actions | A [Connection Actions menu](/macscp/guide/s3-bucket-settings/) for S3 connections, with one list of rows per connection type; [Create Bucket…](/macscp/guide/s3-bucket-settings/#creating-a-bucket) with the two switches that cannot be undone (versioning and Object Lock), a read-back of what the bucket really has afterwards, and a clear message when the name is taken; an account that has [no buckets yet](/macscp/guide/s3-bucket-settings/#an-account-with-no-buckets) can be opened and makes its first one; a saved connection that starts at the bucket list offers [Connect and Create Bucket…](/macscp/guide/s3-bucket-settings/#connect-and-create-a-bucket) in the session sidebar. |
| S3 versioning | [Turn versioning on or suspend it](/macscp/guide/s3-versioning/) for a bucket, with a note on what resuming starts again and what suspending keeps. |
| S3 CORS | [Read and edit a bucket's CORS rules](/macscp/guide/s3-cors/) as fields or as text, with the reason shown when a rule cannot be saved. |
| S3 version history | [Version history of one file](/macscp/guide/s3-version-history/): see its versions, open or download an earlier one, restore it or delete that one version, with each refusal explained; a [**Show deleted files** switch](/macscp/guide/s3-version-history/#deleted-files) lists deleted files in the remote pane and brings one back from its row. |
| S3 metadata and access list | A [**Metadata…** sheet](/macscp/guide/s3-metadata/) for a file: read and replace its content type, cache and disposition settings and your own notes, with an acknowledgement when a Compliance default retention will apply to the new version, and a read-only [access list](/macscp/guide/s3-metadata/#the-access-list) below it. |
| S3 Object Lock | [Set a retention or a legal hold](/macscp/guide/s3-object-lock/) on a file and a default retention on a bucket; a Compliance retention needs an explicit acknowledgement. |
| Audit log | Every S3 bucket change, metadata change and version action [leaves an entry](/macscp/guide/audit-log/#what-s3-bucket-changes-add): **Bucket created**, **Versioning changed**, **CORS rules changed**, **Object Lock changed**, **Metadata changed**, **Version restored**, **Version deleted**, **Delete marker removed**. |
| Archives | [Compress and extract](/macscp/guide/archives/) from the file menu in either pane: three formats to pack into, unpacking of archives already there, nothing overwritten, one cancellable operation per pane. On a server the work happens on the server, so nothing is downloaded and uploaded again. |
| Comparing | [Compare two folders or two files](/macscp/guide/comparing/) in a window of its own: one row per file with a count for each kind of difference, and a line-by-line view of what changed; a row that cannot be decided offers to compare contents. |
| File actions | [Your own commands in the file menu](/macscp/guide/file-actions/): placeholders for the selected files, per-file or all-at-once runs, a choice of pane, a confirmation sheet showing the command with the real names filled in, and export and import as their own file, separate from snippets. |
| Terminal | The Option key now composes characters in the terminal. A new switch under **Settings → Terminal**, [**Use Option as the Meta key**](/macscp/guide/terminal/#the-option-key), is off by default, so `@`, the vertical bar, the braces and the brackets reach the shell — up to and including v1.6.0 Option always acted as the Meta key and none of those characters arrived. Turn the switch on for Emacs and anything else that wants Meta; **⌥⌘O** still switches it for one terminal without changing the setting. |
| Windows | A main window that has connected [keeps its size](/macscp/guide/windows-and-tabs/#window-size) when its connection closes. |
| Diagnostics | An FTP session adds an [**FTP login** step and a **Server features** row](/macscp/guide/diagnostics/); on plain FTP the login step is skipped, so your password is not sent unencrypted. |
| Transfers | [**Maximum concurrent transfers**](/macscp/guide/transfers/) also sets how many transfer connections an FTP tab opens. |
| Sessions and import | An [FTP session survives a session export and a login-set export](/macscp/guide/sessions/); [Cyberduck FTP bookmarks import](/macscp/guide/import/), on explicit FTPS. Since v1.7.0 an import skips entries of a connection type it does not know and says how many it skipped; v1.6.0 and earlier refuse a file that contains an FTP session. |
| Command line | [`macscp-cli sessions add --kind ftp`](/macscp/reference/command-line/#ftp-sessions) creates and `sessions edit` changes an FTP session, with its own flags and shell completions. |
| Renames | A refused rename or move no longer claims the destination already exists. The server does not say which of its conditions failed, so the [message says that](/macscp/reference/troubleshooting/#a-rename-or-move-is-refused) instead of naming a cause — up to and including v1.6.0 it pointed at the destination, which is often free. |
| Messages | A damaged answer about **one** file or folder now [says so](/macscp/reference/troubleshooting/#could-not-be-read--an-answer-macscp-cannot-use), instead of reporting that the folder listing could not be read — up to and including v1.6.0 both cases shared the folder-listing sentence. On S3-compatible storage, a damaged folder listing met while deleting or renaming now reads as that same plain sentence in your language rather than as a general protocol error, and `macscp-cli` prints the identical sentence. |

## v1.6.0 (2026-10-01)

What this release added, by area. Every page in these docs describes the released app.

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

The latest release is **v1.7.0** (2026-11-09). Key additions in recent releases:

| Version | Highlights |
|---|---|
| 1.7.0 | FTP and FTPS, S3 bucket creation, versioning, CORS rules, Object Lock, version history, deleted files and file metadata, archives, comparing files and folders, your own file actions, the Option key as a switch in the terminal, audit entries for S3 changes, FTP checks in diagnostics, FTP sessions in `macscp-cli`, and a tolerant import that skips connection types it does not know |
| 1.6.0 | Port forwarding, macOS notifications, diagnostics through a jump host, terminal themes and emulation types, an internet speed test, PEM private keys, resumed downloads tied to the object they started on, and failure messages in German, French and Polish |
| 1.5.0 | Shell completion for the command-line tool, one copyable line per shell |
| 1.4.0 | Connection diagnostics (resolve, reachability, ping, dial, route trace, protocol checks), `macscp-cli` (sessions, tunnels, diagnose, shell completion), Cyberduck import, checksum column, Type column, tunnels with autostart, multiple windows with tab moves, session overview, snippets with variables and Run, What's new pane |
| 1.3.0 | Multi-line snippets with declared variables and dry run, tab reordering and context menu, session groups with nesting, liveness probing with reconnect offer, remote checksums, tag filter |

:::note
This page summarizes recent releases for quick reference. For the complete history with commit links, see the [CHANGELOG on GitHub](https://github.com/NoiXdev/macSCP/blob/main/CHANGELOG.md).
:::
