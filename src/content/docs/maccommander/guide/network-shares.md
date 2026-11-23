---
title: Network shares
description: Connect SMB, AFP, NFS and WebDAV shares in MacCommander, sign in through the Keychain and let shares reconnect on their own.
sidebar:
  order: 4
---

MacCommander keeps your network shares in the **Network** section of the sidebar, shows whether each one is reachable, and reconnects them when the network comes back.

## Connect to a server

1. Choose **Go → Connect to Server…** (⌘K), or click **Connect to Server…** in the sidebar.
2. Enter the address under **Server Address**, or pick one under **Recent**.
3. Click **Connect**.

MacCommander saves the share in the sidebar and connects. If the server wants a sign-in, the [sign-in sheet](#sign-in) appears.

### Addresses

| Protocol | Example |
|---|---|
| SMB | `smb://nas/Share` or `smb://anna@nas/Share` |
| AFP | `afp://server/Share` |
| NFS | `nfs://server/export/path` |
| WebDAV | `https://cloud.example.com/remote.php/dav/files/anna` |

- A Windows-style path such as `\\nas\Share` or a bare `nas/Share` counts as SMB.
- SMB and AFP addresses need a share name, not just the server.
- A user name in the address is kept. A password typed into the address is ignored; MacCommander asks for it instead.
- Servers known only by their Windows (NetBIOS) name are found too. A bare name is looked up over Bonjour first.

## Sign in

The sign-in sheet asks for **Username** and **Password**. For a domain account, use `DOMAIN\name` or `name@domain`.

- **Remember in Keychain** saves the password in your login Keychain, in the same kind of item the Finder uses. A password you already saved in the Finder is used as is.
- **Connect as Guest** connects without an account, if the share allows it.

MacCommander never shows a Keychain prompt in the background. NFS needs no password, so nothing is stored for it.

## Status

| Sign | Meaning |
|---|---|
| Green dot | Connected. |
| Hollow dot | Not connected, but reachable. Click to connect. |
| Hollow dot with a key | Sign-in needed: the saved credentials were rejected. Right-click → **Sign In…**. |
| Red symbol | Can't be reached from this network. |
| Spinner | Checking. |

Click a connected share to open it. Click an unreachable one and MacCommander offers **Retry**.

## Automatic reconnect

**Reconnect automatically** is on for every saved share. MacCommander reconnects:

- at launch,
- when the network changes,
- when your Mac wakes, and
- every minute while any share is unreachable.

It doesn't reconnect a share you disconnected yourself until the next launch, and it skips a share whose sign-in was rejected until you sign in again.

## When a share drops

If a share goes away while you are looking at it, the pane shows **Disconnected** with **Reconnect** and **Sign In…** buttons. Your folder and history stay; after reconnecting you are back in the same folder.

## Manage saved shares

Right-click a share in the sidebar:

| Command | What it does |
|---|---|
| Connect / Disconnect | Mount or unmount the share. Disconnect also works when the server is unreachable. |
| Sign In… | Enter a user name and password again. |
| Edit… | Change **Address**, **Name** and **User**, and the switches **Reconnect automatically** and **Connect as Guest**. |
| Remove… | Removes the share from the sidebar. It stays connected until you disconnect it, and saved passwords stay in the Keychain. |

**Settings → Network** lists the same shares with the same buttons.

## Shares connected elsewhere

When you connect a share in the Finder or another app, MacCommander notices and asks **Remember this share?** **Remember** adds it to the sidebar with automatic reconnect. **Not Now** doesn't ask again for that share.

## Where shares are saved

The list of saved shares lives in `~/Library/Application Support/MacCommander/shares.json`. It never contains passwords. Mounted shares appear under `/Volumes` as usual.
