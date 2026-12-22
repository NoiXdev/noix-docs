---
title: Hosts and agents
description: Enroll agents with tokens and see how hosts are told apart and renamed, how offline detection works, what happens when the hub is down, and how to revoke a host.
sidebar:
  order: 4
---

A **host** is a Docker host that runs a Hortix agent. The **Agents** page lists them with their name, id, version, state and when they were last seen. Open a host to see its details, its jobs and its label problems.

In [all-in-one mode](/hortix/getting-started/installation/) the hub's own host is there from the start, under the name `local`. Further hosts run an agent that connects to the hub.

## Enroll a host

An agent proves itself to the hub with a one-time **enrollment token**. The steps are in [Installation](/hortix/getting-started/installation/#a-hub-with-agents-on-other-hosts). In short:

1. On **Agents**, choose **Add host**, enter the name, the number of uses and how long the token is valid, and create it. You can also run `hortix token create --max-uses 1 --ttl 24h` on the hub.
2. Start the agent on the new host with `HORTIX_HUB_URL`, `HORTIX_AGENT_NAME` and `HORTIX_ENROLL_TOKEN` set.

A token carries the secret and the fingerprint of the hub's certificate authority. The agent connects to the address in `HORTIX_HUB_URL` (the address the hub publishes for agents, default port 8443) and checks that it talks to the hub the token came from. It then generates its own key and receives a client certificate from the hub.

- In the web interface a token is valid for 5 minutes up to 30 days and can be used by 1 to 1000 agents. `hortix token create` accepts any positive lifetime and number of uses. Its defaults are 24 hours and 1 use.
- The token is shown once. **Enrollment tokens** on the Agents page lists every token with its uses, expiry and state (active, revoked, expired, used up) and the hosts that enrolled with it. Revoke a token to stop further enrollments. Hosts it already enrolled stay.
- An agent that is enrolled keeps its identity in its data volume. The token is only read at the first start. If the volume is lost, the host must enroll again, as a new host.
- Revoking a host also revokes the token it enrolled with, so that token cannot be used again.

The agent's certificate is valid for 90 days and is renewed automatically while the agent is connected. The hub's own certificate authority is valid for ten years.

## Names and ids

A host has an **id**, a UUID the hub assigns at enrollment, and a **name**. The name comes from `HORTIX_AGENT_NAME` and defaults to the container's host name, which for a container is a random string. Always set it. **Rename** changes the name in the web interface at any time. The id never changes.

The id is the folder an agent's archives are stored under. The name is only a label.

:::note[Current behaviour, may change in a later release]
A standalone agent and the command-line backup use an id of their own: a random UUID written to `agent-id` in the data directory, or `HORTIX_AGENT_ID` if you set it. An agent enrolled with a hub uses the UUID the hub issued instead. A host that moves from standalone to a hub therefore starts a new folder in the targets, and the archives in the old folder are no longer covered by retention.
:::

## Jobs of a host

The agent rescans its containers every minute and tells the hub the list of jobs. A job whose containers are gone shows as **Not in the latest inventory**, and its runs stay in the history. A job on two hosts is two jobs, one per host. Each has its own schedule, runs and archives.

The host's page lists **Label problems** for containers whose labels belong to no job, for instance because of an invalid job name.

## Encryption keys

:::note[New in 1.0.0-rc.2]
Encryption keys per host are new in `1.0.0-rc.2`. They need a hub on `1.0.0-rc.2`; a host that still runs `1.0.0-rc.1` gets them too, because the hub adds them to the policy it sends.
:::

Every archive is encrypted to the hub's keys. A host can have keys of its own as well, for instance one key per customer whose host this is. On the host's page, the section **Encryption keys** lists:

- the hub-wide keys, marked **All hosts**, which cannot be changed here;
- the keys of this host. Keys from the [config file](/hortix/reference/configuration/#encryptionagents) are marked **Managed by config** and are read-only. Keys that an admin adds on this page can be removed again, after a confirmation.

Archives of this host are encrypted to these keys as well as the hub's keys. Archives made before a change keep the keys they were made with.

Only admins add or remove keys. Viewers can read the list. The rules:

- On the host's page you can add up to 32 keys, one per line. A key that is already in the list is skipped.
- The keys must be X25519 keys (`age1...`). Post-quantum keys (`age-keygen -pq`) are refused for hosts, because they cannot be combined with the hub's key.
- An online host receives the change right away, an offline one when it reconnects; it applies from the next archive. Nothing is re-encrypted.
- Revoking a host removes its keys, and its name becomes free for another host. If the host has an entry in `encryption.agents`, remove that entry when you revoke the host (see below).
- Each archive records the keys it was encrypted to. The run's detail shows them under **Encrypted to**, and `hortix archive inspect` prints them as `Recipients:`. Archives from before this feature show "not recorded".

Keys in the config file are tied to a host by its name. A host that enrolls under a name before the real host does gets that name's keys, until the name is no longer unique: then neither host gets them, and each host's page shows the problem "encryption keys from the config file match more than one host named `<name>`; rename the hosts". So enroll the customer's host first, then add its entry to the config file, and look at the host's page to see that the keys are there.

When you revoke a host, remove its entry from `encryption.agents` (or rename the entry) and reload. A revoked host no longer gets the keys, but the entry stays tied to the name. Names are not unique: they default to the host name, and two customers can easily both have a host called `web01`. The next host that enrolls under that name, or is renamed to it, would get the first customer's keys on its archives.

The hub writes a line to its log when the keys of a config entry change hands:

- when a host starts getting an entry's keys, after it enrolls, after a rename, or after its namesake is revoked: "host `<name>` now gets the encryption keys of its config entry";
- when an enrollment or a rename makes a name ambiguous, a warning with the problem text above;
- at start and on every reload, a line for each entry that matches no host, for instance because of a typo in the name.

## Online, offline and the hub being down

The hub tracks each agent's connection. A host that has had no connection for more than five minutes is **offline**. It appears under **Offline hosts** on the overview, an `agent_offline` notification is sent, and `agent_online` follows when it is back. Time is counted from the later of the agent's last contact and the hub's own start, so a hub restart does not make every host look offline.

An offline host does not stop working:

- The agent keeps the last policy it received, sealed on disk, and runs its schedule from it. This includes targets, retention and the credentials it was released.
- It stores the results of its runs and delivers them to the hub when it is back.
- It cannot receive new policies, **Run now** requests or restores. **Run now** and a restore to an offline host are refused with an "agent offline" error.

The hub judges a host's schedule only after the host has been connected for a couple of minutes, so that results queued during an outage have arrived first.

## Revoking a host

**Revoke** on a host's page cuts it off from the hub. The hub rejects its connection, leaves its jobs out of the metrics and stops alerting about it. It cannot be undone. The host's archives stay in the targets.

:::note[Current behaviour, may change in a later release]
A revoked agent is not stopped. It keeps running its cached policy and keeps trying to reconnect, and the hub keeps rejecting it. To stop a revoked host from making backups, stop the agent container yourself. In all-in-one mode, revoking the embedded `local` host has the same effect.
:::

To reuse the machine, remove the old agent's data volume and enroll it again with a new token. It then appears as a new host.

If the revoked host had keys in the config file, remove its `encryption.agents` entry, unless the same customer's host takes over the name. See [Encryption keys](#encryption-keys).

## Standalone agents

An agent without `HORTIX_HUB_URL` runs standalone. It reads everything from a [config file](/hortix/guide/config-as-code/): the targets, policies, credentials and `encryption.recipients`. At least one recipient is required, because without a hub there is no hub key. A standalone agent has no web interface, no notifications and no central view. It writes the result of each run to its log as a line of JSON. Use `hortix keygen` to create an age key for the recipient.

A standalone agent needs at least one policy in the file. The policy marked as default applies to every job. There are no per-job assignments. Send `SIGHUP` to the agent to reload the file.
