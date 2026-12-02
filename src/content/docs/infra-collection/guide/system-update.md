---
title: system_update
description: The system_update role brings all packages of an Ubuntu host up to date, holds packages for the run, reboots when the host asks for it and reports what changed.
sidebar:
  order: 1.5
---

The `system_update` role brings **all** packages of a host up to date and reboots it when the system asks for it. It is meant for a scheduled run, one host at a time, and ends with one line per host that says what happened.

It works next to the [`base`](/infra-collection/guide/base/) role, not instead of it. `base` turns on unattended-upgrades, which installs security updates every day on its own. `system_update` installs everything else in a window that you choose. It changes no setting of `base` or of unattended-upgrades.

## What it does

In this order:

1. Updates the package lists.
2. Holds the installed packages of `system_update_hold` that are not held yet.
3. Upgrades the packages (`system_update_upgrade`).
4. Removes packages that nothing needs any more (`system_update_autoremove`).
5. Releases the packages it held itself, also when the upgrade failed. A package that you held before stays held.
6. Reboots when `/var/run/reboot-required` exists and `system_update_reboot` is on. A reboot that was already pending before the run counts too.
7. Waits until the host answers again and, when Docker was running before, until Docker does.
8. Reports.

A second run without new packages changes nothing. If unattended-upgrades holds the locks of apt and dpkg, the role waits up to `system_update_lock_timeout` seconds.

A run that was stopped while it held packages leaves a list of them in `/var/lib/noixdev-infra-system-update.holds`. The next run releases them first.

## Playbook

```yaml
- hosts: all
  become: true
  serial: 1
  max_fail_percentage: 0
  roles:
    - role: noixdev.infra.system_update
```

Set `serial: 1` (or a small number) together with `max_fail_percentage: 0` in the playbook; the role does not do it. A host that does not come back then stops the run before the next one is touched.

## The report

```text
system_update: 12 packages upgraded, 2 new, rebooted
system_update: 3 packages upgraded, reboot pending (system_update_reboot is false): linux-image-6.8.0-90-generic
system_update: 0 packages upgraded
```

The lists of upgraded, new and removed packages follow when there are any. A pending reboot that you switched off is not a failure. The line is also in the fact `system_update_report`, for a notification of yours.

**Check mode** (`--check`) reports what would be upgraded. It refreshes the package lists, as `apt update` does, and changes nothing else: it installs, holds and reboots nothing.

## The host that runs Ansible

The host that the run itself comes from, such as the server with your Ansible scheduler or its worker, must not reboot or restart its own Docker in the middle of the run. Turn the reboot off there and hold the Docker packages:

```yaml
# host_vars of that host
system_update_reboot: false
system_update_hold:
  - docker-ce
  - docker-ce-cli
  - containerd.io
  - docker-buildx-plugin
  - docker-compose-plugin
```

Update Docker and reboot that host by hand, or from another controller.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `system_update_upgrade` | `dist` | `dist` may add and remove packages, as a new kernel needs. `safe` (or `yes`) removes none. Anything else is refused. |
| `system_update_autoremove` | `true` | Remove packages that nothing needs any more, old kernels among them. |
| `system_update_hold` | `[]` | Package names, without version and architecture. A name that is not installed is skipped. |
| `system_update_reboot` | `true` | `false` never reboots and reports the pending reboot. |
| `system_update_reboot_timeout` | `900` | Seconds for the reboot, and then for Docker. |
| `system_update_wait_for_docker` | `true` | Wait for Docker after a reboot, when it ran before. |
| `system_update_lock_timeout` | `600` | Seconds to wait for the locks of apt and dpkg. |

`system_update_reboot_command` and `system_update_boot_time_command` exist for the role's own tests only. Leave them empty.

## Gotchas

- **A held package does not stop service restarts.** After an upgrade, needrestart may restart services that use an upgraded library. Ubuntu's configuration leaves Docker out of that. Holding the Docker packages only prevents the restart that their own upgrade causes.
- **Docker upgrades restart containers.** Without a hold, a new `docker-ce` or `containerd.io` restarts the containers on that host.
- **`dist` may remove packages** when a new version conflicts with them. The report names them. Use `safe` where that must not happen; new kernels then stay behind.
- **Hold packages that belong together in one list**, such as a server and its client package. Packages that depend on a held one may stay behind as well.
