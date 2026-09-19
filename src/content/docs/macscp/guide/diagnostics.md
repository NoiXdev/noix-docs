---
title: Connection diagnostics
description: Measure the path to a server step by step — resolve, reachability, ping, dial, trace, protocol checks, jump hosts, and throughput.
sidebar:
  order: 8
---

When a connection misbehaves, the connection diagnostics measure the path to the server step by step and report where it breaks.

:::note
Items marked *(next version)* are finished but not yet in a release. The current release, v1.5.0, does not have them.
:::

## Where to open it

Choose **Diagnose…**:

- from an open tab's toolbar,
- from a saved session's context menu or its overview,
- straight from a failed connection's error message.

## The steps

| Step | What it measures |
|---|---|
| **Name lookup** | Resolves the host name. *(next version)* Also names each address it found and checks the name back — see [Address names](#address-names). |
| **Reachability** | Asks the network whether the host is reachable at all. |
| **Ping** | Sends an ICMP echo — without needing administrator rights. |
| **Connect** | The connection attempt itself. |
| **Route trace** | Follows the IPv4 route hop by hop, on unprivileged sockets. |
| **Protocol-specific** | S3 and WebDAV get their own checks — for example the server's claims and an S3 key's access level, as contributions to the report. |
| **Throughput** *(next version)* | Uploads and downloads a test file — only when you choose it; see [The throughput test](#the-throughput-test). |

Run **everything at once** or **just one step**. Rows appear as steps finish, and the running line names the step in flight; the route trace renders as a table.

## Address names

*(next version)* The name lookup shows a table with one line per address it found:

| Column | Shows |
|---|---|
| **Address** | The IPv4 or IPv6 address. |
| **Name** | The name the address's reverse lookup gives, or "—". |
| **Check** | **Resolves back** — the name leads back to this address. **Does not resolve back** — it does not. **No name** — the address has no reverse name. **No answer** — the lookup did not answer. **An address, not a name** — the reverse name is itself an address. |

The table is information only: it never changes whether the step counts as passed. A name that does not resolve back is reported, not judged.

## Sessions behind a jump host

*(next version)* A session that connects through a jump host is diagnosed through that jump host. The panel shows "through the jump host …" under the target, and the steps check the jump host first, then reach the target from there:

| Step | Runs |
|---|---|
| Jump host: name resolution | on this Mac |
| Jump host: connection attempt | on this Mac |
| Jump host: ping | on this Mac |
| Jump host: SSH connect | on this Mac — logs in to the jump host |
| Jump host: route | on this Mac |
| Target via the jump host: connection attempt | through the jump host |
| Target via the jump host: name resolution | on the jump host |
| Target via the jump host: ping | on the jump host |
| Target via the jump host: SSH connect | on this Mac, through the jump host — the same way a tab connects |
| Target via the jump host: route | on the jump host |

The steps that run on the jump host use its own tools — `getent`, `ping`, and `traceroute` or `tracepath`. When the jump host lacks one, or allows forwarding but no commands, the row says so, for example "The jump host has no ping." When the jump host is not reached, every target step reads "Not measured: the jump host was not reached."

The jump host's saved login is used only to log in to the jump host, and the target's only for the target. When no login is saved for the jump host, the steps that need one say so: "No credential is saved for the jump host."

## The throughput test

*(next version)* **Throughput** is a separate choice in the list of what to run. **Everything** does not include it, because it writes to your server.

It connects the way the session does — over SFTP, S3 or WebDAV, and through the jump host if there is one — and then:

1. removes test files an earlier run left behind,
2. uploads a hidden test file (`.macscp-throughput-…`) to the session's start folder,
3. downloads it and compares it with what was sent,
4. deletes it — also after a failure or a cancel.

The result is a table with **Direction** (Upload, Download), **Bytes**, **Time**, **Rate** and **Limit**. The test passes when the file came back identical and was removed; the speed never decides that.

- The file's size is set under **Settings → Transfers → Test file size** — 1 to 256 MiB, 8 MiB by default.
- The bandwidth limits under **Settings → Transfers** apply, and the **Limit** column shows them.
- An S3 session that starts at the bucket list has no folder to write to, so the test is not available there.
- If the file could not be deleted, the row says "The test file may have been left on the server — its name is in the details." The next throughput test tries to remove it again; if that fails too, delete it by hand.

## The report

A diagnosis ends with its sheet or its tab, and a cancelled report says it was cancelled. Copy the report as **plain text or Markdown**. A report names no credentials: no password, no key, no session secret reaches the text. *(next version)* A changed host key is reported as "host key MISMATCH for …: the presented key differs from the recorded one" — the host's name, without the fingerprints — in the report and in the diagnostic log.

## The diagnostic log

For bug reports, macSCP can write a **diagnostic log**: choose the level in **Settings → General**, and the app writes it off the caller's path — listings, connects, SFTP requests and transfers included. The settings show the folder and a way to find it.

:::tip
The CLI can run the same measurement from a terminal: `macscp-cli diagnose <session>`, narrowed with `--scope ping|trace|dial|contributions`, or `--scope throughput` *(next version)*. See [Command line](/macscp/reference/command-line/#diagnose).
:::
