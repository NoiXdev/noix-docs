---
title: Repository layout
description: What lives where in a dotfix repository, and what each file declares.
sidebar:
  order: 2
---

A dotfix repository is an ordinary Git repository. Nothing in it is generated behind your back, and every file is meant to be read and edited by hand.

```
dotfix.toml
machines/
  mbp.toml
  imac.toml
sets/
  core/
    set.toml
    files/
      gitconfig
    shell/
      10-path.zsh
  web/
    set.toml
```

## dotfix.toml

Marks the directory as a dotfix repository and records the schema version:

```toml
schema_version = 1
```

## machines/&lt;name&gt;.toml

One file per machine. This is where a machine's own decisions live:

```toml
sets = ["core", "web"]
secret_provider = "1password"
vault = "Private"
ignore = ["node"]

[vars]
email = "you@example.com"

[secrets]
smtp_password = "op://Private/mail/password"
```

| Key | Meaning |
|-----|---------|
| `sets` | Which sets this machine takes |
| `secret_provider` | `keychain`, `1password`, or `age` |
| `vault` | 1Password vault name; ignored by the other providers |
| `ignore` | Packages never reported as unmanaged on this machine |
| `[vars]` | Template variables, available in files as `{{ name }}` |
| `[secrets]` | Where a named secret lives, when the provider's default location is not right |

## sets/&lt;name&gt;/set.toml

```toml
description = "Web toolchain"

[[files]]
source = "files/gitconfig"
target = "~/.gitconfig"

[packages]
brew = ["node", "pnpm"]
cask = ["figma"]
```

`source` is relative to the set directory; `target` is where the rendered file belongs on the machine.

## sets/&lt;name&gt;/shell/

Every `*.zsh` file here becomes part of the assembled `.zshrc`, ordered by filename across all active sets. See [Files and shell configuration](/dotfix/guide/files-and-shell/).

## Files outside the repository

| Path | What it is |
|------|------------|
| `~/.config/dotfix/config.toml` | Points this machine at its repository and records its name |
| `~/Library/LaunchAgents/dev.noix.dotfix.plist` | The hourly background check |
