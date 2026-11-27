---
title: Agents
description: Install the Pulsix agent on a host, see which hosts report, and end an agent you no longer trust.
sidebar:
  order: 2.2
---

An **agent** is a small program that runs on a host and reports to Pulsix. It is
what makes a host *monitored*: it sends a heartbeat, so you can see the host is
alive, and it reports the host's facts — operating system, kernel, processor,
memory, addresses — which Pulsix turns into tags you can filter and group by.

A host does not need an agent to exist in Pulsix. Hosts you only run playbooks
against need nothing installed.

## Installing an agent

Open *Agents* and choose **Enrol agent**.

| Field | What it decides |
|---|---|
| **Zone** | Which zone a host created by this token lands in |
| **Host name** | The name a newly created host gets. Leave it empty and the agent's own host name is used |
| **Agents this token may enrol** | One token can bring in a whole batch of hosts — useful when rolling out to many machines at once |
| **Valid for** | How long the token can still be redeemed, in minutes |

Creating a token needs you signed in in the browser; an API token is refused, so an
agent roll-out cannot be scripted against the API.

Pulsix answers with a one-line command per system and the token. On Linux and
macOS, run the command on the host as root and paste the token when the installer
asks for it (what you type is not shown). Windows has its own command, described
under [Installing on Windows](#installing-on-windows):

```sh
curl -fsSL https://pulsix.example.com/install.sh | sudo sh -s -- \
  --manager pulsix.example.com:8444
```

The token is not part of the commands on purpose: anything on a command line can be
read by every other user of the host while it runs.

The command downloads the agent from your own Pulsix installation, checks the
download against the checksum Pulsix publishes beside it, writes the
configuration with the token, installs the service and starts it. Within a few
seconds the host appears in the list.

:::caution
The token is shown **once**. Pulsix stores only a fingerprint of it, so it
cannot show it to you again — create a new one if you lose it. Treat it like a
password: anyone holding it can enrol a host into your organization until it
expires or is used up.
:::

### Installing onto a host that already exists

*Agents → Enrol agent* always creates a new host, and an enrolment is refused if a
host with that name already exists. To attach an agent to a host you already added —
one you have been running playbooks against, say — open the host's page and use
**Enrol agent** on its **Agent** card, on its *Connection* tab. The button shows
while the host has no agent and you may enrol agents. Its token is bound to that host
and used once: the agent joins the existing host, which keeps its name, zone,
inventory, variables and run history, and the host switches **Monitored** on.

### Installing agents with a playbook run

To install agents on many existing hosts at once, run a playbook that installs the
agent — such as a role that reads `pulsix_agent_enroll_token` — from a job template
with **Enrol agents** switched on (see [Enrolling agents in a
run](/pulsix/user/playbooks-and-jobs/#enrolling-agents-in-a-run)). Pulsix then gives
each host of the run that has no agent yet its own single-use token, so nobody copies a
token by hand.

### Options

| Option | When you need it |
|---|---|
| `--name` | Give the host a different name than the machine's own. Without it the agent uses the host name, in lower case, without a trailing `.local`, with every character other than letters, digits and `-` replaced by `-` |
| `--server-name` | When the certificate name of your installation differs from the address the host dials — your administrator will tell you if it does |
| `--token-file <path>` | Installs without a prompt, for automated rollouts. The file must belong to root and be readable by nobody else (mode `0600` or `0400`) |
| `--token <token>` | Also installs without a prompt, but the token is then visible to other users of the host while the installer runs. Prefer `--token-file` |

Linux with systemd, macOS and Windows are supported, each on both 64-bit Intel/AMD
and ARM. On Windows the options are written `-Name`, `-ServerName`, `-TokenFile` and
`-Token`.

Two more options remove the agent instead of installing it: `--uninstall` and
`--keep-data` (Windows: `-Uninstall` and `-KeepData`); see [Removing the agent from a
host](#removing-the-agent-from-a-host).

### Upgrading the agent

Run the install command again on the host. The agent is replaced by the version your
Pulsix installation currently offers and restarted, on every system; on Linux the
service definition is refreshed as well. The agent keeps its identity, and the installer
does not ask for a token when it finds that identity on the host: it says it reuses it
and carries on. The same applies to installing again after an uninstall with
`--keep-data`. If the agent's certificate has expired, the agent cannot connect; run the
installer again with a new token from *Agents → Enrol agent* (`--token-file`, or
`-TokenFile` on Windows). An agent that was revoked keeps its certificate and does not
use a token, so remove it first without `--keep-data` (see [Removing the agent from a
host](#removing-the-agent-from-a-host)) and then install it with a new token. A token you
give on purpose is always written as before, and while the certificate is valid the
agent does not use it. The host's
*Version* on the *Agents* page shows the result. On
Linux, run the command once on every host that was installed before this change: it
also gives the agent access to the host's network interfaces, which the network
facts and the network check need.

### Installing on macOS

The command is the same as on Linux. Run it in Terminal on the Mac as a user who may
use `sudo`; the installer asks for the token, as above.

```sh
curl -fsSL https://pulsix.example.com/install.sh | sudo sh -s -- \
  --manager pulsix.example.com:8444
```

What it sets up:

| What | Where |
|---|---|
| The agent | `/usr/local/bin/pulsix-agent` |
| The service | a system-wide service named `dev.noix.pulsix-agent`, started at boot and restarted if it stops (`/Library/LaunchDaemons/dev.noix.pulsix-agent.plist`) |
| Identity and certificate | `/Library/Application Support/Pulsix` |
| Log | `/Library/Logs/Pulsix/agent.log` |

To check that it runs, look for the host in *Agents*, or on the Mac:

```sh
sudo launchctl print system/dev.noix.pulsix-agent
tail /Library/Logs/Pulsix/agent.log
```

The agent is not signed, so macOS may warn about it if you download the file in a
browser instead of using the command.

### Installing on Windows

Open **PowerShell as administrator** on the host and paste the Windows command from
the dialog. It has this form:

```powershell
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072; & ([scriptblock]::Create((irm https://pulsix.example.com/install.ps1))) -Manager pulsix.example.com:8444
```

The first part switches on a modern TLS version, which older Windows PowerShell does
not use by default. The command asks for the token and hides what you type, then
downloads the agent from your own Pulsix installation, installs it as the Windows
service **PulsixAgent** (display name "Pulsix agent"), and starts it. The service
starts automatically a little after boot and restarts five seconds after a failure.

| What | Where |
|---|---|
| The agent | `C:\Program Files\Pulsix\pulsix-agent.exe` |
| Identity, certificate and enrollment token | `C:\ProgramData\Pulsix` |
| Log | `C:\ProgramData\Pulsix\logs\agent.log` |

To check that it runs, look for the host in *Agents*, or in PowerShell:

```powershell
Get-Service PulsixAgent
Get-Content C:\ProgramData\Pulsix\logs\agent.log -Tail 20
```

The installer protects `C:\ProgramData\Pulsix` so that only SYSTEM and administrators
can read it, because the agent's private key lives there. For the same reason it
**refuses to use a folder that was already there** if it is not owned by SYSTEM or
Administrators, or holds an entry with another owner or extra access rights, and says
so. The agent applies the same check every time it starts and stops with an error in
the log instead of using such a folder. Look at what is in it, then delete the folder
and run the installer again (stop the service first if the agent is installed:
`Stop-Service PulsixAgent`). An agent that is deleted this way has to be enrolled again
with a new token.

## The agents list

*Agents* shows every agent in the organization:

- **Status** — *online* means a heartbeat arrived recently. An agent that stops
  reporting turns *offline* within about a minute and a half; the host itself
  may be fine and merely unreachable, so treat it as "no information", not as
  "the host is down".
- **Last seen**, **Version** — when the last heartbeat arrived, and which agent
  build sent it. An agent older than the manager's previous minor version shows an
  **Update required** badge; one newer than the manager shows **Newer than manager**.
  The same version as the manager, or the previous minor version, is fine and shows
  nothing. The agent keeps working either way; your administrator updates it as
  described in [Upgrades](/pulsix/admin/operations/#upgrades).
  Next to it a **Config current** or **Config outdated** badge shows whether the agent
  runs the monitoring configuration Pulsix expects for its host; hover it to see both
  versions. An agent picks up a changed configuration within moments, so *outdated*
  right after you edit a check is normal and clears on its own; one that stays outdated
  is not applying its configuration, so check that it is online and look at its log. An
  agent that has applied no configuration yet shows "none" as its version. No badge
  means Pulsix has not compared the two yet, for example right after the agent was
  enrolled or renewed its certificate, or the server was updated. The host's **Agent**
  card shows the same badge, and the two versions as text when they differ.
- **Certificate** — every agent holds a certificate valid for 90 days that it
  renews on its own well before expiry. You normally never look at this column;
  it turns orange when a certificate is close to expiring and something is
  keeping the agent from renewing.

A row opens the agent's host at its *Connection* section, where the **Agent** card
carries the same information. The row's **⋯** menu has *Open host* and *Revoke…*.

After the installation is restored from a backup, agents reconnect on their own. One
enrolled after the backup, or whose certificate expired since, has to be enrolled
again with a new token; see
[Restore a backup](/pulsix/admin/backups/#restore-a-backup).

## Pending tokens

A token that nobody has redeemed yet is listed under the agents, with how many
of its enrolments are used up and when it expires. *Withdraw*, in the **⋯** menu of
its row, ends it right
away — worth doing whenever a rollout finishes earlier than the expiry you set.

## Ending an agent

*Revoke…* in a row's **⋯** menu on the agents list, or **Revoke** on the host's Agent card, cuts the agent off
immediately: its certificate stops being accepted, its connection is closed, and
the host stops being monitored. The host, its history and its tags stay.

Revoking does not uninstall anything. The agent keeps running on the host and
keeps trying to reconnect, without success — remove the service there as well
when the host is being retired. To bring the machine back later, enrol it again from the host's **Agent** card: the new
agent joins the same host and its history.

### Removing the agent from a host

Run the uninstall with the same kind of command you used to install. It needs no
token and no manager address, and it asks for nothing. On Linux and macOS, as root:

```sh
curl -fsSL https://pulsix.example.com/install.sh | sudo sh -s -- --uninstall
```

On Windows, in PowerShell as administrator:

```powershell
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072; & ([scriptblock]::Create((irm https://pulsix.example.com/install.ps1))) -Uninstall
```

It stops the agent and removes the service, the program and the folder with the
agent's identity, certificate, configuration and (on Windows and macOS) log. Running
it on a host without the agent succeeds quietly.

To keep the identity folder, for example to install the agent again later and have it
keep its identity, add `--keep-data` (Windows: `-KeepData`). The next install then
reuses what is there.

On Windows the uninstall refuses a folder that other users can write to or that
contains a link, removes nothing, and tells you to check the folder and delete it by
hand (or to run it again with `-KeepData`). A folder that appears while the uninstall
runs is left alone.

If it refuses the program folder (`C:\Program Files\Pulsix`) of an agent installed by an
older version, run the install command once more: it sets the folder's permissions,
and the uninstall then goes through.

Removing the agent does not remove it from Pulsix: the host and the agent stay
registered, and the agent shows as offline. Revoke or delete it on the *Agents* page
(see above).

If you cannot run the command, for example because Pulsix is not reachable, remove
the agent by hand. On Linux:

```sh
sudo systemctl disable --now pulsix-agent
```

On macOS:

```sh
sudo launchctl bootout system/dev.noix.pulsix-agent
sudo rm /Library/LaunchDaemons/dev.noix.pulsix-agent.plist /usr/local/bin/pulsix-agent
sudo rm -r "/Library/Application Support/Pulsix" /Library/Logs/Pulsix
```

On Windows, in PowerShell as administrator:

```powershell
Stop-Service PulsixAgent
sc.exe delete PulsixAgent
Remove-Item -Recurse -Force "C:\Program Files\Pulsix", "C:\ProgramData\Pulsix"
```

A host keeps at most 128 reported facts. A fact name uses lowercase letters, digits
and underscores, up to 32 characters.

Some facts exist to tell hosts apart or to find related ones:

- `machine_uuid`: the machine's hardware UUID, on Linux and Windows. In a VM it
  is the UUID the hypervisor gave the VM. Containers do not report it.
- `macs`: the host's network hardware addresses.
- `pve_version`: the Proxmox VE version, only on a Proxmox VE node.

Pulsix uses them to link a guest to the node it runs on (see
[Proxmox VE](/pulsix/user/proxmox/)).

## What the agent measures

Besides the heartbeat and the facts, an enrolled agent runs the host's
[checks](/pulsix/user/monitoring/): processor, memory, disks and the services you
name. It receives them from Pulsix when it connects, applies a change within seconds
of you making it, and keeps measuring through a lost connection — up to 15 minutes of
readings are sent once it reconnects.

Nothing on the host is configured for this: which checks run, how often, and on which
hosts is decided entirely in Pulsix. The one thing you can keep on the host is a file of
secrets, such as a database password, that checks refer to by name; see [The
configuration file](/pulsix/reference/agent-configuration/#the-configuration-file-agentyaml).

The agent itself does not judge what it measures — it only reports a number.
[Rules](/pulsix/user/rules-and-states/) turn that into *ok*, *warn*, *crit* or
*unknown*, and a sustained *warn* or *crit* opens an
[alert](/pulsix/user/alerting/).
