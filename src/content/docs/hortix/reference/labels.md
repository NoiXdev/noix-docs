---
title: Label reference
description: Look up every hortix.* container label with its accepted values and what Hortix reports when a value is wrong.
sidebar:
  order: 1
---

All labels start with `hortix.`. A container without `hortix.job` is ignored. The [Labels guide](/hortix/guide/labels/) shows them in use. This page lists each label and its rules.

Label values are strings. In YAML, quote `true` and `false` so they stay strings: `hortix.stop: "true"`.

## All labels

| Label | Value | Default | Notes |
|---|---|---|---|
| `hortix.job` | Job name | none | Required. Lower-case letters, digits, `_` and `-`, starting with a letter or digit, at most 63 characters. Surrounding spaces are trimmed. An invalid name ignores the container and is reported on the host's page. |
| `hortix.db` | `postgres`, `postgresql`, `mysql` or `mariadb` | none | Case does not matter. `postgresql` is an alias of `postgres`, `mariadb` of `mysql`. Any other value is a problem and no database is dumped. |
| `hortix.db.databases` | Comma list of database names | all non-system databases | Items are trimmed, empty items dropped. Needs `hortix.db`. |
| `hortix.db.user` | User name | see [database logins](/hortix/guide/labels/#database-logins) | Needs `hortix.db`. |
| `hortix.db.user-env` | Name of an environment variable of the container | none | Needs `hortix.db`. |
| `hortix.db.password-env` | Name of an environment variable of the container | none | Needs `hortix.db`. |
| `hortix.db.credential` | A credential id | none | Needs `hortix.db`. The credential must be released to the host and job. |
| `hortix.db.password` | not supported | | Always reported as a problem: plain-text passwords are not accepted. Use `hortix.db.password-env` or `hortix.db.credential`. |
| `hortix.volumes` | Comma list of volume names | none | Volumes mounted into this container. A volume that is not mounted in the container is reported as a problem and skipped. |
| `hortix.paths` | Comma list of absolute paths | none | Each must start with `/`. A relative path, or a path that is not on a volume or bind mount, is reported as a problem and skipped. |
| `hortix.exclude` | Comma list of glob patterns | none | `**` matches any number of directories. Applies to all volumes and paths of this container. |
| `hortix.stop` | `true` or `false` | `false` | Case does not matter. Any other value is a problem. |
| `hortix.pre` | Shell command | none | Runs inside the container with `sh -c` before the backup. |
| `hortix.post` | Shell command | none | Runs inside the container with `sh -c` after the backup. |

A sub-label of `hortix.db` (`hortix.db.databases`, `hortix.db.user`, `hortix.db.user-env`, `hortix.db.password-env`, `hortix.db.credential`) without `hortix.db` is a problem: "requires hortix.db".

Any other label that starts with `hortix.` is reported as an unknown label. That catches typos such as `hortix.volume`.

## What happens with a wrong value

Only an invalid job name makes Hortix ignore the whole container. Every other problem is reported and the rest of the labels are still used. Problems appear on the job page under **Label problems** and in `hortix discover`. A job with a problem is backed up without retention until the problem is gone. See [When a label is wrong](/hortix/guide/labels/#when-a-label-is-wrong).

## Environment of hooks

`hortix.pre` and `hortix.post` receive `HORTIX_JOB`. `hortix.post` also receives `HORTIX_STATUS`, which is `success` or `failure`.
