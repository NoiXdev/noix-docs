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

Pulsix answers with a one-line command and the token. Run the command on the host
as root and paste the token when the installer asks for it (what you type is not
shown):

```sh
curl -fsSL https://pulsix.example.com/install.sh | sudo sh -s -- \
  --manager pulsix.example.com:8444
```

The token is not part of the command on purpose: anything on a command line can be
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
**Enrol agent** on its **Agent** card, under *Connection & SSH*. The button shows
while the host has no agent and you may enrol agents. Its token is bound to that host
and used once: the agent joins the existing host, which keeps its name, zone,
inventory, variables and run history, and the host switches **Monitored** on.

### Options

| Option | When you need it |
|---|---|
| `--name` | Give the host a different name than the machine's own |
| `--server-name` | When the certificate name of your installation differs from the address the host dials — your administrator will tell you if it does |
| `--token-file <path>` | Installs without a prompt, for automated rollouts. The file must belong to root and be readable by nobody else (mode `0600` or `0400`) |
| `--token <token>` | Also installs without a prompt, but the token is then visible to other users of the host while the installer runs. Prefer `--token-file` |

Only Linux with systemd is supported today, on both 64-bit Intel/AMD and ARM.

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
(`systemctl disable --now pulsix-agent`) when the host is being retired. To
bring the machine back later, enrol it again from the host's **Agent** card: the new
agent joins the same host and its history.

A host keeps at most 128 reported facts. A fact name uses lowercase letters, digits
and underscores, up to 32 characters.

## What the agent measures

Besides the heartbeat and the facts, an enrolled agent runs the host's
[checks](/pulsix/user/monitoring/): processor, memory, disks and the services you
name. It receives them from Pulsix when it connects, applies a change within seconds
of you making it, and keeps measuring through a lost connection — up to 15 minutes of
readings are sent once it reconnects.

Nothing on the host is configured for this: which checks run, how often, and on which
hosts is decided entirely in Pulsix.

The agent itself does not judge what it measures — it only reports a number.
[Rules](/pulsix/user/rules-and-states/) turn that into *ok*, *warn*, *crit* or
*unknown*, and a sustained *warn* or *crit* opens an
[alert](/pulsix/user/alerting/).
