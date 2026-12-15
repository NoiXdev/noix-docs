---
title: teamspeak
description: The teamspeak role runs a TeamSpeak 3 or 6 voice server in Docker Compose, with the privilege key of the first login, a snapshot before every update, a restore, and the one-time import of an existing server.
sidebar:
  order: 35
---

The `teamspeak` role runs a TeamSpeak voice server as one compose project in `teamspeak_dir` (`/opt/teamspeak`). It installs TeamSpeak 3 (stable) or TeamSpeak 6 (a beta), hands out the privilege key of the Server Admin group once, applies settings to a running server, takes a snapshot before every update and rolls back when the new version does not come up, and imports the data of a server you already run. A run with nothing to do changes nothing.

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself. It needs Docker Compose 2.30 or newer: the env file is read with `format: raw`, which older versions reject at the first start.

## The two editions

| | TS3 (`ts3`, default) | TS6 (`ts6`) |
|---|---|---|
| Default `teamspeak_version` | `3.13.9` (3.13.0 or newer) | `6.0.0-beta14` |
| State | Stable | Beta; the license ends on a date every few months |
| Architectures | amd64 only | amd64 and arm64 |

The edition is fixed once installed: there is no migration between the two, and a run with the other edition is refused. `latest` is refused. TS3 on a host that is not amd64 is refused unless `teamspeak_ts3_allow_emulation: true` and the host emulates amd64.

## What it does

- Checks the settings before it touches the host: the license has to be accepted (`teamspeak_license_accepted: true`), the version has to fit the edition, the admin password (and for TS6 the API key) must be set and free of whitespace, quotes and backslashes, ports, addresses and the query allowlist must be valid, and with `teamspeak_data_dir_mountpoint: true` the data directory must be a mountpoint.
- Refuses when another process holds one of the host ports (voice, file transfer, the queries), naming the port. That is the usual case while a server is moved: stop the old one first.
- Writes the compose file, the env file with the secrets (mode `0600`) and the query allowlist, starts the server and waits until its query answers with the role's credentials.
- Writes the privilege key of the Server Admin group to `<teamspeak_dir>/admin-privilege-key.txt` (mode `0600`) once. Use it in the TeamSpeak client (Permissions, Use Privilege Key), then delete the file; later runs do not write it again.
- Applies a new password, API key, allowlist, license file or port to the running server and recreates or restarts it only for what changed.
- With TS6, warns when the beta license ends within `teamspeak_license_warn_days` (default 21) days, or has ended; `0` switches the warning off.
- On a newer `teamspeak_version`, pulls the image, stops the server, takes a snapshot, starts the new version and requires it healthy. A downgrade is refused, as the server upgrades its database on start and cannot go back.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `teamspeak_edition` | `ts3` | `ts3` or `ts6`. |
| `teamspeak_version` | edition's default | Image tag; empty uses the edition's default. |
| `teamspeak_license_accepted` | `false` | Accept TeamSpeak's license; the role installs nothing until it is `true`. |
| `teamspeak_query_admin_password` | required | The serveradmin's query password. A secret: keep it in a vault. |
| `teamspeak_query_api_key` | required with TS6 | The serveradmin's HTTP query API key. A secret: keep it in a vault. |
| `teamspeak_license_file` | empty | A `licensekey.dat` on the controller. |
| `teamspeak_data_dir` | `<teamspeak_dir>/data` | The server's data; can be a mountpoint of its own. |
| `teamspeak_voice_port` | `9987` | Host port of voice (UDP). |
| `teamspeak_filetransfer_port` | `30033` | Host port of file transfer (TCP). |
| `teamspeak_bind_ip` | empty | Host address of voice and file transfer; empty is all addresses. |
| `teamspeak_query_bind_ip` | `127.0.0.1` | Host address of the SSH query. |
| `teamspeak_query_allowlist` | `[]` | IP addresses and CIDRs added to the query allowlist. |
| `teamspeak_snapshots_keep` | `3` | Snapshots before updates that are kept. |
| `teamspeak_import_dir` | empty | The data of an existing server, imported once. |
| `teamspeak_env` | `{}` | More environment of the container. |

All variables: [teamspeak in the reference](/infra-collection/reference/variables/#teamspeak).

## Example

A TeamSpeak 6 server with the credentials from a vault:

```yaml
- hosts: voice
  become: true
  roles:
    - noixdev.infra.docker
  tasks:
    - name: Run TeamSpeak
      ansible.builtin.include_role:
        name: noixdev.infra.teamspeak
      vars:
        teamspeak_edition: ts6
        teamspeak_license_accepted: true
        teamspeak_query_admin_password: "{{ vault_teamspeak_admin_password }}"
        teamspeak_query_api_key: "{{ vault_teamspeak_api_key }}"
```

## Ports and the query

Voice and file transfer are published on `teamspeak_bind_ip`. The plaintext query the role speaks itself (the raw query of TS3, the HTTP query of TS6) is published on `127.0.0.1` only, whatever else is set. The SSH query is published on `teamspeak_query_bind_ip` (`127.0.0.1` by default; an empty value publishes it on every address). The allowlist exempts from the server's flood protection; it does not open the query to anyone.

## Updates, snapshots and restore

A snapshot is taken in `<teamspeak_dir>/snapshots/<UTC time>-<from>-to-<to>/` before each update: a copy of the data with its owners and modes, the compose file and the version. The new version must answer within `teamspeak_health_timeout` (120) seconds; if it does not, the role restores the snapshot, starts the previous version again and fails the run.

- A run that stopped after the snapshot leaves `update-in-progress`, and every run refuses until you set `teamspeak_restore_interrupted: true` for one run (restore the snapshot) or remove that file (keep the server as it is).
- `teamspeak_restore_snapshot: <snapshot name>` puts one of the snapshots back, for one run. The data it replaces is taken as a snapshot first. A restore run does nothing else, and does not rewrite the env file: change credentials in a separate run.
- Remove the variable after the run: with it still set, the run refuses.

## Import of an existing server

Stop the old server (native or in Docker), copy its data directory without `logs/` to the host, and set `teamspeak_import_dir` to the copy, with an empty `teamspeak_data_dir`. The role copies the database, `files/`, `licensekey.dat`, the SSH host key and the query allow- and denylists, owned by the server, and starts it. No privilege key is made: the old admins keep their rights.

The role runs virtual server 1 only. An import moves virtual server 1 to the container's voice port (9987 inside the container, `teamspeak_voice_port` on the host); a server without virtual server 1 is refused. The import happens once: after it, the variable is ignored, and an import into an installation that exists is refused.

## Gotchas

- **The first start's logs show secrets.** `docker compose logs` in `teamspeak_dir` holds the privilege key of the first start: keep it to yourself.
- **The server's own logs hold the privilege key.** For both editions the first start writes it to a log file in `logs/` below `teamspeak_data_dir`, readable by root and the server's uid until the logs are rotated or deleted. Delete them (or the key) after its first use.
- **A license file is the server's to judge.** The role installs `teamspeak_license_file`; whether the server accepts it, its log shows.
- **The edition is for good.** To move from TS3 to TS6, start a fresh server in another `teamspeak_dir` and `teamspeak_data_dir`.
- **A restore needs free space.** With `teamspeak_data_dir` on a separate volume, a restore or a rollback needs about the size of the data free on the filesystem of `teamspeak_dir`: the data it replaces and the snapshots live in `<teamspeak_dir>/snapshots`.
- **Back up the data and the snapshots.** That is `teamspeak_data_dir` and `<teamspeak_dir>/snapshots`, with the server stopped or from a snapshot.
- **Open voice and file transfer on your firewall.** Voice is UDP, file transfer TCP.
- **Secrets stay out of the output.** The password, the API key and `teamspeak_env` go into the env file only (mode `0600`), and the tasks that use them log nothing. `$`, `#` and `%` in them reach the server unchanged.
