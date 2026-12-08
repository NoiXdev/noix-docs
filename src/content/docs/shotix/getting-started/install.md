---
title: Install
description: Install Shotix on macOS with Homebrew or the DMG, on Windows with the installer, or on Linux, and set up its browser on the first start.
sidebar:
  order: 2
---

Shotix takes full-page screenshots of websites at several sizes, in light and dark. It ships as a ready-made desktop app that includes the `shotix` command. You do not need any development tools to run it.

## System requirements

- **macOS 13 (Ventura) or newer**
- **Windows 10 or newer**, 64-bit
- **Linux**, 64-bit (x86_64)

## macOS

### With Homebrew

```bash
brew install --cask noixdev/tap/shotix
```

The cask installs the app and puts the `shotix` command on your `PATH`.

### Download and install

1. Download the `.dmg` from the [latest release](https://github.com/NoiXdev/shotix/releases/latest).
2. Open it and drag **Shotix** into **Applications**.
3. Eject the disk image and start Shotix from Applications.

Without Homebrew, the command sits inside the app at `/Applications/Shotix.app/Contents/MacOS/shotix`. See [Command line](/shotix/guide/command-line/#where-the-command-is).

## Windows

1. Download the installer, the file ending in `-setup.exe`, from the [latest release](https://github.com/NoiXdev/shotix/releases/latest).
2. Run it and follow the steps.

The installer is not code-signed yet, so Windows SmartScreen may stop it with "Windows protected your PC". Choose **More info**, then **Run anyway**.

## Linux

Download the package for your distribution from the [latest release](https://github.com/NoiXdev/shotix/releases/latest):

- **Debian, Ubuntu and derivatives:** the `.deb` file.

  ```bash
  sudo apt install ./<downloaded-file>.deb
  ```

- **Fedora and other RPM-based distributions:** the `.rpm` file.

  ```bash
  sudo dnf install ./<downloaded-file>.rpm
  ```

- **Any distribution:** the `.AppImage` file. Make it executable, then start it.

  ```bash
  chmod +x ./<downloaded-file>.AppImage
  ./<downloaded-file>.AppImage
  ```

## Command line only

Each release also has the `shotix` command on its own, without the desktop app: a `.tar.gz` archive for Linux and a `.zip` archive for Windows. Each holds the `shotix` program, the licence and the third-party notices. This suits servers and CI. See [Command line](/shotix/guide/command-line/#in-ci).

## First start

Shotix needs a browser to load the pages. On the first start it downloads a browser engine once, about 130 MB, and shows "Setting up the browser" with the progress. The download is checked before it is installed. The **Take screenshots** button unlocks when it is ready. After that, Shotix starts right away. The app and the `shotix` command share this browser, so it is downloaded only once.

If the download fails, Shotix shows "The browser could not be set up." with the reason, and **Try again**.

To use a browser that is already installed instead, such as Google Chrome or Microsoft Edge, open **Advanced settings** and choose **Own browser** under **Browser**. See [Options](/shotix/guide/options/#browser). If your network blocks the download, see [Troubleshooting](/shotix/reference/troubleshooting/#the-browser-download-fails).

## Update

Shotix tells you when a newer version is out. See [Updates](/shotix/guide/updates/). With Homebrew:

```bash
brew upgrade --cask shotix
```

Otherwise, download and install the new version as above.

## Next step

[Take your first screenshots](/shotix/getting-started/first-screenshots/).
