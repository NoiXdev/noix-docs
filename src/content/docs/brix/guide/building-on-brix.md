---
title: Building on brix
description: The rules a consuming application has to follow — icons, state, colour, stacking, control states — each of which fails quietly when broken.
sidebar:
  order: 5
---

Five rules, and a trap. None of them is enforced at your end, and each one fails quietly rather than loudly — which is why they are written down rather than left to be discovered.

## Icons are slots

brix draws its own small glyphs — a chevron each way, a check, a magnifier, a cross — as inline SVG on a 24×24 grid, in `currentColor`, hidden from assistive technology and sized by a class. **Neither component package takes an icon dependency, direct or peer**, so installing brix does not bind you to anyone's icon set, its version, its licence notice or its visual style.

**The supported way to change an icon is the slot on the component that shows it.** Every component that renders a glyph gives it a named slot whose default content is the drawn glyph, so you pass your own and never need to know brix's exist:

```vue
<Checkbox v-model="agreed">
  <template #check><MyCheck /></template>
</Checkbox>
```

In React a named slot is a prop that takes a node:

```tsx
<Checkbox value={agreed} onValueChange={setAgreed} check={<MyCheck />} />
```

The slot names are on each family's page in the [component reference](/brix/components/button/).

What you cannot do is import brix's glyphs. They are not exported, so if you want "the same chevron as the select" in your own markup, you draw or bring one. The flip side is the point: because they are not public API, they can change without breaking you, and because every icon sits behind a slot, you were never required to use them.

## Application state enters by props and leaves by events

brix ships source, so **the bundler that compiles a brix component is yours**. No shipped module reads `import.meta`, a bundler-injected constant, or any build-time global — that is checked in both component packages by a test that walks every shipped file and scans its raw text.

The consequence is a shape that holds across the package:

- **Anything only your application knows comes in as a prop.** Which build is running, how long the session has left, whether a newer deploy exists. `BuildStamp` takes `version` and `commit`; an absent `version` means there is no build and the line says DEV rather than borrowing a number it cannot vouch for.
- **Anything the user does goes out as an event.** The stateful components are controlled: you hold the value and hand it back. `DataTable` takes `visibleKeys`, `sort`, `expandedKeys` and `collapsedGroups` as props and emits `update:*` in Vue, or calls `onVisibleKeysChange` and its siblings in React; it asks for a change and draws what you give it back.
- **A component does not close itself over a decision that is yours.** `ConfirmDialog` does not close on confirm — your server may refuse, and a refusal has to be able to keep the dialog open and say so with the reader's decision still on screen. `UpdateNotice` never reloads the page, because the page may hold unsaved input and what a reload means is your call.

So the one line of bundler configuration lives in the application that has the bundler, and a component's state cannot drift from the thing driving it.

## Links go through your router

A component that takes `to` draws its link with your router's link component, once you hand it over. In Vue that is `createLinkDoor`, installed with `app.use`, or `provideLinkDoor` for part of the tree. In React it is `<LinkDoorProvider door={…}>`.

```ts
const door = { component: Link, prop: 'to' };
```

The component receives the destination in that one prop. Some routers take a destination apart instead, with the path, the search and the parameters as props of their own. For those, give the door `props`. What it returns for a destination is what your link component receives:

```ts
const door = {
  component: Link,
  props: (target) => (typeof target === 'string' ? { to: target } : target),
};
```

A tile with `to: { to: '/jobs', search: { status: ['open'] } }` then draws your `Link` with `to` and `search`.

An address outside the application, a download and a link with a `target` other than `_self` stay plain links. The part's own class, attributes and listeners win over what `props` returns. To give every link a class or a listener, hand the door a component of your own that adds it.

## Every colour comes from a role

Covered in [Themes and modes](/brix/guide/themes-and-modes/), and restated here because it applies to the code you write beside brix, not only inside it:

- In markup, use the role utilities — `bg-primary`, `text-muted-foreground`.
- In raw CSS of your own, name the role token, `var(--primary)`, never the Tailwind alias `var(--color-primary)`.
- Do not use a brand ramp rung for anything that carries text or is carried on.

## One stacking scale

Layers come from one scale, chosen by what a part **does** and not by what sits near it. Two choices made by looking at the neighbours show up as a menu opening under a bar, not as a failing test.

| Layer | What sits there                                                                     | Whose          |
| ----- | ----------------------------------------------------------------------------------- | -------------- |
| 10    | layering inside one component (a focus ring lifted clear of the control beside it)  | brix           |
| 20    | a panel anchored inside the page (an appearance picker's panel, a combobox listbox)  | brix           |
| 30    | application chrome: a sticky top bar, a navigation column                           | **yours**      |
| 40    | a page-level notice (the update notice)                                             | brix           |
| 45    | a navigation drawer and its scrim                                                   | **yours**      |
| 50    | anything that must cover the page: dialog and scrim, menu, popover, select           | brix           |
| 55    | the toast viewport                                                                  | brix           |

Derived on 2026-12-08: the layers the two component packages actually draw are **10, 20, 30, 40, 50 and 55**. Rung **45** is the one the scale reserves and no shipped component draws on — it belongs to an application's navigation drawer.

Place your own chrome at 30 and a drawer at 45 and the ordering comes out right: a listbox opening near your top bar scrolls under it rather than over it; a drawer opens above the bar it covers; and the menus, popovers and selects opened from inside a drawer are drawn over it rather than hidden behind it. A dialog opened from a drawer covers it, which is what a dialog is for, and a toast raised by a dialog's own action stays readable above it.

:::caution[A `z-` class you pass in replaces the layer]
`ToastHost` and `UpdateNotice` both take their position from your `class` (`className` in React), and `z-` is one of `tailwind-merge`'s groups — so a `z-` utility handed to either **replaces** the layer the component draws rather than losing to it. That is the merge working as designed and it is the price of being able to place these two, but the layer is then yours to break, and nothing in brix can see the class that breaks it.
:::

## Focus, disabled and invalid

Every brix control draws the same three states. If you build a control to sit beside them, copying these is what keeps one screen from shipping two different looks for the same thing.

**Focus** is a full-strength 2px ring with a 2px gap:

```
outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
focus-visible:ring-offset-background
```

The gap is not decoration. `--ring` is the same value as `--primary` in five of the six theme-and-mode combinations, so without the gap a ring on a `bg-primary` button measures **1.00** against the button's own fill — invisible. A halved ring is not an alternative either: `ring-ring/50` measures 1.79–3.92 against the page, under the 3:1 a non-text indicator needs, where the full-strength ring measures 3.28–13.38.

:::note[The gap costs 4px of room, and a clipping container takes it away]
The ring is 2px of width outside a 2px gap, so a container that clips — `overflow` of **any** kind, in either axis, because a scrolling axis clips the other one too — cuts the indicator off. If you put a brix control inside something scrollable, you owe it those 4px. The pattern brix uses internally is padding plus an equal negative margin, `py-1 -my-1`: room for the ring, and nothing moves. Measured before it was paid on brix's own tables, a checkbox halo lost 2.3px of its 4 at the top of the scroller and a row-actions control 2.9px at the foot.
:::

One deliberate deviation, so it does not read as a bug: **the gap is `--background` even when the control sits on a card**, so a control inside a card shows a page-coloured seam. A component cannot know its host's surface, and a visible seam beats an invisible ring. The cost is measured and small — in light mode the page and card colours are identical in all three themes, and in dark they are 1.08–1.10 apart.

**Disabled** is `opacity-50`. Every family, every variant, no exceptions — a control that fades further or less reads as a different kind of unavailable.

**Invalid** is `aria-invalid:border-destructive` at **full strength** on the element that draws the border, plus a `ring-3` halo at a 20% wash (40% in dark). Two things follow for you:

- **Pass `aria-invalid`** and the component draws the state; you do not style it yourself.
- **No halved edges**, if you are styling your own control. `border-destructive/50` measures 2.34–2.72 against the page, under the 3:1 an edge needs, where the same edge at full strength measures 4.90–7.50. The halo is weight; the border is the state.

## The trap: a popover inside a clipping ancestor

`AppearancePicker`'s `popover` layout positions its panel inside the component rather than teleporting it to the body, in Vue and in React. **Any ancestor with `overflow: hidden` clips it** — and brix's own `Card` is one, since it carries `overflow-hidden` in its base classes.

The symptom is not a broken layout. It is a dead control: you press the trigger and nothing appears to happen.

Two ways out:

- pass `overflow-visible` on the ancestor — a class you pass wins, since both are in `tailwind-merge`'s `overflow` group; or
- use `layout="rows"`, which has no panel at all and is the settings-card shape.

Teleporting the panel, with the positioning that then has to be computed rather than inherited, is the real fix and is deliberately not in this version.

## Next steps

- The [component reference](/brix/components/button/): props, events and slots of all 103 families, for Vue and React.
- [The colour contract](/brix/guide/the-colour-contract/) — where the figures on this page come from.
- [In a shadow root and without Preflight](/brix/guide/without-preflight/) — the entries for a widget in a shadow root, and for brix utilities in a page you do not own.
- [Server rendering](/brix/guide/server-rendering/) — which Vue components render on a server, which are client-only, and what the application has to give.
