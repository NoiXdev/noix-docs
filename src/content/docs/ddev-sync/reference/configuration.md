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

## steps

Which steps the picker ticks when you run `ddev sync`, for a project that, say, has no files but always wants its setup:

```yaml
steps:
  default: [db, setup]
  by_target:
    production: [db]
  ask_to_save: true
```

| Key | Default | Meaning |
|---|---|---|
| `default` | `db`, `files`, `sanitize` | The steps to tick, from `db`, `files`, `s3`, `sanitize`, `setup`. |
| `by_target` | | The same per target. Wins over `default`. |
| `ask_to_save` | `true` | Whether to offer saving a changed selection. |

- **Layers.** Unlike the lists under [Merging lists](#merging-lists), these replace: the strongest layer that names a key wins, so a project can drop a step a global default has. Within `by_target` that holds per target.
- **Steps with no work.** A step the project has nothing to do for is left out without a message, since that can differ per target. An unknown name is a configuration error.
- **`--yes`.** Takes these steps instead of all of them. With none of them available the run is refused. `--steps` wins over all of it.

### Saving a changed selection

When what you tick differs from what was ticked, the sync asks before it starts whether that is the new default: for this target, for the whole project, not this time, or not again. It does not ask under `--steps`, `--yes`, `--dry-run` or without a terminal.

Target and project go to `.ddev/ddev-sync.yaml`, which is usually committed, so after a commit they count for the team. The sync does not commit anything. "Not again" is your own preference and goes to `.ddev/ddev-sync/local.yaml`. A `by_target` block is rewritten whole when saved, so a comment inside it is lost.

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
| `ssh_public_key` | | One public key, as in a `.pub` file (`ssh-ed25519 AAAA... you@host`). Only this key is offered from the SSH agent, to the target and any jump host. Without it every key in the agent is tried in turn, and a server stops after its `MaxAuthTries` (6 by default) with `Too many authentication failures`. A public key is not a secret, but it is yours: put it in your global file or `.ddev/ddev-sync/local.yaml`. |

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
| `wp_table_prefix` | read from production's `wp-config.php` | Letters, digits and underscores. The value of `${WP_TABLE_PREFIX}`. Only `wp_cli` can read the prefix. With `env` or `explicit` credentials a site whose prefix is not `wp_` must set it here. |
| `symfony_user_table` | `user` | Letters, digits and underscores. The value of `${SYMFONY_USER_TABLE}`. |

The dump runs with `--single-transaction --quick`, and `DEFINER=` clauses are removed before the import.

A project whose remote variables are named differently maps them, and a remote file with another name is named separately:

```yaml
database:
  remote_credentials: env
  env_file: .env.production   # the file on the remote, when it is named otherwise
  env_map:
    name: DB_DATABASE
    user: DB_USERNAME
    password: DB_PASSWORD
    host: DB_HOST
    port: DB_PORT
```

`env_file` is the file **on the target**, which is not always the one your own project uses. `env.file` names the local project's file, and setting that alone still steers the remote lookup too, so a project that already used it keeps working. Only a project whose local and remote files have different names needs the separate key. `ddev sync init` asks about it only when its own credentials check came back red.

Production credentials are secrets. With `explicit`, put them in the **local** file, `.ddev/ddev-sync/local.yaml`, never in the committed project file. `ddev sync init` writes them there for you when it has to ask:

```yaml
database:
  remote_credentials: explicit
  credentials:
    name: acme_prod
    user: acme
    password: s3cret
    host: 127.0.0.1
    port: "3306"
```

Drupal projects generally need `explicit`, because Drupal keeps its credentials in `settings.php`, which this tool does not parse.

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
| `optional` | `false` | When the remote does not have the path, skip it instead of refusing the sync. The preflight names each skipped path. |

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
| `file` | `.env.local`, `.env` | A name or a list. The first that exists is written. With `pull`, see [A missing first candidate](#pulling-values-from-the-remote). |
| `set` | the profile's | Keys imposed on every sync. An empty string blanks the key. |
| `default` | | Keys written only when no candidate file declares them. A mapping; not with `append_block`. |
| `pull` | | Names of variables whose value is copied from the remote, see [Pulling values from the remote](#pulling-values-from-the-remote). A list; needs `patch_keys`. Replaces the [profile's defaults](#profile-defaults-and-envextend). |
| `extend` | `false` | `true` adds `pull` to the profile's defaults instead of replacing them. |
| `pull_all` | `false` | `true` pulls everything the remote has, see [Pulling everything](#pulling-everything-with-envpull_all). Needs `patch_keys`. |

You inherit the profile's `file` and `set` when you change only the strategy. A TYPO3 project that does use a `.env`, with `helhum/dotenv-connector` for instance, switches the rewrite back on in one line:

```yaml
env:
  strategy: patch_keys
```

A composer-installed TYPO3 ships no `.env`, since DDEV writes `config/system/additional.php` itself, which is why its profile uses `none` and an environment file is never required.

Unless `--yes` is passed, the change is shown as a diff and confirmed first. A missing file is an error raised after the import; `ddev sync init` asks about it beforehand. With `pull` set, a missing file is created instead, see below.

### Pulling values from the remote

A sync brings the database and the files, and by itself none of the settings the application needs to run them, such as an application key. `env.pull` lists the variables whose remote value the env step copies into the local file:

```yaml
env:
  pull:
    - APP_KEY
    - STRIPE_WEBHOOK_SECRET
```

The names are not secrets, so the list may live in the committed `.ddev/ddev-sync.yaml`. Lists merge as everywhere else on this page. It works the same under `provider: server` and `provider: docker`, and it runs with the `db` group, like the rest of the env step.

- **Names.** Letters, digits and underscores, not starting with a digit. A name starting with `DDEV_SYNC_` is refused, since the endpoint never hands those over. So are the names that say where the database is: the five that `database.env_map` resolves to (`DATABASE_NAME` and so on where it sets none), and `DB_URL` and `DATABASE_URL`. Pulled, `DB_HOST` would point your local project at production.
- **Where it reads.** The first file that exists among `database.env_file`, else `env.file`, else `.env.local` and `.env`, relative to the target's data root. See the `env_file` row under [database](#database). The files are not merged. Under `provider: docker`, a mounted `.env` hides what the endpoint hands over, so a name has to be in that file.
- **Precedence.** `env.set` first, then `env.pull`, then `env.default`. A name in both `set` and `pull` keeps the `set` value, is not read from the remote, and is named in a notice. A pulled name counts as declared, so a `default` for it is not written.
- **Strategy.** `env.pull` needs `patch_keys`. With `append_block`, or with `none`, the plan is refused; a profile with `none` opts in by setting `env.strategy: patch_keys`.
- **Candidates.** With `pull`, every `env.file` candidate has to be a file name in the project root. One with a slash is a configuration error, because the file is looked up among the entries of the root.
- **A missing file.** If no `env.file` candidate exists, the first one is created from `.env.example`, after you confirm, and the diff shows it as new. It is created readable by you only (mode `0600`), because it holds production values. A file that exists keeps its mode. With neither a candidate nor an `.env.example` the run is refused, see [Env-pull no example file](/ddev-sync/reference/troubleshooting/#env-pull-no-example-file).
- **A missing first candidate.** When `env.file` is set, by you or by the profile, and its first candidate is missing while a later one exists, the first is created empty, in the same way, and the later one is left alone. The loader has to read the first candidate over the later one, as Symfony's does with `.env.local` over `.env`. If yours reads only `.env`, as `helhum/dotenv-connector` does by default in a TYPO3 project, set `env.file: [.env]`, or the values go into a file nothing reads. When `env.file` is not set, the default list writes the file that exists.
- **What is checked first.** Before the database is touched, preflight reads the remote file once and refuses a run whose listed names are not set there or hold a line break, listing every problem at once. Profile defaults and what `env.pull_all` finds are not refused. See [Env-pull variable missing](/ddev-sync/reference/troubleshooting/#env-pull-variable-missing) and [Env-pull value has a line break](/ddev-sync/reference/troubleshooting/#env-pull-value-has-a-line-break). A name set but empty is not a problem: it is written empty.
- **Output.** The plan and the dry run name the pulled keys and never their values. In the diff a pulled assignment shows as `NAME=***`, however many lines it spans, so a change is visible and the value is not.

#### Profile defaults and `env.extend`

Some profiles pull a name on their own, because the data in a synced database cannot be read without it:

| Profile | Pulled by default |
|---|---|
| Laravel | `APP_KEY` |
| Symfony, Shopware | `APP_SECRET` |

A default is optional. If the remote does not have it, or has no environment file at all, the sync says so in a notice and carries on. It is dropped without a word under another `env.strategy`, or an `env.file` that a pull cannot use.

A project's own `pull` list replaces the defaults. Set `extend: true` to add to them instead, and use an empty list to pull nothing:

```yaml
env:
  extend: true        # APP_KEY from the profile, and:
  pull:
    - STRIPE_WEBHOOK_SECRET
```

```yaml
env:
  pull: []            # not even the profile's default
```

A name you list yourself is always required, including one that is also a default. `extend` applies to `pull` only.

#### Pulling everything with `env.pull_all`

`env.pull_all: true` pulls every variable the remote has. It is off by default, and `env.pull: all` is refused in favour of it.

```yaml
env:
  pull_all: true
```

- **What stays out.** The names that say where the database is and `DDEV_SYNC_` settings, as for a list. Whatever `env.set` keeps. A name that is no plain variable name. What any container holds, such as `PATH` and `HOSTNAME`, which `DDEV_SYNC_EXPORT_ENV: all` hands over.
- **A value with a line break** is skipped and named in a notice. A name listed in `pull` beside it is still required and refuses the run.
- **The source.** The same file as for a list, so under `provider: docker` a mounted `.env` hides the handover, and the endpoint hands over only what `DDEV_SYNC_EXPORT_ENV` allows. With no environment file on the remote the run is refused.
- **The plan.** It says `pulls: everything` and warns on every run. Names are only known once the remote is read.

:::danger
With `pull_all`, your local application holds every production credential the remote has: object storage, payment and mail keys included. Code you run locally then acts on the real services, which is what a list exists to prevent. Use `env.set` to keep such a name local, and check the confirmation diff, which lists the names.
:::

#### How a value is written

ddev-sync does not expand a pulled value: `${...}` in a production password is the password. (A value copied from a remote `.env` is resolved by the local loader afterwards, see below.) The write replaces the whole right-hand side of every assignment of the name, the continuation lines of a multi-line value included, or appends the name when it is absent. A trailing comment on a replaced line is dropped with the old value.

- **From a remote `.env`**, the text on the right of the `=` is copied as written, quotes included, so it reads in the local application as it does on the remote. The last assignment of a name wins, and `export NAME=` counts as assigning `NAME`. A value that refers to another variable (`$` in an unquoted or double-quoted value, as in `VITE_APP_NAME="${APP_NAME}"`) is copied too and resolves against the local file; a notice names it, because it reads differently if the other variable is not pulled.
- **From the endpoint's handover**, the value is the value itself, and it is encoded for the local file. A value holding only letters, digits and `_ . / : @ + = , -` is written bare. An empty value writes nothing after the `=`. Any other value goes in single quotes as it is, or, if it holds a `'` or a `="`, in double quotes with `\`, `"` and `$` escaped by a backslash. A `="` needs them because phpdotenv takes one in single quotes for the start of a multi-line value and then cannot read the file.
- **A multi-line value** on the remote is refused. One in your local file under a pulled name is replaced whole.

:::caution
Pulled values are production values, and they land in your local environment file. Make sure the file written is ignored by git: ddev-sync does not check it, since the sidecar may have no git.

Which file is ignored depends on the framework. Laravel ignores `.env`. Symfony and Shopware commit `.env` and ignore `.env.local`, and their profiles use `file: [.env.local, .env]`. A fresh checkout has only `.env`, so with `pull` set the sync creates `.env.local` and leaves the tracked file alone. Check that your `.gitignore` covers it. Without `pull`, the first candidate that exists is written, as ever.
:::

:::note
The encoding follows what Laravel's loader (phpdotenv) reads back. Symfony's and Shopware's loader (`symfony/dotenv`) reads a value from the endpoint's handover differently in one case: when the value holds a `'` or a `="` and also a backslash followed by `n` or `r`, such as `it's\n` or `x="y\n` with a literal backslash, Symfony returns a line break in place of the `n` (or `r`). A backslash followed by `"` in such a value is refused by Symfony. Other values, backslashes and `$` included, come out the same. A value copied from a remote `.env` is not affected, since it is copied as written.

On Symfony or Shopware, check such a value in the local file after the first sync. Or set it by hand with `env.set` and take it out of `env.pull`.
:::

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
