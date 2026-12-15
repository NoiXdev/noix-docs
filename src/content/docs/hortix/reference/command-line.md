---
title: Command line
description: Look up every hortix subcommand with its flags, the environment fallback of each flag and the exit codes.
sidebar:
  order: 3
---

`hortix` is one program with subcommands. In the container image it is the entry point, so `docker compose run --rm hortix <command>` runs a command, and `docker compose exec hortix hortix <command>` runs it in a container that is already up.

```text
hortix <command> [arguments]
```

| Command | What it does |
|---|---|
| [`hub`](#hub-agent-and-all-in-one) | Runs the hub. |
| [`agent`](#hub-agent-and-all-in-one) | Runs an agent, connected to a hub or standalone. |
| [`all-in-one`](#hub-agent-and-all-in-one) | Runs the hub and an agent for the same host. |
| [`backup`](#backup) | Backs up one job or all jobs now. |
| [`restore`](#restore) | Restores a job from an archive. |
| [`archive`](#archive) | Lists and inspects archives. |
| [`discover`](#discover) | Lists the jobs the labels define. |
| [`keygen`](#keygen) | Creates an age key. |
| [`config`](#config) | Checks a config file. |
| [`token`](#token) | Creates, lists and revokes enrollment tokens. |
| [`user`](#user) | Resets the two-factor sign-in of a user. |
| [`openapi`](#openapi-and-version) | Prints the hub's API description. |
| [`version`](#openapi-and-version) | Prints the version. |

There is also a `helper` command. Restores run it inside short-lived helper containers. It is internal and not meant to be called by hand.

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Success. |
| `1` | The command failed. |
| `2` | A missing or unknown command, or a usage error such as a missing flag. |

## Flags from the environment

A flag that is not given on the command line falls back to the environment variable `HORTIX_<FLAG>`: the flag name in upper case with `-` turned into `_`. `--keep-last` is `HORTIX_KEEP_LAST`. A flag that can be repeated takes a comma-separated list. An empty variable counts as not set.

The flags of the dangerous or one-time operations never read the environment, so a variable left in a container cannot trigger them. These are `--yes`, `--no-safety-backup`, `--skip-unmapped`, `--include-globals`, `--only` and `--from-job` of `restore`, and `--max-uses` and `--ttl` of `token create`.

Other variables, such as `HORTIX_S3_*` for the storage target of `backup`, `restore` and `archive`, are listed in the [Configuration reference](/hortix/reference/configuration/#other-variables).

## hub, agent and all-in-one

```sh
hortix hub
hortix agent
hortix all-in-one
```

None of them takes flags. They read the [config file](/hortix/reference/configuration/) and the environment.

- `hub` runs the web interface and the agent gateway. It needs `hub.secret_key` and `hub.grpc_public_addr`.
- `agent` with `agent.hub_url` set connects to a hub and enrolls with `agent.enroll_token` at its first start. Without `agent.hub_url` it is a standalone agent and runs the policies of the config file.
- `all-in-one` runs the hub and an agent for this host, named `local`.

A `SIGHUP` reloads the config file in a hub or all-in-one. A standalone agent reloads its policy. A connected agent ignores it.

## backup

Backs up jobs once, now, to the targets named by the `HORTIX_S3_*` variables. It does not use the schedule or the hub.

```sh
hortix backup --job shop --recipient age1... --keep-last 7
hortix backup --all --recipient-file recipients.txt
```

| Flag | Meaning |
|---|---|
| `--job <name>` | The job to back up. |
| `--all` | Back up every job found. |
| `--recipient <age key>` | An age public key to encrypt to. Repeatable. |
| `--recipient-file <file>` | A file with age public keys, one per line. |
| `--keep-last <n>` | Keep the newest N archives. |
| `--keep-daily <n>` | Keep one archive per day for N days. |
| `--keep-weekly <n>` | Keep one archive per week for N weeks. |
| `--keep-monthly <n>` | Keep one archive per month for N months. |
| `--keep-local` | Keep the local copy of the archive after uploading. |

- Exactly one of `--job` and `--all` is required, and at least one recipient.
- You cannot mix post-quantum (`age1pq...`) and ordinary recipients.
- With all four `--keep-*` flags at 0, which is the default, no backup archive is deleted. Safety backups (`pre-restore/`) older than 7 days are still deleted on every run without problems.
- A job with label problems is still backed up, but retention is skipped. The command then exits with `1`.
- Without a target (`HORTIX_S3_ENDPOINT` unset) the archive stays in the data directory.

## restore

Restores a job from an archive into the containers of that job on this host. It prints a plan and asks you to type the job name.

```sh
hortix restore --job shop --archive <key|file> --identity hub-key.txt
```

| Flag | Meaning |
|---|---|
| `--job <name>` | Required. The job to restore into. |
| `--archive <key\|file>` | Required. An archive key on the target, or a local file. |
| `--identity <file>` | Required. An age identity file that opens the archive. |
| `--only <path>` | Restore only this archive entry, such as `volumes/shop-web/uploads`. Repeatable. |
| `--recipient <age key>` | An extra recipient for the safety backup. Repeatable. |
| `--from-job <name>` | The job name recorded in the archive, to restore it into a job with a different name. |
| `--include-globals` | Also restore the database roles. They can overwrite the passwords of existing roles. |
| `--skip-unmapped` | Skip archive entries that have no matching container. Without it, the command refuses to run when there are any. |
| `--no-safety-backup` | Do not back up the current state first. |
| `--yes` | Do not ask for confirmation. |

The safety backup is encrypted to the recipients of the identity file, plus any `--recipient`. See [Restore](/hortix/guide/restore/) for what a restore does.

## archive

```sh
hortix archive list --job shop
hortix archive inspect <key|file> --identity hub-key.txt [--json]
```

`archive list` prints the archives of a job on the targets: target, kind (`backup` or `pre-restore`), key, size and time, newest first. It needs `--job` and the agent id of this host.

`archive inspect` prints the manifest of one archive: job, time, host, version and the entries. A local file needs no configuration. A key is fetched from the targets.

| Flag | Command | Meaning |
|---|---|---|
| `--job <name>` | `list` | Required. |
| `--identity <file>` | `inspect` | Required. An age identity file that opens the archive. |
| `--json` | `inspect` | Print the manifest as JSON. |

## discover

```sh
hortix discover
```

Lists the jobs found on this host's Docker: job, service, container and what is backed up. Label problems follow as `problem:` lines. It takes no flags.

## keygen

```sh
hortix keygen --out mykey.txt
```

Writes a new age identity file (mode `0600`) and prints its public key, which starts with `age1`.

| Flag | Meaning |
|---|---|
| `--out <file>` | Required. The file to write. It must not exist yet. |
| `--post-quantum` | Create a post-quantum hybrid key (`age1pq...`) instead of an ordinary one. Only for standalone agents: a hub works with ordinary keys only. |

## config

```sh
hortix config validate <file>
```

Loads the file with the current environment and secret files and prints `ok`, or one line per problem and exit code `1`. See [Config as code](/hortix/guide/config-as-code/#check-the-file).

## token

Manages the enrollment tokens of agents. These commands open the hub's database, so they run on the hub with the hub's `HORTIX_SECRET_KEY` in the environment.

```sh
hortix token create [--max-uses N] [--ttl 24h]
hortix token list
hortix token revoke <id>
```

| Flag | Default | Meaning |
|---|---|---|
| `--max-uses <n>` | `1` | How many agents may enroll with the token. Any positive number. |
| `--ttl <duration>` | `24h` | How long the token is valid. Any positive duration. |

`token create` prints the token on standard output and its expiry on standard error. The web interface is stricter: it limits the lifetime to 5 minutes up to 30 days and the uses to 1 to 1000. `token list` shows each token's id, uses, state (`active`, `revoked`, `expired` or `used up`), expiry and creator, never the secret. `token revoke` ends a token for all later enrollments. See [Hosts and agents](/hortix/guide/hosts-and-agents/).

## user

```sh
hortix user reset-totp <username>
```

Turns off two-factor sign-in for a user, for the case that no admin can sign in. It opens the hub's database and needs `HORTIX_SECRET_KEY`, so run it in the hub container: `docker compose exec hortix hortix user reset-totp <username>`. The reset is recorded in the audit log. See [Users and roles](/hortix/guide/users-and-roles/).

## openapi and version

`hortix openapi` prints the hub's API description as JSON. `hortix version` prints the version, for the release candidate `hortix v1.0.0-rc.1`.
