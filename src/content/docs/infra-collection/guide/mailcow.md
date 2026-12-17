---
title: mailcow
description: The mailcow role installs mailcow dockerized or takes over an existing clone, keeps it on the latest stable release with a full backup before every update, runs a daily backup, restricts the admin UI to allowed networks, serves branded error pages and keeps an integrated Roundcube current.
sidebar:
  order: 17
---

The `mailcow` role manages a [mailcow: dockerized](https://mailcow.email/) installation in `mailcow_dir` (`/opt/mailcow-dockerized`). It installs mailcow on a new host, takes over an existing clone in place, keeps it on the latest release of mailcow's stable branch (`master`) and makes a full backup before every update. It adds a daily backup timer, limits `/admin` and `/rspamd/` to networks you name, puts branded error pages in front of the errors nginx generates, and keeps an integrated Roundcube on the newest release of its series. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

The role drives mailcow's own tools: `generate_config.sh` (install), `update.sh` (updates) and `helper-scripts/backup_and_restore.sh` (backups). It adds only files that mailcow keeps across updates. It never creates servers, does not pin a version and does not roll back.

**Requires Docker.** The role needs Docker 24 or newer with the Compose v2 plugin on the host, installed with Docker's own packages (see below). Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason, and an older Docker or Compose stops it too.

Docker belongs to the host: install it once with Docker's own packages and keep it current with the host's package updates. mailcow's own `update.sh` adds the Docker settings mailcow needs (its IPv6 settings in `/etc/docker/daemon.json`). The role never installs or changes Docker. **Do not run the [`docker`](/infra-collection/guide/docker/) role on a mailcow host:** it writes the whole `daemon.json` and restarts Docker when the file differs, so it and `update.sh` would undo each other's settings and restart every mailcow container on each run.

## What a run does

In this order:

1. **Checks**, before anything changes: Docker and Compose, the settings, that `mailcow_dir` and `mailcow_backup_dir` are not nested, that the clone is on `master` (another branch, a tag or a detached HEAD is refused, never switched), that no merge conflict is left from an earlier update, that `COMPOSE_PROJECT_NAME` in `mailcow.conf` is `mailcow_project`, that the backups are on a file system of their own, that `mailcow_admin_allow` leaves out mailcow's own network (see [Gotchas of the restriction](#gotchas-of-the-restriction)), and that no [marker of a failed update](#the-marker-of-a-failed-update) exists.
2. **Install**, only when there is no `mailcow.conf`. See [Fresh install](#fresh-install).
3. **Backup script and timer**: `/usr/local/sbin/mailcow-backup` and `mailcow-backup.timer`. See [Backups](#backups).
4. **nginx files** for the admin restriction and the error pages. See [Admin restriction](#admin-restriction) and [Error pages](#error-pages).
5. **Update**: `update.sh --check`; when a release is due, a backup first, then `update.sh --force`. See [Updates](#updates).
6. **Health check**: every compose service running and healthy, the UI over HTTPS (200 for `MAILCOW_HOSTNAME`), the SMTP banner, IMAP over TLS and `/rc/` when Roundcube is integrated (`data/web/rc/index.php` or `data/web/rc/public_html/index.php`). It waits up to `mailcow_health_timeout` seconds.
7. **Roundcube update**, with the same backup. See [Roundcube](#roundcube).
8. **Backup age**: a run without an update fails when the last successful backup is older than `mailcow_backup_max_age_hours`, so a scheduler notices a dead daily timer. When no backup is on record yet (a fresh install, a takeover without an update), the run makes the first one.

Every failure names the step. After an update it also names the backup to restore from. Three errors wait until the end of the run, so that they do not hide the health check and the backup checks: a failing `update.sh --check` (GitHub out of reach, for example), a last backup that is too old, and a Roundcube update that could not start (see [Roundcube](#roundcube)). The run then fails once, naming all of them. Nothing was updated in those cases.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `mailcow_dir` | `/opt/mailcow-dockerized` | The mailcow clone. With `mailcow.conf` it is taken over; without, mailcow is cloned and installed there. |
| `mailcow_project` | `mailcowdockerized` | Compose project (`COMPOSE_PROJECT_NAME`). An installation with another one is refused. |
| `mailcow_hostname`, `mailcow_timezone` | empty | Mail server FQDN (with a subdomain, not the mail domain) and time zone. Required for a fresh install only. |
| `mailcow_install_settings` | `{}` | Fresh install only: `mailcow.conf` settings written before the first start, such as `SKIP_CLAMD: "y"`. |
| `mailcow_update` | `true` | Check for a release every run and update with a backup first. `false` neither checks nor updates. |
| `mailcow_backup_dir` | required | Where the backups go. Must be on a file system of its own. With `mailcow_backup_require_mount` (the default) it must exist already, so mount the disk there first; with `false` the role creates it. |
| `mailcow_backup_keep_days` | `3` | Backup folders older than this are removed (with exceptions, see [Backups](#backups)). |
| `mailcow_backup_time` | `06:25` | Time of the daily backup, host time. |
| `mailcow_backup_max_age_hours` | `26` | A run without an update fails when the last successful backup is older. |
| `mailcow_backup_skip_hours` | `12` | The daily backup is skipped when one succeeded more recently. At least 1. |
| `mailcow_admin_allow` | `[]` | Networks allowed to reach `/admin` and `/rspamd/`. `[]` means no restriction. |
| `mailcow_roundcube_update` | `true` | Keep an integrated Roundcube current. |
| `mailcow_health_timeout` | `300` | Seconds the health check waits. |
| `mailcow_anubis_url` | `""` | Anubis in front of the web UI, such as `http://noixdev-anubis:8923`. Run the `anubis` role in nginx mode first. See [Anubis](#anubis). |
| `mailcow_error_pages_enabled` | `true` | Serve the branded error pages. Image, theme, environment and codes have their own variables. |

See the [variable reference](/infra-collection/reference/variables/#mailcow) for the full list.

```yaml
- hosts: mail
  become: true
  roles:
    - role: noixdev.infra.mailcow
      vars:
        mailcow_backup_dir: /mnt/mailcow-backups
        mailcow_admin_allow:
          - 100.64.0.0/10
          - fd7a:115c:a1e0::/48
```

The role sets the facts `mailcow_updated`, `mailcow_roundcube_updated`, `mailcow_last_backup` and, after an update, `mailcow_update_backup` (the folder of the backup taken before it).

## Fresh install

Without `mailcow.conf` the role clones `mailcow_git_repo` (branch `master`) into `mailcow_dir`, runs `generate_config.sh` with `mailcow_hostname` and `mailcow_timezone`, writes `mailcow_install_settings` on top and starts mailcow. Both variables are required then and unused otherwise.

**The new installation has mailcow's default admin login (`admin` / `moohoo`).** The role warns about it at the end of the install. Change the password at `https://<mailcow_hostname>/admin` at once.

## Taking over an installation

An existing clone with `mailcow.conf` is taken over in place: same directory, same project, same volumes. The role never changes `mailcow.conf`. Go through this before the first run:

- **Directory and project.** Set `mailcow_dir` and `mailcow_project` to what the host uses (`COMPOSE_PROJECT_NAME` in `mailcow.conf`). A mismatch is refused before anything changes.
- **Branch.** The clone must be on `master`. For another branch switch by hand (`./update.sh --stable` after a backup).
- **No half-finished update.** A clone with unmerged files from an earlier `update.sh` is refused. Resolve them first (`git status` in `mailcow_dir`).
- **Local edits to tracked files.** Edits to files Git tracks (for example `docker-compose.yml`) are replaced by the release when they conflict. See [Update conflicts](#update-conflicts). Put your own settings in `docker-compose.override.yml`, `mailcow.conf` and the `data/conf` files mailcow ignores.
- **Backup disk.** Mount a disk for `mailcow_backup_dir` before the first run. The role refuses a directory on the file system of `/`, of `mailcow_dir` or of Docker's root directory (see [Backups](#backups)).
- **Old backup cron script.** The script from mailcow's documentation (`/etc/cron.daily/mailcow-backup`) is removed, because the timer replaces it. A script with other content, and other cron jobs that run `backup_and_restore.sh`, are reported and kept, so check that two backups do not run at once.
- **Admin restriction.** If you set `mailcow_admin_allow`, read [Admin restriction](#admin-restriction) first, in particular the part about IPv6.
- **Roundcube.** An integrated Roundcube in `data/web/rc` is updated on its own from the first run. See [Roundcube](#roundcube); set `mailcow_roundcube_update: false` to leave it alone.
- **Take a snapshot** of the server before the first run, if you can.

## Updates

Every run asks `update.sh --check` whether a release is due (exit 0: due, 3: none). With a release due the role:

1. Makes a full backup (`mailcow-backup --reason update`). No backup, no update: when the backup fails, the run fails and mailcow is not touched.
2. Writes the [marker of a failed update](#the-marker-of-a-failed-update). When it cannot (a full disk), the run fails here and mailcow is not touched.
3. Runs `update.sh --force`, which stops mailcow, merges the release, pulls the images and starts mailcow again. The role never answers `update.sh`'s questions itself, `--force` is how it asks for none. An `update.sh` that runs longer than two hours is stopped and fails the run.
4. Starts `update.sh` once more when it updated itself (or its `_modules`) and asks to be started again. This happens for the check and for the update.
5. Looks for files left unmerged, which fail the run.
6. Runs the health check, and removes the marker when it passes.

The role does not roll back. After a failure restore from the backup it names, or from a server snapshot (see [Restoring by hand](#restoring-by-hand)).

### The marker of a failed update

The role writes `/var/lib/noix-mailcow/update-failed` before `update.sh --force` runs, and again before a Roundcube install starts, with the `backup` taken before the update, the `time` and the `failed_step`. It removes the file once the health check after the update has passed. So the marker stays after:

- a failed `update.sh`, or one that ran out of time and was stopped,
- files left unmerged,
- a health check that fails after the update,
- a failed Roundcube update,
- a run that stopped while the update ran or before its health check: a lost connection, a stopped worker. `failed_step` then says that the step did not report back.

A failure rewrites `failed_step` with what failed. If the marker cannot be written before the update (a full disk), the run fails before anything is updated.

While the marker exists:

- every run fails at once, names the marker and changes nothing, so a nightly run does not try again on a broken installation;
- no updates run;
- `mailcow-backup` never removes the backup the marker names, however old it gets.

Fix mailcow (restore from that backup if needed), then remove the marker with `rm /var/lib/noix-mailcow/update-failed` and run the role again.

### Update conflicts

`update.sh` merges the release with `-Xtheirs`. A local change to a tracked file that conflicts with the release is therefore **replaced** by the release's version without a conflict. The role finds those files (with `git merge-tree`, which needs Git 2.38 or newer) and warns about them by name. The local version is not lost: it is in the commit `update.sh` makes before the merge, "Before update". Compare with `git diff <commit> HEAD -- <file>` in `mailcow_dir` (the warning names the commit) and put back by hand what you still need.

A warning is not a failure: mailcow's own containers and `generate_config.sh` change tracked files too (the snake-oil certificate, for example), and replacing them is how mailcow updates. Files that stay unmerged are a failure and write the marker.

## Backups

`/usr/local/sbin/mailcow-backup [--reason daily|update]` runs mailcow's `backup_and_restore.sh backup all` into `mailcow_backup_dir`. It runs daily from `mailcow-backup.timer` at `mailcow_backup_time` and before every update. When the timer runs it, its output goes to the journal (`journalctl -u mailcow-backup`); the backup before an update and the first backup run from the role, so their output is in the run's output. The output of mailcow's script goes to `/var/lib/noix-mailcow/backup.log` in every case.

- **One at a time.** A lock (`/run/lock/mailcow-backup.lock`) makes a second backup wait for the first. When the timer fires while the nightly run makes its pre-update backup, neither fails.
- **Daily backups are skipped** when one succeeded less than `mailcow_backup_skip_hours` ago, for example the backup before an update that night. The backup before an update always runs.
- **A backup counts only when it is complete.** `backup_and_restore.sh` exited 0, exactly one new folder appeared, every archive of `backup all` is there and not empty, `mailcow.conf` is there and both mariabackup steps report "completed OK!". A failed or stopped backup's folder is removed and never recorded.
- **Extra files.** mailcow's backup leaves out some things you may depend on. The script adds `extra-files.tar.gz` to every backup folder with, where they exist: Roundcube (`data/web/rc`), the role's and your own nginx files (`data/conf/nginx/*.custom` and the `*.conf` that mailcow does not track), `data/conf/dovecot/extra.conf`, `docker-compose.override.yml`, `mailcow.conf` and `data/web/inc/vars.local.inc.php`. Files that change while `tar` reads them (Roundcube's logs) are a warning, not a failure.
- **Retention.** Folders named `mailcow-YYYY-MM-DD-HH-MM-SS` older than `mailcow_backup_keep_days` are removed, never the last successful backup, the newest complete one or the one a failed update's marker names. Other files in the directory are never touched. With a backup on record, pruning happens before the new backup (so the space check counts the room); with none on record, only after the first one succeeded.
- **Space.** The free space must be at least 1.2 times the size of the newest backup, or the backup does not start.
- **Where.** `mailcow_backup_dir` must be on another file system than `/`, `mailcow_dir` and Docker's root directory (compared by device), and neither inside `mailcow_dir` nor containing it (compared with symbolic links resolved). Mount a disk there first; a symbolic link to the disk's directory works too. `mailcow_backup_require_mount: false` switches the file system check off, and only that check.
- **Permissions.** The script's own files (`extra-files.tar.gz`, the log, the record of the last backup `/var/lib/noix-mailcow/last-backup`) are readable by root only. Backups hold mail and `mailcow.conf` with the database passwords; treat the directory accordingly.
- **Missed timer runs.** The timer is persistent: a daily backup missed while the host was down runs at boot, unless a backup succeeded less than `mailcow_backup_skip_hours` ago.
- **Stale check.** A run without an update fails when the last successful backup is older than `mailcow_backup_max_age_hours`. Look at `journalctl -u mailcow-backup`, fix the cause and start it with `systemctl start mailcow-backup`.

The backups lie on the same host. Copy them off the host with a tool of your own; the role does not.

### Restoring by hand

The role never restores. mailcow's restore script needs an installed, running mailcow stack: it stops and starts the containers (including `watchdog-mailcow`) and writes into the project's volumes. On a new host install mailcow first, with the same compose project name (`mailcow_project`); the role's fresh install does that. Then, in `mailcow_dir`:

```bash
cd /opt/mailcow-dockerized
MAILCOW_BACKUP_LOCATION=/mnt/mailcow-backups ./helper-scripts/backup_and_restore.sh restore
```

Choose the backup folder and the components to restore when the script asks. Know what it does:

- **The SQL restore stops mailcow** (`docker compose down`), replaces the database volume with the backup and **rewrites `DBNAME`, `DBUSER`, `DBPASS` and `DBROOT` in the current `mailcow.conf`** with the values from the backup's `mailcow.conf`. Then it starts mailcow again (`up -d`). The other restores stop only the container they need.
- **It uses the current installation's compose file and `mailcow.conf`** (the database image, `DOCKER_COMPOSE_VERSION`). Restore into a clone at the same release as the backup, or a newer one only after you have read mailcow's backup notes; a mismatched database image can fail the restore.

Run the next step after the script, so it cannot be overwritten by it. It restores what mailcow's backup leaves out, from the same folder:

```bash
tar -xzf /mnt/mailcow-backups/mailcow-2026-01-31-06-25-00/extra-files.tar.gz -C /opt/mailcow-dockerized
```

The archive holds paths relative to `mailcow_dir` (`data/web/rc`, the nginx files, `mailcow.conf`, ...). Extract only what you need: after an SQL restore the database lines of `mailcow.conf` are already right, and extracting the whole file over it replaces every other setting too. For example `tar -xzf ... data/web/rc data/conf/nginx` leaves `mailcow.conf` alone. Afterwards restart what reads the files (`docker compose restart php-fpm-mailcow nginx-mailcow`; Roundcube runs in `php-fpm-mailcow`), check the stack with `docker compose ps` and run the role.

## Admin restriction

With `mailcow_admin_allow` set, only the listed networks (CIDRs or single addresses, IPv4 and IPv6) reach `/admin` (the mailcow admin UI) and `/rspamd/` (the rspamd UI). Everyone else gets **403**. The default `[]` switches the restriction off: both are open to every client, as in mailcow itself.

The match ignores case (`/Admin/`, `/RSPAMD/`) and covers every first path segment that starts with `admin` or `rspamd` and goes on with something other than a letter, digit, `-` or `_` (`/admin;x`, `/admin.php`). nginx decodes the path and resolves `..` and doubled slashes before the check.

Everything else stays public: domain admins (`/domainadmin`), mailbox users (`/`), webmail (`/SOGo`, `/rc`), the API (`/api/v1`, which has mailcow's own IP allowlist for its keys), DAV, ActiveSync, Autodiscover, ACME and the mail ports.

The decision uses the address that connected to nginx, not `X-Forwarded-For`. mailcow's nginx trusts that header from private networks, so a forged `X-Forwarded-For: 100.64.0.1` from a public address still gets 403.

### Reaching the admin UI

Browse to `https://<mailcow_hostname>/admin` from an allowed network. The usual set-up is a tailnet:

1. Allow the tailnet ranges: `mailcow_admin_allow: [100.64.0.0/10, "fd7a:115c:a1e0::/48"]`.
2. Make the host name resolve to the server's Tailscale address for the tailnet's clients, so their requests arrive from a tailnet address. Use Split DNS for the mail host name in the Tailscale admin console, pointing at a [dns](/infra-collection/guide/dns/) node that answers it with `tailscale_peer`:

   ```yaml
   dns_records:
     - { name: mail.example.test, tailscale_peer: mail-1 }
   ```

   The certificate is for the same host name, so the browser shows no warning. Public DNS keeps pointing at the public address for everyone else.

### Gotchas of the restriction

- **Allowed clients must reach nginx with their real address.** That holds for published ports reached through Docker's iptables rules (DNAT). Clients that come through Docker's userland proxy appear as the address of mailcow's bridge and are refused (the restriction fails closed): IPv6 clients when mailcow runs without IPv6, and connections over the loopback.
- **IPv6 needs mailcow's IPv6 on.** Set `ENABLE_IPV6=true` in `mailcow.conf`, with Docker's `ip6tables` enabled. Without it, IPv6 clients show up as the bridge address and get 403, also when they are on the allowlist. IPv4 clients are not affected. The role does not change `mailcow.conf`.
- **`update.sh --force` may edit Docker's `daemon.json` and restart Docker** on hosts with IPv6, to switch on its IPv6 settings. All containers on the host restart with it; plan the update window for that.
- **Never put the Docker bridge or broad private ranges in the allowlist.** The bridge address is what proxied clients look like, so listing it, or a range that contains it (`172.16.0.0/12`, `10.0.0.0/8`), opens the admin UI to everyone who comes through the proxy. The role refuses `0.0.0.0/0`, `::/0` and any entry that overlaps mailcow's own network (`IPV4_NETWORK` and `IPV6_NETWORK` in `mailcow.conf`, by default `172.22.1.0/24` and `fd4d:6169:6c63:6f77::/64`) before anything changes. An entry that does not parse as a network is refused too: write addresses without leading zeros (nginx reads `000.0.0.0/0` as every address). A range like `10.0.0.0/8` that only holds another Docker network is not caught: keep the list to your admins' networks.
- **Not for mailcow behind a reverse proxy** or with `NGINX_USE_PROXY_PROTOCOL`: the address that connects to nginx is then the proxy's.
- nginx is only restarted when a file changed, after `nginx -t` passed in the `nginx-mailcow` container. A configuration nginx rejects is put back and the run fails. The previous files are kept outside the clone while the new ones are tested (`/var/lib/noix-mailcow/nginx-previous`), and a restart that is due is noted in `/var/lib/noix-mailcow/nginx-restart-pending` before the files change, so a run that stopped before the restart is finished by the next one.

## Error pages

The role puts the branded error pages of the [error pages image](/infra-collection/guide/traefik/) (`mailcow_error_pages_image`) in front of the errors nginx generates itself, with the same pages and settings as on the Traefik and CloudPanel hosts. They are exported once, with Docker, to static files in `data/conf/nginx/noix-error-pages` (listed in the clone's `.git/info/exclude`) and served by nginx-mailcow; no container keeps running. A new image, theme, environment or code list exports them again.

- `mailcow_error_pages_codes` defaults to `[502, 504, 413, 414, 403]`: an unreachable PHP-FPM or backend, a request body or URI that is too large and the 403 of the admin restriction. Keep to codes nginx generates itself.
- mailcow's own answers (API, logins, SOGo, rspamd) pass unchanged, so an application error is never replaced.
- `mailcow_error_pages_theme` is one theme (`classic`, `glass`, `terminal`, `status` or `clean`); `mailcow_error_pages_env` takes languages and the rest (`LANGUAGES`, `DEFAULT_LANGUAGE`, `COPYRIGHT_NAME`, `LINKS`). Each page carries all languages; nginx starts it in the first language of the browser's `Accept-Language` that the pages offer.
- `mailcow_error_pages_enabled: false` removes the `error_page` lines from the role's nginx files. The exported files stay.

The role writes `data/conf/nginx/noix.conf` and `site.noix.custom`. mailcow ignores both in Git (`data/conf/nginx/*.conf` and `*.custom`), so `update.sh` keeps them, and they are in the backup's `extra-files.tar.gz`.

## Anubis

With `mailcow_anubis_url` set, mailcow's web UI sits behind [Anubis](/infra-collection/guide/anubis/), a proof-of-work filter: a browser without Anubis's cookie gets Anubis's challenge page (a 401, shown at the URL it asked for) and goes on to that URL, query and all, once it has solved it. Webmail (`/SOGo`) is the exception on mailcow 2026-12 and later: mailcow sends a browser without a mailcow login from there to its login page `/user`, and a browser without Anubis's cookie takes the same way and gets the challenge on `/user`. The default `""` switches it off.

```yaml
- hosts: mail
  become: true
  roles:
    - role: noixdev.infra.anubis
      vars:
        anubis_mode: nginx
        anubis_redirect_domains: [mail.example.test]
        anubis_policy_allow:
          - name: mailcow-sync
            action: ALLOW
            path_regex: ^/(Microsoft-Server-ActiveSync|SOGo/dav(/|$)|SOGo/Microsoft-Server-ActiveSync|\.well-known/(caldav|carddav)$)
          - name: mailcow-autoconfig
            action: ALLOW
            path_regex: (?i)^/autodiscover/autodiscover\.(xml|json)
          - name: mailcow-thunderbird
            action: ALLOW
            path_regex: ^/(\.well-known/autoconfig/)?[mM]ail/[cC]onfig-v1\.1\.xml$
          - name: mailcow-api-acme
            action: ALLOW
            path_regex: ^/(api/v1/|\.well-known/acme-challenge/|\.well-known/mta-sts\.txt$)
    - role: noixdev.infra.mailcow
      vars:
        mailcow_backup_dir: /mnt/mailcow-backups
        mailcow_anubis_url: http://noixdev-anubis:8923
```

Run the `anubis` role in nginx mode **first**: it creates the Docker network `noixdev-anubis` (`mailcow_anubis_network`, which must equal the `anubis` role's `anubis_nginx_network`). The `mailcow` role refuses to run while that network is missing, before it changes anything. `anubis_redirect_domains` must list `MAILCOW_HOSTNAME` and every other name browsers use.

### What the role does

- Writes `docker-compose.override.yml` in `mailcow_dir` (first line is the role's marker; mailcow's Git ignores it and it is in the backups) that puts **only** `nginx-mailcow` on Anubis's network. `update.sh` and `docker compose down` and `up` keep it there, and mailcow's own network never carries a foreign container. `nginx-mailcow` is recreated when the file changes, or whenever its networks differ from what the file says.
- **Refuses a `docker-compose.override.yml` that does not carry its marker**, before anything changes. The role does not merge into a file of yours: move your contents out of the way, or leave `mailcow_anubis_url` empty.
- Checks from inside `nginx-mailcow`, before it changes mailcow's nginx, that Anubis answers (any answer of its policy, also a 401 or 403, counts). Otherwise it fails naming Anubis and the network.
- Adds to `site.noix.custom` an `auth_request` to Anubis's check for every request of mailcow's server blocks. The check name resolves per request through Docker's DNS, so `nginx -t` and nginx's start do not need Anubis. `/.within.website/` goes to Anubis unchecked and unrestricted.
- Checks `/SOGo` and `/Microsoft-Server-ActiveSync`, which have an `auth_request` of their own, in mailcow's SOGo auth check on its internal listener (`127.0.0.1:65510`) with the original URI. A challenge goes back from there marked, so a wrong SOGo or ActiveSync password stays a plain 401. The role warns when a mailcow release no longer asks that listener, since those paths would then go unchecked.
- On mailcow 2026-12 and later, `/SOGo` has an `error_page` of its own that sends a 403 of the auth check to `/user`, and the server's `error_page 401` for the challenge does not reach it. The role reads this from mailcow's running nginx: on such a release a challenge for `/SOGo` goes back as a 403, so the browser gets mailcow's redirect and the challenge on `/user`. Older releases keep the challenge at `/SOGo`. A run that updates mailcow writes the nginx files again after the update, so a run across that release ends on the right ones; until then `/SOGo` answers a plain 401 to browsers without the cookie.
- What nginx answers before the check is never checked: the 403 of the [admin restriction](#admin-restriction), mailcow's own redirects (`/.well-known/caldav`, `/principals`, `/sogo`), mailcow's own 401 (`WWW-Authenticate: Basic`) to a `/Microsoft-Server-ActiveSync` request without a password (since mailcow 2026-11a) and the noix error pages. `mailcow_error_pages_codes` cannot contain 401 with Anubis on (refused): the challenge is a 401.
- The challenge page and nginx's own 401s carry mailcow's security headers (HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` and the rest), repeated in the role's 401 location, because an `add_header` there would otherwise end their inheritance. Under `/SOGo` on mailcow 2026-12 and later a wrong password's 401 does not reach that location and carries only the headers mailcow sends with every status (`X-Frame-Options`).
- Removing `mailcow_anubis_url` removes the Anubis lines and the role's override. The nginx files without Anubis are tested and `nginx-mailcow` is restarted first; only then does the override go and `nginx-mailcow` is recreated off Anubis's network, so no request answers 500 while it is switched off. Do that and run the role **before** you remove Anubis or its network: mailcow does not start while the override names a network that does not exist.

### Mail clients

Mail, calendar and contact clients cannot solve a challenge. Let them through with the `ALLOW` rules above: ActiveSync, DAV, Autodiscover and Thunderbird's autoconfig (ignoring case where mailcow does), the API, ACME and MTA-STS. Without the sync rule, DAV and ActiveSync are challenged (under `/SOGo` on mailcow 2026-12 and later: sent to `/user`); on ActiveSync only requests that carry a password, since mailcow answers those without one itself. You can add an `ALLOW` rule with `remote_addresses` for your admins' networks.

### Fail closed

Anubis decides every checked request, also the paths your rules allow. While Anubis is down, **every request to mailcow's web server blocks, including the allowed mail paths, answers a bare 500**, and `/.within.website/` answers 502. The role's health check names Anubis when the UI answers 500. Monitor Anubis, see [Fail closed](/infra-collection/guide/anubis/#fail-closed).

### Client address and proxies

Anubis binds its cookie to the address that connected to nginx and matches IP rules against it, as the admin restriction does. It is never taken from `X-Forwarded-For`, which mailcow's nginx believes from private networks, so the same limits apply: clients carried by Docker's userland proxy appear as mailcow's bridge, and Anubis is not for a mailcow behind a reverse proxy.

- The role **refuses `mailcow_anubis_url`** when `mailcow.conf` (before the install: `mailcow_install_settings`) sets `NGINX_USE_PROXY_PROTOCOL` to a true value or a non-empty `TRUSTED_PROXIES`, before anything changes. Behind a proxy every client would share the proxy's address, and `/SOGo` and ActiveSync would answer 403.
- A proxy that `mailcow.conf` does not name **cannot be detected**. Then SOGo and ActiveSync answer 403 to every client whose address nginx took from `X-Forwarded-For`: mailcow's SOGo auth check passes on mailcow's own `$remote_addr` only, so the role refuses those two paths rather than check them with a forged address. Do not use Anubis on such a setup.

### The network

The network `noixdev-anubis` is internal, so Anubis has no internet access there and it never becomes the gateway of `nginx-mailcow`. A residual risk remains: **every container on the network reaches `nginx-mailcow`'s listeners**, including the internal ones (rspamd's 8081, 9081 and 9082), and arrives from a private address whose `X-Forwarded-For` mailcow's nginx believes. **Only containers you trust like mailcow's own may join `noixdev-anubis`.** Anubis itself never connects to nginx.

## Roundcube

When Roundcube is integrated the way mailcow's guide describes (files in `data/web/rc`, with `index.php` or `public_html/index.php`), the role keeps it on the **newest patch release of the installed series**: 1.7.x stays on 1.7.x. Without either index file nothing happens, and the health check leaves `/rc/` out. The update runs after mailcow's own and its health check, with the same backup (one per run):

1. It reads the release list from GitHub's API. **The API is called without a token** and GitHub allows 60 such calls an hour per address. When the limit is used up the run fails with a message saying when it resets; run it again later. Roundcube is not changed.
2. It downloads the release's `-complete.tar.gz` and compares it with the SHA-256 digest GitHub publishes for that release asset. There is no GPG check. A mismatch or a missing digest fails before anything is installed.
3. It adds `rsync` to the running `php-fpm-mailcow` container when needed (the image has none), which `bin/installto.sh` needs.
4. It writes the [marker of a failed update](#the-marker-of-a-failed-update), then runs `bin/installto.sh` and `composer update --no-dev -o` in `php-fpm-mailcow` and restarts it. Roundcube's config and the nginx snippet are never changed.
5. It runs the health check again, with `/rc/` answering, and removes the marker when it passes.

A failure before the install (the release list, the rate limit, the download or its checksum) changes nothing. It waits until the backup checks have run, then fails the run.

Other cases:

- **A release that needs a newer PHP than mailcow's `php-fpm-mailcow` runs is skipped** with a warning naming both versions: nothing is installed and no backup is made for it. The role reads the requirement from the release's `composer.json` (`require.php`); a requirement the release does not declare there is not seen, and a constraint the role cannot read is reported and does not block. The role does not install PHP.
- **A newer series** (1.8 for 1.7) only gives a warning. It needs changes to the config and to mailcow's nginx snippet that the role does not make; follow Roundcube's UPGRADING notes by hand.
- A version that is not a plain release (a release candidate) is warned about and left alone.
- A failed install step, or a `/rc/` that does not answer afterwards, fails the run naming the step and the backup and writes the [marker of a failed update](#the-marker-of-a-failed-update). To restore Roundcube, take `data/web/rc` from `extra-files.tar.gz`.

`mailcow_roundcube_api_url` points at the release list. It is meant for tests and mirrors; the downloads come from the list it returns. The list and the downloads must use https. `mailcow_roundcube_allow_insecure_mirror: true` accepts plain http, for a test server only: the download then has no integrity at all, since the list, the digest and the file come over the same channel.

## Gotchas

- **Change the default admin password after a fresh install.** The role only warns.
- **The role follows `master`.** There is no version pin and no rollback. Back up and snapshot as you would for any unattended update, and expect a nightly run to update when mailcow releases (see [Updates](#updates)).
- **A failed or interrupted update stops the nightly run** until the marker is removed. That is on purpose.
- **Do not run the `docker` role on the mailcow host.** It and `update.sh` would fight over `daemon.json`.
- **Local edits to tracked files are replaced** on a conflicting update (`-Xtheirs`) and only warned about. They stay in the "Before update" commit.
- **The admin restriction trusts the connecting address only.** See [Gotchas of the restriction](#gotchas-of-the-restriction) for IPv6, Docker's proxy and the allowlist.
- **`update.sh --force` can restart Docker** on IPv6 hosts.
- **Backups must be on their own disk,** and are readable by root only.
- **GitHub's unauthenticated rate limit** applies to the Roundcube update.
- **Anubis fails closed.** While it is down, the web UI and the allowed mail paths answer 500. See [Anubis](#anubis).
- **`mailcow.conf` is never changed** on an existing installation: ClamAV, IPv6 and every other setting stay yours.
