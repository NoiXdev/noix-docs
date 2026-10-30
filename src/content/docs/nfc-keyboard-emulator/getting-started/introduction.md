---
title: Introduction
description: What nfc-keyboard-emulator is, why it exists, and a tour of its features.
sidebar:
  order: 1
---

nfc-keyboard-emulator is a cross-platform desktop app that bridges a PC/SC NFC reader to your keyboard: place a contactless card on the reader and the app reads its UID and types it into whatever input field is focused — a software "keyboard wedge" for readers that do not emulate a keyboard themselves.

## Why it exists

Many NFC readers — including the popular ACS ACR122U — expose cards through the PC/SC smartcard API rather than acting as a USB keyboard. That makes them invisible to ordinary web forms, POS software, or any other application that simply expects typed input. nfc-keyboard-emulator fills that gap: select your reader, arm typing, and every scanned card UID is entered exactly as if you had typed it yourself.

## Privacy and data storage

Scan data stays on your computer by default. The app collects no telemetry and requires no account, and card UIDs are never written to cards. A scan goes to a server only if you enter that server in the **Server** view and switch a mode on; it then goes only to that server, and only for the modes you switched on (see [Server Integration](/nfc-keyboard-emulator/guide/server-integration/)). The one other connection the app makes is an update check: at startup it asks GitHub whether a newer version exists, and no scan data is sent with it.

## Features

| Feature | Description |
|---------|-------------|
| **Works with any PC/SC reader** | Compatible with any CCID / 13.56 MHz contactless reader exposed via PC/SC — including the ACS ACR122U — on macOS and Windows. |
| **Types the UID into the focused field** | The scanned UID is sent as keystrokes to whatever input field has focus, with a configurable trailing key (Enter, Tab, or none). |
| **Reader picker with hot-plug rescan** | A dropdown lists all connected PC/SC readers; the **Refresh** button rescans immediately when you plug in a new device. |
| **Safety toggle** | Typing is disarmed by default. One click arms it; another disarms it — so a card placed on the reader never triggers unexpected output. |
| **Live scan log with CSV export** | Every scan is recorded with a timestamp, reader name, UID, and status. You can export the full log to a CSV file at any time. |
| **Configurable output format** | Choose case (UPPER / lower), byte separator, byte order (normal / reversed), and an optional prefix. A live preview updates as you configure. |
| **Tray and autostart** | Closing the window sends the app to the system tray. Optional launch-at-login keeps it ready without cluttering your Dock or taskbar. |
| **Optional server delivery** | Off by default. Send every scan to your own server by HTTP or WebSocket, or let a web app ask for the next scan. See [Server Integration](/nfc-keyboard-emulator/guide/server-integration/). |
| **Local by default** | With the server modes off, the card UID never leaves your machine. |

## UI languages

The interface is available in English and German (Deutsch). The app starts in German on first run; switch the language with the **Language** setting in the **Options** view. The app remembers the language you choose.

## Tech stack

nfc-keyboard-emulator is built with [Tauri 2](https://v2.tauri.app/) — a Rust backend paired with a [Vue 3](https://vuejs.org/) and TypeScript frontend. The Rust layer talks directly to the PC/SC subsystem via the `pcsc` crate; the Vue frontend communicates with it through Tauri commands. The application bundles as a native binary for macOS and Windows with no runtime dependency on Node.js or a browser.

## Next steps

- [Install nfc-keyboard-emulator](/nfc-keyboard-emulator/getting-started/installation/) on macOS or Windows.
- [Make your first scan](/nfc-keyboard-emulator/getting-started/first-scan/) and confirm everything is working.
