---
title: Sanitizing
description: "How ddev-sync keeps production data off your machine: profile rules, adding and replacing rules, fake values, the switches that relax them, and what they do not guarantee."
sidebar:
  order: 5
---

A sync copies a production database onto your laptop. That database holds customers' names and addresses, password hashes, sessions and mail settings, and none of it has any business being there. **Sanitizing** is the step that runs right after the import and makes the local copy safe: it empties sessions and queues, replaces personal data with fake values, resets passwords, clears the mailer settings and, where a project needs it, creates a local admin account.

It is the `sanitize` step of a run (see [Syncing](/ddev-sync/guide/syncing/#step-groups)). A run without it ends with a warning that data from production is on your machine and was not sanitized.

## Rules

Sanitizing is a list of **rules**, run in order. Each profile ships its own, so a Laravel project gets rules for the `users` table and a TYPO3 project gets rules for its backend and frontend users. [Frameworks](/ddev-sync/guide/frameworks/) lists them per project type. `ddev sync --dry-run` shows a single `sanitize` row with the number of rules that will run and their names.

A rule is one of two things:

- a **`sql` rule**: one SQL statement run against the local database;
- an **`operation` rule**: a named operation that needs more than one statement, listed under [Operations](#operations).

Every rule has a `name`. A rule has either `sql` or `operation`, never both. If a rule fails, the sync stops there, because a rule that fails quietly would leave production data on your machine without telling you.

### Adding rules

Rules are a list, and lists from your own files are **extended** by default: a rule you write is appended after the profile's. Put it in the project file, `.ddev/ddev-sync.yaml`:

```yaml
version: 1
sanitize:
  rules:
    - name: blank-newsletter
      sql: "UPDATE newsletter SET email = ''"
      personal_data: true
```

You can name the mode explicitly. `extend` appends, `prepend` puts your rules first, and `replace` throws away everything gathered so far:

```yaml
sanitize:
  rules:
    mode: extend
    values:
      - { name: anonymize-user-names, operation: fake, table: users, columns: { name: name } }
```

:::caution
`mode: replace` removes the profile's rules, **including the protective ones**: the session clearing and the password resets. Copy the profile's rules over and edit them, rather than starting from an empty list. A new `create_admin` rule added with `extend` runs after the profile's, not instead of it, so to change an existing rule's settings you need `replace`.
:::

### Settings of a `sql` rule

| Key | Meaning |
|---|---|
| `sql` | The statement. `${...}` placeholders are expanded first, as they are in every other rule value. |
| `requires_table` | A table the statement needs. The sync checks that it exists **before** the dump is downloaded, and stops if it does not. Only for `sql` rules; an `operation` rule names its table through its own `table` setting, and that is checked the same way. |
| `tolerate_missing_table` | `true` ignores exactly one failure: "table doesn't exist". Any other error still stops the sync. Use it for tables that only some installations have, such as `sessions` on a Laravel project that keeps sessions in files. Allowed on `sql` and `operation` rules. |
| `personal_data` | `true` marks a rule as one that hides personal data. See [the switches](#switches). Only for `sql` rules, and it must be exactly `true` or `false`. |

An `sql` rule without `personal_data: true` counts as **protective**. Mark the rules that exist only to hide people's data, so that [`disable_sanitize`](#switches) can skip them without switching off real protection.

## Operations

| Operation | Does | Settings |
|---|---|---|
| `fake` | Replaces personal-data columns with stable fake values. See below. | `table`, `columns`, optional `key`, optional `email_domain` |
| `reset_passwords` | Sets one column of a table to one unusable value, for every row. | `table`, `column`, `value` |
| `clear_mail_config` | Deletes mailer settings so a local instance cannot send real mail. | `table`, `key_column`, `keys` (a list) |
| `create_admin` | Creates a local administrator so you can log in. | `driver`, `user`, optional `password`, optional `role` |
| `flush_cache` | Runs the project's cache-clearing command. A failure is tolerated. | `command` |
| `search_replace` | Rewrites a value in a column, such as the site URL. | `table`, `column`, `to`, optional `from`, optional `driver` |

- **`create_admin`** drivers are `typo3`, `console` (TYPO3 10 and older), `wp_cli` and `drush`. See [the local admin](#the-local-admin). `role` is for Drupal only, and defaults to `administrator`.
- **`search_replace`** rewrites every row, or only the rows where the column equals `from`. With `driver: wp_cli` it runs `wp search-replace` instead, and `from` is required.
- **`flush_cache`** runs `command` in the web container in the project root.

## Fake values

The `fake` operation is how the profiles anonymise people. Instead of blanking a column, it fills it with plausible values that are generated by the local database itself in a single `UPDATE`, so a sync stays fast. The shipped profiles use it for their user tables.

```yaml
sanitize:
  rules:
    - name: fake-reservations
      operation: fake
      table: reservations
      columns:
        name: name
        email: email
        comment: text
```

`columns` maps each column to a kind. The rule is checked before the dump is downloaded: an unknown kind or an unknown setting is refused at once, and a column the table lacks is found by a check against the production database, which only covers tables that exist. A missing table is a separate check (see `requires_table`).

### Kinds

| Kind | Produces |
|---|---|
| `name` | A first and a last name: `James Carter` |
| `first_name` | A first name |
| `last_name` | A last name |
| `email` | `first.last.<12 hex>@example.fake`, in lowercase. The hex suffix comes from the row, so two people with the same name do not collide in a column that must be unique. |
| `text` | A sentence of 6 to 14 words of filler text, ending in a full stop |
| `integer` | A whole number between `min` and `max` |
| `zip` | A five-digit code |
| `city` | A city name |
| `phone` | A fictional number in the form `+1 555 01xx` |
| `ip` | An address from a documentation range: `192.0.2.x` (IPv4), or `2001:db8::x` (IPv6) |

The phone numbers and addresses are taken from ranges that are reserved for examples and documentation, so they never reach a real person or machine.

### Settings

A kind that takes settings is written out in full instead of as a single word:

```yaml
columns:
  comment: { type: text, length: 80 }
  age: { type: integer, min: 18, max: 90 }
  address: { type: ip, version: 6 }
```

| Setting | Kind | Meaning |
|---|---|---|
| `length` | `text` | At most this many characters. Default `255`, the usual size of a text column. A whole number of at least 1. |
| `min`, `max` | `integer` | Both required, both whole numbers, `min` not above `max`. |
| `version` | `ip` | `4` (the default) or `6`. |

No other kind takes a setting, and a setting a kind does not know is refused rather than ignored.

### Stable, and empty stays empty

A fake value is worked out from the table, the column and the row's **key**, so the same row gets the same value on every sync. A local copy stays diffable, and a bookmark to a record still points at the same person. The key is the `id` column unless you name another:

```yaml
- name: fake-members
  operation: fake
  table: members
  key: member_no
  columns:
    email: email
```

Pick a column whose values are different in every row. Rows that share a key value get the same fake value.

A `NULL` stays `NULL` and an empty string stays empty. "No email given" means something to the code, and there is nothing to hide in it.

### The email domain

The domain of fake emails is `example.fake`, a name that cannot belong to anyone. You can change it at four levels, and the most specific wins:

1. the built-in default, `example.fake`;
2. the global file, `~/.ddev/ddev-sync/config.yaml`;
3. the project or local file, with `sanitize.email_domain`;
4. a single rule, with its own `email_domain`.

```yaml
sanitize:
  email_domain: dev.example.com
  rules:
    - name: fake-reservations
      operation: fake
      table: reservations
      email_domain: example.fake
      columns: { email: email }
```

## Switches

Three project settings relax the rules. They are off by default, and each must be `true` or `false`: anything else, such as `"yes"` or `1`, stops the sync **before the dump**, because a misread switch would silently keep or drop protection.

```yaml
sanitize:
  disable_seeding: true
```

| Switch | Effect |
|---|---|
| `disable_seeding` | **Mask** instead of generating realistic values. Every `fake` rule still runs, and every column still becomes unrecognisable, but with constants. |
| `disable_sanitize` | Skip the rules that hide personal data: every `fake` rule and every `sql` rule marked `personal_data: true`. **Protective rules still run.** Production's personal data stays on this machine. |
| `disable_sanitize_all` | Run **no** rule. Personal data **and** password hashes stay on this machine, and no rule runs at all, so sessions and mail settings stay as they were and no local admin is created. Wins over `disable_sanitize`. |

Use `disable_sanitize` when you need realistic data to reproduce a bug and accept the data on your machine. Use `disable_seeding` when you want less variety but still no real names.

### Masked values

With `disable_seeding`, every kind produces a constant, apart from a short suffix from the row where uniqueness matters:

| Kind | Masked value |
|---|---|
| `name` | `Name <8 hex>` |
| `first_name`, `last_name` | `First <8 hex>`, `Last <8 hex>` |
| `email` | `user.<12 hex>@example.fake` (or your `email_domain`) |
| `text` | `Lorem ipsum.` |
| `integer` | the `min` value |
| `zip` | `00000` |
| `city` | `City` |
| `phone` | `+1 555 0100` |
| `ip` | `192.0.2.0`, or `2001:db8::` with `version: 6` |

Empty and `NULL` still stay as they are. Masked values are still stable per row.

### The warning

A switch is a standing line of configuration that is easy to forget about months later. So when `disable_sanitize` or `disable_sanitize_all` is set and the run includes the `sanitize` step, the run says so, and names both the setting and the file it was set in. For example:

```text
!  sanitize.disable_sanitize is set in .ddev/ddev-sync/local.yaml: personal-data rules did not run, protective rules still did
```

The file is `~/.ddev/ddev-sync/config.yaml`, `.ddev/ddev-sync.yaml` or `.ddev/ddev-sync/local.yaml`. For `disable_sanitize_all` the line ends with `: no sanitize rule ran, protective ones (password resets, mail-config clearing) included`. A run without the `sanitize` step has the separate warning described under [Syncing](/ddev-sync/guide/syncing/#the-warning-after-a-run).

## A dry run shows it first

`ddev sync --dry-run` prints the same warning line before the plan when the sanitize step is selected. The plan's `sanitize` row lists the rules that will run, and says which were skipped by a switch, for example `(personal-data rules skipped: disable_sanitize)`. It also checks the switches' values, so a malformed one is found without importing anything.

## The local admin

The profiles for TYPO3, WordPress and Drupal end with a `create_admin` rule, because production's backend accounts have just been anonymised and reset, and you would otherwise not get in. It creates the user **`ddev`** with the password **`Start23!`** and prints both at the end of the step:

```text
local admin created - user: ddev  password: Start23!
```

If the user already exists, the step says so and carries on. The account is local; the password is not a secret. Set `password` on the rule to use another, and `user` for another name, by replacing the rule as described under [adding rules](#adding-rules). The user's name is required on every `create_admin` rule.

## What sanitizing does not guarantee

Sanitize rules keep production data from living on a laptop, but they are only as good as what has been checked.

- **Rules are declared per project type**, and a rule that was never run against a real installation can silently do nothing: a `requires_table` that names a table which does not exist, or a command that was never a command. [`profiles/VERIFIED.md`](https://github.com/NoiXdev/ddev-sync/blob/main/profiles/VERIFIED.md) records, per profile variant and per rule, what has been exercised against a real installation and what has not. **Read it before you trust a profile with a production database.** A profile whose rules are listed as unverified is not a security guarantee. [Frameworks](/ddev-sync/guide/frameworks/#what-is-verified) summarises it.
- **Rules only touch what they name.** A column that no rule lists is copied unchanged. Free text, custom tables, logs and any plugin's own data are yours to cover with rules of your own. The `generic` profile has no rules at all.
- **Rules act on the database.** They act on the database, or run a command in the web container (`flush_cache`, `create_admin`). They never read the files a sync copies.
- **The switches trade protection for convenience**, on purpose, and `disable_sanitize_all` removes all of it.
- **Fake values are not encryption.** They replace data rather than scramble it, and they are derived from the row's key, so they are stable by design.

## Next

- [Frameworks](/ddev-sync/guide/frameworks/): the rules each profile ships, and how far they have been verified.
- [Docker endpoint](/ddev-sync/guide/docker-endpoint/): syncing from a production stack that runs in Docker.
