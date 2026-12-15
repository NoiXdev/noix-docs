---
title: garage
description: The garage role runs Garage, an S3-compatible object store, as a single node in Docker Compose behind Traefik, with buckets and access keys from variables, its web interface on entrypoints of its own, and updates with a backup first.
sidebar:
  order: 32.6
---

The `garage` role runs [Garage](https://garagehq.deuxfleurs.fr/), an S3-compatible object store, as one node in a compose project in `garage_dir` (`/opt/garage`). Apps store files in it with any S3 client: backups, uploads, media. The role creates the buckets and access keys you list, with quotas and exact permissions, and can put Garage's web interface behind a router of its own. The image is pinned. The S3 API is reached through [Traefik](/infra-collection/guide/traefik/); no port is published to the outside. The role installs on a new host, backs up the metadata before every update and rolls back on its own when an update fails. It is meant to run unattended. A run with nothing to do changes nothing.

It fits a home network as well as a cloud server: the role is the same, only the entrypoints differ (an internal one at home, a public one with HTTPS on a server).

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. The [`traefik`](/infra-collection/guide/traefik/) role (or a Traefik of your own with an external Docker network) must be there too.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `garage_version` | pinned release | Garage tag, `vX.Y.Z`, v2.5.0 or newer within v2; no `latest`. Newer than the installed version updates; older and v3 are refused. |
| `garage_rpc_secret` | required | 32 bytes as 64 hex characters. Keep it in a vault. |
| `garage_admin_token` | required | Token of the admin API and the web interface, 32 or more characters. Keep it in a vault. |
| `garage_hostname` | required | Host name Traefik routes to the S3 API. |
| `garage_traefik_entrypoints` | required | Entrypoints of the S3 router. |
| `garage_ui_hostname` | `""` | Host name of the web interface; empty: no router for it. See [The web interface](#the-web-interface). |
| `garage_traefik_ui_entrypoints` | required with a UI hostname | Entrypoints of the web interface's router. |
| `garage_buckets` | `[]` | Buckets, see [Buckets and keys](#buckets-and-keys). |
| `garage_keys` | `[]` | Access keys, see [Buckets and keys](#buckets-and-keys). |
| `garage_data_dir`, `garage_meta_dir` | `/srv/garage/data`, `/srv/garage/meta` | Data on a large disk, metadata on fast storage. |
| `garage_capacity` | the data partition | The node's capacity in Garage's layout: a weight, not a quota. |

See the [variable reference](/infra-collection/reference/variables/#garage) for the full list.

```yaml
- hosts: storage
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.traefik
    - role: noixdev.infra.garage
      vars:
        garage_rpc_secret: "{{ vault_garage_rpc_secret }}"
        garage_admin_token: "{{ vault_garage_admin_token }}"
        garage_hostname: s3.example.test
        garage_traefik_entrypoints: [websecure]
        garage_ui_hostname: garage.example.test
        garage_traefik_ui_entrypoints: [internal]
        garage_buckets:
          - name: photos
            quota_size: 50G
        garage_keys:
          - name: photo-app
            id: GK0123456789abcdef01234567
            secret: "{{ vault_garage_photo_app_secret }}"
            buckets:
              - bucket: photos
                read: true
                write: true
```

Make the secrets with `openssl rand -hex 32` (RPC secret and key secrets) and `openssl rand -base64 32` (admin token), and a key ID with `echo GK$(openssl rand -hex 12)`.

## Buckets and keys

Each entry of `garage_buckets` takes `name` (an S3 bucket name, lowercase), `quota_size` (bytes or a size such as `50G`), `quota_objects` and `state` (`present` or `absent`). Each entry of `garage_keys` takes `name`, `id` (`GK` and 24 lowercase hex characters), `secret` (64 lowercase hex characters), `buckets` (a list of `bucket` with `read`, `write` and `owner`, each `false` unless set), `create_bucket` and `state`.

- **Buckets you list are managed.** A missing one is created, its quotas are set exactly (an omitted quota is removed), and `absent` deletes it. A bucket that still holds objects is never deleted: the run stops before any change and names it.
- **Keys you list get exactly their permissions on the managed buckets.** A missing key is imported with its ID and secret, a key renamed in the web interface gets its name back, and a permission added by hand on a managed bucket is taken away again. A managed bucket a key does not list gets no permission for it.
- **Everything else is left alone.** Buckets and keys made in the web interface stay as they are. A bucket a key with `create_bucket: true` creates through S3 belongs to that key and keeps its rights. A key may list such an unmanaged bucket: the role sets what is listed there and takes nothing away.
- **A key's secret cannot change.** A key whose stored secret differs from the variable stops the run, and neither secret is shown. To rotate a secret, add a key with a new ID, move the apps to it and set the old one `absent`. A deleted key ID can never be used again.
- A key that lists a bucket you set `absent` in the same run, and two bucket names that differ only in case, are refused before any change.

Clients use path-style requests: `https://<garage_hostname>/<bucket>/<object>`, region `garage_region` (`garage`).

## The web interface

With `garage_ui_hostname` set, a second router serves Garage's web interface and the admin API it calls, on `garage_traefik_ui_entrypoints` only (there is no fallback to the S3 entrypoints). The admin token logs in, and it can do everything. Put the interface on an internal entrypoint, or behind HTTPS and an allowlist in `garage_traefik_ui_middlewares`; never on a public entrypoint over plain HTTP. Setting `garage_ui_hostname` back to empty removes the router. The web interface needs v2.6.0 or newer.

## Network

Garage joins Traefik's network. The S3 API and the admin port are reachable by every container on that network as well: the keys and the admin token protect them, not the network. Apps on the same host may use `http://garage:3900` over that network. The admin port is also published on the host's `127.0.0.1` (`garage_admin_local_port`, `3903`) for the role's own calls; nothing else is published. Garage's metrics ask for a token too.

## Updates

A newer `garage_version` updates Garage: the role pulls the image first, stops Garage, copies its metadata, compose file and `garage.toml` into `<garage_dir>/backups/<time>-<from>-to-<to>`, and starts the new version. When it does not become healthy within `garage_health_timeout`, the role stops it, puts the metadata from the backup back, starts the old version and fails the run with what happened. `<garage_dir>/update-failed` then refuses that version until you set another one; a run with a working version removes the file. If the rollback fails too, the file refuses every version until you remove it.

A run that stopped in the middle of an update leaves `<garage_dir>/update-in-progress`, and every later run refuses until it is resolved: the message says how to check Garage and how to put the backup back.

Downgrades and a new major version (v3) are refused before any change; Garage's [upgrade guide](https://garagehq.deuxfleurs.fr/documentation/upgrading/) covers majors. The `garage_backups_keep` newest backups are kept (`3`).

## Backups

The backups before updates hold the metadata only, on the same host. They are no replacement for scheduled, offsite backups. Back up:

- `garage_data_dir`, the objects' data;
- `<garage_meta_dir>/snapshots`, the consistent copies of the metadata that Garage writes every `garage_metadata_snapshot_interval` (`6h`). Do not back up the live metadata database.

The [`backrest`](/infra-collection/guide/backrest/) role can take both on a schedule. Another way is a second Garage elsewhere that the buckets are copied to with an S3 client.

## Gotchas

- **One node.** The role runs a single node with one copy of every object; it does not build a cluster.
- **The metadata engine and the directories are for life.** A change of `garage_db_engine` on an installed node is refused (`garage convert-db` converts it by hand), and so is a change of `garage_data_dir` or `garage_meta_dir` (move the directory by hand with Garage stopped). The three directories must not lie inside each other.
- **A derived capacity is taken once.** Without `garage_capacity` the node gets the size of its data partition when it gets its role, and keeps it.
- **Capacity is a weight, not a quota.** On one node it only sizes Garage's partitions; limit buckets with `quota_size`.
- **Key IDs are not reusable.** See [Buckets and keys](#buckets-and-keys).
- **A stopped Garage stays stopped.** A run without changes starts nothing and fails with the stopped service named; start it with `docker compose up -d` in `garage_dir`.
