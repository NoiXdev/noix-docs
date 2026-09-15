---
title: Terminal and snippets
description: The integrated terminal, external terminals, and saving command sequences as snippets.
sidebar:
  order: 6
---

## The integrated terminal

Press **⌘T** to open a terminal in the connected tab. It is a real shell on the same SSH connection the browser already uses — no second login, no second password. The shell is sized to match its panel whenever it opens or reopens, so lines do not wrap against the wrong width. Press **⌘T** again to hide it.

:::note
The terminal needs a shell, so it is offered only where one exists. A WebDAV or S3 session has no terminal.
:::

## Snippets

A snippet is a saved command sequence for a session, managed under **Terminal → Manage Snippets…** and in the tab's Terminal menu:

- **Multi-line commands** — a snippet's command can span lines; the editor highlights shell syntax.
- **Declared variables** — name the variables a snippet uses in the editor; macSCP asks for their values before a snippet runs, inserts a placeholder at the cursor (replacing the selection) when you insert one into the command, and can remember opted-in values.
- **Placeholder preview** — the editor shows the resolved command with the placeholders filled in.
- **Dry run** — see what a run would send before you send it.
- **Placement check** — a snippet can opt out of the check that guards where a command may run.

**Run** connects, opens the terminal, and sends the command — from the session overview with one click. Multi-line snippets are sent by the remote's paste mode, so the shell reads them as one paste rather than line-by-line execution.

:::caution
A keystroke that fires a command on a remote host is not something to hand out lightly: EXECUTE snippets deliberately have no keyboard shortcut. Only the INSERT action of the first three snippets, in store order, carries one (**⌃⌘1–3**).
:::

## External terminals

Both ways to open a session stay available from the Terminal menu, regardless of the setting: the built-in terminal, and **Open in External Terminal**, which hands the session to a terminal app of your choice (set under **Settings → Terminal**; the default is Terminal, and a custom app path can be set there).
