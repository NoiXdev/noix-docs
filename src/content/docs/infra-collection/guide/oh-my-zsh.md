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
- Writes `~/.zshrc` for each user, as that user. The home comes from the passwd database, so `root` (`/root`) and system users with another home work, also a home that is a symlink to a directory. A `~/.zshrc` that the role did not write is copied to `~/.zshrc.pre-oh_my_zsh` first, once (see the gotchas).
- Points the cache of each user at `~/.cache/oh-my-zsh`. Oh My Zsh creates that directory in the user's first shell, as that user. The completion cache lives there, never in the shared checkout.
- Sets the login shell of those users to zsh (`oh_my_zsh_login_shell`).

A user in `oh_my_zsh_users` must already exist and have its home directory. The run stops before it changes anything if one does not, and names the user and, for a missing home, the path.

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

Theme and plugin names may contain only letters, digits, `.`, `_` and `-`. The run stops before it changes anything if one has other characters, such as a `/`.

If you later switch back from your own theme to a built-in one, the custom theme file stays in the checkout. It is harmless; remove it by hand if you want it gone.

## Your own settings: ~/.zshrc.local

The managed `~/.zshrc` is overwritten on every run, so do not edit it. Put your own settings into `~/.zshrc.local`. The managed file sources it at the end if it exists and is readable. The role never writes, creates or changes that file.

## The pin and how to move it

`oh_my_zsh_version` is a full 40-character commit SHA. Branch names and tags are refused, and there is no auto-update: Oh My Zsh's own update check is switched off in the managed `~/.zshrc`.

To move every host to a newer Oh My Zsh, change the SHA and run the role again. The checkout moves to the new commit, also on a host that has an older one.

## Gotchas

- **The checkout is root's.** Users can read it but not change it, which is why the cache is in each home.
- **Local changes in the checkout stop the run.** The role does not overwrite them: a changed Oh My Zsh file in `oh_my_zsh_dir` makes the checkout step fail (files you only added are left alone). Undo the changes with `git -C /usr/local/share/oh-my-zsh checkout .` and run the role again. Put your own theme in `oh_my_zsh_theme_content` rather than editing files in the checkout.
- **An existing `~/.zshrc` is replaced, and kept once.** If a user's `~/.zshrc` was not written by the role, the first run copies it to `~/.zshrc.pre-oh_my_zsh` (owned by the user, with the same mode) and then writes the managed file. An existing `~/.zshrc.pre-oh_my_zsh` is never overwritten, so a file hand-written later is replaced without a copy. Move what you want to keep into `~/.zshrc.local`. A `~/.zshrc` that is a symlink is replaced by the managed file; the file it pointed to stays as it is.
- **The backup and the write need a home the user can write.** Both run as the user. If a user cannot write their own home, or cannot read a `~/.zshrc` there that belongs to root, the run fails at this step on every run until you fix the ownership or the permissions by hand (for example `chown <user>: ~<user>`).
- **Every run contacts `oh_my_zsh_repo`.** The checkout step asks the repository for the pinned commit, also when the checkout is already at it. A host that cannot reach the repository (GitHub by default) fails the role; point `oh_my_zsh_repo` at a mirror that the host can reach.
- **Ubuntu only.** The role installs its packages with apt.
