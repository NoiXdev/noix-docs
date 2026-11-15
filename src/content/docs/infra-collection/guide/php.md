---
title: php
description: The php role installs PHP versions from the ondrej/php PPA and runs every pool as its own PHP-FPM master, with a rolling restart after security updates.
sidebar:
  order: 27
---

The `php` role installs one or more PHP versions from Ondřej Surý's PPA (`ppa.launchpadcontent.net/ondrej/php`) and runs your pools. By default every pool is a PHP-FPM master of its own (`php-fpm@<name>`): its own version, user, socket, log and settings. A config change reloads that pool only, a version change restarts that pool only, and the other pools keep serving. A run with nothing to do changes nothing.

**Fresh servers only, Ubuntu 24.04 only for now.** The role installs PHP; it does not migrate or take over an existing setup. The PPA has no packages for Ubuntu 26.04 yet, so on any other release the run stops before it changes anything with `php: Ubuntu <version> is not supported yet: the ondrej/php PPA has no packages for <codename>`. Support for a release is added when the PPA publishes for it.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `php_versions` | `[]` | Versions to install, each with `version` (such as `"8.3"`) and `extensions` (the suffixes of `php<v>-<extension>`). |
| `php_cli_version` | first entry of `php_versions` | The version `php` on the shell runs. |
| `php_ini` | `{}` | Settings for every version's CLI and FPM, written to `conf.d/90-noixdev.ini`. |
| `php_pools` | `[]` | The complete list of pools on the host, see [Versions and pools](#versions-and-pools). |
| `php_fpm_per_pool_service` | `true` | One master per pool; `false` for classic mode, see [One master per pool, or classic mode](#one-master-per-pool-or-classic-mode). |
| `php_fpm_listen_group` | `www-data` | The group of every pool socket, besides the pool user. Set it to the group of your web server. |
| `php_fpm_restart_timeout` | `30` | Seconds a pool's restart may take after an update, and again the seconds it has to answer, see [Security updates](#security-updates-and-the-rolling-restart). |
| `php_apt_url`, `php_apt_suite`, `php_apt_key_url`, `php_apt_key_fingerprint` | the PPA's | Repository and key; the suite is the host's release codename. |

All variables: [php in the reference](/infra-collection/reference/variables/#php).

## Versions and pools

`php_versions` says which PHP versions are installed; each gets `php<v>-cli`, `php<v>-fpm` and one package per extension. `php_pools` says which pools run, each on one of those versions.

| Key | Meaning |
|---|---|
| `name` | Required. `^[a-z0-9_-]+$`, unique, not `www`. The unit is `php-fpm@<name>`, the socket `/run/php/<name>.sock`. |
| `version` | Required. One of the versions in `php_versions`. |
| `user` | Required. The user the workers run as. It must exist (the role does not create users) and must not be root. |
| `group` | The workers' group; the user's primary group by default. |
| `pm` | `mode` (`dynamic`, `ondemand` or `static`; `dynamic` by default), `max_children` (5), `start_servers` (2), `min_spare_servers` (1) and `max_spare_servers` (3); the last three apply to `dynamic` only. |
| `open_basedir` | Absolute paths the pool may open; empty for no restriction. `tmp_dir` is added. |
| `tmp_dir` | An absolute path. The role creates `session`, `upload` and `sys` in it (owned by the pool user, mode `0770`) and points `session.save_path`, `upload_tmp_dir` and `sys_temp_dir` there. |
| `ini` | `php_admin_value` settings of the pool. `open_basedir`, `error_log`, `session.save_path`, `upload_tmp_dir` and `sys_temp_dir` belong to the role and are refused here. |
| `env` | Environment variables of the pool's workers, never printed. |

```yaml
- hosts: web
  become: true
  roles:
    - role: noixdev.infra.php
      vars:
        php_versions:
          - version: "8.3"
            extensions: [intl, mbstring, mysql, xml, curl, zip]
          - version: "8.4"
            extensions: [intl, mbstring, mysql, xml, curl, zip]
        php_ini:
          memory_limit: 256M
        php_pools:
          - name: production
            version: "8.3"
            user: app_prod
            pm: {mode: dynamic, max_children: 20, start_servers: 4, min_spare_servers: 2, max_spare_servers: 6}
            open_basedir: [/srv/prod]
            tmp_dir: /srv/prod/tmp
            ini:
              memory_limit: 512M
            env:
              APP_ENV: production
          - name: staging
            version: "8.4"
            user: app_staging
            open_basedir: [/srv/staging]
            tmp_dir: /srv/staging/tmp
            env:
              APP_ENV: staging
```

The users must exist before the role runs; everything is checked before the first change. A pool whose user does not exist, a duplicate or `www` name, a version that is not in `php_versions`, numbers FPM would reject (for example `start_servers` above `max_children`) and `ini` keys that belong to the role all stop the run with a message that names the entry.

Values of `env` are written to the pool's config in quotes and never appear in the run's output or diffs. A value that starts with `$` is refused: FPM would expand it as a variable of its own environment, and it cannot be escaped.

### `php_pools` is the complete list

A pool that is not listed does not run. A pool that leaves `php_pools` is stopped and disabled and its config is removed; its `tmp_dir` and its log (`/var/log/php/<name>.log`, rotated by logrotate) stay, remove them by hand if you do not need them. The package's own `www` pool is removed on every host.

### Installed versions that leave `php_versions`

A version that leaves `php_versions` stays installed; the role does not uninstall PHP. Its package service `php<v>-fpm` is stopped (and disabled), in both modes, because it serves no pool of the role and a `www` pool on it would be a socket nobody manages. Remove the packages yourself when you no longer need them.

### Settings in `php_ini`

`php_ini` is written to `/etc/php/<v>/cli/conf.d/90-noixdev.ini` and `/etc/php/<v>/fpm/conf.d/90-noixdev.ini` of every installed version. `true` and `false` become `On` and `Off`; constant expressions such as `E_ALL & ~E_DEPRECATED` are written as such. A change reloads the pools of the FPM versions it touches.

## The socket for nginx

Every pool listens on `/run/php/<name>.sock`. **The path has no version in it**, so moving a pool to another PHP version does not touch the web server's config.

```nginx
location ~ \.php$ {
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
    fastcgi_pass unix:/run/php/production.sock;
}
```

The socket belongs to the pool user and `php_fpm_listen_group` (mode `0660`). A web server that runs as `www-data` needs no change; for another group, set `php_fpm_listen_group` to it. A change of the pool user or of `php_fpm_listen_group` restarts the pool, because a reload keeps the old socket owner.

Each pool also answers `/php-fpm-ping` (the body is `pong`) and `/php-fpm-status` on its socket. The role uses the ping to check that a restarted pool is back. Do not route these paths from the internet; they are meant for local checks, for example with `cgi-fcgi` from `libfcgi-bin`, which the role installs.

## Upgrading a pool to another PHP version

Change `version` of the pool in `php_pools` (the new version must be in `php_versions`) and run the role. Only that pool restarts, on the same socket path; the others keep running. Test the application on the new version first, for example with a second pool on a copy of the site.

## One master per pool, or classic mode

| | `php_fpm_per_pool_service: true` (default) | `php_fpm_per_pool_service: false` |
|---|---|---|
| Pool runs as | `php-fpm@<name>`, an FPM master of its own | a pool in the package's `php<v>-fpm` |
| Config | `/etc/php-fpm/<name>/` | `/etc/php/<v>/fpm/pool.d/<name>.conf` |
| A config change | reloads that pool | reloads that version's service |
| A new version, socket owner or group | restarts that pool | restarts that version's service (all its pools) |
| Package services | stopped and disabled | `php<v>-fpm` runs, for versions that have pools only |
| Security updates | rolling restart, one pool at a time | the package's own restart |

Switching `php_fpm_per_pool_service` moves every pool to the other mode in one run. Files in `pool.d` that do not carry the role's header are left alone in both modes (in classic mode they run in the version's service, as pools of your own). A config FPM itself rejects never replaces a running one: the role tests every new config with `php-fpm<v> -t` before it switches anything, so a broken pool keeps its old config and the run fails.

## Security updates and the rolling restart

The PPA is added to `unattended-upgrades` in both modes (`/etc/apt/apt.conf.d/52noixdev-php-ppa`), so security updates of PHP arrive without a run of the role. The role also pins Ubuntu's own `php<v>-*` packages to priority -1 and prefers the PPA: even a run that cannot reach the PPA never installs Ubuntu's PHP, it fails instead and the next run refreshes the lists.

A running master keeps the old PHP code in memory until it restarts. With one master per pool the role therefore installs an apt hook (`/etc/apt/apt.conf.d/99noixdev-php-fpm-restart`) and a script, `/usr/local/sbin/php-fpm-rolling-restart`. After every dpkg run that upgraded any `php<v>-*` package (FPM, CLI or an extension such as `php8.3-redis`), the hook restarts the pools of that version **one at a time**, in the order of their names. Each pool must answer its ping before the next one restarts. In classic mode there is no hook; the package's own restart applies.

Each restart is bounded by `php_fpm_restart_timeout` seconds, and after it the pool has as many seconds to answer its ping, so a pool takes about twice the value at worst. A pool that does not come back stops the rolling restart: the pools not restarted yet keep running on the old code, and the failure is logged. apt and unattended-upgrades still succeed; the hook never fails the package run.

Read the log in the journal:

```bash
journalctl -t php-fpm-rolling-restart
```

A healthy run shows, per version and pool:

```
php-fpm-rolling-restart: PHP 8.3 packages were upgraded: restarting the pools one at a time
php-fpm-rolling-restart: restarting production (PHP 8.3)
php-fpm-rolling-restart: production answers (pid 4711)
php-fpm-rolling-restart: restarting staging (PHP 8.3)
php-fpm-rolling-restart: staging answers (pid 4712)
```

A failure ends with `<name> did not come back; stopping` and `PHP <v>: the rolling restart stopped; the pools not restarted yet keep running`. Look at `journalctl -u php-fpm@<name>`, fix the pool and restart it, then restart the pools that were not reached; `php-fpm-rolling-restart <version>` does that for one version (pools of that version that are running are restarted again). Run by hand, it exits with 1 on a failure.

## Gotchas

- **A pool user needs to exist first.** Create users before the role, for example in the same play.
- **No detection of an earlier PHP.** A host that already has Ubuntu's PHP gets the PPA's packages over it; the role does not detect or migrate an earlier setup.
- **The log of a pool stays** when the pool leaves the list, and so does `tmp_dir`.
- **`php` on the shell** is the version of `php_cli_version`, set through the alternatives system; it does not follow any pool.
