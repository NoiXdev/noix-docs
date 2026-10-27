---
title: Configuration
description: Every configuration key ddev-sync reads, with its default and valid values, and how lists merge.
sidebar:
  order: 1
---

Configuration is YAML in three files you own, merged on top of the profile for the project type. [Targets](/ddev-sync/guide/targets/#configuration-layers) explains the layers and where each kind of value belongs. This page lists the keys.

Every file you write starts with `version: 1`. A duplicate key in one mapping is an error. Unknown top-level keys in your own files are not checked, so a misspelled key is silently ignored; unknown keys *inside a target* are refused.

The top-level keys are `version`, `project`, `defaults`, `features`, `targets`, `env`, `database`, `files`, `sanitize`, `setup`, `hooks` and `s3`. There is no `steps` key: steps are chosen with `--steps` or the picker, see [Syncing](/ddev-sync/guide/syncing/).

## Merging lists

Mappings merge key by key and a scalar in a later layer replaces the earlier one. Lists are **extended** by default: your entries are appended to the profile's. To change that, write the list as a directive:

```yaml
sanitize:
  rules:
    mode: replace
    values:
      - name: truncate-sessions
        sql: TRUNCATE TABLE sessions
```

| Key | Values | Meaning |
|---|---|---|
| `mode` | `extend` (default), `prepend`, `replace` | Append to the earlier list, put in front of it, or throw it away. |
| `values` | a list | The entries. For `setup` and `hooks` the key may be called `commands` instead. |

A directive accepts only `mode` and its list. A `mode` without a list is refused for hooks and setup. A rule cannot be removed by name: to drop a profile rule, replace the whole `sanitize.rules` list.

## project

| Key | Default | Meaning |
|---|---|---|
| `type` | detected from the DDEV project type | `typo3`, `laravel`, `wordpress`, `symfony`, `shopware6`, `drupal` or `generic`. The order is `--type`, then this key, then the DDEV type. |
| `version` | detected | The framework's major version as a string, which selects a profile variant such as TYPO3 12. `--framework-version` wins. |

See [Frameworks](/ddev-sync/guide/frameworks/).

## defaults

| Key | Default | Meaning |
|---|---|---|
| `keep_dump` | `false` | Keep `.ddev/.downloads/dump.sql` after the import. |
| `detect_features` | `true` | Detect [features](#features) automatically. `--no-features` wins. Read from your own files only. |

## features

Absent: features are detected. A list of names, or `[]` for none, replaces detection; any `features:` key does. A mapping gives a feature settings:

```yaml
features:
  node-build:
    script: build
```

A feature that does not apply to the project's profile is refused, as is a setting the feature does not have. See [Syncing](/ddev-sync/guide/syncing/#features).

## targets

Targets are defined only in your own three files. The resolved target needs a `host`, a `path` and a `stage`, plus `user` unless `ssh_alias` supplies it.

| Key | Default | Valid values |
|---|---|---|
| `extends` | | The name of another target. Chains up to 16 deep, no cycles. |
| `provider` | `server` | `server`, or `docker` for a [Docker endpoint](/ddev-sync/guide/docker-endpoint/). |
| `host` | | Hostname or IP. With `provider: docker`, the Docker host. |
| `ssh_alias` | | A name from `~/.ssh/config`. Wins over `host` in the same target. Rarely right inside DDEV, see [Targets](/ddev-sync/guide/targets/#ssh_alias). |
| `user` | | SSH user. |
| `port` | `22` | SSH port. |
| `path` | | Remote project directory, normalised to one trailing `/`. With `provider: docker`, the path inside the endpoint. |
| `stage` | required | `production`, `staging`, `testing`, `dev`. A label: it only changes the warning after a run without `sanitize`. |
| `layout` | `plain` | `plain`, or `deployer` (code in `path/current/`, data in `path/shared/`). Not with `provider: docker`. |
| `deployer.host` | the only host | Read the connection from Deployer. Nothing from `host`, `ssh_alias`, `user`, `port`, `path` or `layout` may be set beside it. Not with `provider: docker`. See [Deployer](/ddev-sync/guide/deployer/). |
| `sync_port` | | Required with `provider: docker`, refused otherwise: the port the endpoint is published on. |
| `jump_host`, `jump_host_user`, `jump_host_port` | port `22` | A bastion. Not with `provider: docker`. |

A target name must be text; quote `yes`, `no`, `on`, `off`, numbers and dates.

## database

| Key | Default | Valid values |
|---|---|---|
| `remote_credentials` | the profile's | `env` reads an environment file on the remote, `explicit` uses `credentials`, `wp_cli` asks WP-CLI on the remote (WordPress only, not with `provider: docker`). Profiles: `env` for Laravel, Symfony, Shopware and TYPO3, `wp_cli` for WordPress, `explicit` for Drupal and generic. |
| `credentials` | | `name`, `user`, `password`, `host` and `port`, all five, for `explicit`. Put them in `.ddev/ddev-sync/local.yaml`. |
| `env_file` | `env.file`, then `.env.local` and `.env` | A file name, or a list, on the **remote**, relative to its data root. |
| `env_map` | `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_HOST`, `DATABASE_PORT` | The variable names to read for `name`, `user`, `password`, `host`, `port`. Profiles override them. |
| `target_database` | `db` | The local database that is dropped, recreated and imported into. |
| `verify_server_cert` | verify | `false` stops the remote `mysql` and `mysqldump` verifying the server's TLS certificate. Only `true` or `false`. Use it for a self-signed certificate on a server you trust. |
| `wp_table_prefix` | read from production's `wp-config.php` | Letters, digits and underscores. The value of `${WP_TABLE_PREFIX}`. |
| `symfony_user_table` | `user` | Letters, digits and underscores. The value of `${SYMFONY_USER_TABLE}`. |

The dump runs with `--single-transaction --quick`, and `DEFINER=` clauses are removed before the import.

## files

`files.paths` is a list of rsync jobs, extended by default:

```yaml
files:
  paths:
    - remote: public/uploads/
      local: public/uploads
      delete: false
```

| Key | Default | Meaning |
|---|---|---|
| `remote` | required | Path on the remote, relative to its data root. |
| `local` | required | Path in the project. One that leaves the project is refused. |
| `delete` | `false` | Pass `--delete` to rsync, so local files missing on the remote are removed. |

## s3

Not used by any shipped profile. Both blocks are required for the `s3` step:

```yaml
s3:
  remote: { endpoint: ..., access_key: ..., secret_key: ..., bucket: ..., region: ... }
  local: { endpoint: ..., access_key: ..., secret_key: ..., bucket: ... }
  delete: false
```

`region` is optional. With `delete: true` the bucket is synced instead of copied. `access_key` and `secret_key` in the committed `.ddev/ddev-sync.yaml` are refused; use the local or global file.

## env

Rewrites the local environment file after the import.

| Key | Default | Valid values |
|---|---|---|
| `strategy` | the profile's, `patch_keys` | `patch_keys` replaces the value on every line assigning the key and appends missing keys; `append_block` writes one marked block of overrides; `none` skips the step. TYPO3, WordPress, Drupal and generic use `none`. |
| `file` | `.env.local`, `.env` | A name or a list. The first that exists is written. |
| `set` | the profile's | Keys imposed on every sync. An empty string blanks the key. |
| `default` | | Keys written only when no candidate file declares them. A mapping; not with `append_block`. |

Unless `--yes` is passed, the change is shown as a diff and confirmed first. A missing file is an error raised after the import; `ddev sync init` asks about it beforehand.

## sanitize

| Key | Default | Meaning |
|---|---|---|
| `production_url` | | Starts with `http://` or `https://`, no spaces. The value of `${PRODUCTION_URL}`; WordPress needs it. |
| `email_domain` | `example.fake` | Domain of fake email addresses. A rule's own `email_domain` wins. |
| `disable_seeding` | `false` | Use fixed constants instead of seeded realistic names and cities. |
| `disable_sanitize` | `false` | Skip personal-data rules (every `fake` rule and every `sql` rule marked `personal_data: true`). Protective rules still run. |
| `disable_sanitize_all` | `false` | Run no rule at all. Wins over `disable_sanitize`. |
| `rules` | the profile's | A list, extended by default. |

The three switches must be literal `true` or `false`. A run that has one on says so and names the file. See [Sanitizing](/ddev-sync/guide/sanitizing/) for rules, fake kinds, operations and placeholders.

A rule has a `name` and exactly one of `sql` or `operation`. `requires_table` (SQL rules only) is checked on the remote before the dump; `tolerate_missing_table` swallows only a missing-table error; `personal_data` (SQL rules only) marks a rule for `disable_sanitize`. Every other key is a parameter of the operation, and all string values accept placeholders.

## setup and hooks

`setup.commands` runs in the project's web container after the other steps. Each entry is one of:

| Form | Meaning |
|---|---|
| `{run: "<shell>", allow_failure: false, workdir: "<dir>"}` | A shell command. `allow_failure: true` lets a non-zero exit pass. `workdir` is inside the project; the default is the project root. |
| `{operation: <name>, ...}` | A sanitize operation with its parameters. |
| `ddev-sync:flush-cache` | A bare string naming an operation. |

`hooks` uses the same entries, under these keys: `pre_sync`, `post_sync`, and `pre_<step>` and `post_<step>` for `preflight`, `db_dump`, `db_download`, `db_import`, `env`, `files_sync`, `s3_sync`, `sanitize` and `setup`. `post_sync` always runs, also after a failure, but not after Ctrl-C. A failing `post_sync` hook is only a notice.

## Next

- [Command line](/ddev-sync/reference/cli/)
- [Troubleshooting](/ddev-sync/reference/troubleshooting/)
