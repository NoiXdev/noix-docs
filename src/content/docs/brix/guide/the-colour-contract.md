---
title: The colour contract
description: What brix measures about its colours, what enforced and recorded mean, and what a consuming application may rely on.
sidebar:
  order: 2
---

The role list makes themes interchangeable. It does not, on its own, make them readable — a palette can bind all 71 roles and still put ink on a ground nobody can read. The colour contract is the second half: a file of declared pairings, and a gate that measures every one of them in every shipped theme, in light and in dark.

This page is about what that buys you as a consumer, and where it stops.

## What the contract holds

One file, `contract.json`, with seven kinds of entry. The counts below were derived from it on 2026-12-11.

| Entry kind        | How many | What it declares                                                                    | Floor            |
| ----------------- | -------- | ----------------------------------------------------------------------------------- | ---------------- |
| **roles**         | 71       | a token every theme must bind, in both modes                                        | — (completeness) |
| **optionalRoles** | 3        | a token a theme may bind, with the role it falls back to                            | — (all or none)  |
| **pairs**         | 85       | ink read on a ground, where the ground may be a wash of another role over a surface | 4.5:1            |
| **indicators**    | 65       | a mark read against what surrounds it — a border, a bar, a ring, a selection band   | 3:1 (two at 4.5) |
| **series**        | 1 set    | the five categorical chart colours, `--series-1` to `--series-5`                    | see below        |
| **syntax**        | 1 set    | the eight code-editor token colours                                                 | see below        |
| **sets**          | 1        | colours that must be told apart: today info against success                         | see below        |

**Pairs** are the WCAG AA floor for body text, 4.5:1. The ground is often not a flat surface: an entry can say "this ink, on a 10% wash of that role, over the page", which is the shape a status chip actually draws, and is the case a figure measured against the plain page background would get wrong.

**Indicators** are the 3:1 of WCAG 1.4.11 for a non-text mark. Two of the sixty-five are text and carry a floor of 4.5 instead — the code gutter's line numbers, and an update notice's second line and dismiss control.

**The series palette is not gated in contrast at all.** Five categorical colours have to be told apart from *each other*, which a contrast ratio does not describe. They are held 3:1 against the card they sit on, and at least 0.09 apart in ΔEok — perceptual distance — from one another, under four simulated visions: normal, deuteranopia, protanopia and tritanopia.

**The syntax colours** are held 4.5:1 against the code surface and 0.08 ΔEok apart under those same four simulated visions.

**The optional roles** are the info tone's: `--info`, `--info-foreground` and `--info-on-wash`, which fall back to `--primary`, `--primary-foreground` and `--primary-on-wash`. The check reads an unbound one through its fallback, so every entry that names an info role is measured in every theme. A theme that binds one binds all three, in both modes. See [Themes and modes](/brix/guide/themes-and-modes/#three-optional-roles-info).

**The info-success set** holds `--info` 3:1 against a card and 0.09 ΔEok apart from `--success` under the four visions of the series palette. The distance is enforced for a theme that binds the info roles. The shipped themes bind none, so there info is their primary colour, and the distance is recorded: it reads 0.012 to 0.16, under 0.09 in four of the six theme and mode combinations.

An entry can also carry **per-mode values**, because several pairings genuinely differ: one button hovers at a 20% wash in light and 30% in dark. Before entries could say that, the gate measured the light share in both modes and reported a pass for a dark state the button draws below AA. An entry may also say that a pairing is **not drawn** in one mode, so that it is not measured there.

## Enforced and recorded

Every pairing entry is one of two things, and the difference matters:

**Enforced.** Held to its floor in every registered theme and both modes. A palette change that drops it below the floor fails the gate.

**Recorded.** The palette does not clear the floor here, so the entry is held to the **range it was last measured at** instead. This is not the same as unchecked, and it is strictly more informative than deleting the entry:

- a palette that drifts *further below* the range fails the gate;
- a palette that *clears the floor* also fails — which is the signal to promote the entry to enforced;
- every recorded entry carries a written reason, because a gate that can be switched off without saying why is a gate nobody can read.

Derived on 2026-12-11: of the 85 pairs, **82 are enforced and 3 recorded**; of the 65 indicators, **37 are enforced and 28 recorded**. Nine of the recorded indicators are the same open question in nine places — panel edges, hairlines and rings that sit well under 3:1 in every theme, and are decoration beside a cue that carries the state. Closing that is one palette decision across three themes rather than nine separate defects, and it is open.

## What you may rely on

In the three shipped themes, in both light and dark:

- **Every one of the 71 roles resolves.** That is checked separately, for each mode, under both dark selectors. The three optional roles resolve to their fallbacks.
- **The 85 declared text pairings clear 4.5:1**, except the 3 marked recorded, each of which is held to a measured range and carries its reason.
- **The 37 enforced indicators clear 3:1** (or 4.5 for the two that are text).
- **The five series colours** are 3:1 against a card and perceptually separable from one another under three simulated dichromacies as well as normal vision.
- **The eight syntax colours** clear 4.5:1 on the code surface and are separable from one another under the same four visions.

## What you may not rely on

This is the more useful half, and it is stated plainly on purpose.

**A role is not a promise of readability.** Both tokens of a pairing can be in the contract and nothing in the system will object to the combination. The contract measures the pairings it declares, and the system draws more pairings than it declares. brix's own contributor documentation keeps a list of the ones it draws that nothing measures, with every figure and the ground it was measured over, and that list is open with the palette's owner rather than quietly absent — including one hover state that fails AA in several theme and mode combinations. If a specific pairing in your screens matters, measure it rather than inferring it from the fact that both tokens exist.

**The gate is not a statement that a theme is accessible.** It covers the declared entries and nothing else.

**One badge tone group is outside the gate entirely, deliberately.** The badge's `gray`, `blue`, `purple`, `green` and `red` tones name Tailwind's own fixed palette rather than any role or any theme's rung. That is deliberate theme-independent status colour — and it means those tones do not follow your theme, and no figure in brix describes them. Several of those Tailwind rungs are outside the sRGB gamut, so which colour a reader sees depends on their display and their browser's colour mapping.

**A theme you write yourself is measured only if you run the check.** `@noix-dev/brix-tokens/theme-check` tests completeness and the declared pairings, but it does not walk accent sets and does not apply the recorded ranges, except the distance between info and success for a theme that binds the info roles. See [Check your theme](/brix/guide/themes-and-modes/#check-your-theme).

**Your own compositions are yours to measure.** The contract describes pairings brix's components draw. Put a brix chip on a surface of your own, or a brix table head on your own tint, and no figure in the contract applies to it.

## The instrument on the playgrounds

The [Vue playground](https://brix.noix.dev/vue/) and the [React playground](https://brix.noix.dev/react/) carry a contrast instrument of their own, behind a `?dev` switch. Armed, each family page walks what it has drawn, reads the rendered colours in your browser, and reports every pairing below its floor along with how many readings it took.

That last part is the point: an absent reading is not a pass. A panel that says nothing has measured nothing.

## Next steps

- [Themes and modes](/brix/guide/themes-and-modes/) — the roles the contract is written over.
- [Building on brix](/brix/guide/building-on-brix/) — including the focus, disabled and invalid treatments, whose figures come from the same measurements.
