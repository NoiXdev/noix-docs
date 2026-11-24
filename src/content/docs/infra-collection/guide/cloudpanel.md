---
title: cloudpanel
description: The cloudpanel role installs CloudPanel CE v2 on Ubuntu 24.04, keeps it and the system updated every night, brings the host back after a reboot and adds branded error pages and a maintenance switch to its nginx.
sidebar:
  order: 15
---

The `cloudpanel` role installs [CloudPanel](https://www.cloudpanel.io/) CE v2 with CloudPanel's official installer and then keeps the host current: every run updates CloudPanel and all packages, reboots when needed, starts the compose projects again that a reboot or a restart of Docker stopped and checks that the sites still answer. It is meant to run unattended, for example every night from a scheduler. A run on an up-to-date server changes nothing, as long as nothing else upgrades packages there (see [Switch off unattended upgrades](#gotchas)).

It supports **Ubuntu 24.04 only**; any other release is refused before the host is changed. Run it as root (`become: true`). The `docker` role must run first when the error pages are on (the default), because the pages are exported with Docker.

## What a run does

In this order:

1. **Check** the settings and the operating system, and note the compose projects that are running. Nothing has been changed so far.
2. **Handlers** of the roles that ran before in the same play run now, for example the `docker` role's restart of Docker after a change of `daemon.json`. See [Reboot and compose projects](#reboot-and-compose-projects).
3. **Install**, only where CloudPanel is not installed. See [Install](#install).
4. **Update**, when `cloudpanel_update` is `true`: `clp-update`, then an upgrade of all packages. See [Updates](#updates).
5. **Reboot** when an update requires it, and wait for the services.
6. **Compose projects** that a reboot or a restart of Docker stopped are started again.
7. **Error pages and maintenance switch** in nginx. See [Error pages](#error-pages).
8. **Health check** from the Ansible controller.

Every failure ends the run with `CloudPanel step failed: <step>` and the reason. When the failed step comes from step 4 on, the health check still runs and the message ends with `Health check after the failure:` and its result, for example `every URL answered below 500`; the run fails all the same. Nothing is rolled back (except the vhost changes of the error pages, see below), so read the step name, repair the host and run the role again.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `cloudpanel_db_engine` | `MARIADB_11.4` | Database of a fresh install. Never changed on an installed server. |
| `cloudpanel_swap` | `true` | Let the installer set up a 2 GB swap file. Set `false` where swap is managed otherwise, for example by `base_swap_size_mb`. |
| `cloudpanel_admin_user`, `cloudpanel_admin_email`, `cloudpanel_admin_password` | empty | The first admin. Set all three or none. Keep the password in a vault. |
| `cloudpanel_update` | `true` | Update CloudPanel and all packages on every run. |
| `cloudpanel_reboot` | `true` | Reboot when an update requires it. |
| `cloudpanel_reboot_timeout` | `900` | Seconds to wait for the host and then for its services. |
| `cloudpanel_compose_reconcile` | `true` | Start the compose projects again that a reboot, a Docker upgrade or a restart of Docker stopped. |
| `cloudpanel_health_urls` | `[]` | URLs requested from the controller after the updates. Use final URLs: a redirect passes. |
| `cloudpanel_ui_check` | `true` | Also request the CloudPanel UI on port 8443. |
| `cloudpanel_health_timeout` | `60` | Seconds each URL may take in all, retries included. |
| `cloudpanel_error_pages_enabled` | `true` | Add the error pages to nginx. |
| `cloudpanel_error_pages_theme` | `classic` | Theme of the pages. |
| `cloudpanel_error_pages_env` | `{}` | Languages and the rest of the pages' settings. |
| `cloudpanel_error_pages_default_codes` | `[502, 504, 413, 414]` | The codes every site gets a page for. |
| `cloudpanel_maintenance` | `false` | Show the maintenance page. Every run sets the switch to this value. |

The installer URL and its checksum (`cloudpanel_installer_url`, `cloudpanel_installer_sha256`), the reboot detection command and the error pages image and directory are in the reference. All variables: [cloudpanel in the reference](/infra-collection/reference/variables/#cloudpanel).

## Example

A CloudPanel host that is updated and checked every night, with fail2ban and CrowdSec, the first admin created on install and two sites in the health check. The `base` and `crowdsec` settings are explained under [Gotchas](#gotchas).

```yaml
- hosts: cloudpanel
  become: true
  roles:
    - role: noixdev.infra.base
      vars:
        base_unattended_upgrades: false
    - noixdev.infra.docker
    - noixdev.infra.fail2ban
    - role: noixdev.infra.crowdsec
      vars:
        crowdsec_lapi_port: 8081
    - role: noixdev.infra.cloudpanel
      vars:
        cloudpanel_admin_user: admin
        cloudpanel_admin_email: admin@example.test
        cloudpanel_admin_password: "{{ vault_cloudpanel_admin_password }}"
        cloudpanel_health_urls:
          - https://www.example.test/
          - https://shop.example.test/health
        cloudpanel_error_pages_env:
          LANGUAGES: en,de
          DEFAULT_LANGUAGE: en
```

## Install

Where `clpctl` does not exist, the role first checks that SSH runs on port 22 (`ansible_port` and the `base` role's `base_sshd_port`), because the installer turns on a firewall that opens port 22 only. It then installs what the installer needs, downloads CloudPanel's installer, checks it against `cloudpanel_installer_sha256` and runs it with `DB_ENGINE` and `SWAP` from the variables. The installer runs for several minutes and is removed right afterwards, whatever its result. The role then checks that the `cloudpanel` package is fully installed, because the installer reports success even when the package failed to configure.

The installer itself refuses a host without free ports 80, 443 and 3306, without a resolvable host name or with less than 6 GB free. When CloudPanel publishes a new installer, update both `cloudpanel_installer_url` and `cloudpanel_installer_sha256`; an installer that does not match the checksum never runs.

The role never runs the installer where CloudPanel exists. Besides `clpctl` it looks for two more signs: CloudPanel's home directory `/home/clp` and any state of the `cloudpanel` package in dpkg. If either is there without `clpctl`, it refuses and names what it found; check that server by hand. It also refuses a host where `clpctl` exists but the package `cloudpanel` is not fully installed (an earlier install or update did not finish): repair it on the host with `dpkg --configure -a` and `clp-update`, then run the role again.

### The first admin

With `cloudpanel_admin_user`, `cloudpanel_admin_email` and `cloudpanel_admin_password` the role creates the first admin with `clpctl user:add` right after a **fresh install**, never on an installed server. The name is "Admin Admin" and the time zone UTC; change both in CloudPanel afterwards. The user name may hold letters, digits, dots, dashes and underscores.

Without the three variables, finish CloudPanel's first-visit setup at `https://<host>:8443` right after the install. Until then anyone who can reach that port can create the admin.

## Updates

On every run, when `cloudpanel_update` is `true`:

1. **`clp-update`** updates CloudPanel itself. It is reported as changed when the CloudPanel version changed. The run also fails when it prints neither "up to date" nor "has been updated", because `clp-update` exits 0 even when its own upgrade failed.
2. A **simulated upgrade** (`apt-get --simulate dist-upgrade`) runs. If it would remove or downgrade packages, the run fails before anything is upgraded and names them: removing or downgrading packages on a customer server is a decision for its owner, not for the nightly run. A downgrade can come from CloudPanel's apt source, which is pinned at priority 1000 and so wins even over a newer installed version. Check the simulation (and `apt-cache policy <package>`) on the host, resolve it by hand (or hold a package) and run again.
3. **`apt-get dist-upgrade`** upgrades all packages, keeping changed configuration files, without `autoremove`. Old kernels therefore stay installed until you remove them.

### Reboot and compose projects

When `/var/run/reboot-required` exists after the updates, the role reboots (`cloudpanel_reboot`) and waits up to `cloudpanel_reboot_timeout` seconds for the host, then for nginx, the CloudPanel services, the database and every enabled PHP-FPM version. It reboots only after the updates of the same run: with `cloudpanel_reboot: false` or `cloudpanel_update: false` a required reboot is not taken, and the run shows an Ansible `[WARNING]` and sets the fact `cloudpanel_reboot_pending`, but does not fail. Reboot such a host yourself.

At the start of the run the role notes the compose projects that are running (`docker compose ls`). Right after that, the handlers of the roles before it in the play run: when the `docker` role changed `daemon.json`, Docker restarts here, and without live restore that stops the containers. After a reboot, an upgrade of a Docker package, or any restart of Docker during the run (its start time changed), the role runs `docker compose up -d --no-recreate` for each noted project: what is stopped is started, nothing is recreated.

- A project whose compose files are missing on the host (deleted, or inside another container, as with stacks that Portainer deployed) is skipped and named in a warning.
- Without the compose plugin (`docker compose version` fails) the role skips this step with a warning.
- Containers started with plain `docker run` are not compose projects; give them a restart policy.

### Health check

After the updates the Ansible controller requests every URL of `cloudpanel_health_urls` and, with `cloudpanel_ui_check`, the CloudPanel UI at `https://<cloudpanel_ui_host>:8443`. The UI certificate is not validated, because CloudPanel starts with a self-signed one; the certificates of your own URLs are. Redirects are not followed.

- `cloudpanel_health_timeout` is the time one URL may take in all. Each request waits at most 10 seconds (at most `cloudpanel_health_timeout` when that is smaller). A 5xx or no answer is asked again 5 seconds later, as long as another request still fits into the time: with the default of 60 seconds that is up to four requests. The URLs are checked one after another, so the whole check takes at most the timeout times the number of URLs.
- Any answer below 500, including 301, 403 and 404, passes: the check asks whether the server answers, not whether the page is the right one.
- A 5xx answer or no answer within the time fails the run and names the URL.

Use one or two representative URLs per important site, not every page, and use the **final URL** of each: since redirects are not followed, `https://example.test` answering 301 to `https://www.example.test/` passes even while the `www` site answers 502. Use `https://www.example.test/` in that case.

## Error pages

By default the role puts branded error pages in front of CloudPanel's nginx, with the same pages and settings as the error pages of the `traefik` role. The pages are exported **once** from `cloudpanel_error_pages_image` with Docker to static files in `cloudpanel_error_pages_dir` (`/var/www/noix-error-pages`) and served by nginx itself; no container keeps running. A new image, theme or environment exports them again, and only then is Docker needed. A page is about 190 KB per language and status code. The pages are in the theme `cloudpanel_error_pages_theme` and carry the languages of `cloudpanel_error_pages_env`.

With `cloudpanel_error_pages_enabled: false` the role leaves the error pages alone; it does not remove what an earlier run installed.

### Two tiers

| Tier | Codes | How a site gets it |
|---|---|---|
| Default | `cloudpanel_error_pages_default_codes`: `502, 504, 413, 414` | Automatically, for every site. |
| Full set | Every 4xx and 5xx | A site opts in. |

The default codes are the errors that **nginx itself** generates: PHP-FPM or a backend that is down (502, 504), a body or URL that is too large (413, 414). They are `error_page` lines at http level.

404 and 503 are deliberately not in the default. CloudPanel's PHP vhosts set `fastcgi_intercept_errors on`, so nginx would replace the 404, 422 or 503 that the application sends with its own page, and the application's pages (a CMS's 404, a JSON error of an API) would disappear. Keep the default codes to what nginx generates and do not add codes that applications answer themselves.

To give one site the page for every 4xx and 5xx, also for the application's own errors, add this line to the vhost in CloudPanel's vhost editor:

```nginx
include /etc/nginx/noix-error-pages-all.conf;
```

Put it in the server block that answers the requests: for PHP sites that is the one on port 8080, for static sites the main one. Where that server block has an `error_page` of its own for a code, the first one wins, so put the include below it.

### How the include gets into the vhosts

Each server block needs `include /etc/nginx/noix-error-pages.conf;`, which serves the page files. CloudPanel generates every vhost file from the vhost it stores in its own database (what the vhost editor shows and saves) and rewrites the file on many site actions. A hand edit of the vhost file alone would therefore be lost at the next change of the site. The role writes the include into CloudPanel's storage and into the file, in one step:

- **CloudPanel's system vhost templates**, which new sites copy.
- **Each existing site's vhost**, once. The line is added after every `server {`, with the line endings the vhost editor stored.

Before it changes anything for the error pages, the role runs `nginx -t` once. If that already fails, the run fails with `nginx config already invalid before error pages` and nginx's message: the cause is elsewhere, and nothing of the error pages is changed.

After the changes `nginx -t` runs again, and only then are the changes kept. This is all or nothing: if nginx rejects any vhost with the include (for example because the vhost already has a location of that name), or CloudPanel's database cannot be committed, **nothing** is patched, the files and the database are restored and the run fails naming the vhost. Repair that vhost in the vhost editor and run again. In the rare case that a vhost file cannot be written back (a full disk), the message names it: remove the include line from that file by hand before nginx is reloaded.

What you will see:

- **CloudPanel imports its system templates again every day (about 06:15) and on `clp-update`**, which removes the include from them. The nightly run adds it back and reports changed. A site created in between does not get the include until the next run, which adds it once.
- **A site whose include you removed in the vhost editor is respected.** The role records the sites that had the include; a recorded site without it counts as opted out. It is not changed again, but the run reports it (the fact `cloudpanel_error_pages_without`). nginx still redirects the default codes of such a site to the page location, which it does not serve, so nginx's own pages show. For a site that sends the request on to an application or a backend, the application or the backend can answer the redirect instead.
- If the role's record of the sites is missing while some sites already have the include, it patches nothing and reports every site without it. That happens when the record was lost (the host was rebuilt or moved), and also on a first run where someone had added the include to a site by hand. Add the include in the vhost editor to the reported sites that should have the error pages.
- The record keeps each site's id, domain and creation time, so a site that is deleted and created again under the same domain counts as new and gets the include.
- **System templates with an `error_page` of their own** (OwnCloud 12 and WHMCS today) are reported (the fact `cloudpanel_error_pages_template_overrides`). Where that line is at server level it replaces the default codes, so sites made from them may not get the default tier.
- Custom templates of your own are never changed. A site made from one gets the include on the next run.

### Language

Each page carries all its languages with a switch. nginx starts it in the browser's first language of the `Accept-Language` header, when the pages offer that language, and otherwise in the default language. Only the first language is looked at: a browser that lists `fr, de` gets the default language when `fr` is not offered, not German.

### Over plain HTTP

A request over plain HTTP with a URL that is too large (414) is answered before nginx knows the host name, so CloudPanel's catch-all server handles it, and that server closes the connection (`return 444`). Over HTTPS the page shows. Sites redirect HTTP to HTTPS anyway.

## Maintenance switch

`/usr/local/sbin/noix-maintenance` switches the 5xx pages that nginx generates between the error pages and a maintenance page, on every site of the server:

```sh
noix-maintenance on
noix-maintenance off
noix-maintenance status   # prints on or off
```

Sites that answer keep answering: only the errors nginx produces itself (a stopped PHP-FPM, an unreachable backend) show the maintenance page, so it fits a deployment or a restore where the sites are down. The page is served with the original status, for example 502, not 503. The script runs `nginx -t` first and changes nothing when it fails, then switches and reloads nginx. If the reload fails, it switches back and exits with an error.

**A manual `on` lasts only until the next run.** Every run sets the switch to `cloudpanel_maintenance`, which is `false` by default. For a maintenance window that spans a nightly run, set `cloudpanel_maintenance: true` and run the role.

## Gotchas

- **CrowdSec's Local API and port 8080.** CloudPanel's PHP vhosts listen on port 8080 on all addresses (the backend behind Varnish), and the `crowdsec` role's Local API defaults to `127.0.0.1:8080`. The two cannot bind together: whichever starts second fails. With PHP sites in place CrowdSec fails, and the run with it, before the `cloudpanel` role is reached; if CrowdSec wins the race after a reboot, nginx and every site stay down. With the `crowdsec` role on a CloudPanel host, set `crowdsec_lapi_port` to a free port such as 8081 (`ss -ltnp` shows what is taken).
- **Keys only, with `base`.** CloudPanel's installer enables password login and root login in `/etc/ssh/sshd_config`. The drop-in of the `base` role wins over it, so with `base` on the host SSH accepts keys only, and a CloudPanel user who relies on a password for SSH is locked out. Keep `base_sshd_hardening` on, and make sure your key works before the first run.
- **Port 22 must stay open.** The installer turns on CloudPanel's firewall (ufw) with port 22 open and no other SSH port. An SSH server on another port is cut off in the middle of the install. Run SSH on port 22, and keep that rule: the controller needs it on every run. CloudPanel manages the firewall rules in its UI; do not close 22 there. The database listens on all addresses and relies on that firewall; do not open port 3306.
- **Switch off unattended upgrades in `base`.** The installer turns the automatic upgrades off, and `base` turns them on again by default. They would then run next to the nightly run and can clash with it on the apt lock. The nightly run already upgrades everything, so set `base_unattended_upgrades: false` on CloudPanel hosts. Without it the second run after an install is also not unchanged, and no run is ever "unchanged" for long, because the automatic upgrades change packages in between. With it, the nightly run is the host's only update path: a run that keeps failing means no security updates, so treat a repeated failure as urgent.
- **The first admin's password is briefly visible.** `clpctl` takes it as an argument, so it shows in the process list for the second the command runs. The role hides it in its own output, including in error messages. It happens once, on a fresh install.
- **`clp-update` is CloudPanel's own mechanism.** It downloads its script without verifying the TLS certificate and runs it as root. The role cannot change that; weigh it before you run the role on hosts where this matters.
- **The role never rolls back.** An update that went wrong stays; read the failed step. A package upgrade that would remove packages is stopped beforehand, but an upgrade that fails halfway is not undone.
- **Old kernels are not removed.** The upgrade runs without `autoremove`; clean up by hand now and then.
- **Docker for the error pages.** The export needs Docker and a pull of the image from Docker Hub, on the first run and after a change of image, theme or environment. Hosts that were exported once do not need Docker on later runs.
- **Changes in CloudPanel's storage.** The role writes the vhost include into CloudPanel's database, which is not a public interface. If a CloudPanel version changes it, the step "Check the vhost changes" fails with the reason; the role does not guess.
- **The noix pages are not in `/home`.** `cloudpanel_error_pages_dir` must be outside `/home`, because CloudPanel's nginx does not follow the maintenance switch's links there.
