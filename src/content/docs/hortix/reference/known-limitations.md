---
title: Known limitations
description: What Hortix 1.0.0-rc.2 does not do yet or does in a surprising way, with a workaround where there is one.
sidebar:
  order: 5
---

This is the list of things you can run into in the release candidate `1.0.0-rc.2`. Each item says what happens and, where there is one, what to do about it. Some of these will change in a later release.

## Backups

- **A container that cannot be started again loses the archive.** With `hortix.stop`, a container is stopped for the copy and started again. If the start fails, the run fails and its archive is not kept. Start the container yourself and run the job again with **Run now**.
- **Hooks and dumps can outlive a cancelled run.** When a run is cancelled (for example because the agent shuts down), Hortix stops waiting for a `hortix.pre`, `hortix.post` or dump command, but cannot stop the process inside the container. Keep hooks short and safe to run twice.
- **Excluded files that others hard-link.** If `hortix.exclude` leaves out a file that another, included path hard-links to, the link in the archive points to nothing, and that entry may fail to restore. Exclude the links as well, or do not exclude files that are hard-linked.
- **Docker Swarm is not supported.** On a host in Swarm mode discovery stops with an error.

## Restore

- **The web interface restores only into a job of the same name.** The target host needs containers with the same job name. To restore into a differently named job, use `hortix restore --from-job` on the host.
- **A started restore cannot be cancelled.** Check the plan before you confirm.
- **The safety backup covers the whole job.** If any part of the job cannot be backed up (a database that does not dump, a target that refuses the upload), the restore stops with "nothing was changed". If you accept the risk, restore with `hortix restore --no-safety-backup` on the host.
- **A restore that was interrupted can leave containers stopped.** If the agent or the host restarts during a restore, the hub marks it **Interrupted** and the containers may be stopped. Check the host and start them. A dead host that is not revoked keeps its running restore until it reconnects. When you stop an agent during a restore, it may need longer than the two minutes the Compose files allow it. If Docker kills it first, the restore is interrupted. Do not stop an agent while a restore runs.
- **An interrupted restore may change state.** A restore marked **Interrupted** because of a reconnect can move on to **Finished** or **Failed** when the host reports its result, and then sends one more notification.
- **A planning restore can wait.** If the plan request is lost across a reconnect, the restore stays in planning until the host reconnects or until 15 minutes pass. Then choose **Plan again**.
- **Archives the hub has no record of need the key and a full download.** For an archive made without the hub, the host downloads and decrypts the whole archive to read its manifest. That must finish within the 15-minute planning window. Otherwise the restore reads as plan failed. Plan again, or restore by hand with [Manual restore](/hortix/guide/manual-restore/).
- **A crashed agent can block restores.** After an agent crashes during a backup, the hub may keep that run as running and refuse a restore with "the job is running". **Run now** on the job produces a newer run and clears it.
- **Leftover safety backups.** Safety backups are removed by the next normal run of the job, once they are older than 7 days. For a job that never runs again, delete the `pre-restore/` archives from the target by hand.
- **Leftover helper containers.** If the agent is killed with `SIGKILL` in the middle of a restore, the short-lived helper container of that restore stays behind. It runs `hortix helper extract`. Find it with `docker ps -a` and remove it with `docker rm`.
- **Single files keep their owner.** Restoring a directory sets owners to those in the archive. Restoring a single file keeps the owner the file has now.
- **Database roles.** Restoring PostgreSQL roles can overwrite the passwords of roles that exist, including the superuser. See [Database roles](/hortix/guide/restore/#database-roles).

## Hosts and the hub

- **A revoked host is not stopped.** It keeps running its cached policy and keeps retrying to connect. Stop its agent container yourself. See [Revoking a host](/hortix/guide/hosts-and-agents/#revoking-a-host).
- **Moving a standalone agent under a hub changes its folder.** The hub gives the host a new id, so its archives go to a new folder and the old folder is no longer covered by retention. See [Names and ids](/hortix/guide/hosts-and-agents/#names-and-ids).
- **Some settings need a restart.** A reload does not apply the hub's listeners, its public URL and address, or its data directory. A standalone agent's reload applies only its policy: the data directory, discovery interval and helper image need a restart, and a new schedule starts at the next scan, up to a minute later. See [Apply a change](/hortix/guide/config-as-code/#apply-a-change).
- **A specific `hub.grpc_listen` address can break all-in-one.** The embedded agent connects to the hub on `127.0.0.1`. If you bind `grpc_listen` to one address that is not a loopback address, the agent retries forever. Leave it at `:8443`, or bind it to all addresses.
- **A host that vanishes may stay online for a while.** If a host loses its network or power without closing its connection, the hub notices only when the connection times out, so the offline alert can come late.
- **A reload can fail after part of it was applied.** If the user step fails after the catalog was saved, the new targets, policies and credentials are active, but the users and the hub settings stay as before, so the new file is not fully in effect. If applying `keep_private_key` or pushing the policies fails, the new configuration is fully current and only that step failed. Agents then get their policy with the next push or when they reconnect. Either way the reload reports an error. Fix the cause shown in the hub log and reload again.
- **Revoking `local` in all-in-one does not stop it, not even across restarts.** The embedded agent runs inside the hub process and keeps its identity in `hub.data_dir`. To stop backups on the hub's own host, remove the `hortix.*` labels from those containers (Docker labels cannot be edited, so recreate the containers). Containers without `hortix.job` form no jobs. For a hub that does not back up its own host, run `hortix hub` with a separately enrolled agent instead of all-in-one.
- **A hung Docker daemon can stall a host.** **Run now** looks at the containers of the host first and waits for the Docker daemon with no time limit. While it waits, that host does not process other messages from the hub. Restart the Docker daemon.
- **Offline time after a hub restart.** A host that was already down when the hub started is reported offline since the hub's start, not since it was last seen.

## Missed and failed runs

- **Frequent schedules hide misses.** A schedule that fires more often than the missed-run grace plus 5 minutes cannot flag a single missed slot, because the next run falls inside the window and covers it. See `hub.missed_grace` in the [Configuration reference](/hortix/reference/configuration/#hub).
- **A late result can leave a job marked failing.** A real result that arrives at the very moment a slot is recorded as missed can leave the job marked failing until its next successful run.

## Storage targets

- **S3 endpoints with a scheme.** An endpoint written as `https://host` is refused with the message "invalid endpoint or options". Write `host:port` and use **insecure** for plain HTTP.
- **A stalled SFTP server stalls the job.** There is no transfer time limit and no keepalive. A server that stops answering in the middle of an upload can hold the upload, and the job with it, indefinitely. Restarting the agent ends the run.
- **SFTP leaves `.partial` files.** An interrupted upload can leave `<archive>.partial` on the server. Hortix never lists it and retention ignores it. Delete such files by hand.

## Notifications

- **Duplicates are possible.** Delivery is at least once. If the hub stops right after a send and before it records it, the notification is sent again. `X-Hortix-Delivery` stays the same for a delivery, so a receiver can drop repeats.
- **An alert can be lost at shutdown.** If the hub shuts down while an alert for a stored result is being prepared, that alert may be lost, and the agent's resend of the result does not raise it again.
- **A webhook signing secret cannot be removed.** Saving the channel with an empty value keeps the old secret. Delete the channel and create it again.
- **One recipient per entry.** E-mail recipients entered as `a@example.com,b@example.com` on one line count as a single, invalid address, and the hub rejects it. Add one address per entry.
- **Restore notifications link to the job.** The link in a restore notification opens the job's page, not the restore, and names the restore's id where a run would be named.

## Users and sign-in

- **The audit log keeps what was typed as a user name.** A failed sign-in is logged with the name that was typed. A password typed into the name field is stored there. Admins can read the audit log. Change a password that was typed in the wrong field.
- **A user's two-factor sign-in can be locked.** Someone who knows a user's password can lock that user's code entry by repeated wrong codes, each time for up to an hour. An admin can reset the user's two-factor sign-in, or you can use `hortix user reset-totp`. See [Users and roles](/hortix/guide/users-and-roles/).
- **The config file wins over the web interface.** If a user that you disabled in the web interface is also in the config file, the next reload enables it again.

## Command line

- **`hortix archive list` checks little.** It does not check the job name, and when one target fails to list, the whole command fails.
- **The command-line S3 target needs `HORTIX_S3_ENDPOINT`.** Without it, `backup`, `restore` and `archive` have no target at all. See the [Configuration reference](/hortix/reference/configuration/#other-variables).

## Release candidate

Hortix `1.0.0-rc.2` is a release candidate. It may change between candidates, and behaviour that may change is marked on the page that describes it. Report anything missing or wrong on [GitHub](https://github.com/NoiXdev/hortix/issues).
