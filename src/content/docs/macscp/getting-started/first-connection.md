---
title: First connection
description: Create a saved session, connect to your server, and confirm the host key on first connect.
sidebar:
  order: 3
---

This page walks you through creating a session, connecting to the server, and trusting its host key the first time.

## Create a session

macSCP starts with a session sidebar on the left of the window. To create your first connection:

1. Click **New Tab** (⌘N) or the new-connection action in the sidebar.
2. Pick the protocol: **SSH** for SFTP over SSH, **S3** for S3-compatible object storage, or **WebDAV**.
3. Fill in the connection details:
   - **SSH** — host, port (22 unless your server says otherwise), user name, and a password, a key file, or your SSH agent as the login. Entries from `~/.ssh/config` appear automatically.
   - **S3** — access key, secret key, endpoint and region. Hetzner Object Storage has one preset per location, and an S3 session can start at the account's bucket list instead of one fixed bucket.
   - **WebDAV** — the server URL, user name and password, the authentication method (Basic, Digest, or TLS), or the one-click Nextcloud/ownCloud preset.
4. Save the session. Its password or key passphrase lives only in the macOS Keychain — see [Security](/macscp/reference/security/).

Saved sessions are organized in the sidebar with groups, tags, and an inline rename. Clicking a session shows its details before you connect: connection facts, recent connections, and its snippets with a one-click Run.

## Connect

Double-click the session, or click **Connect** in its overview. The tab opens with the two-pane browser: your Mac on the left, the server on the right.

If the connection fails, the tab stays open and offers the way forward — edit the connection, or run the [connection diagnostics](/macscp/guide/diagnostics/) straight from the error message.

## Confirm the host key on first connect

The first time macSCP connects to an SSH server, it shows the server's host key fingerprint and asks you to confirm it. Check the fingerprint against what your server administrator tells you (or against the server console), then confirm. The key is then pinned to that session.

- An **unknown** key needs your explicit consent — nothing connects behind your back.
- A **changed** key is a hard stop: macSCP refuses the connection and never shows a dialog that would let you click past it. This is what a man-in-the-middle attack looks like; verify out of band, then update the pinned key in **Sessions → Known Hosts** (⌘⇧K).

See [Security](/macscp/reference/security/) for the full host-key rules.

## Transfer your first file

With both panes showing files, move one:

- Drag a file from one pane to the other (or straight into the Finder), or
- Select it and press **␣** (space) to transfer it to the other pane.

The transfer appears in the transfer queue; see [Transfers](/macscp/guide/transfers/) for conflicts, parallel transfers, and resuming after a connection loss.
