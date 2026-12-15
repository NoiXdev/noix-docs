---
title: Archive format
description: Read how a Hortix archive is laid out, from its file name and encryption to the tar members, manifest fields and checksums, as far as a manual restore needs it.
sidebar:
  order: 4
---

One run of a job produces one archive. This page describes the file so that you can read it without Hortix. [Manual restore](/hortix/guide/manual-restore/) walks through the commands.

## The file

- **Name:** `<job>-<UTC time>.tar.zst.age`, with the time as `YYYYMMDDTHHMMSSZ`. For example `shop-20261215T093700Z.tar.zst.age`.
- **Layers:** a tar stream, compressed with [zstd](https://facebook.github.io/zstd/), encrypted with [age](https://age-encryption.org). Open it with `age -d -i key.txt file | zstd -d | tar x`.
- **Recipients:** the hub's age key, any keys in `encryption.recipients` and any keys of the host that made the archive. The manifest lists them (`recipients`); archives from before this field show "not recorded". An identity that belongs to one of them opens the archive.
- **Place in the target:** `<prefix>/<host id>/<job>/<name>`. Safety backups taken before a restore are in `<prefix>/<host id>/<job>/pre-restore/`. An SFTP target has the same layout below its path. On an SFTP target, a file that ends in `.partial` is an upload that did not finish and is not an archive.

## The tar stream

The stream holds one member per database dump, one tree of members per volume or path, and `manifest.json` as the **last** member. Every entry has a path of exactly three components:

| Kind | Path | Content |
|---|---|---|
| `db` | `db/<service>/<database>.dump` for PostgreSQL, `db/<service>/<database>.sql` for MySQL and MariaDB | One dump. PostgreSQL uses `pg_dump` custom format, to restore with `pg_restore`. MySQL and MariaDB use plain SQL without `CREATE DATABASE`. |
| `db-globals` | `db/<service>/_globals.sql` | PostgreSQL roles and tablespaces, plain SQL. |
| `volume` | `volumes/<service>/<label>/...` | The files of one volume, as they were in the volume. `<label>` is the volume name from `hortix.volumes`. |
| `path` | `paths/<service>/<path>/...` | The files of one path. `<path>` is the path without its leading `/`, with every `/` written as `__`: `/srv/wiki` is `srv__wiki`. |

`<service>` is the Compose service name of the container, or its container name without Compose. If two containers of a job share a service name, the Compose project is put in front of it. Owners, permissions and symbolic links of files are kept. Hortix writes no sparse files, and refuses to read an archive that has one.

## manifest.json

```json
{
  "format": 1,
  "hortix_version": "v1.0.0-rc.1",
  "agent_id": "…",
  "agent_name": "local",
  "job": "shop",
  "created_at": "2026-12-15T09:37:00Z",
  "entries": [ … ]
}
```

| Field | Meaning |
|---|---|
| `format` | The archive format, `1`. The format changes only by adding fields, and `format` stays `1` until a change that breaks older readers cannot be avoided. |
| `hortix_version` | The version that wrote the archive. |
| `agent_id`, `agent_name` | The host id (the folder name in the target) and the host's name. |
| `job` | The job name. |
| `created_at` | When the archive was made, in UTC, to the second. |
| `entries` | One object per entry. |

An entry has these fields. Fields marked optional are left out when empty.

| Field | Meaning |
|---|---|
| `kind` | `db`, `db-globals`, `volume` or `path`. |
| `service` | The service the entry belongs to. |
| `name` | The database name or the volume label. For a path, the path as it was labelled. |
| `path` | The entry's location in the tar stream. |
| `image` | The image of the container (optional). |
| `db_kind` | `postgres` or `mysql` (optional, databases). |
| `volume_name` | The Docker volume's real name (optional, volumes). |
| `mount_destination` | Where the volume or path was mounted in its container (optional). |
| `sha256` | A checksum, see below. |
| `size` | The number of content bytes. For a tree, the sum of the regular files' sizes. |

## Checksums

- For `db` and `db-globals` entries `sha256` is the SHA-256 of the dump file. `sha256sum` on the extracted file prints the same value.
- For `volume` and `path` entries it is the SHA-256 of the entry's tar members exactly as they sit in the stream: headers, content and padding to 512 bytes, in order. You cannot recompute it from the extracted files. Hortix checks it when it restores.

## Inspect without extracting

`hortix archive inspect <key|file> --identity <file> [--json]` prints the manifest of an archive. See [Command line](/hortix/reference/command-line/#archive).
