---
title: composer
description: The composer role installs Composer as the official phar at a pinned version and SHA-256, Composer 1 on request, and per-user auth.json files.
sidebar:
  order: 28
---

The `composer` role installs [Composer](https://getcomposer.org/) as `/usr/local/bin/composer` from the official phar at an exact version, checked against a SHA-256 you pin, and optionally Composer 1 as `/usr/local/bin/composer1`. It also writes `auth.json` for the users you list. A run with nothing to do changes nothing.

The role needs a `php` on the host: run the [`php`](/infra-collection/guide/php/) role before it, or install PHP yourself. Without one the run stops with `composer: no php on this host; install PHP first`. It installs `ca-certificates`, which the download needs.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `composer_version` | `"2.11.2"` | Composer 2 version, an exact one. |
| `composer_sha256` | the phar's | SHA-256 of that version's `composer.phar`. |
| `composer1_enabled` | `false` | Install Composer 1 as `composer1`; `false` removes it. |
| `composer1_version`, `composer1_sha256` | `"1.10.27"`, the phar's | Composer 1 version and checksum. |
| `composer_download_url` | `https://getcomposer.org/download` | Base URL; the phar is `<base>/<version>/composer.phar`. |
| `composer_auth` | `[]` | The `auth.json` files, one entry per user. |

All variables: [composer in the reference](/infra-collection/reference/variables/#composer).

```yaml
- hosts: web
  become: true
  roles:
    - role: noixdev.infra.php
      vars:
        php_versions:
          - version: "8.3"
            extensions: [intl, mbstring, xml, curl, zip]
    - role: noixdev.infra.composer
      vars:
        composer_auth:
          - user: deploy
            auth:
              http-basic:
                repo.example.test:
                  username: deploy
                  password: "{{ vault_composer_repo_password }}"
```

## The pin and its checksum

`composer_version` and `composer_sha256` are a pair. The role downloads the phar to a temporary file, checks it against the checksum and only then replaces `/usr/local/bin/composer`: a wrong checksum fails the run and leaves the installed Composer alone. A matching file is not downloaded again.

To move to another version, change both together:

1. Pick the version on [getcomposer.org/download](https://getcomposer.org/download/).
2. Read its checksum from `https://getcomposer.org/download/<version>/composer.phar.sha256sum`; the 64 hexadecimal characters at the start of the line are the value.
3. Set `composer_version` and `composer_sha256` and run the role.

`composer self-update` is not used; the role keeps the binary at the pinned version, and the next run puts it back if someone updated it by hand.

## Composer 1

Projects that are not ready for Composer 2 can use Composer 1 next to it. Set `composer1_enabled: true` and run `composer1` instead of `composer`. `composer1_version` and `composer1_sha256` are pinned the same way. With `composer1_enabled: false` (the default) the binary is removed.

## `auth.json` per user

Each entry of `composer_auth` writes `~/.config/composer/auth.json` in the home of the user (the home comes from the passwd database).

| Key | Meaning |
|---|---|
| `user` | Required. An existing user; the role does not create users. |
| `auth` | The content of the file, a mapping (`http-basic`, `github-oauth`, `bearer`, and so on). Required unless `state` is `absent`. |
| `state` | `present` (default) or `absent`. |

- **The file is written as the user**, with mode `0600`, so a symlink the user plants in the home cannot make root write somewhere else.
- **The role owns the whole file.** The content is exactly `auth`: anything else in an existing `auth.json` (a token added with `composer config`, for example) is overwritten on the next run. Put every credential in `auth`. A file with another mode or owner is replaced.
- **`state: absent` removes the file** of that user. The directories stay.
- **The content never appears in output.** `auth` is hidden from logs and diffs, and from validation errors. Keep the values in a vault.

Before anything changes the role refuses a user that is listed twice, one that does not exist, and a `present` entry without `auth`; the message names the user.

```yaml
composer_auth:
  - user: deploy
    auth:
      github-oauth:
        github.com: "{{ vault_github_token }}"
  - user: olduser
    state: absent
```
