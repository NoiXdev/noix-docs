# Docs redesign (docs.noix.dev)

Status: in progress · Branch: `feat/redesign`

## Why

noix.dev got a new brand (two-stroke X, orange noidee / cyan DGINXREAL,
Bricolage Grotesque + Newsreader). The docs still looked like stock
Starlight, their start page was a wall of buttons and long cards that named
the implementation stack, and they had nothing for social previews,
structured data or answer engines.

## What changed

- **Brand:** wordmark ("Noi" + mark + "dev") with a "Docs" tag as site title,
  new favicon and touch icon, brand colours mapped onto Starlight's tokens for
  light and dark, Bricolage Grotesque for headings and UI, Newsreader for
  running text, JetBrains Mono for code. Asides: cyan for notes and tips,
  orange for caution.
- **Header:** link back to noix.dev, Discord and GitHub icons.
- **Footer:** on product pages a "Stuck?" box (Discord, GitHub issues, the
  project page on noix.dev); on every page a NoiXdev footer with imprint and
  privacy links to noix.dev.
- **Start page:** headline, one-line intro, a large search button that opens
  Starlight's search, then all products grouped into the four areas from
  noix.dev (same colours), each card with tagline, what it runs on, page
  count and its main entry points. Ends with where to get help. No
  implementation stack in the copy.
- **Sidebar:** readable group labels ("Getting started", "User manual").
- **SEO/GEO:** see README. Guides that are not in English are served with
  their own `lang` (set per product in `src/data/products.ts`).

## Single source

`src/data/products.ts` lists every product once. Taglines follow the project
pages on noix.dev.
