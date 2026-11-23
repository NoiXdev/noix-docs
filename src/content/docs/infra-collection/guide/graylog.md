---
title: graylog
description: The graylog role runs Graylog, a central log server, in Docker Compose behind Traefik, with inputs for container and host logs, a retention, a backup before every update and a rollback when one fails.
sidebar:
  order: 32.3
---

The `graylog` role runs [Graylog](https://graylog.org/), a central log server, as one compose project in `graylog_dir` (`/opt/graylog`): the Graylog server, its Data Node (the search index) and MongoDB, with pinned images. The web interface is reached only through [Traefik](/infra-collection/guide/traefik/); no web port is published. The role sets up the inputs that receive logs, the retention of the messages, backs up before every update and rolls back on its own when an update fails. It is meant to run unattended, and a run with nothing to do changes nothing.

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself; the role checks for the `docker` CLI, the compose plugin and a daemon that answers, and never installs Docker itself. The [`traefik`](/infra-collection/guide/traefik/) role must be there for the web interface and for inputs routed through it.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `graylog_version` | `7.2.2` | Graylog release, `X.Y.Z`, 7.0.0 or newer. A newer one updates, an older one is refused. |
| `graylog_mongodb_version` | `8.0.38` | MongoDB release, `X.Y.Z`, major 7 or 8. |
| `graylog_hostname` | required | Host name Traefik routes to the web interface. |
| `graylog_root_password` | required | Password of the root user (`graylog_root_username`, `admin`). Keep it in a vault. |
| `graylog_password_secret` | required | Secret of the server and the Data Node, 16 characters or more. Keep it in a vault; it cannot change after the install. |
| `graylog_server_heap`, `graylog_datanode_heap` | `1g`, `2g` | Memory of the server and the Data Node, see [Sizing](#sizing). |
| `graylog_inputs` | GELF UDP 12201, syslog UDP 1514 | The inputs, see [Inputs](#inputs). |
| `graylog_retention_days` | `30` | Days the messages are kept. |
| `graylog_traefik_entrypoints`, `graylog_traefik_middlewares` | `[]` | Entrypoints and middlewares of the web interface's router; put an IP allowlist in the middlewares. |
| `graylog_update_backup_logs` | `true` | Copy the search index before an update, see [Updates](#updates). |
| `graylog_backups_keep` | `2` | Backups kept before updates. |

See the [variable reference](/infra-collection/reference/variables/#graylog) for the full list.

```yaml
- hosts: logs
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.traefik
    - role: noixdev.infra.graylog
      vars:
        graylog_hostname: logs.example.test
        graylog_root_password: "{{ vault_graylog_root_password }}"
        graylog_password_secret: "{{ vault_graylog_password_secret }}"
        graylog_traefik_middlewares: [office-only@file]
        graylog_inputs:
          - { name: gelf-udp, type: gelf_udp, port: 12201, bind: [10.0.0.10] }
          - { name: syslog-udp, type: syslog_udp, port: 1514, bind: [10.0.0.10] }
```

The `vault_` variables are placeholders for values kept in an Ansible Vault. Log in at `https://logs.example.test` as `admin` with the root password. The secrets reach the containers as files of mode `0600`; they are neither in the compose file, in the output of a run nor in a process list.

## Sizing

| Host memory | `graylog_server_heap` | `graylog_datanode_heap` |
|---|---|---|
| 8 GB | `1g` | `2g` |
| 16 GB | `2g` | `6g` |

The Data Node needs memory beyond its heap for the operating system's file cache, so leave about half of the host's memory free. Its search engine refuses to start while `vm.max_map_count` is below 262144: the role writes a sysctl drop-in (`/etc/sysctl.d/60-noixdev-graylog.conf`) with that value, or with the host's current value when it is higher.

## Inputs

Each entry of `graylog_inputs` is an input in Graylog, titled `ansible: ` plus its `name`. Every run creates the missing ones, updates the changed ones in place and deletes the role's inputs that no entry names. Inputs you make in the web interface (without that prefix) are never touched. Every input of the role must run, or the run fails.

| Key | Meaning |
|---|---|
| `name` | Lower case letters, digits and `-`; unique. |
| `type` | `gelf_udp`, `gelf_tcp`, `gelf_http`, `syslog_udp` or `syslog_tcp`. |
| `port` | The input's port. One UDP and one TCP input may share a port. |
| `bind` | Host addresses the port is published on; empty publishes it nowhere. |
| `traefik` | Route the input through Traefik instead: `hostname`, `entrypoints`, optionally `middlewares` and, for TCP, `sni`. |
| `token` | `gelf_http` only: accept only requests with `Authorization: Bearer <token>`. |
| `options` | Further settings of the input by Graylog's names, as `max_message_size`. |

**Senders on a private network.** Publish the port on the host's private address, as in the example above, and point the senders there.

**Senders on the internet, by address.** Publish the port on the host's public address. Nothing in the role restricts who sends to a published port: limit it to your senders with the host's or the cloud's firewall.

**Senders on the internet, by name with TLS.** Route the input through Traefik. A `gelf_http` input gets an HTTPS router on its host name; give it a `token`, so only your senders are taken. A `gelf_tcp` or `syslog_tcp` input gets a TCP router with TLS ended at Traefik, chosen by the server name (SNI) the sender sends, which is the input's host name unless `sni` says otherwise. The entrypoint is one of the `traefik` role's TCP entrypoints:

```yaml
traefik_entrypoints:
  # ... web and websecure ...
  - { name: logs-tls, port: 6514, protocol: tcp }
graylog_inputs:
  - { name: gelf-http, type: gelf_http, port: 12202, token: "{{ vault_gelf_token }}",
      traefik: { hostname: gelf.example.test, entrypoints: [websecure] } }
  - { name: syslog-tls, type: syslog_tcp, port: 1515,
      traefik: { hostname: syslog.example.test, entrypoints: [logs-tls] } }
```

A sender that connects to an address, or sends no server name, does not match a router chosen by name, and Traefik drops its messages without an error. Give such senders an input with `sni: '*'` on an entrypoint of its own: a `'*'` route takes every connection of its entrypoint, so the role refuses to share it with another input or with the web interface's entrypoints. Never put it on one of Traefik's default entrypoints while `graylog_traefik_entrypoints` is empty, as the web interface then uses those. A TCP route serves the certificate Traefik holds for the name, else Traefik's default one, which senders that check the certificate refuse. Traefik obtains a certificate for a TCP route's name only when it is listed in the `traefik` role's `traefik_cert_domains` (or covered by a wildcard there): list `syslog.example.test` there.

A port below 1024 is the port plus 10000 inside the container, so a syslog input on 514 listens on 10514 there; 514 and 10514 of one transport are therefore refused together. A TCP input on 9000 is refused: the server's web interface and API listen there.

## Container logs

To send every container's output of a host to Graylog, set the GELF log driver in the [`docker`](/infra-collection/guide/docker/) role and give Graylog a `gelf_udp` input published on an address that host reaches:

```yaml
docker_log_driver: gelf
docker_log_opts:
  gelf-address: udp://10.0.0.10:12201
  tag: !unsafe "{{.Name}}"
  mode: non-blocking
```

- **An address, not a name.** Docker resolves the address when a container starts, and a container whose GELF address does not resolve does not start. A name that cannot be resolved, for example while DNS is down, keeps every container on the host from starting.
- **UDP, not TCP.** Over UDP a container starts and runs while Graylog is down; its messages from that time are lost. Over TCP a container does not start while Graylog cannot be reached.
- **`mode: non-blocking`** keeps a slow receiver from slowing the containers; messages beyond the buffer are dropped.
- **`tag`** names the container in each message; `!unsafe` keeps Ansible from reading `{{.Name}}` as its own template. The options replace the defaults of `docker_log_opts` (`max-size`, `max-file`), which the GELF driver does not take. `docker logs` still works, as Docker keeps a local copy of the output.
- **Only new containers use it.** After the change, recreate the containers (`docker compose up -d --force-recreate` in each project) for the new driver to apply.

Graylog's own containers always log with the `local` driver, so a host that sends its logs to itself does not send Graylog's.

Host logs (the journal: SSH logins, the kernel, system services) go to a syslog input with the [`syslog_forward`](/infra-collection/guide/syslog-forward/) role.

## Retention

The default index set gets a new index every day and deletes the oldest beyond `graylog_retention_days` indices, set on every run. Further index sets, streams, dashboards and alerts are made in the web interface and kept by the role.

## Updates

A new `graylog_version` or `graylog_mongodb_version` is an update. Before it changes anything, the role checks that there is room for the backup and for a rollback, and it refuses a downgrade, or an update together with a new root password (change one per run).

The update:

1. Writes `update-in-progress`.
2. Stops the server and the Data Node, dumps the database and reads the dump back.
3. Copies the search index, with `graylog_update_backup_logs`.
4. Starts the new versions and checks the web interface, the search index, the inputs and the retention.
5. After a MongoDB major, raises its compatibility version, last of all.

The newest `graylog_backups_keep` backups are kept in `<graylog_data_dir>/backups/<time>-<from>-to-<to>/`. Each holds the compose file, the secrets, the state of the inputs, the versions, `mongodb.archive` and, with the copy, `datanode/`.

**A failed update is rolled back.** The role puts the backup back: the database and the copied search index, with the index of the failed attempt set aside in `<backup>-failed`. It then starts the previous versions and checks them the same way. `update-failed` then names the failed versions, which the role does not try again: pin other versions, or remove the file to retry. If the rollback fails too, the file refuses every version; its message says how to restore by hand.

**Turning the copy off.** Without the copy of the search index, an update needs less space, but a rollback starts the previous Data Node on the index the new one migrated, which it may not open. The role never wipes or moves log data to get past that. The rollback then fails, and the host is refused until you restore it by hand. Keep the copy unless the index is too large to copy.

**An update that stopped** (a lost connection, a killed run) leaves `update-in-progress`:

- **Stopped during the backup.** Nothing had changed, and the next run cleans up and updates.
- **Stopped after the backup.** Every run refuses, naming both versions and the backup, as Graylog may run either version or neither. Set `graylog_restore_interrupted: true` for one run to restore the backup without updating, then remove it; the next run updates again. Or remove the marker and its copies, as the message says, to keep Graylog as it is.

**An install that stopped** leaves `install-incomplete`, and every run refuses; its message lists what to remove before the next run installs afresh.

The `<backup>-failed` directories are never pruned. Remove them once you no longer need them.

## Backups

The backup before an update is not a scheduled backup. For one, dump the database, which holds the settings, users, inputs, streams and dashboards:

```sh
cd /opt/graylog
docker compose exec -T mongodb mongodump --archive --gzip --db graylog > /var/backups/graylog-$(date +%F).archive
```

Back up `graylog_dir` with it (the compose file, the secrets and the versions file): without the password secret, a restored database is useless. The messages are in `<graylog_data_dir>/datanode`. A copy of it is consistent only while the Data Node is stopped. Many setups therefore keep the messages only for the retention and back up the database alone.
