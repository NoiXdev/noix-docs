---
title: Density
description: Two independent density axes, the ordered steps of each, the surfaces each one reaches, and why 'normal' writes no attribute.
sidebar:
  order: 3
---

Density is how much of an application fits on a screen. It is **a user preference, never a theme property**: a theme says what the application looks like, and a person who wants dense tables wants them in every theme. No theme file touches either density attribute.

There are **two independent axes**. The table axis has four steps and the page axis three, each in order, roomiest first.

| Axis          | Attribute                 | Steps                                       | What it shapes                        |
| ------------- | ------------------------- | ------------------------------------------- | ------------------------------------- |
| Table density | `data-brix-table-density` | `comfortable`, `normal`, `compact`, `dense` | every table in the application        |
| Page density  | `data-brix-page-density`  | `normal`, `compact`, `dense`                | record and form pages that **opt in** |

Both are written on the document root, both are stored under their own key, and they compose with each other and with every theme.

## `normal` writes no attribute at all

This is the one rule to carry away. `applyTableDensity('normal', key)` **deletes** the attribute; it never writes `data-brix-table-density="normal"`.

Every rule in the density stylesheet is built on that. Each rule names a written value (`comfortable`, `compact` or `dense`), and none names `normal` or tests the attribute's mere presence. Write the attribute with the value `normal` and no rule matches it, but anything of your own that reads the attribute would see a step the user did not choose.

It is also what makes the stylesheet free for an application that never offers the preference: with no attribute set, not one rule in it matches.

## The table axis

`data-brix-table-density` reaches three hooks, and only those three:

- `[data-slot='table-cell']` — the `<td>` of `TableCell`: every cell of a body row, of a footer row, and of the cell an empty-state row is drawn in. `comfortable` adds vertical padding; `compact` and `dense` reduce the padding and the text size.
- `[data-slot='table-head']` — the `<th>` of `TableHead`, where the step sets the header height.
- `[data-slot='row-actions']` inside a table cell — the row-actions control brings a list row's vertical padding with it, because the same control is used in lists that are not tables. In a table cell that padding, not the text, is what sets the row height, so `compact` and `dense` take it out there. `comfortable` and `normal` keep it.

This axis deliberately does **not** require the page marker below. The table axis is for every table in the application, and a list page is a table that has no page shape; gating it on a marker would switch it off exactly where it is wanted.

The steps are in order whether or not a row carries a row-actions control:

| Step          | Text-only row | Row with row actions | Header |
| ------------- | ------------- | -------------------- | ------ |
| `comfortable` | 39.75px       | 63px                 | 36px   |
| `normal`      | 31.75px       | 55px                 | 32px   |
| `compact`     | 26px          | 30px                 | 28px   |
| `dense`       | 17.4px        | 22px                 | 24px   |

These heights are computed from the stylesheet's declarations, for a row of one line of text.

:::note[`compact` used to be taller]
Before the table axis had four steps, a text-only `compact` row was 35px, taller than `normal`. A user whose stored choice is `compact` now gets rows 9px lower. A stored value that is none of the four reads as `normal`.
:::

## The page axis

`data-brix-page-density` shapes record and create/edit pages: the page head, the identity block and its avatar, the status band, tab bars, overview description lists, the collaboration block, form sections, form fields and the controls inside them (inputs, selects, search selects and the date fields).

**It is opt-in, by two guards.** A rule fires only when both hold:

1. the attribute is `compact` or `dense` — `normal` writes nothing; and
2. the element is inside something carrying **`data-brix-page-shape`**, the marker on the page's one card.

That second guard is what keeps every other page in your application exactly as it is. Form fields and the tab bar are shared with pages of other shapes, which never carry the marker — so a page that has not been designed for this axis is out of its reach entirely, even with the attribute set on the root.

Two further properties of this axis:

- **Only ever smaller than `normal`.** Where an element is already small it is left alone.
- **It is responsive.** At `dense`, from 1280px up, the label moves to the left of single-line controls (input, select, search select, date fields) and a section heading gets a column of its own. Every other control keeps its label above, and below 1280px so does every field. Input text keeps its own size under 768px, where a smaller one would make iOS zoom in when the field takes focus.

## Applying and remembering a choice

```ts
import {
  applyTableDensity,
  applyPageDensity,
  initTableDensity,
  initPageDensity,
} from "@noix-dev/brix-core";

applyTableDensity("compact", "myapp.tableDensity"); // tables
applyPageDensity("dense", "myapp.pageDensity"); // record and form pages
```

Each `apply*` call writes the attribute, persists the value, and notifies every `subscribeAppearance` listener. The matching `init*` calls apply what is stored; missing, unknown or unreadable storage means `normal`.

`initAppearance(prefix, …)` does both axes along with the theme and the colour mode — see [Installation](/brix/getting-started/installation/#apply-the-remembered-appearance). The two keys it reads are `<prefix>.tableDensity` and `<prefix>.pageDensity`.

The [`AppearancePicker`](/brix/components/appearance-picker/) family offers both axes, along with the theme and mode, and persists each pick itself. The [Vue playground](https://brix.noix.dev/vue/) and the [React playground](https://brix.noix.dev/react/) let you walk every family at every step.

## If you add another axis

Don't, without thinking it through. Each axis multiplies the states a component can be in, and the density stylesheet is already the longest file in the system.

## Next steps

- [Themes and modes](/brix/guide/themes-and-modes/) — the other two things a person chooses about the look.
- [Table](/brix/components/table/) and [Data table](/brix/components/data-table/): the families whose cells these rules reach.
