---
title: Supported Hardware
description: PC/SC contactless readers that work with nfc-keyboard-emulator — verified devices, frequency, APDU, and what is not supported.
sidebar:
  order: 1
---

nfc-keyboard-emulator works with any contactless reader that the operating system exposes through the PC/SC smartcard stack.

## Requirements

| Requirement | Detail |
|---|---|
| Interface | PC/SC (CCID) — the OS must enumerate the reader as a smartcard device |
| Frequency | 13.56 MHz contactless only |
| Verified device | ACS ACR122U |
| OS support | macOS, Windows |

The app reads the card UID by transmitting the standard get-data APDU `FF CA 00 00 00` and inspecting the `90 00` success trailer. It never writes to cards.

## What is not supported

- **125 kHz / proximity-only readers** — these do not use the PC/SC protocol and are not compatible.
- **Readers that already emulate a USB keyboard** — there is nothing for this app to do; the reader types the UID itself.
- **Linux** — not a supported platform.

## OS PC/SC stack

The reader must be visible to the operating system's PC/SC service before the app can list it:

- **macOS** — the built-in `com.apple.security.smartcard` framework handles CCID readers automatically.
- **Windows** — the Windows Smart Card service (`SCardSvr`) handles CCID readers; install the manufacturer's driver only if Windows does not recognise the device automatically.

If a reader is not listed in the app, confirm that the OS sees it first (e.g. Device Manager on Windows), then use the **Refresh** button or replug the device. See [Readers](/nfc-keyboard-emulator/guide/readers/) for details.
