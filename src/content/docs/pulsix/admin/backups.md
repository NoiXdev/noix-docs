---
title: Backups and restore
description: Back up a Pulsix installation, keep the backups safe and restore them on the same or a new server.
sidebar:
  order: 4
---

A Pulsix backup is one encrypted file that holds everything the installation keeps:
every organization, user, host, playbook, check, setting and stored secret, the
installation's internal certificate authority included, and optionally the metric
history. Backups run while Pulsix is in use. Restoring is a command you run on the
server.

## What a backup contains

| In the backup | Not in the backup |
|---|---|
| Organizations, users, hosts, inventory, playbooks, checks, rules, alerts and every other setting | The master key (`PULSIX_MASTER_KEY` in `.env`) |
| Stored secrets (SSH keys, notification tokens, mail and storage credentials), still encrypted | Your `.env` file and `docker-compose.yml` |
| The internal certificate authority, so workers and agents keep working after a restore | The worker's certificate bundle, which lives on its own volume |
| The metric history, unless you switch it off | |

Every backup is encrypted, and there is no setting to turn that off. The key is
derived from the master key, and the master key is never stored in a backup. Every
new backup also carries an authenticity check on its file header, which Pulsix uses
to tell its own backups from files that merely look like one.

:::caution[Keep the master key somewhere else]
A backup cannot be restored without the master key of the installation that made it.
Store `.env`, or at least the master key, apart from the backups: in a password
manager or a vault, not on the same server or in the same bucket. Back it up once;
it never changes.
:::

## Set up backups in the web interface

Open *Settings → Instance → Backups*. The page is available to instance
administrators only. At the top a status strip shows the last backup (time, size and
result), the next scheduled backup and the destination, with a **Back up now**
button.

### Destination

Choose where backups are stored:

- **Folder on the server.** The default. Backups go to the `pulsix-backups` volume of
  the installation (`/var/lib/pulsix/backups` inside the containers). Keep in mind
  that a backup on the same server does not protect you from losing the server.
- **S3-compatible storage.** Enter the endpoint (leave it empty for AWS S3), region,
  bucket, path prefix, access key and secret key. Switch on the path-style option if
  your service addresses the bucket as `endpoint/bucket`; most self-hosted services
  need it. The secret key is stored encrypted, is never shown again and stays when
  you leave the field empty.

Use **Test connection** before saving the card to check that Pulsix can write to the
destination.

Do not share a backup folder or bucket path between Pulsix instances: each instance
treats the backup files in it as its own. Give every installation its own folder or
prefix.

### Schedule and retention

- **Back up automatically every day** switches the schedule on. It is off on a new
  installation. Pick the time of day and the time zone; one backup runs per day, at
  that local time.
- **Scheduled backups to keep** sets how many daily, weekly and monthly backups are
  kept. The defaults are 7 daily, 4 weekly and 6 monthly. Older scheduled backups are
  deleted after each successful scheduled backup, in a folder and in a bucket alike.
  Manual backups are never deleted automatically, and neither are
  [unverified backups](#unverified-backups) or the backup a run has just written.
- **Include the metric history** controls whether the time-series data goes into the
  backup. It is the largest part of a backup; leave it out if you only need the
  configuration.

Each card saves on its own: *Destination* and *Schedule and retention* each have a
*Save* button, active after a change, and *Discard* undoes it. Saving one card does not
save unsaved changes in the other.

### Back up now, download, delete

**Back up now** starts a manual backup in the background; the list shows it as
*Running* until it is done. Only one backup runs at a time.

The list shows each backup's time, kind (scheduled, or manual with the name of who
started it), Pulsix version, size and status: *Running*, *Succeeded*, *Failed*
(with the reason), *Interrupted* (the manager stopped while it ran) or *Damaged*
(the file in the destination cannot be read as a backup). A backup without a valid
authenticity check is labelled *Unverified*; see below. For stored backups:

- **Download** saves the file to your computer (for example to restore it on another
  server).
- **Delete** removes the file from the destination after you confirm.
- **Restore…** shows the command that restores this backup, ready to copy. The web
  interface never restores by itself: a restore replaces everything in the
  installation, so it runs on the command line.

### Unverified backups

A backup is labelled *Unverified* when its authenticity check is missing or does not
match: every backup made before this check was introduced, a file written by another
installation, or a file someone else put there. Pulsix cannot vouch for the details
shown for it. An unverified backup can still be downloaded, restored and deleted, and
a restore still checks its content against the master key.

Automatic retention never deletes an unverified backup, so scheduled backups made
before the update stay in the destination until you delete them by hand. The manager
log notes how many unverified backups a pruning run kept.

Files in the backup folder must be regular files. A symbolic link or other special
file there is not listed and cannot be downloaded or restored.

## Back up from the command line

Run the commands on the server, in the folder that holds `docker-compose.yml`. They
run in the `cli` service of the installation, which has the manager's configuration
and volumes but receives no web traffic. Always use `cli` for these commands.

```bash
# To the destination set in the web interface (by default the folder):
docker compose run --rm cli backup
# Without the metric history:
docker compose run --rm cli backup --without-metrics
```

The command prints the name and size of the backup. It works while Pulsix is running.
A manual backup taken this way appears in the list on the *Backups* page.

To write a backup to a bucket regardless of the web interface settings, pass the
storage settings to the command. Export the two keys in your shell first; `-e NAME`
without a value hands the variable to the command, so the secret never appears on
the command line or in the shell history. The endpoint, region and path style are
not secret and go on the command line as values:

```bash
export PULSIX_BACKUP_S3_ACCESS_KEY=…
export PULSIX_BACKUP_S3_SECRET_KEY=…
docker compose run --rm \
  -e PULSIX_BACKUP_S3_ENDPOINT=https://s3.example.net -e PULSIX_BACKUP_S3_PATH_STYLE=true \
  -e PULSIX_BACKUP_S3_ACCESS_KEY -e PULSIX_BACKUP_S3_SECRET_KEY \
  cli backup --to s3://bucket/prefix
```

Without `PULSIX_BACKUP_S3_ENDPOINT` the bucket is on AWS S3, so set it for any other
S3-compatible storage. `PULSIX_BACKUP_S3_PATH_STYLE=true` addresses the bucket as
`endpoint/bucket`, which most self-hosted storage needs. Add
`-e PULSIX_BACKUP_S3_REGION=…` if your storage asks for a region.

```bash
docker compose run --rm cli backup key
```

prints the passphrase the backups are encrypted with. It allows opening a backup
without Pulsix, with standard tools. Keep it as secret as the master key.

It is a good habit to take a backup right before an upgrade; see
[Operations](/pulsix/admin/operations/#upgrades).

## Restore a backup

Restoring needs the manager to be stopped, and it refuses to run while one is
connected to the database. It checks this again right before it replaces the
database, and if something wrote to the database during the restore it refuses and
asks you to stop every manager and run the command again with `--replace`. Stopping the whole installation keeps all volumes:

```bash
docker compose run --rm cli restore --list    # name, time, kind, version, size
docker compose down                           # stops the installation; the volumes stay
docker compose run --rm cli restore pulsix-20261102T030000Z-scheduled.pxbak
docker compose up -d
```

`restore --list` shows the backups in the folder. Name the backup you want in the
restore command.

A restore also applies the measurement retention of the installation: it reads
`PULSIX_SAMPLE_RETENTION` from its own environment (the Compose file passes it to the
`cli` service as to the server), so give it the same value as the server. The command prints
the retention it applied, and says so when the variable is not set and it fell back to the
90-day default. If applying it fails, the data is restored anyway and the command says so;
the server applies the retention again when it starts. Restored measurements older than
the retention are removed by the database's retention job at its next run (at the latest
within a day), not only at the next start, so check the printed value before you start the
server. Shorter choices of single organizations are applied about an hour after the
server starts.

- **An installation that is already in use** (it has users or organizations) is only
  overwritten with `--replace`. The command asks you to type `restore` to confirm.
  In a script, add `--yes`:
  `docker compose run --rm cli restore --replace --yes <name>`.
- **A downloaded backup** goes in on standard input. Note the `-T`; run the command
  in the folder that holds the file:

  ```bash
  docker compose run --rm -T cli restore - < pulsix-….pxbak
  ```

  Standard input cannot answer the confirmation question, so replacing an
  installation that is in use this way needs `--replace --yes`:

  ```bash
  docker compose run --rm -T cli restore --replace --yes - < pulsix-….pxbak
  ```
- **From a bucket** use `--from`, with the endpoint (and path style) as values and
  the two exported keys passed through, as shown above (a restore never reads them
  from the installation it replaces):

  ```bash
  docker compose run --rm \
    -e PULSIX_BACKUP_S3_ENDPOINT=https://s3.example.net -e PULSIX_BACKUP_S3_PATH_STYLE=true \
    -e PULSIX_BACKUP_S3_ACCESS_KEY -e PULSIX_BACKUP_S3_SECRET_KEY \
    cli restore --list --from s3://bucket/prefix
  docker compose run --rm \
    -e PULSIX_BACKUP_S3_ENDPOINT=https://s3.example.net -e PULSIX_BACKUP_S3_PATH_STYLE=true \
    -e PULSIX_BACKUP_S3_ACCESS_KEY -e PULSIX_BACKUP_S3_SECRET_KEY \
    cli restore --from s3://bucket/prefix <name>
  ```

  The **Restore…** button on the *Backups* page shows this command with your saved
  endpoint, region and path style already filled in.

`PULSIX_MASTER_KEY` in `.env` must be the master key of the installation that made the
backup. On success the command prints what it restored. Then start the installation
with `docker compose up -d`. A backup from an older Pulsix is brought up to the
current version as part of the restore.

**Everyone signs in again.** A restore ends every browser session. Everything else
that grants access is as it was when the backup was taken: passwords, passkeys,
second factors (authenticator codes and recovery codes), API tokens, open
invitations, worker and agent certificates, worker and agent enrollment tokens,
organization memberships and disabled users. A password changed since works with its old value again; a passkey, second
factor, recovery code, API token, invitation or certificate that was removed, used
or revoked since is valid again; a member removed or a user disabled since is back. An enrollment
token that was used up or withdrawn since can be redeemed again until it expires.
After restoring an older backup, check the users, members, invitations, API tokens,
workers and agents, withdraw pending enrollment tokens on the *Agents* and *Workers*
pages, and revoke, remove or disable again whatever should stay that
way. Rotate passwords that were changed after the backup.

Workers and agents reconnect on their own: the certificate authority comes back with
the backup, and the manager also accepts a certificate the installation issued between
the backup and the restore. Enroll again only:

- a worker or agent that was enrolled after the backup;
- one whose certificate was issued before the backup and has expired since
  (certificates renew about every 60 days).

Such an agent or worker shows as offline on the *Agents* or *Workers* page, and its log
says to enroll anew. Enroll it again:

- **An agent:** create a new token for its host on the host's **Agent** card and
  install the agent again with it (see
  [Installing onto a host that already exists](/pulsix/user/agents/#installing-onto-a-host-that-already-exists)).
- **A worker:** its name is still taken by the old entry, so revoke and delete it on
  the *Workers* page first, then enroll it again with a new token or certificate
  bundle (see [Workers and zones](/pulsix/admin/configuration/workers-and-zones/)).
  A worker that was enrolled after the backup is not in the restored installation, so
  there is no old entry to delete.
- **The worker that ships with the installation** needs nothing: it enrolls itself
  again under its old name and picks up its new certificate without a restart.

The more recent the backup, the fewer agents and workers this affects.

## Restore on a new server

1. **Install Pulsix** on the new server as described in
   [Docker Compose installation](/pulsix/admin/installation/docker-compose/), with
   the **same** `PULSIX_MASTER_KEY` in `.env`. Copying the old `.env` and adjusting
   what differs (such as `PULSIX_PUBLIC_URL`) is the easiest way.
2. **Get the backup file** to the new server: download it from the *Backups* page of
   the old installation, or copy it from the old destination. A backup in a bucket
   can be restored from there directly.
3. **Make sure the manager is stopped.** If you have already started the
   installation on the new server, run `docker compose down` first. Skip this on a
   server that has never been started.
4. **Restore:**

   ```bash
   docker compose run --rm -T cli restore - < pulsix-….pxbak
   ```

   If the new installation was already set up (you completed the setup wizard
   there), the command refuses to overwrite it. Add `--replace --yes` to
   overwrite it:

   ```bash
   docker compose run --rm -T cli restore --replace --yes - < pulsix-….pxbak
   ```
5. **Start the installation** with `docker compose up -d`.
6. **Reconnect.** Workers and agents keep their certificates and reconnect once the
   new server is reachable under the address they know. If the address changed,
   point your DNS name at the new server or update the manager address of the
   workers and agents. Enroll again only those that need it, as described
   [above](#restore-a-backup): a worker or agent enrolled after the backup, and one whose
   certificate expired since. The worker that ships with the installation has no
   certificate yet on a new server, so it enrols itself again under its old name and
   replaces the registration that came with the backup.

Check the result under *Settings → Instance → Backups* and on the Workers page, and
configure the backup destination again if the new server has other storage.

## When something goes wrong

- **A scheduled backup fails.** The attempt shows as *Failed* with its reason in the
  backup list and in the status strip, and every instance administrator receives an
  e-mail if [mail](/pulsix/admin/configuration/mail/) is configured. The next
  scheduled backup tries again. Old backups are not pruned after a failure.
- **A backup stalls.** A backup that makes no progress for 10 minutes is cancelled and
  recorded as *Failed* with the reason "stalled". A very slow link to an S3-compatible
  bucket (below roughly 28 KiB/s) counts as stalled.
- **The manager was stopped during a scheduled backup.** The attempt shows as
  *Interrupted*. If that was the only thing that happened to that day's scheduled
  backup, every instance administrator receives one e-mail the next day, if
  [mail](/pulsix/admin/configuration/mail/) is configured. The partial files such an
  attempt leaves in the destination are removed at the start of the next backup.
- **A backup is damaged, truncated or made with another master key.** Restore reads
  and verifies the whole file before it changes anything. If the check fails, the
  command says so and the installation is left exactly as it was. For a wrong key,
  set the master key of the installation that made the backup and run the command
  again.
- **Something wrote to the database during a restore.** The command refuses, because
  a manager may be running. Stop every manager (`docker compose down`) and run the
  restore again with `--replace`.
- **A backup made by a newer Pulsix.** Restore refuses it before it changes
  anything, and the installation is left exactly as it was. Restore it with the
  newer Pulsix (or a later one): upgrade this installation first, then run the
  restore again.
- **A restore fails after it began.** For example if the connection to the database
  drops halfway. The command reports that the database was cleared and is now
  empty. Run the same restore command again; it finishes the job. If instead it says
  the data was restored but the upgrade to the current version failed, run the
  restore again with `--replace`.
- **"Manager connected" refusal.** The manager (or another Pulsix instance) is still
  running. Stop it with `docker compose down` and run the restore again.
