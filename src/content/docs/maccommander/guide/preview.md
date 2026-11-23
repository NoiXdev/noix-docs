---
title: Preview
description: The MacCommander preview pane with Quick Look and a live Markdown preview.
sidebar:
  order: 7
---

## Preview pane

The preview pane sits to the right of the file list. Show or hide it with **View → Show Preview** (⇧⌘P) or the **Preview** button in the toolbar. It is hidden by default, and single-pane and dual-pane windows remember their own choice.

The pane shows the selected item's icon, name, kind, size and modification date, and below that a preview:

- **Markdown files** get a rendered preview (see below).
- **Everything else**, folders included, uses Quick Look.
- With several items selected, it says how many.

Inside a password-protected archive, the preview asks you to press Space and enter the password.

## Quick Look

Press **Space** to open the Quick Look panel for the selection, and Space again to close it. Entries inside archives work too; they are extracted to a temporary folder first.

## Markdown

Files ending in `.md`, `.markdown`, `.mdown`, `.mkd` or `.mkdn` are rendered with tables, strikethrough and task lists.

- The preview **updates as the file changes**, so you can keep it open next to your editor. The scroll position stays.
- **Rendered | Source** at the top switches between the rendered page and the plain text. The choice applies to all Markdown files.
- Links to websites and e-mail addresses open in your default apps. Links to local files select the file in the list.
- Images load from local files and `https` addresses. Scripts never run.
- Files over 5 MB are not rendered; **Show Source** shows them as text.
