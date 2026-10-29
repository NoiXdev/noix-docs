---
title: Security & Privacy
description: nfc-keyboard-emulator keeps scan data local unless you add a server — no telemetry, read-only card access, how tokens are stored — and how to report vulnerabilities.
sidebar:
  order: 3
---

This page covers what data the app accesses, where it stays, and how to report security issues.

## Local by default

Scan data stays on your machine unless you send it somewhere. nfc-keyboard-emulator sends no telemetry and does not require an account. A scan is sent to a server only if you enter that server's address in the **Server** view and switch a mode on. Until then, all server modes are off and no scan data leaves the computer.

| Data | What happens to it |
|---|---|
| Card UID | Read from the reader; typed into the focused field; recorded in the in-memory scan log. Sent only to servers you configure, and only for the server modes you switch on. |
| Settings | Stored in a local settings file. Never synced or uploaded. This includes the server tokens you enter, which are saved in that file. |
| Scan log | Held in memory while the app is running. Exported to a local CSV file only if you choose **Export CSV**. |
| Update check | At startup the app asks GitHub whether a newer version exists. This request carries no scan data. |

### Server connections

When you switch on a server mode, scans go to the address you entered, over HTTP or a WebSocket. Keep these points in mind:

- **Tokens are stored in the settings file.** The token for each server is saved in plain text in the app's local settings file. Anyone who can read your user profile can read it. Use a separate token per station and revoke it on the server if a computer is lost.
- **Export files contain tokens.** The app warns you before it exports your server settings. Treat the file like a password.
- **Tokens do not appear** in the scan log, the CSV export, notifications or error messages.
- **Use `https://` and `wss://`.** The token is sent in clear text over `http://` and `ws://`.
- **A token sent as a URL parameter is part of the address.** Servers and proxies may record it in their logs. Prefer a header; the app never writes the token into its own log, errors or notifications. See [Advanced settings](/nfc-keyboard-emulator/guide/server-integration/#advanced-settings).
- **Settings arriving from a file or link are never applied silently.** You always see a preview and confirm first.
- A server that is slow or unreachable never delays typing or the next card read, and failed deliveries are not stored or retried.

See [Server Integration](/nfc-keyboard-emulator/guide/server-integration/) for setup.

## Read-only card access

The app reads the card UID by transmitting one APDU: `FF CA 00 00 00` (get-data / get-UID). This is a read command. The app never issues a write command and never modifies any data on a card.

## macOS Accessibility permission

To type into other apps, macOS requires the Accessibility permission (Privacy & Security → Accessibility). Granting this permission allows nfc-keyboard-emulator to synthesize keystrokes system-wide — it is the same permission used by any keyboard automation tool. The app uses this capability solely to type the scanned UID into the currently focused input field.

If you prefer not to grant Accessibility access, you can still use the app to read UIDs from the scan log or via CSV export without arming typing.

## Vulnerability reporting

Only the latest released version receives security fixes. Update to the most recent release before reporting.

**Do not report security vulnerabilities through public GitHub issues.**

Use GitHub's private vulnerability reporting instead:

1. Go to the [Security advisories page](https://github.com/NoiXdev/nfc-keyboard-emulator/security/advisories).
2. Click **Report a vulnerability** and fill in the details.

If you cannot use private reporting, email **ich@dginx.de**.

Include, where possible: a description of the issue and its impact, steps to reproduce or a proof of concept, and the affected version and operating system.

Reports are acknowledged within 5 business days. You will be kept informed as the issue is investigated, and credited in the release notes when a fix ships (unless you prefer to remain anonymous).

Areas of particular interest: the keystroke-injection path, the reader/worker boundary, and the release/signing pipeline.
