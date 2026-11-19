---
title: pulsix_agent
description: The pulsix_agent role installs the Pulsix agent on a host, enrolls it with a token, and can remove Netdata, the Zabbix agent and the Checkmk agent once it is connected.
sidebar:
  order: 7.5
---

The `pulsix_agent` role installs the Pulsix agent on a host and keeps it running. The agent connects out to the Pulsix manager; the host needs no open port for it. The role can also remove other monitoring tools from the host, but only after it has proven that the agent is connected.

Supported: Ubuntu 24.04 and 26.04 on `x86_64` and `aarch64`, with systemd. On any other host the role stops before it changes anything.

## What it does

- Checks the settings: a manager address as `host:port` (an IPv6 host in brackets, `[2001:db8::1]:8444`), a release number without a leading `v`, and a valid `pulsix_agent_remove` list.
- Downloads the agent binary of `pulsix_agent_version` to `/usr/local/bin/pulsix-agent`. The file `<download url>.sha256` next to it must hold a SHA-256; the binary is checked against it before it is used.
- Writes `/etc/pulsix/agent.env` (`0600`) and the `pulsix-agent` systemd unit, then enables and starts the agent.
- Enrolls a host that has no identity yet (no `/etc/pulsix/agent.crt`) and waits up to `pulsix_agent_enroll_timeout` seconds for its certificate. A host that already has an identity needs no token.
- Lets the agent run for 10 seconds and checks that it stayed active without restarting.
- If you ask for it, proves the connection and removes the tools you listed (see below).

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `pulsix_agent_manager_addr` | required | The manager's agent endpoint, `host:port`. |
| `pulsix_agent_server_name` | `""` | The name in the manager's certificate, when it differs from the host you dial. |
| `pulsix_agent_name` | `""` | Agent name; empty uses the host name. |
| `pulsix_agent_version` | pinned release | Agent release, for example `0.1.0-rc.4`. |
| `pulsix_agent_download_url` | GitHub release | Where the binary comes from; `<url>.sha256` must sit next to it. May use `{{ pulsix_agent_arch }}` (`amd64` or `arm64`). |
| `pulsix_agent_enroll_token` | `""` | A token shared by several new hosts. Pass at run time. |
| `pulsix_agent_enroll_tokens` | `{}` | Tokens by inventory host name. Pass at run time. |
| `pulsix_agent_enroll_timeout` | `120` | Seconds to wait for a new agent's certificate. |
| `pulsix_agent_remove` | `[]` | Tools to remove: any of `netdata`, `zabbix_agent`, `checkmk_agent`. |

All variables: [pulsix_agent in the reference](/infra-collection/reference/variables/#pulsix_agent).

## Example

```yaml
- hosts: all
  become: true
  roles:
    - role: noixdev.infra.pulsix_agent
      vars:
        pulsix_agent_manager_addr: pulsix.example.test:8444
```

## Tokens

An enrollment token (`pxa1.…`) is passed at run time. There are two kinds:

- **A shared token for new hosts.** Create it in Pulsix and use it for the hosts that Pulsix does not know yet. Pass it as `pulsix_agent_enroll_token`; every new host in the run enrolls with it, up to the number of agents the token may enroll.
- **A per-host token for hosts Pulsix already knows.** Copy it from the host's Agent card in Pulsix and pass it in `pulsix_agent_enroll_tokens`, keyed by the inventory host name. It is used once. It wins over the shared token. An empty entry falls back to the shared token.

Either kind expires after the time you chose when you created it.

```bash
ansible-playbook agents.yml -e @tokens.yml
```

with `tokens.yml` containing:

```yaml
pulsix_agent_enroll_token: pxa1.…
pulsix_agent_enroll_tokens:
  web-1.example.test: pxa1.…
```

Spaces and a trailing newline around a token (from a file or `-e`) are ignored. A token must start with `pxa1.`.

After the agent has enrolled, the role removes the token from `/etc/pulsix/agent.env` and restarts the agent once, so that neither the file nor the running process holds it. If the agent does not start or the host does not enroll in time, the role removes the token, stops the agent and fails the run; a token that was used up or has expired needs a new one.

When the rollout is done, withdraw the shared token in Pulsix. Hosts that are enrolled do not need it, and a token that stays valid lets anyone who finds it enroll a host.

## Removing other tools

Removal is opt-in. Name the tools in `pulsix_agent_remove`:

```yaml
pulsix_agent_remove:
  - netdata
  - zabbix_agent
  - checkmk_agent
```

For each tool the role stops and disables its services, purges its packages (also packages that were removed and left their configuration behind), and deletes its files, package sources, user and group. **This cannot be undone**: the tool's configuration, collected data and logs are deleted, and the role cannot restore them. Copy anything you want to keep before the run.

| Tool | What is removed |
|---|---|
| `netdata` | The `netdata` service and updater timer, the `netdata*` packages, `/opt/netdata`, `/etc/netdata`, `/var/lib/netdata`, `/var/cache/netdata`, `/var/log/netdata`, program files, its updater cron job, its package source and keyring, and the `netdata` user and group. |
| `zabbix_agent` | The `zabbix-agent` and `zabbix-agent2` services and packages (and `zabbix-agent2-plugin-*`), their configuration files and directories, and their logs. When no other Zabbix package is left: also `zabbix-release`, the Zabbix package sources, `/etc/zabbix`, `/run/zabbix` and the `zabbix` user and group. |
| `checkmk_agent` | The `check-mk-agent` package, its socket and units, `/usr/lib/check_mk_agent`, `/etc/check_mk`, `/var/lib/check_mk_agent`, `/var/lib/cmk-agent`, the `cmk-agent-ctl` program and its daemon, and the `cmk-agent` user and group. |

Three rules keep a removal from breaking other things:

- **A shared Zabbix host keeps the shared parts.** If any other `zabbix-*` package is still on the host, in any state other than not installed, the shared configuration (`/etc/zabbix`), the package sources, `zabbix-release` and the `zabbix` user stay. This includes a Zabbix server that was removed but kept its configuration files, and a `zabbix-sender` or `zabbix-get` that someone installed by hand. `zabbix-release` itself does not count as another Zabbix package. A `zabbix-sender` or `zabbix-get` that apt installed on its own as a dependency of the agent is removed with it.
- **Packages that depend on a tool stay.** If purging a tool's packages would also remove another package that depends on them (a package of your own that pulls in `zabbix-agent`, for example), or would install or upgrade one to keep its dependencies met, the run stops before that purge and names those packages. Decide about them, then run the role again.
- **With a running xinetd, the Checkmk agent's entry is removed and xinetd is reloaded**, so that port 6556 stops answering.

Dependencies that those tools pulled in stay on the host; the role does not run `apt autoremove`. The only exceptions are the `zabbix-sender` and `zabbix-get` helpers above.

In check mode (`--check`) nothing is removed. The run prints, for each tool, the services, packages, paths and user it would remove.

## The connection proof

Before anything is removed, the role proves that the agent works:

1. The agent is enrolled and stayed active for 10 seconds without restarting.
2. The agent process holds an established connection to the manager's port. The role waits up to a minute for it.
3. That same connection is still there 30 seconds later.
4. In those 30 seconds the agent logged neither `agent stream failed` nor `the manager refused this agent's certificate`.

**If any step fails, the run stops and removes nothing.** The message says which step failed; look at `journalctl -u pulsix-agent` on the host, fix the cause and run the role again. Without `pulsix_agent_remove`, the connection steps do not run. The proof needs the `ss` command; the role installs `iproute2` if it is missing.

## Enrolling again

An agent keeps its identity in `/etc/pulsix`. To enroll a host again (for example after you deleted it in Pulsix), delete the certificate and run the role with a new token:

```bash
sudo rm /etc/pulsix/agent.crt
ansible-playbook agents.yml -e @tokens.yml
```

## Limits

- Ubuntu 24.04 and 26.04 only, on `x86_64` and `aarch64`.
- The role never edits `/etc/pulsix/agent.yaml`. Settings you keep there stay as they are.
- Tools that run in containers are not touched; only packages and files on the host are removed.
- Removing the role from your playbook does not uninstall the agent.

## Gotchas

- **Never store tokens in your inventory or repository.** Pass them with `-e` and keep them out of version control.
- **Tokens are used up and expire.** A per-host token is used once, a shared one for as many agents as you allowed, and both only until they expire. Create them right before the run.
- **Withdraw the shared token** in Pulsix when the rollout is done.
- **Test removal on one host first.** It deletes data and cannot be undone.
