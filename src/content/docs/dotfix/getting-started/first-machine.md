---
title: Your first machine
description: Build a dotfix repository from the Mac you already use, and push it to your own remote.
sidebar:
  order: 3
---

The first machine is the one that supplies the content: dotfix reads what Homebrew has installed and writes it into a fresh repository. Nothing on your Mac is changed in the process.

## Check first

```bash
dotfix doctor
```

This reports the things that otherwise fail quietly — a missing Homebrew, a background agent that cannot reach your SSH key, a secret provider whose tooling is not installed.

## Set up

```bash
dotfix init --set-up-new --machine mbp
```

`--machine` names this Mac. The name becomes a file (`machines/mbp.toml`) and appears in every sync, so keep it short and free of spaces.

dotfix runs its pre-flight checks, then creates:

| Path | What it is |
|------|------------|
| `~/dotfiles` | Your configuration repository, initialised with one commit |
| `~/.config/dotfix/config.toml` | Points this Mac at that repository |
| `~/Library/LaunchAgents/dev.noix.dotfix.plist` | The hourly background check |

Everything installed goes into the set `core`. Splitting it up comes later, and by hand — see [Sets](/dotfix/guide/sets/).

:::note
Setup does not touch your `~/.zshrc`. Your existing shell configuration stays exactly as it is; dotfix reports it as a local edit until you decide what to do with it. See [Files and shell configuration](/dotfix/guide/files-and-shell/).
:::

## Add your remote

The repository is local until you give it somewhere to go:

```bash
cd ~/dotfiles
git remote add origin git@github.com:you/dotfiles.git
git push -u origin main
```

Use a **private** repository. Even without secrets in it, the list of what you have installed says a lot about what you work on.

## Look at what you got

```bash
dotfix status
```

On a machine you have used for a while this will list a few things — most often your shell configuration, which dotfix did not write and therefore will not overwrite.

## Next steps

- [Add another Mac](/dotfix/getting-started/another-machine/) to the same repository.
- Learn how [sets](/dotfix/guide/sets/) let each machine take only what it needs.
