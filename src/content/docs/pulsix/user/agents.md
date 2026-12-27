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
| The agent | `/Library/PulsixAgent/pulsix-agent`, owned by root |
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

:::note
The agent runs with full rights, so it must live where no other user can change it.
That is why `/Library/PulsixAgent` and everything above it belong to root, and the
agent checks this itself. Macs set up with an earlier version ran the agent from
`/usr/local/bin`, which other users may be able to write to. The host's **Agent** card
warns about such a Mac with "Re-run the install command…". Run the install command on
that Mac again (it needs no token): it moves the agent to `/Library/PulsixAgent` and
removes the old copy. Installing the signed package, described under [Rolling out to
Windows and Mac clients with a link](#rolling-out-to-windows-and-mac-clients-with-a-link),
does the same. The warning appears once the agent has reported again, which can take
up to six hours after you upgrade.
:::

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

## Rolling out to Windows and Mac clients with a link

The install command suits servers: it needs a shell, administrator rights and a pasted
token. For the notebooks and desktops of an organization's own staff, create a
**rollout link** instead. You send the link to the staff, for example by mail or on the
intranet. Each employee opens it without a Pulsix account, installs the agent with the
usual installer and connects the device with one click. Nothing is pasted, and nothing
connects without the employee's own yes.

Rollout links work for Mac clients once a release ships the signed macOS package; until
then the *Agents* page says that links become available with the signed installer.
Windows is not available yet. On Linux, keep using the install command above.

### Creating a link

On *Agents*, create a rollout link. You need permission to write hosts.

| Field | What it decides |
|---|---|
| **Name** | The link's name in your list. It is also the default tag of every device it brings in |
| **Name shown on the page** | What employees see as the organization's name on the rollout page. The internal name is never shown |
| **Zone** | Which zone the devices land in |
| **Tags** | Tags every device from this link gets. Default: `rollout=<name>` |
| **Device limit** | How many devices the link may enrol, up to 10 000. Devices you reject count against the limit too |
| **Valid for** | How long the link works, up to 365 days |
| **Devices need approval** | On by default. A new device waits on a list and is not monitored until someone approves it; see [Approving devices](#approving-devices) |
| **Probe other hosts** | Off by default. Lets the devices run checks against other hosts on their network, but only if the employee agrees on the device; see [Probing](#probing-other-hosts) |

Each link in the list shows its state, how many devices it enrolled (rejected ones
included) and how many are waiting for approval. **Copy** gives you the link's address
at any time. **Revoke** ends the link at once: nobody can use it any more. Devices it
already enrolled stay.

If the link's address does not reach your Pulsix installation from outside, your
administrator has to open it up; see [Rollout settings](/pulsix/admin/configuration/environment-variables/#rollout-links).
The *Agents* page says where links are served from.

### What employees do

1. They open the link in a browser. The page needs no login. It names the organization
   as you chose to show it and offers the installer for the visitor's system.
2. They download and run the **signed installer**. It is the same file for every
   organization and every link and carries no token, so a leaked installer enrols
   nothing. The one-time install needs administrator rights on the Mac. Where staff
   cannot get those rights, your IT department can deploy the installer to the Macs,
   and staff only connect. The installer sets up the agent as a background service,
   in an unconnected state, and the small *Pulsix Agent* app.
3. They go back to the page and choose **Connect this device**. The browser asks
   whether it may open "Pulsix Agent". After they allow it, a page opens on their own
   computer asking "Connect this device to *organization* at *server*?". Nothing
   connects until they choose **Connect**. If the link allows probing, the question
   says so as well.

The connect link works once and expires after ten minutes. If the page says it was
used or expired, start again from the rollout page.

**If nothing happens** after *Connect this device*, the browser or the Mac may have
blocked the hand-over. Copy the **connect string** from the rollout page, open the
*Pulsix Agent* app in Applications on the same Mac, and paste the string on the page it
opens. That page can only be used by the person signed in at that Mac, and only through
the app. It listens on that computer alone, at `http://127.0.0.1:8742/pair`.

An agent that is already connected refuses any further connection. If connecting
fails, the page says why. If it cannot reach the server's agent connection, your
administrator must make the agent port reachable; if the certificate does not match its
agent address, the administrator must fix the server's settings. Start again from the
rollout page afterwards.

### Devices from a link are clients

Every device a link enrols becomes a **client** host: a host that is not managed by
Pulsix, only monitored. It gets the link's zone and tags, and its name comes from the
device's own name (made safe, with a number added if the name is taken). A monitoring
group with the selector `rollout = <name>`, or `host.kind = client`, picks these devices
up.

### Approving devices

With **Devices need approval** on, a connected device appears under **Waiting for
approval** on the *Agents* page, with its name, its system, the time and the link it came
through. It reports its facts, but no check runs on it yet and it never acts as a
probing vantage point.

- **Approve** turns monitoring on; the device is then an ordinary client host.
- **Reject** disconnects the agent and removes the device, its certificate and the host.
  A rejected device still counts against the link's limit.

Operators, admins and owners can decide, and so can a member who holds the permission
**Approve waiting devices**, personally or through an access group, for example a viewer
who is the customer's IT contact (see [Access groups and
permissions](/pulsix/user/access-groups/)). They decide signed in, or
with their own personal API token, unless that token is limited to a role below their
own, or through their personal assistant token with the area *Waiting devices: approve*
(see [Assistant access](/pulsix/user/assistant-access/#create-an-assistant-token)).
Organization tokens, including organization assistant tokens, cannot. While a device waits, nobody can turn on
its monitoring or management by hand; approving is the only way.

To be told when devices wait, see [Devices waiting for
approval](/pulsix/user/notifications/#devices-waiting-for-approval).

### Probing other hosts

A device from a link does not check other hosts on its network unless two things are
true: the link has **Probe other hosts** on, and the employee said yes to the extra line
"This device will also check other hosts on your network" when connecting. The device
keeps that answer to itself, and the administrator's settings cannot switch it on
afterwards. A link without the setting never shows the line, and its devices never
accept probing work.

### A device whose connection lapsed

A Mac that stayed offline until its connection expired waits to be connected again
after a restart, and its page names the organization it was connected to. It can only
be connected again with a link of **the same server**; a link from anywhere else is
refused. To move it to another server, an administrator on that Mac runs:

```sh
sudo /Library/PulsixAgent/pulsix-agent pair --forget
```

After that, any connection link works. The command needs root and refuses on a Mac that
is still connected. Macs connected before this feature existed cannot be connected again
once their connection expires, until the administrator has run it. Delete the old host
in Pulsix once the Mac is connected again.

### What a leaked link can do

Whoever has the link can enrol devices into that one organization, as many as its limit
allows and only until it expires. It gives no access to Pulsix itself. With approval on,
nothing is monitored until a person approves, and you see the waiting devices and can
revoke the link. Keep **Devices need approval** on unless you trust everyone who may
receive the link, and give a link only the limit and validity it needs.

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
sudo rm /Library/LaunchDaemons/dev.noix.pulsix-agent.plist
sudo rm -r /Library/PulsixAgent "/Library/Application Support/Pulsix" /Library/Logs/Pulsix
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
