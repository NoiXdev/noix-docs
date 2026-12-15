---
title: Variable sources reference
description: How Pulsix reads the variables a playbook declares — inline markers, sidecar files, vars_prompt and role argument specs — with every rule, limit and note code.
sidebar:
  order: 3.7
---

A job template can take its form of extra variables from its playbook instead of
having every field typed in by hand: see
[Template variables](/pulsix/user/playbooks-and-jobs/#template-variables). This page
is the exact contract behind that — which files are read, the inline marker grammar,
how each declaration becomes a form field, the limits, and every note the read can
raise. It is written to be precise enough to author playbooks against, by hand or
with another tool.

## The four sources

| Source | Where it is declared | Shown in the field dialog as |
|---|---|---|
| Sidecar file | `<playbook name>.argument_specs.yml` next to a playbook file | *From sidecar file* |
| Inline marker | a `# pulsix:` comment on a variable in a play's `vars:` | *From inline marker* |
| `vars_prompt` | a play's `vars_prompt:` list | *From vars_prompt* |
| Role argument spec | `meta/argument_specs.yml` of a role the playbook uses | *From argument spec of role …* |

**When they are read.** A repository's playbooks are read on every successful
[repository sync](/pulsix/user/playbooks-and-jobs/#sources), together with the commit
the sync checked out. An editor playbook (written in the browser) is read every time
it is saved. Nothing is read at run time, and a run always uses the branch tip, not
the commit a sync read.

**Nothing stops a sync.** Whatever the read meets — a file that is not valid YAML, a
role it cannot find, a value it cannot use — becomes a **note** with a file and a line,
and the read goes on. A note is either a **warning** (something the source declares
was skipped or changed) or a **hint** (a choice the read made that you may want to
know about). The preview of a template lists the notes of its playbook; the [note
codes](#note-codes) are listed at the end of this page.

File names in notes and in a field's origin are relative to the repository's
subfolder (the *Path* set on the repository), or `inline` for an editor playbook.

## Which files are playbooks

A repository sync looks at every file under the repository's subfolder, in
lexical order:

- Only files ending in `.yml` or `.yaml` (lowercase) are looked at.
  `requirements.yml` / `requirements.yaml` and sidecar files
  (`*.argument_specs.yml` / `.yaml`) are not playbooks.
- Directories named `roles`, `group_vars`, `host_vars` or `collections` (at any
  depth), hidden directories (a name starting with `.`) and directories whose name
  ends in `.galaxy` are skipped.
- A file is parsed only when its first content — after comments, directives and a
  `---` document start — starts like a YAML list: `- `, `[`, or an anchor (`&`) or tag
  (`!`) that may open one. Every other YAML file (a vars file, a manifest) is skipped
  without a note.
- A parsed file is a playbook when its first document is a non-empty list of
  mappings, each with `hosts` or `import_playbook` (also written
  `ansible.builtin.import_playbook` or `ansible.legacy.import_playbook`). A list that
  is not a list of plays is skipped without a note.
- A playbook's path must be letters, digits, dots, underscores, slashes and hyphens,
  at most 200 characters before the `.yml` / `.yaml` extension, and must not contain
  `..`. A path with a space, for example, is skipped with `path_unsupported`, a longer
  one with `path_too_long`. (The manager also drops a reported path over 1024 bytes,
  with the same note; a worker never reports one that long.)

Problems are reported only for files that look like playbooks: a list-like file that
is not valid YAML gives `invalid_yaml`, one over 512 KiB `file_too_large`.

The discovered playbooks are what the template's playbook picker offers for a
repository.

## What one playbook's sources include

### Plays

In every play of the playbook file Pulsix reads:

- `vars:` — a mapping, or a list of mappings (an older form Ansible still reads). A
  top-level entry with an [inline marker](#inline-markers) is a field; every other
  entry is a name [set in the playbook](#set-in-playbook).
- `vars_prompt:` — see [vars_prompt](#vars_prompt).
- the roles it uses, in the order a run reaches them: `pre_tasks`, `roles:`, `tasks`,
  `post_tasks`, `handlers`.
- `import_playbook` entries — see [Imported playbooks](#imported-playbooks).

Nothing else is read: no `vars_files`, no `group_vars` or `host_vars`, no
`defaults/main.yml` of a role, no `set_fact`, and no task file pulled in with
`include_tasks` or `import_tasks`.

### Roles

A role counts when the playbook uses it, and only then:

- an entry of a play's `roles:` list — a plain name, or a mapping with `role:` (or
  `name:`);
- an `import_role` or `include_role` task (also `ansible.builtin.` and
  `ansible.legacy.`), in `pre_tasks`, `tasks`, `post_tasks` or `handlers`, also inside
  `block`, `rescue` and `always` (to 64 levels). Its arguments are a mapping
  (`name:`, `tasks_from:`) or the short form `name=web tasks_from=install`.

Role `dependencies` in a role's `meta/main.yml`, and role uses inside a role's own
tasks, are not followed.

**Where a role is looked for**, from the directory of the playbook file that uses it —
the same places, in the same order, as when the playbook runs:

1. first as a role inside a collection (see below); not found there, the search goes
   on;
2. every name — plain or containing `/` — is looked up in
   `<playbook directory>/roles/<name>`, then among the roles installed from
   `requirements.yml`, then in `<playbook directory>/<name>`, and the first place that
   exists wins. A place outside the repository's subfolder is skipped; a name that only
   leads outside is `role_not_found`. For a playbook in a subfolder, the `roles/`
   folder at the repository's root is not searched, because a run does not find roles
   there either;
3. a regular file at one of those places counts as found, as it does when the
   playbook runs: the role is used without content, so its variables are not read
   (`role_without_specs`), and the places after it are not searched;
4. a dotted name that is found here — `roles/geerlingguy.nginx`, say — is read like
   any other.

**Roles installed from `requirements.yml`.** The repository sync installs the roles
listed in the repository's requirements files for the synced commit, the same install a
run of that commit uses. The source read looks there, so a role committed under `roles/` with the same name wins —
as it does when the playbook runs, and an installed role wins over a folder of the same
name next to the playbook. Files read from an installed role are shown as
`(requirements)/<role>/meta/…` in notes and field sources. A link inside an installed role that points outside the
installed roles is not followed (the role is unreadable). If the installed roles
cannot be opened at all, the read says so (`read_failed`) and goes on without them;
roles found only there are then `role_not_found`.

**Roles inside collections.** A role is looked up in a collection first, as a run does:

- a full name, `namespace.collection.role` (more dotted parts are subfolders:
  `namespace.collection.sub.role` is `roles/sub/role`), only in that collection;
- any other name in each collection of the `collections:` list that applies to the
  use, in order. A play's list applies to its `roles:` and its tasks; a block's or a
  task's own list replaces the play's for what it holds, an empty list too, and so
  does an empty value (`collections:` with nothing after it) on a block, while on a
  task it keeps the list from around it. A `collections` key on an entry of `roles:`
  does not count, as it does not for a run. Inside a collection a dotted short name
  is a path: `x.y` is `roles/x/y`.

A collection is looked for in `collections/ansible_collections/` next to the playbook
the run starts with (a playbook that is only imported does not add its own), then among
the collections installed from `requirements.yml`. The first place that has the
collection is used, even when the role is only in a later one. The role is
`roles/<role>` in the collection, a folder. Files read from an installed collection are
shown as `(collections)/<namespace>/<collection>/roles/<role>/meta/…`. If the installed
collections cannot be opened, the read says so (`read_failed`) and goes on without
them.

A full name whose collection is in neither place is not read (`role_collection`): a
worker may still bring that collection itself. The same holds for a short name found
nowhere when its `collections:` list names a collection in neither place. A full name
whose collection is there but has no such role, and no role of that name is found in
the search after it, is `role_not_found`; so is a dotted name that is not a valid
collection reference (`my-ns.col.role`), which a run looks up as a plain role. A
`collections:` value that is neither a collection name nor a list of them is
`collections_invalid`; the roles there are then looked up with the list from around
it.

**Which spec file is read** — the first that exists in the role's `meta/` directory:
`argument_specs.yml`, `argument_specs.yaml`, `argument_specs.json`, then the
`argument_specs:` key of `main.yml`, `main.yaml`, `main.json`. A role with none of them,
or whose `meta/main.yml` has no `argument_specs:` key, adds no fields
(`role_without_specs`).

**Entry point.** A role use reads the spec's `main` entry point. `tasks_from:` selects
another one: its file name without directory and without `.yml` / `.yaml`, as Ansible
takes it — `tasks_from: setup/install.yml` reads the entry point `install`. A spec
file without that entry point adds no fields (`entry_point_missing`).

A role and entry point used several times in a playbook (and its imports) is read
once and ranks at its first use.

### Imported playbooks

`import_playbook` is followed:

- the path is relative to the importing file and must stay inside the repository's
  subfolder; an absolute path, or one that climbs out, is `import_outside`, and so is
  a collection's playbook (`namespace.collection.name` without `.yml`);
- imports are followed **up to three levels** below the playbook; a deeper one is
  `import_too_deep`;
- a file that imports itself, directly or through others, is cut there
  (`import_cycle`); a file imported twice is read once;
- the imported file must be a list of plays (else `not_a_playbook`), and each
  imported file's own sidecar, markers, prompts, roles and imports are read like the
  playbook's.

The keys of an import entry's `vars:` are names [set in the playbook](#set-in-playbook).

### What is dynamic

A role name, a `tasks_from` or an `import_playbook` path that contains `{{` or `{%`
is a template the run evaluates. Pulsix cannot know what it resolves to, so it reads
nothing behind it and says so (`role_dynamic`, `import_dynamic`). Fields of the
template are then never marked gone because of it — see
[When a field counts as gone](#when-a-field-counts-as-gone).

### Editor playbooks

An editor playbook has no repository around it. Its markers and `vars_prompt` entries
are read; its roles are listed but not read (`inline_roles_unresolved`, or
`role_dynamic` for a templated name), its imports are not followed
(`inline_import_unresolved`), and it has no sidecar. File names in its notes and
fields are `inline`.

What an editor playbook's read produced is stored with it, up to 1 MiB. A playbook
whose result is larger — a short text can expand to many times its size through
anchors and aliases — is stored as **incomplete with its fields left out**, the same
way a sync leaves a playbook out when its report is too large (`report_too_large`):
the template's variables page says "This playbook's variables are too large to read
(over 1 MiB); shorten it and save", nothing in the template changes, and shortening
the playbook and saving it again reads it afresh. (If only some of its variables are
too large, the page says some of them are.) A result
stored by an earlier version that is larger than 2 MiB is shown the same way until
the playbook is saved again.

## Inline markers

A marker turns any play variable into a form field with one comment:

```yaml
- hosts: web
  vars:
    http_port: 8080   # pulsix: required HTTP port
```

The value is the field's default and also decides its type; the comment can make it
an enum, a secret or required, and gives it a label.

### Where a marker counts

A marker is read only as the **line comment of a top-level entry of a play's
`vars:`**:

- after the value: `name: value  # pulsix: …`;
- after the key, when the value is a block below it or there is no value:

  ```yaml
      packages:   # pulsix: Packages to install
        - nginx
        - php-fpm
  ```

Any other comment line that starts with `pulsix:` — a comment on a line of its own,
a marker on a key nested inside a variable's value, on `vars:` of a role entry, a task
or an `import_playbook` entry — is ignored with `marker_misplaced`. A comment on its
own line belongs to the next key, so the warning names that key's line.

A comment counts as a marker only when `pulsix:` follows the `#` directly (spaces
between them are allowed): `# see pulsix: x` is an ordinary comment.

### Grammar

```text
marker-comment = "#" , { space } , "pulsix:" , [ space1 , body ] , { space } ;
body           = keyword-list , [ space1 , label ] | label ;
keyword-list   = keyword , { space1 , keyword } ;
keyword        = enum | "secret" | "required" ;
enum           = "enum[" , option , { "," , option } , "]" ;
option         = { space } , option-char , { option-char } , { space } ;   (* trimmed *)
option-char    = ? any character except "," , "]" and a line break ? ;
label          = ? the rest of the line, trimmed; it starts at the first
                   token that is not a keyword ? ;
space          = " " | "\t" ;
space1         = space , { space } ;
```

Keywords and `pulsix:` are lowercase and case-sensitive: `Required HTTP port` is a
label, not the `required` keyword. Once the label has started, keywords are no longer
recognised: in `# pulsix: Port required`, the label is `Port required`. A body
starting with `enum[` is always read as the keyword.

| Keyword | Effect |
|---|---|
| `enum[a, b, …]` | The field is an enum whose options are the listed texts, each trimmed of spaces and tabs. The value must be one of them (or empty). |
| `secret` | The field is a secret. The value is **not** used as a default. |
| `required` | The field is required. |
| label | The field's label. At most 256 bytes; a longer one is cut at a word with "…" and the whole text becomes the description. |

A marker is **unreadable** (`marker_unreadable`, and the variable is no field) when:

- `pulsix:` is followed by something other than a space or tab (`# pulsix:required`);
- a keyword is followed by something other than a space or tab (`enum[a]required`);
- a keyword appears twice;
- `enum` and `secret` are combined;
- `enum[` has no closing `]`, an option is empty (`enum[a,,b]`, `enum[]`), an option
  appears twice, or there are more than 100 options.

`# pulsix:` with nothing after it is valid: a field without label, typed by its value.

### Type from the value

| Value as written | Field type | Default |
|---|---|---|
| `text`, `"8080"`, `'yes'` (any string, quoted or not) | string | the text |
| `8080`, `-1` | int | the number |
| `1.5`, `2e3` | float | the number |
| `true` / `false` (also `True`, `TRUE`, …) | bool | the boolean |
| `yes`, `no`, `on`, `off` unquoted, lowercase, capitalised or uppercase | bool | the boolean, as Ansible reads them |
| a date such as `2026-11-05` | string | the text |
| `!unsafe 'text'` | string | the text |
| nothing (`name:`), `~` or `null` | string | none |
| a list (flow `[a, b]` or block) whose items are single values of one type | list of that type | the list |
| `[]` | list of string | empty list |
| text containing `{{` or `{%` | as above | none — the run evaluates it (`templated_default`) |

Not a field (`marker_value_type`):

- a mapping;
- a list that mixes types (`[1, a]`), or holds an empty item or a nested list or mapping;
- a value with any other tag (`!vault`, `!!binary`, a custom tag) — unless the marker
  says `secret`;
- a number written with more than 64 characters;
- a number of 1e21 or more, or below 1e-6 (zero itself is fine), such as `1e300`,
  `1e-7` or an integer with 22 digits or more;
- a value (a list's items added up) of more than 64 KiB of text;
- an `enum` or `secret` marker on a list or mapping.

An integer beyond the 64-bit range (and below 1e21) keeps the type int but loses its
default (`default_invalid`), and so does `.nan` or `.inf` as a float.

**Very large and very small numbers.** A number of 1e21 or more, or below 1e-6 (zero
aside), is not a value a form field keeps, whatever spelling it is written in, 22-digit
integers included. As a marked variable's value it is no field and gets a warning
(`marker_value_type`), alone or in a list; as a role argument spec's default it is
dropped with a warning (`default_invalid`) and the field is kept. Where a number
is read as text — a choice, or the default of a text option — it stays the text as
written (`1e300`), and a non-text choice still adds `choices_converted`. For
repository playbooks the rule applies once the workers are upgraded and the
repository has synced again; an editor playbook saved earlier keeps its stored read
until it is saved again.

With `enum[…]`, the value is compared as text: `port: 80  # pulsix: enum[80, 443]`
gives an enum with the default `80`. A value not among the options makes the variable
no field (`marker_enum_value`); an empty value gives an enum without default.

With `secret`, any single value is accepted (an encrypted `!vault` value included),
and none of it becomes a default.

A marked variable is a field, never a name [set in the playbook](#set-in-playbook) —
even when another place in the playbook also sets it.

### Examples

```yaml
- hosts: web
  vars:
    http_port: 8080                  # pulsix: required HTTP port
    php_version: "8.3"               # pulsix: enum[8.2, 8.3, 8.4] PHP version
    deploy_token: ""                 # pulsix: secret required Deploy token
    debug: no                        # pulsix: Debug output
    server_aliases: [www, shop]      # pulsix: Server aliases
    release:                         # pulsix: required Release to deploy
    worker_count: 4
```

| Name | Type | Required | Default | Label |
|---|---|---|---|---|
| `http_port` | int | yes | 8080 | HTTP port |
| `php_version` | enum (8.2, 8.3, 8.4) | no | 8.3 | PHP version |
| `deploy_token` | secret | yes | — | Deploy token |
| `debug` | bool | no | false | Debug output |
| `server_aliases` | list of string | no | www, shop | Server aliases |
| `release` | string | yes | — | Release to deploy |

`worker_count` carries no marker: it is a name set in the playbook, not a field.

Error cases:

```yaml
- hosts: web
  vars:
    a: 1           # pulsix:required          -> marker_unreadable (no space after "pulsix:")
    b: x           # pulsix: enum[x, y        -> marker_unreadable (no closing "]")
    c: x           # pulsix: enum[x,,y]       -> marker_unreadable (empty option)
    d: x           # pulsix: secret enum[x]   -> marker_unreadable (enum with secret)
    e: z           # pulsix: enum[x, y]       -> marker_enum_value
    f: [1, a]      # pulsix:                  -> marker_value_type (two types)
    g: {k: v}      # pulsix:                  -> marker_value_type (a mapping)
    h: !vault "…"  # pulsix:                  -> marker_value_type (a tag; fine with "secret")
    Port: 80       # pulsix:                  -> invalid_name (uppercase)
    ansible_user: deploy  # pulsix:           -> invalid_name (reserved prefix)
    # pulsix: required                        -> marker_misplaced (own line)
    i: 1
```

## Sidecar file

A sidecar declares variables of the playbook itself, in the same format as a role's
`meta/argument_specs.yml`. It sits next to the playbook file and is named after it:
for `deploy.yml` it is `deploy.argument_specs.yml`, read first, else
`deploy.argument_specs.yaml`. Only the entry point `main` counts. An imported
playbook's own sidecar is read too.

```yaml
# deploy.argument_specs.yml
argument_specs:
  main:
    options:
      release:
        type: str
        required: true
        description: Release to deploy
      target_env:
        type: str
        choices: [staging, production]
        default: staging
        description:
          - Target environment
          - Production deployments need an approval first.
```

This gives a required string `release` and an enum `target_env` with the default
`staging`, labelled *Target environment* and described with the second line.

A sidecar is unreadable — and nothing in it counts as removed — when it is not valid
YAML (`invalid_yaml`), larger than 512 KiB (`file_too_large`), cannot be read
(`read_failed`), or its root, `argument_specs`, `main` or `options` is not a mapping
(`field_invalid`). A sidecar without a `main` entry point declares nothing
(`entry_point_missing`). An empty file, an empty `main:` or empty `options:` declare
nothing without a note.

## vars_prompt

| `vars_prompt` entry | Field |
|---|---|
| `name` | the field name; an entry without a name is skipped (`invalid_name`) |
| `prompt` | the label |
| `private` absent or true | a **secret** (Ansible itself treats an absent `private` as true); a secret carries no default, so a `default` is dropped (`secret_default_dropped`) |
| `private: false` | a string |
| `default` (a single value) | the default, taken as text as written; the field is not required |
| no `default` | required |
| `default` containing `{{` or `{%` | no default and not required (`templated_default`) |
| `default` that is a list or mapping | dropped (`default_invalid`), not required |
| `confirm`, `encrypt`, `salt_size`, `unsafe` | ignored |

`private`, like every yes/no attribute on this page, accepts `yes`/`no`/`on`/`off`.

```yaml
- hosts: db
  vars_prompt:
    - name: db_password
      prompt: Database password
    - name: db_name
      prompt: Database name
      private: false
      default: app
```

`db_password` is a required secret labelled *Database password*; `db_name` is an
optional string with the default `app`. A prompt that is a secret and has a default —
`private` left out and `default: changeme`, say — becomes an **optional** secret: the
default is dropped with the `secret_default_dropped` warning, and because Ansible would
have used the default when nothing is entered, the field is not required either.

## Role argument specs

Every option of the entry point becomes a top-level field, in the order the file
declares them, sub-options becoming sub-fields:

| Argument spec | Field |
|---|---|
| `type: str`, `type: path`, or no `type` | string |
| `type: int` / `float` / `bool` | int / float / bool |
| `type: list` with `elements:` `str`, `path`, `int`, `float` or `bool` | list of that type |
| `type: list`, `elements: dict` with `options` | repeater — a list of objects, its sub-fields from `options` |
| `type: dict` with `options` | object, its sub-fields from `options` |
| `type: list` without `elements`, or with another element type, or `elements: dict` without `options` | skipped (`unsupported_type`) |
| `type: dict` without `options` | skipped (`unsupported_type`) |
| `raw`, `bits`, `bytes`, `json`, `jsonarg`, `sid` or any other type | skipped (`unsupported_type`) |
| `choices` on a string, int or float (or a list of them) | enum (or list of enum), the options as text as written; a choice that is not a string adds `choices_converted` |
| `choices` on a bool | ignored — a bool already has its two values |
| `choices: []` | ignored |
| more than 100 `choices` | skipped (`too_many_options`) |
| `choices` that is not a list of single values | skipped (`field_invalid`) |
| `no_log: true` | secret; `choices` are ignored, a `default` is dropped (`secret_default_dropped`) |
| `no_log: true` on a list or dict | skipped (`no_log_collection`) — a secret is a single value |
| `required: true` | required |
| `default` | the default, checked against the field (see below) |
| `default` on a repeater or object | dropped (`default_dropped`) |
| `description` (a string, or a list of lines) | first line → label, the rest → description |
| `options` of a sub-option | sub-fields, down to 4 levels |
| `aliases`, `version_added`, `mutually_exclusive`, `required_if`, … | ignored |

**Defaults.** The default of a string or enum option (or of a list of them) is taken
as text as written — `default: 8080` on a `str` option is `"8080"` — as Ansible
converts it. Any other default must fit the field: a default of the wrong type, one
outside its options, a number that does not fit, a value with a tag, a number longer
than 64 characters where a number is needed, or more than 64 KiB of text is dropped
and the field kept (`default_invalid`). A default containing `{{` or `{%` is dropped
with a hint (`templated_default`).

**Labels and descriptions.** A label is at most 256 bytes: a longer first line is cut
at a word with "…" and kept whole in the description. A description is at most
4 096 bytes, cut with "…".

```yaml
# roles/web/meta/argument_specs.yml
argument_specs:
  main:
    options:
      web_port:
        type: int
        default: 80
        description: HTTP port
      web_vhosts:
        type: list
        elements: dict
        description: Virtual hosts
        options:
          server_name: {type: str, required: true}
          root: {type: path}
  install:
    options:
      web_package: {type: str, default: nginx}
```

`- role: web` gives the int `web_port` and the repeater `web_vhosts` with the
sub-fields `server_name` (required) and `root`; an
`include_role: {name: web, tasks_from: install}` gives `web_package`.

Error cases:

```yaml
argument_specs:
  main:
    options:
      raw_opt: {type: raw}                           # unsupported_type, skipped
      tags_opt: {type: list, no_log: true}           # unsupported_type (no elements), skipped
      token: {type: str, no_log: true, default: x}   # secret_default_dropped, kept as secret
      count: {type: int, default: many}              # default_invalid, kept without default
      level: {type: str, choices: [1, 2, 3]}         # choices_converted, enum "1", "2", "3"
      Mode: {type: str}                              # invalid_name, skipped
```

## Precedence

When one name is declared more than once, the **first declaration wins**; every later
one is a `duplicate_name` hint naming the one that won. The order is, for the playbook
file and then for each imported file depth-first in import order:

1. the file's sidecar;
2. its inline markers, all plays in order;
3. its `vars_prompt` entries, all plays in order;
4. the roles its plays use, in first-use order (per play: `pre_tasks`, `roles:`,
   `tasks`, `post_tasks`, `handlers`);
5. its imports, each with the same inner order.

So an imported playbook's sources rank after the importing file's own, roles
included. A [manual field](/pulsix/user/playbooks-and-jobs/#template-variables) of
the template with the same name always wins over the playbook's declaration
(`manual_name_taken`).

## Set in playbook

A name the playbook already gives a value is marked **set in playbook** and is not
offered by default (its field starts inactive). These count, in the playbook and its
imports:

- the keys of a play's `vars:` that carry no marker;
- the parameters of a `roles:` entry — every key other than the role keywords
  (`role`, `name`, `tags`, `when`, `vars`, `become`, `become_user`, `become_method`,
  `become_flags`, `delegate_to`, `delegate_facts`, `environment`, `any_errors_fatal`,
  `ignore_errors`, `ignore_unreachable`, `no_log`, `run_once`, `check_mode`, `diff`,
  `collections`, `connection`, `debugger`, `module_defaults`, `port`, `remote_user`,
  `throttle`, `timeout`, `apply`) — and the keys of its `vars:`;
- the keys of `vars:` on an `import_role` / `include_role` task;
- the keys of `vars:` on an `import_playbook` entry.

A name with a marker anywhere in the playbook is never set in the playbook. Only names
that follow the [name rule](#names) are recorded.

## Default activation

A field added from the source is **active** when it is required, has no default and
is not set in the playbook; every other field is added **inactive**. After that, the
active switch is yours: a sync never changes it.

**A field that comes back over a kept value.** When a field is removed, its stored
value stays. If the playbook later declares the name again — or you add it back — and
the kept value no longer fits the new declaration (a kept secret under a field that is
now plain text, or a value outside the new type or range), the automatic sync does not
add the field. The preview lists it as an addition marked **Needs review** and asks
for a new value; applying it by hand adds the field. A stored secret is never turned
into a plain value on its own.

## Names

A top-level field name is a lowercase letter or underscore followed by lowercase
letters, digits and underscores, at most 64 characters in all
(`[a-z_][a-z0-9_]{0,63}`), and does not start with `ansible_` or `pulsix_`. A sub-field
follows the same pattern; the reserved prefixes apply at the top level only. A
declaration with any other name is skipped (`invalid_name`).

## Limits

| What | Limit | Past it |
|---|---|---|
| Playbooks per repository | 1 000 | the rest are left out (`too_many_playbooks`) |
| Reading a repository's sources | 60 seconds | the playbooks not reached are left out (`time_limit`); the one being read is finished |
| One file (playbook, import, sidecar, spec file, editor playbook) | 512 KiB | not read (`file_too_large`) |
| Playbook path | 200 characters before `.yml` / `.yaml` | not read (`path_too_long`) |
| Work to read one file | 1 000 000 steps or 8 MiB of text, anchors, aliases and merge keys expanded | the file is not read (`file_too_complex`) |
| `block` / `rescue` / `always` nesting | 64 levels | the file is not read (`file_too_complex`) |
| Merge keys (`<<`) per mapping | 64 merged mappings | the rest are ignored |
| One playbook with its imports and roles | 128 playbook files, 512 roles (role and entry point), 16 MiB of files, 4 000 000 steps, 32 MiB of text | nothing from the playbook counts (`playbook_too_complex`) |
| Import depth | 3 levels below the playbook | not read (`import_too_deep`) |
| Fields of one playbook, imports and roles included | 100 | the first 100 are kept (`too_many_fields`) |
| Options of one entry point or sidecar | 100 top-level | the rest are skipped (`too_many_fields`) |
| Options in one spec file, sub-options and aliases included | 10 000 | the option that passes it and the rest are skipped (`too_many_fields`) |
| Entries of one `vars_prompt` | 100 | the rest are skipped (`too_many_fields`) |
| Sub-fields per level | 100 | the first 100 are kept (`too_many_fields`) |
| Nesting of sub-fields | 4 levels | cut there (`too_deep`) |
| Options of an enum | 100 | the field is skipped (`too_many_options`, or `marker_unreadable` for a marker) |
| Name | 64 characters | skipped (`invalid_name`) |
| Default | 64 KiB of text, a list's items added up | dropped (`default_invalid`), or no field for a marker (`marker_value_type`) |
| Number | 64 characters; a size of 1e21 or more, or below 1e-6 (zero aside) | not read as a number; taken as text where the field holds text, otherwise no field or a dropped default |
| Label / description | 256 / 4 096 bytes | cut with "…" |
| Notes | 200 per file, 1 000 per playbook, 1 000 for the repository | the rest are counted in one `too_many_notes` |
| Names set in the playbook | 10 000 recorded, 1 000 listed | `too_many_set_names` |
| Everything one sync recorded | 8 MiB | playbooks are left out from the end (`report_too_large`) |
| The result of one editor playbook | 1 MiB | the playbook is left out and marked incomplete (`report_too_large`) |
| Fields of a job template | 100 | source fields are not added (`fields_left_out`) |

A note's message is at most 512 bytes, and any value it quotes from a file at most
64 bytes, both cut with "…".

A playbook left out by a limit keeps its previous read, and nothing from it turns
gone; the next sync that reads it catches up.

## Files, links and the repository folder

- Only files inside the repository's subfolder are read. A playbook outside it is not
  discovered, and a role or import that points outside is not read.
- Symbolic links are followed when they are **relative and stay inside the
  subfolder**, for at most 40 hops. An absolute link, a link that leaves the
  subfolder and a link loop are refused: a role directory linked away is
  `role_not_found`, a spec file or a playbook linked away is `read_failed`.
- Nothing under `.git` is read, in any spelling of the name and also not through a
  link.
- Only regular files are read; a named pipe or a device file is refused
  (`read_failed`).

## When a field counts as gone

A field from the source is marked **gone** only when the source was read completely
and no longer declares it. Concretely, the playbook must have been read, no limit may
have cut its fields, every playbook file and sidecar it uses must have been read, and
every role it uses must have been read or found without specs. A name the source
declares but could not turn into a field (an unreadable marker, an option of an
unsupported type) is not gone either.

When any of these does not hold — a role that is dynamic, not found or from a
collection, an import that is dynamic or outside, a playbook file that is no longer
valid YAML, a limit — the template keeps its fields as they are and the preview says
how many it did not check (`not_checked`). A role or import that is simply no longer
used is read completely, so its fields do turn gone.

## Note codes

Every note has a level, a code, a message and, where it applies, a file and a line.
The code is the stable part; the wording of messages may change. A note about a
sub-field carries the line of its top-level field and names the sub-field by its
dotted path (`web_vhosts.server_name`). The line of an `invalid_yaml` note comes from
the YAML parser and can point at the line before the actual mistake.

### Reading files and mapping fields

| Code | Level | Meaning | What to do |
|---|---|---|---|
| `invalid_yaml` | warning | The file is not valid YAML; nothing is read from it. | Fix the syntax near the line given (or the one after it). |
| `duplicate_key` | warning | A key is set twice in one mapping; the later value counts, at the first one's position. | Remove one of the two. |
| `file_too_complex` | warning | Reading the file took more than 1 000 000 steps or 8 MiB of text (anchors, aliases and merge keys expanded), or blocks nest more than 64 levels; nothing is read from it. | Simplify the anchors and aliases, or flatten the blocks. |
| `unsupported_type` | warning | An option's type has no form field (`raw`, a `dict` without `options`, a `list` without usable `elements`, …); the option is skipped. | Give it a supported type, or leave it to the playbook. |
| `choices_converted` | warning | Some `choices` are not strings; they become enum options as written. | Quote the choices if that is what you mean. |
| `secret_default_dropped` | warning | A `no_log` option or a private prompt became a secret, which carries no default. | Remove the default, or set the value on the template. |
| `default_invalid` | warning | A default does not fit its field (wrong type, not an option, not a finite number, too long, a tag); it is dropped, the field kept. | Correct the default. |
| `default_dropped` | warning | A default on a repeater or object is dropped. | Remove it from the spec. |
| `no_log_collection` | warning | `no_log` on a list or dict; the option is skipped. | Split the secret into single values. |
| `invalid_name` | warning | A name outside the [name rule](#names), or a prompt without a name; skipped. | Rename it. |
| `too_deep` | warning | Sub-fields nest deeper than 4 levels; cut there. | Flatten the structure. |
| `too_many_fields` | warning | More than 100 fields at one level, in one entry point or prompt list, or in the whole playbook, or more than 10 000 options in one spec file; the rest are skipped. | Split the variables, or leave some to the playbook. |
| `too_many_options` | warning | More than 100 choices; the field is skipped. | Use a string field instead. |
| `entry_point_missing` | hint | The spec file has no entry point of that name (`main`, or the one `tasks_from` selects); it adds no fields. | Add the entry point if it should declare variables. |
| `field_invalid` | warning | A declaration has the wrong shape (an option or entry that is not a mapping, `choices` not a list, `vars_prompt` not a list, a container left without sub-fields), or the field breaks another schema rule; skipped. Where a whole file or entry point has the wrong shape, it counts as not read. | Fix the shape at the line given. |
| `templated_default` | hint | A default contains `{{` or `{%`; the run evaluates it, so the form shows no default. | Nothing, unless you want a fixed default. |
| `marker_unreadable` | warning | A `# pulsix:` marker does not follow the [grammar](#grammar); the variable is no field. | Correct the marker. |
| `marker_value_type` | warning | A marked variable's value has no field type (a mapping, a mixed list, a tag, too long); the variable is no field. | Change the value, or mark it `secret` for a tagged value. |
| `marker_enum_value` | warning | A marked variable's value is not one of its `enum[…]` options; the variable is no field. | Add the value to the options or change it. |
| `marker_misplaced` | warning | A `# pulsix:` comment that is not the line comment of a top-level variable in a play's `vars:`; ignored. | Move it [where it counts](#where-a-marker-counts). |

### Walking the playbook

| Code | Level | Meaning | What to do |
|---|---|---|---|
| `duplicate_name` | hint | A name is declared again after an earlier declaration, which wins ([precedence](#precedence)). | Nothing, or remove the later declaration. |
| `role_dynamic` | hint | A role name or its `tasks_from` is a template; the role is not read. | Use a literal name, or declare its variables in a sidecar. |
| `role_collection` | hint | A `namespace.collection.role` whose collection is neither next to the playbook nor installed from `requirements.yml`, or a role found nowhere whose `collections:` list names such a collection; it is not read. | List the collection in `requirements.yml` and sync again, or declare its variables in a sidecar if the form needs them. |
| `role_not_found` | warning | A role is not in the collections that apply to it, under `<playbook directory>/roles`, among the roles installed from `requirements.yml` or in `<playbook directory>` itself, or its path leaves the repository. | Move the role into `roles/` next to the playbook, list it or its collection in `requirements.yml` and sync again, or correct the name. |
| `collections_invalid` | warning | A play's, block's or task's `collections:` is neither a collection name nor a list of them; the run fails on it. The roles there are looked up with the list from around it. | Write a list of `namespace.collection` names. |
| `role_without_specs` | hint | The role declares no argument specs; it adds no fields. | Add `meta/argument_specs.yml` to the role. |
| `role_invalid` | warning | A role use cannot be read (no name, a `tasks_from` that is not text, the short form without `name=`), or `roles:` or a task list is not a list. | Correct the role use. |
| `import_cycle` | warning | A playbook imports itself through this import; cut here. | Remove the cycle. |
| `import_too_deep` | warning | An import more than 3 levels below the playbook; not read. | Import it from a higher level. |
| `import_outside` | warning | An import with an absolute path, one outside the repository's subfolder, or a collection's playbook; not read. | Use a relative path inside the subfolder. |
| `import_not_found` | warning | The imported file does not exist. | Correct the path. |
| `import_dynamic` | hint | The import path is a template; not read. | Use a literal path. |
| `import_invalid` | warning | `import_playbook` has no file name as text. | Give it a path. |
| `not_a_playbook` | warning | A file read as a playbook (an import) is not a list of plays. | Import a playbook, not a task file. |
| `playbook_too_complex` | warning | The playbook with its imports and roles passed a [limit](#limits); nothing from it counts. | Split the playbook. |
| `too_many_set_names` | hint | More names are set in the playbook than are listed or recorded. | Nothing; fields still carry the flag as far as recorded. |
| `too_many_notes` | warning | More notes than one file, playbook or repository keeps; the rest are counted. | Fix the notes shown and sync again. |
| `inline_roles_unresolved` | hint | An editor playbook has no repository to find a role in; it is not read. | Move the playbook to a repository, or use markers. |
| `inline_import_unresolved` | hint | An editor playbook has no repository to find an import in; it is not followed. | Move the playbook to a repository. |

### Reading the repository

| Code | Level | Meaning | What to do |
|---|---|---|---|
| `read_failed` | warning | A file or the repository could not be read: not found, not a regular file, permission denied, a link outside the subfolder or into `.git`, or the subfolder itself missing. Also raised when the sync could not tell which commit it read; the playbooks are still read then. | Check the file, its permissions and its links. |
| `file_too_large` | warning | A file is larger than 512 KiB; not read. | Split it. |
| `path_unsupported` | warning | A playbook path with characters outside letters, digits, `.`, `_`, `/`, `-`, or with `..`; not read. | Rename the file. |
| `path_too_long` | warning | A playbook path that is too long. The worker skips a path longer than 200 characters before its extension and does not read the file; the manager drops a reported path longer than 1024 bytes and does not store it. | Shorten the path. |
| `too_many_playbooks` | warning | More than 1 000 playbooks; the rest are left out and keep their previous read. | Narrow the repository's subfolder. |
| `time_limit` | warning | Reading the sources took longer than 60 seconds; the playbooks not reached are left out and keep their previous read. | Narrow the subfolder, or simplify the largest playbooks. |
| `read_cancelled` | warning | The read was cancelled; the playbooks not reached are left out. | Sync again. |
| `report_too_large` | warning | What the sync read is larger than 8 MiB; playbooks are left out from the end. The same code marks an editor playbook whose result is larger than 1 MiB; its fields are left out. | Narrow the subfolder, or simplify the editor playbook. |

### The template's preview

| Code | Level | Meaning | What to do |
|---|---|---|---|
| `source_unavailable` | warning | The playbook's sources cannot be used right now: never read, left out by the last sync, not readable, or synced by a worker that does not read variable sources. Nothing changes. | Sync the repository, fix the playbook, or update the worker. |
| `not_checked` | warning | Fields the source no longer lists are kept unchanged, because the source was not read completely ([why](#when-a-field-counts-as-gone)). | Resolve the notes that say what was not read. |
| `manual_name_taken` | hint | A manual field of the template has the name the playbook declares; the declaration is not used. | Remove the manual field to take the playbook's. |
| `fields_left_out` | warning | The template would hold more than 100 fields; the rest of the source's fields are not added. | Remove gone fields, then sync again. |
