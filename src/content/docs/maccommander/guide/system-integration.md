---
title: System integration
description: Open folders in Terminal or iTerm, let other apps' “Show in Finder” open MacCommander, and bring it to the front with a global hotkey.
sidebar:
  order: 9
---

## Open in Terminal

Right-click a folder, a file or empty space and choose **Open in Terminal**. A folder opens itself; a file opens the folder it is in. With several items, each folder opens once.

Pick the app under **Settings → Terminal → Terminal app**. Terminal is always there; iTerm appears when it is installed. Until you choose, MacCommander uses iTerm if it is installed and Terminal otherwise. MacCommander hands the folder over like a document, so it doesn't need permission to control the other app.

**Open in Terminal** isn't available inside archives.

## Use MacCommander for “Show in Finder”

Many apps have a **Show in Finder** command. MacCommander can take it over:

1. Open **Settings → General**.
2. Turn on **Use MacCommander for “Show in Finder”**.

From then on, “Show in Finder” in other apps, and `open -R` in the shell, opens a MacCommander window with the item selected. Each request opens a new window, which starts single-pane: a folder opens itself, other items open their folder with the items selected.

Turning the setting off hands “Show in Finder” back to the Finder.

### What still goes to the Finder

macOS doesn't let another app become the default for folders. These keep opening the Finder:

- folders opened from Spotlight,
- `open <folder>` in the shell,
- folders in Dock stacks,
- Open and Save dialogs, the desktop and the Trash.

**Reveal in Finder** inside MacCommander also always opens the Finder.

If one of several items to show no longer exists, macOS drops the whole request.

### Other ways in

These work whether or not the setting is on:

- Drop a folder onto MacCommander's Dock icon.
- Right-click a folder in the Finder and choose **Open With → MacCommander**.
- `open -a MacCommander ~/Projects` in the shell.

:::note[Under the hood]
The setting writes the user-wide default `NSFileViewer` with MacCommander's bundle identifier, the same as `defaults write -g NSFileViewer dev.noix.MacCommander`. Turning it off removes the key, but only if it still points to MacCommander.
:::

## Global hotkey

A global hotkey brings MacCommander to the front from any app. If no window is open, it opens one; a minimized window is restored.

1. Open **Settings → Shortcuts → Global hotkey**.
2. Click the field and press the shortcut. It must include ⌘, ⌥ or ⌃. Esc cancels.

There is none by default. **Clear** removes it. If another app already uses the shortcut, MacCommander says so. The hotkey doesn't need Accessibility permission.
