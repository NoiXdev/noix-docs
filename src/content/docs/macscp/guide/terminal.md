---
title: Terminal and snippets
description: The integrated terminal, mouse settings, the terminal type, colour themes, external terminals, and saving command sequences as snippets.
sidebar:
  order: 6
---

## The integrated terminal

Press **⌘T** to open a terminal in the connected tab. It is a real shell on the same SSH connection the browser already uses — no second login, no second password. The shell is sized to match its panel whenever it opens or reopens, so lines do not wrap against the wrong width. Press **⌘T** again to hide it.

:::note
The terminal needs a shell, so it is offered only where one exists. A WebDAV, S3 or FTP session has no terminal.
:::

### Typing while the terminal opens

You can type or paste into the terminal before its shell is ready. What you enter is held and sent as soon as the shell runs, in the order you entered it. The terminal holds up to 64 KB while it opens.

:::note[Coming in the next release]
In v1.7.0, input that did not fit was cut off without a word, so a long paste could reach the shell incomplete. From the next release, input that does not fit is not sent at all, and neither is anything you type after it until the shell runs, so no command reaches the shell without the text you entered before it. What was held before that is still sent. A line above the terminal says "Some input was not sent while the terminal was opening." It stays after the shell is running, until you close it with the × at its end or the shell ends. Paste the rest again once the shell is ready.

The same applies to [file actions](/macscp/guide/file-actions/) that type commands into the terminal: a command that does not fit is not typed, and neither are the ones after it.
:::

### The Option key

On many keyboards, German among them, the Option key is how you type `@`, the vertical bar, the braces and the brackets. In a terminal, Option can instead act as the **Meta key**: it sends an `Esc` ahead of the character, and programs such as Emacs read that as Meta. It cannot do both at once.

One switch under **Settings → Terminal** decides which it does:

| Setting | What it does |
|---|---|
| **Use Option as the Meta key** | Off, the default: Option composes characters, so `@`, the vertical bar, the braces and the brackets reach the shell. On: Option sends an `Esc` first, and programs on the server read it as Meta. |

Whatever your own layout puts behind Option goes the same way: with the switch on, a layout that composes letters with Option cannot type them in the terminal either.

Up to and including v1.6.0 there was no switch and Option always acted as the Meta key, which is why those characters never arrived — a shell would show something like `(arg: 7)` instead of the vertical bar.

With the switch off, Meta is still within reach: press **Esc**, release it, then press the key.

**⌥⌘O** switches it for the terminal you are looking at, without changing the setting — handy for one quick Meta shortcut. It affects that one terminal, and lasts until you change the setting or until that terminal is built again — hiding it with **⌘T** and showing it again does that, and so does moving its tab to another window. The setting always wins: change it and every terminal follows.

The switch applies to both Option keys together; left and right cannot be set apart.

## Copy and paste with the mouse

Two switches under **Settings → Terminal**, both off by default:

| Setting | What it does |
|---|---|
| **Copy text when you select it** | When you release the mouse after selecting text, the selection is copied to the clipboard. A plain click never overwrites the clipboard. |
| **Paste on right-click** | A right-click (or Control-click) pastes, the same as ⌘V. |

The right-click normally opens the snippet menu. While **Paste on right-click** is on, **Option-right-click** opens the snippet menu instead. With the setting off, right-click works as before: it opens the snippet menu when the session has snippets.

## Terminal type

The terminal type is the name the server is told for your terminal (the `TERM` variable). It decides which features programs on the server use — colours, for example. The terminal in macSCP itself does not change.

| Where | Choice |
|---|---|
| **Settings → Terminal → Terminal type** | **xterm-256color (256 colors)** (the default), **xterm (8 colors)**, or **vt100 (no colors)**. |
| The session editor's **Terminal type** row | **Use the global setting (…)**, or one of the three types for this session only. Offered for SSH sessions that are saved. |

A change applies to the next shell that opens. A connection that was never saved uses the global setting.

## Colours

A theme sets the terminal's background, its text, the cursor and the sixteen colours programs on the server ask for by number. Choose one under **Settings → Terminal → Colors**; the strip of swatches under the sample line shows those sixteen. The choice applies to every terminal at once, and takes effect straight away.

| Theme | Looks like |
|---|---|
| **macSCP (dark)** | The dark blue-green console macSCP has always had. The default — nothing changes until you pick something else. |
| **Midnight (dark)** | Near-black with plain grey text. |
| **Paper (light)** | Light: a warm white background with dark text, for a bright room or a screenshot. |

### Bringing your own colours

If you already have a colour scheme you like, export it from iTerm2 — its colour presets save to a file ending in `.itermcolors` — and choose **Import iTerm2 Colors…**. macSCP reads the colours out of the file and keeps those — not the file, so moving or deleting it afterwards changes nothing. The imported scheme is applied straight away; it also joins the list under the file's name — or under **Imported theme** when the file's name yields nothing usable — so you can switch back to it after trying a preset, and **Remove Import** takes it out again.

macSCP uses the colour values as they stand, so a scheme that was saved in a wide-gamut colour space can look very slightly different here than in the app it came from. Greys and black-and-white are identical; the small difference is in the mid-strength colours.

One import is kept at a time: importing a second file replaces the first.

:::note
A file macSCP cannot read as a colour scheme is refused, and nothing changes. Only the colour components are read — a file cannot set anything else about the terminal, or about macSCP.
:::

## Snippets

A snippet is a saved command sequence for a session, managed under **Terminal → Manage Snippets…** and in the tab's Terminal menu:

- **Multi-line commands** — a snippet's command can span lines; the editor highlights shell syntax.
- **Declared variables** — name the variables a snippet uses in the editor; macSCP asks for their values before a snippet runs, inserts a placeholder at the cursor (replacing the selection) when you insert one into the command, and can remember opted-in values.
- **Placeholder preview** — the editor shows the resolved command with the placeholders filled in.
- **Dry run** — see what a run would send before you send it.
- **Placement check** — a snippet can opt out of the check that guards where a command may run.

**Run** connects, opens the terminal, and sends the command — from the session overview with one click. Multi-line snippets are sent by the remote's paste mode, so the shell reads them as one paste rather than line-by-line execution.

Right-click the terminal to open the snippet menu — or Option-right-click, when **Paste on right-click** is on.

:::caution
A keystroke that fires a command on a remote host is not something to hand out lightly: EXECUTE snippets deliberately have no keyboard shortcut. Only the INSERT action of the first three snippets, in store order, carries one (**⌃⌘1–3**).
:::

## External terminals

Both ways to open a session stay available from the Terminal menu, regardless of the setting: the built-in terminal, and **Open in External Terminal**, which hands the session to a terminal app of your choice (set under **Settings → Terminal**; the default is Terminal, and a custom app path can be set there).
