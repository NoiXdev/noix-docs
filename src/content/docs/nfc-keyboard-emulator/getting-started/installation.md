---
title: Installation
description: How to download and install nfc-keyboard-emulator on macOS and Windows, including the required Accessibility permission on macOS.
sidebar:
  order: 2
---

Download the latest release from the [GitHub Releases page](https://github.com/NoiXdev/nfc-keyboard-emulator/releases) and follow the steps for your operating system below.

## System requirements

You need a 13.56 MHz contactless reader that exposes cards through the PC/SC (CCID) interface. The app reads card UIDs using the standard `FF CA 00 00 00` APDU command and never writes to cards. 125 kHz / proximity-only readers are not supported.

The ACS ACR122U is a verified, widely-available choice. Any other PC/SC-capable 13.56 MHz reader should also work.

## macOS

The macOS release is a **universal binary** (`.dmg`) that runs natively on both Apple Silicon (aarch64) and Intel (x86_64) Macs.

1. Download the `.dmg` file from the [latest release](https://github.com/NoiXdev/nfc-keyboard-emulator/releases/latest).
2. Open the `.dmg` and drag **nfc-keyboard-emulator** into your **Applications** folder.
3. Eject the disk image and launch the app from Applications.

:::note
Signed releases are notarized by Apple and open without any extra step. If you are installing an unsigned build, macOS will block the first launch. Right-click (or Control-click) the app icon and choose **Open**, then confirm in the dialog that appears. You only need to do this once.
:::

### Accessibility permission (required)

To send keystrokes to other applications, macOS requires the **Accessibility** permission. Without it the app runs but cannot type anything into other windows.

1. Open **System Settings → Privacy & Security → Accessibility**.
2. Unlock the list (click the lock icon and authenticate).
3. Enable **NFC Keyboard Emulator** in the list.

If the permission is missing when the app starts, the **Accessibility** panel (accessible from the left sidebar) shows a warning banner and an **Open settings & re-check** button. Clicking it opens the Privacy & Security pane directly and re-checks the permission when you return to the app. You may need to restart the app after granting access.

:::caution
Typing will not work on macOS until this permission is granted. If you arm typing and place a card but nothing is typed, check the Accessibility panel first.
:::

## Windows

The Windows release is provided as an `.msi` installer or a standalone `.exe`. The binaries are currently unsigned.

1. Download the `.msi` or `.exe` from the [latest release](https://github.com/NoiXdev/nfc-keyboard-emulator/releases/latest).
2. Run the installer. Windows SmartScreen will show an "Unknown publisher" warning because the binary is unsigned.
3. Click **More info**, then **Run anyway** to proceed with the installation.

No additional permission step is required on Windows — the app can type into other applications without special configuration.

## Building from source

If you prefer to build the application yourself rather than downloading a release binary, you need [Rust](https://rustup.rs) (stable toolchain) and [Node.js](https://nodejs.org) 20 or later. The build process and development commands are documented in the project repository. Refer to the reference section for full build instructions.

## Next steps

Once the app is installed and the Accessibility permission is granted on macOS, follow the [first-scan guide](/nfc-keyboard-emulator/getting-started/first-scan/) to select your reader and scan your first card.
