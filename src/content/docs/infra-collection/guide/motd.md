---
title: motd
description: The motd role writes a login banner to /etc/update-motd.d with a title, your own lines and system information, and removes stock snippets.
sidebar:
  order: 20
---

The `motd` role replaces the stock login messages with one managed banner in `/etc/update-motd.d/`. It runs on Ubuntu hosts that print the snippets of that directory at login.

## What it does

- Removes the snippets listed in `motd_remove_snippets`.
- Writes one executable snippet, `/etc/update-motd.d/05-noix-managed` (`motd_filename`). The number puts it near the top, after Ubuntu's `00-header`.

## The banner

The snippet prints, in this order:

1. The title (`motd_title`, default `managed by noix`).
2. Your lines (`motd_lines`), one per line.
3. System information, unless `motd_sysinfo` is `false`: host name, OS, uptime, load, memory and the root disk. A containers line (the count and the names) appears only when the `docker` CLI exists, `docker.service` is active (on a host with systemd) and the daemon answers within a few seconds. On a host without Docker, or with a stopped daemon, the line is left out and nothing is printed to stderr.

The title and the lines are data. They are printed verbatim and never executed: `$`, backticks and quotes in them mean nothing to a shell.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `motd_enabled` | `true` | Write the banner; `false` removes it. |
| `motd_filename` | `05-noix-managed` | File name in `/etc/update-motd.d/`. |
| `motd_title` | `managed by noix` | First line. |
| `motd_lines` | `[]` | Further lines, printed verbatim. |
| `motd_sysinfo` | `true` | Print the system information. |
| `motd_remove_snippets` | see below | Snippets that the role removes. |

All variables: [motd in the reference](/infra-collection/reference/variables/#motd).

## Example

```yaml
- hosts: servers
  become: true
  roles:
    - role: noixdev.infra.motd
      vars:
        motd_title: Staging, handle with care
        motd_remove_snippets: [10-help-text, 50-landscape-sysinfo, 50-motd-news, 05-old-banner]
        motd_lines:
          - "Contact: ops@example.com"
          - 'Backups: nightly, $HOME is not expanded here'
```

## Removed snippets

By default the role removes Ubuntu's `10-help-text`, `50-landscape-sysinfo` and `50-motd-news`, which the banner's system information replaces. Banners that earlier setups left in the directory stay until you list their file names too, for example `05-old-banner`. Setting the variable replaces the default list, so repeat the three stock names you still want removed, or set it to `[]` to keep every stock snippet. A name that does not exist is skipped.

## Gotchas

- **`motd_enabled: false` removes only the managed file.** The stock snippets that were removed earlier do not come back; reinstall the package that owns them if you want them again.
- **Changing `motd_filename` leaves the old file behind.** The role only knows the current name. Add the old name to `motd_remove_snippets`, or the old banner keeps printing next to the new one.
- **Setting `motd_remove_snippets` replaces the default list.** Include the stock names you still want removed.
- **A stopped Docker daemon stays stopped.** With `docker.service` stopped and `docker.socket` still listening, any `docker` call would start the daemon again, at every login. The banner does not call `docker` then and leaves the containers line out. Docker that does not run as `docker.service` (a snap, for example) shows no containers line either.
