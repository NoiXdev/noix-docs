---
title: oh_my_zsh
description: The oh_my_zsh role installs zsh and one shared, pinned Oh My Zsh checkout and writes a managed ~/.zshrc for each listed user.
sidebar:
  order: 19
---

The `oh_my_zsh` role installs zsh and git, checks Oh My Zsh out once at a pinned commit, and writes a managed `~/.zshrc` for every user in `oh_my_zsh_users`. It never updates Oh My Zsh by itself.

## What it does

- Installs `zsh` and `git`.
- Checks Oh My Zsh out at `oh_my_zsh_version` into `oh_my_zsh_dir` (`/usr/local/share/oh-my-zsh`). One checkout serves every user. It is owned by root and not writable by anyone else.
- Installs the theme (see below).
- Creates `~/.cache/oh-my-zsh` in each user's home. The completion cache lives there, never in the shared checkout.
- Writes `~/.zshrc` for each user. The home comes from the passwd database, so `root` (`/root`) and system users with another home work.
- Sets the login shell of those users to zsh (`oh_my_zsh_login_shell`).

A user in `oh_my_zsh_users` must already exist. The run stops before it changes anything if one does not.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `oh_my_zsh_version` | a pinned commit | Full 40-character commit SHA of Oh My Zsh. |
| `oh_my_zsh_repo` | the Oh My Zsh repository | Git URL of the checkout. |
| `oh_my_zsh_dir` | `/usr/local/share/oh-my-zsh` | Directory of the shared checkout. |
| `oh_my_zsh_users` | `[root]` | Users that get a managed `~/.zshrc`. |
| `oh_my_zsh_theme` | `noix` | Theme name. |
| `oh_my_zsh_theme_content` | empty | Content of a theme of your own. |
| `oh_my_zsh_plugins` | `[git]` | Plugins to load. |
| `oh_my_zsh_login_shell` | `true` | Set zsh as the login shell. |

All variables: [oh_my_zsh in the reference](/infra-collection/reference/variables/#oh_my_zsh).

## Example

```yaml
- hosts: servers
  become: true
  roles:
    - role: noixdev.infra.oh_my_zsh
      vars:
        oh_my_zsh_users: [root, deploy]
        oh_my_zsh_plugins: [git, docker]
```

## The theme

The default theme `noix` ships with the role. It shows `user@host`, the working directory, the git branch with a mark when the tree is dirty, the last exit status when it is not zero, and `#` for root or `%` otherwise.

To use another theme, pick one of two ways:

- **A built-in Oh My Zsh theme:** set `oh_my_zsh_theme` to its name, for example `robbyrussell`.
- **Your own theme:** set `oh_my_zsh_theme` to a name and `oh_my_zsh_theme_content` to the theme's content. The role writes it as `custom/themes/<name>.zsh-theme` in the checkout.

```yaml
oh_my_zsh_theme: mine
oh_my_zsh_theme_content: |
  PROMPT='%n@%m %~ %# '
```

If you later switch back from your own theme to a built-in one, the custom theme file stays in the checkout. It is harmless; remove it by hand if you want it gone.

## Your own settings: ~/.zshrc.local

The managed `~/.zshrc` is overwritten on every run, so do not edit it. Put your own settings into `~/.zshrc.local`. The managed file sources it at the end if it exists and is readable. The role never writes, creates or changes that file.

## The pin and how to move it

`oh_my_zsh_version` is a full 40-character commit SHA. Branch names and tags are refused, and there is no auto-update: Oh My Zsh's own update check is switched off in the managed `~/.zshrc`.

To move every host to a newer Oh My Zsh, change the SHA and run the role again. The checkout moves to the new commit, also on a host that has an older one.

## Gotchas

- **The checkout is root's.** Users can read it but not change it, which is why the cache is in each home.
- **Local changes in the checkout are not kept.** Put your own theme in `oh_my_zsh_theme_content` rather than editing files in `oh_my_zsh_dir`.
- **Ubuntu only.** The role installs its packages with apt.
