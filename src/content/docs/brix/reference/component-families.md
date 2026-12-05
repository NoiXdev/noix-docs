---
title: Component families
description: All 57 families, grouped as the playground groups them, each with a line about what it is for and a link to its live page.
sidebar:
  order: 1
---

**This is a list with links, not a reference.** Each entry says what the family is for; its props, slots, events and every state it can be in are on its playground page, where you can see them in all three themes, both modes and all three densities.

There are **57 families**, derived on 2026-12-05. The groups below are the playground's own, so the two read in the same order. Families marked **(door)** are not in the main entry point — see [Importing components](/brix/getting-started/importing-components/).

## Controls

| Family | What it is for |  |
| --- | --- | --- |
| **Input** | The text field. Two sizes: a compact one for dense screens, and a roomier phone-friendly one for a full-width entry surface. | [page](https://brix.noix.dev/input) |
| **Textarea** | A multi-line field, plus a variant that shows a character limit without enforcing it — the value stays whole past the limit, so a pasted text is never silently cut, and the field says how far over it is. | [page](https://brix.noix.dev/textarea) |
| **Label** | A label element that pairs with a control. | [page](https://brix.noix.dev/label) |
| **Select** | A select: a trigger with a panel of options, with groups, labels, separators and scroll buttons as separate parts. | [page](https://brix.noix.dev/select) |
| **Combobox** | A text field that searches a list and picks one entry. The list is yours: typing emits a debounced `search` and you answer with `options`. | [page](https://brix.noix.dev/combobox) |
| **Search select** | A button that opens a searchable list and picks one entry. Matching is local unless you ask for server filtering. | [page](https://brix.noix.dev/search-select) |
| **Morph select** | Two controls that make one value: a type, then an entry of that type. Choosing a type clears the entry and loads the new type's list. | [page](https://brix.noix.dev/morph-select) |
| **Checkbox** | A checkbox, with its tick behind a slot. | [page](https://brix.noix.dev/checkbox) |
| **Switch** | An on/off switch for a single boolean setting. Picking items from a list and accepting terms stay checkboxes. | [page](https://brix.noix.dev/switch) |
| **Segmented choice** | A few options, all of them visible, as a radio group — for choices where seeing the alternatives is part of making the choice. Three or four options; past that a select is the better tool. | [page](https://brix.noix.dev/segmented-choice) |
| **Rating** | A row of stars. Editable it is one tab stop and a slider; read-only it is a static image with no tab stop. Given and not-given differ in shape as well as colour. | [page](https://brix.noix.dev/rating) |
| **File preview** | The thumbnail of an uploaded file, or a frame saying it is on its way. Presentational: no focus, no input. | [page](https://brix.noix.dev/file-preview) |
| **Form field** | A label and its control, with a hint and an error. The control goes in a slot that receives an `id` and a `describedBy` — bind both, or the label points at nothing and the description is never announced. | [page](https://brix.noix.dev/form-field) |

## Display

| Family | What it is for |  |
| --- | --- | --- |
| **Badge** | A small tag in one of eight tones. `neutral` is the default; `teal` follows the theme's primary, including inside an accent set; five more name a fixed palette for theme-independent status colour. | [page](https://brix.noix.dev/badge) |
| **Button** | The button: seven variants (default, outline, secondary, ghost, destructive, link and one marketing-weight brand variant) across six sizes. | [page](https://brix.noix.dev/button) |
| **Card** | A card and its parts — header, title, description, content, footer and an action slot — in two sizes. | [page](https://brix.noix.dev/card) |
| **Record avatar** | The square that opens a record's page: its picture, or its initials on a wash of the theme's accents. Square rather than round, because a circle reads as a person's account and this stands for a record of any kind. | [page](https://brix.noix.dev/record-avatar) |
| **Keycap** | A keyboard key drawn as a key, for naming a shortcut in a menu row or a hint. Several keys sit in a row with a separator between them, and the separator takes the colour of the text around it rather than naming one of its own — so the same keys read correctly on a card, on a page and on a coloured button. | [page](https://brix.noix.dev/keycap) |

## Structure and overlays

| Family | What it is for |  |
| --- | --- | --- |
| **Dialog** | A modal panel over a scrim: a title, a body that scrolls, an optional footer and a close button. Controlled, and it has no trigger of its own. This is the overlay composition the rest of the package builds on. | [page](https://brix.noix.dev/dialog) |
| **Confirm dialog** | The one question asked before something hard to take back. It does **not** close on confirm — your server may refuse, and a refusal has to keep the dialog open and say so. | [page](https://brix.noix.dev/confirm-dialog) |
| **Tabs** | A tab bar with one panel slot per item. Controlled, so a page that keeps the value in the URL lands on the right tab after a reload. | [page](https://brix.noix.dev/tabs) |
| **Table** | The table primitives — table, header, body, row, cell, head, footer, caption, and the row a table draws when it is empty or still loading. | [page](https://brix.noix.dev/table) |
| **Pagination** | The strip under a list: which entries are on screen, an optional per-page switch, and the two arrows. It reports what a reader asked for; holding the page and fetching are yours. | [page](https://brix.noix.dev/pagination) |
| **Split button** | A filled primary button with an arrow joined to it: the main part runs the default action, the arrow opens a menu of the alternatives. With no items it is one plain button. | [page](https://brix.noix.dev/split-button) |
| **Toast** | The one toast stack of an application, top right, newest on top. Successes close themselves; errors stay until closed. Nothing in it takes focus. | [page](https://brix.noix.dev/toast) |
| **Popover panel** | The panel shell a picker field hangs its content on: you render a trigger and a panel, and never touch the popover engine. It gives you dismissal on an outside press, Escape with focus returned, and the portal — and no focus trap. | [page](https://brix.noix.dev/popover-panel) |
| **Menu** | The dropdown menu's parts: root, trigger, panel, action rows, a radio group with its rows, a section heading and a separator. | [page](https://brix.noix.dev/menu) |
| **Dropdown** | The same menu written as data instead of parts: a trigger, a panel, and an array saying what is in it — actions with an optional shortcut hint, separators, headings that wrap their rows, radio lists, tickable rows and nested sub-menus, with each callback inside its own item. Reach for the parts above instead when a row holds something that is not a string. | [page](https://brix.noix.dev/dropdown) |
| **Row actions** | One row of a listing with its actions exposed twice from the same array: a right-click anywhere on the row opens the menu at the cursor, and a visible kebab at the row's end opens it under itself — for the pointer that does not right-click, and for the keyboard. | [page](https://brix.noix.dev/row-actions) |
| **Frames** | The three page frames: a split one for an entry page (a brand region beside a form, stacking by the frame's own width rather than the window's), a sidebar one (a top bar over a navigation column beside the content, where the content region is the only thing that scrolls), and a centred one for a public page, where the document scrolls and the frame holds no scroll container of its own. | [page](https://brix.noix.dev/frames) |
| **Containers** | The two plain surfaces a page is built from: a section — bordered and rounded, with a header carrying a title, an optional description and an optional action over a content region — and a box, the same surface with no head and no divider, which is what separates it from a card. | [page](https://brix.noix.dev/containers) |
| **Navigation** | The navigation column in three widths: in the page, as a rail, and as a drawer over the page. It is written either as markup or as an array of nodes, both drawing the same menu, with groups, sections, and a flyout for the rail. | [page](https://brix.noix.dev/nav) |

## Date and time

| Family | What it is for |  |
| --- | --- | --- |
| **Date picker** (door) | A single-date field: a text input you can type into, and a calendar. Dates go in and out as `YYYY-MM-DD` strings. | [page](https://brix.noix.dev/date-picker) |
| **Date range** (door) | A from/to field for list filters: one text field and a calendar with presets and two months. Either side may be empty on its own. | [page](https://brix.noix.dev/date-range-picker) |
| **Date + time** (door) | A date-and-time field, with the time picked from a list of quarter hours beside the calendar. The model is an ISO 8601 instant; the field shows and takes local time. | [page](https://brix.noix.dev/date-time-picker) |
| **Time picker** | A time-of-day field: type `hh:mm`, or pick from two columns, hours and minutes. Two taps rather than a scroll through ninety-six ready-made times. `''` means no time at all, never midnight. | [page](https://brix.noix.dev/time-picker) |

:::caution[Three date-field defaults you cannot configure]
Month and weekday names follow `<html lang>` and fall back to German when it is empty. The typed format is fixed at `DD.MM.YYYY`, whatever the language. And the range field reads typing back only with `from` / `ab` and `until` / `bis`. See [Wording and labels](/brix/guide/labels/#what-the-contract-does-not-reach).
:::

## Files and media

| Family | What it is for |  |
| --- | --- | --- |
| **File upload** | A dropzone: click it, press Enter or Space on it, or drop files on it. It hands each accepted file on one at a time, and says underneath which files it refused for being over the limit. Needs no library — it is in the main entry point. | [page](https://brix.noix.dev/file-upload) |
| **Image upload** (door) | Pick an image or a PDF, crop it, and hand both the crop and the original on: a dropzone while there is no file, a thumbnail with "adjust crop" and "remove" once there is. | [page](https://brix.noix.dev/image-upload) |
| **Image crop** (door) | The crop dialog itself: a crop stage, the variants down one side and the allowed aspect ratios of the open variant along the top. | [page](https://brix.noix.dev/image-crop-dialog) |

## Editors

| Family | What it is for |  |
| --- | --- | --- |
| **Rich editor** (door) | A rich-text editor: six actions on a toolbar over an editable area, two-way bound as HTML. Its link dialog is brix's own `Dialog` rather than a native prompt. | [page](https://brix.noix.dev/rich-editor) |
| **Code editor** (door) | A code editor on the eight syntax roles: line numbers, undo history, bracket matching and highlighting. **Grammars are yours** — pass a language through `extensions`, which is what keeps every grammar out of brix's dependencies. With none, it still edits and simply highlights nothing. | [page](https://brix.noix.dev/code-editor) |

## More pickers

| Family | What it is for |  |
| --- | --- | --- |
| **Colour picker** | A colour field: a swatch and the hex beside it, with a panel of swatches, a disclosure for typing your own hex, and an entry for no colour at all. It replaces the native colour input, which cannot be empty — there, "no colour" and "black" are the same value. | [page](https://brix.noix.dev/colour-picker) |
| **Icon picker** | A symbol field, with the symbols laid out in groups under headings rather than one long grid. The model is the symbol character itself, so you can render it as text with no icon font and the catalogue can change without a migration. | [page](https://brix.noix.dev/icon-picker) |
| **PIN field** | A code field, one box per digit. The value is dense from the left — never a gap — so a digit typed past the first empty box lands in that box and focus follows it. A non-interactive mode reflects a value for a screen where something else owns the input. | [page](https://brix.noix.dev/pin-field) |
| **Address field** | A postal address as one field. Reading is the normal state: the address shows as lines in a summary box with one button, and the parts are edited in a dialog, because six inputs open in a form are six inputs of noise for a value that changes once a year. | [page](https://brix.noix.dev/address-field) |

## Data

| Family | What it is for |  |
| --- | --- | --- |
| **Data table** | A table that sorts, hides and shows columns, activates rows, opens a panel under a row, folds rows under group headers and pins a trailing actions cell while wide columns scroll. Everything that changes is yours: it asks for a change and draws what you give back. | [page](https://brix.noix.dev/data-table) |
| **Chart** (door) | Bar and stacked-bar charts on the five series roles, so a chart follows the theme and stays separable under three simulated dichromacies. No server rendering: with no document it draws only its wrapper. | [page](https://brix.noix.dev/chart) |
| **Filter menu** | A filter dropdown: checkboxes, one level of grouping, optional counts, an optional search field and a reset. An empty selection is valid and means unfiltered. | [page](https://brix.noix.dev/filter-menu) |

## Application

| Family | What it is for |  |
| --- | --- | --- |
| **Session** | The two dialogs of a session's life — a warning before the deadline and a notice once it has ended — plus a chip that counts down to a sign-out after inactivity. The clock is yours: the phase comes in as a prop, so neither dialog can drift from it. | [page](https://brix.noix.dev/session) |
| **User menu** | The account control at the corner of a shell: a trigger carrying the person's picture and name, and a panel holding their identity, the rows you give it, and a leaving row kept apart from the others. Which rows exist and what they do is yours; the shape, the keyboard and the parting are the family's. | [page](https://brix.noix.dev/user-menu) |
| **Notification list** | The bell at the corner of a shell: an unread count on the trigger, a panel of rows you draw yourself, filter chips across the top and one affordance to mark everything read. It holds no notifications and filters nothing — it reports which filter was asked for and you answer with the rows. | [page](https://brix.noix.dev/notification-list) |
| **Comments** | A conversation: comments in order, one level of answers under each, and — where there is more than one level to choose between — a filter above them. It draws no card and no head, so whatever the page puts around it is the page's decision. Its composer is the one part of the family behind its own import path. | [page](https://brix.noix.dev/comments) |
| **Result window** | The overlay a product opens to search and jump: a field, grouped rows with the match marked in both lines, a selection the arrow keys move, and an empty and a failure state. It does not search. It takes sections and reports what the chosen row opens, so the matching stays with whoever holds the data. | [page](https://brix.noix.dev/result-window) |
| **Build stamp** | Which build is on screen, as one small line for the foot of a navigation column. The build arrives as two props; absent, the line says DEV rather than borrowing a number it cannot vouch for. | [page](https://brix.noix.dev/build-stamp) |
| **Update notice** | Tells the reader a newer build is deployed. It takes one boolean and emits two events, and it never reloads the page itself — the page may hold unsaved input, so what a reload means is your call. | [page](https://brix.noix.dev/update-notice) |
| **Autofill** | The one dialog behind every "take over" button: a searchable list of entries to pick from. It knows nothing about where the entries come from or what becomes of them. | [page](https://brix.noix.dev/autofill) |

## Appearance

| Family | What it is for |  |
| --- | --- | --- |
| **Appearance picker** | Lets a person change all four things the look is made of — theme, colour mode and both density axes — in a settings card of rows or behind one trigger. No model to wire up: it applies and persists each pick itself. | [page](https://brix.noix.dev/appearance) |

## What is not here

The list above is what ships, and as of this derivation it is everything the specifications name. The shell parts an earlier version of this page announced as unbuilt — a user menu, a notification list, a search surface, dialog sizes and a panel that comes in from the edge — have all landed since. The first three are families on this list; the last two are not families at all, but a size on the dialog and a surface the dialog draws from an edge, which is why you will not find a row for either.

Two families on this list were published as versions of parts other families had been composing internally: the **menu**, composed by the data table, the pager, row actions and the split button, and the **popover panel** shell, composed by the colour, icon and time pickers, the filter menu and the data table. They were published because consumers needed the same parts.

## Next steps

- [Importing components](/brix/getting-started/importing-components/) — the main entry point and the nine doors.
- [Packages and exports](/brix/reference/packages-and-exports/) — every entry point, with its peer dependencies.
