---
title: Build from source
description: Run, lint and package BetterVertTabs from its repository, and preview the sidebar without Firefox.
sidebar:
  order: 4
---

You need Node.js 22.9 or newer.

```bash
git clone https://github.com/NoiXdev/BetterVertTabs.git
cd BetterVertTabs
npm install
```

## Commands

| Command | What it does |
|---|---|
| `npm start` | Starts a fresh Firefox with the extension loaded. |
| `npm run lint` | Checks the extension the way the add-ons directory's validator does. |
| `npm run build` | Packages `extension/` as a ZIP into `web-ext-artifacts/`. |

Only the `extension/` folder is packaged. `chrome/userChrome.css` is the [optional style sheet](/betterverttabs/getting-started/hide-the-tab-strip/), and `dev/` holds a design preview.

## Design preview without Firefox

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765/dev/preview.html`. The page loads the real sidebar with sample tabs instead of your Firefox tabs. The `dev/` folder is not shipped with the extension.

## Contributing

Bugs and requests are welcome as [issues on GitHub](https://github.com/NoiXdev/BetterVertTabs/issues).
