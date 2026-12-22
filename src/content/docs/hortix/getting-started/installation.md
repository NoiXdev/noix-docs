---
title: Installation
description: Run Hortix on one Docker host with Docker Compose, create the first admin and save the encryption key, then add more hosts with their own agents.
sidebar:
  order: 2
---

This page installs Hortix on one Docker host in **all-in-one** mode: the hub and an agent for this host run in one container. Further down it shows how to run a hub with agents on other hosts.

You need:

- a host with Docker and Docker Compose, on Linux (`amd64` or `arm64`);
- an S3-compatible bucket with an access key (Amazon S3, MinIO, Backblaze B2 and similar);
- room on the host's disk for one archive at a time. The agent builds each archive in its data volume before it uploads it, and a run fails if less than 1 GiB is free there.

:::caution[Release candidate]
The image is `noixdev/hortix:1.0.0-rc.2`. A release candidate never moves the `latest` tag, so always use the version tag shown here.
:::

## Install on one server

1. **Create a directory with a `.env` file** that holds the key sealing what the hub stores: S3 and SFTP logins, credentials, notification channel secrets, the hub's own private encryption key, the key of its internal certificate authority and two-factor secrets.

   ```sh
   mkdir hortix && cd hortix
   echo "HORTIX_SECRET_KEY=$(openssl rand -hex 32)" > .env
   ```

   Keep a copy of this file somewhere safe. Without the key the hub can no longer open any of these.

2. **Save this as `compose.yaml`** in the same directory:

   ```yaml
   services:
     hortix:
       image: ${HORTIX_IMAGE:-noixdev/hortix:1.0.0-rc.2}
       command: all-in-one
       restart: unless-stopped
       stop_grace_period: 2m
       ports:
         - "8080:8080"
       environment:
         HORTIX_SECRET_KEY: ${HORTIX_SECRET_KEY}
       volumes:
         - /var/run/docker.sock:/var/run/docker.sock
         - hortix-data:/var/lib/hortix

   volumes:
     hortix-data:
   ```

   The long `stop_grace_period` is deliberate. A running backup may have stopped one of your containers (`hortix.stop`), and it must be allowed to start it again before Hortix is killed.

3. **Start it and read the setup token** from the log:

   ```sh
   docker compose up -d
   docker compose logs hortix | grep setup_token
   ```

4. **Open `http://<host>:8080`.** The setup page asks for the token and creates the first admin account. Sign in with it. The password needs at least 10 characters.

5. **Save the hub's private key** (see [Keep the keys](#keep-the-keys) below). Open **Encryption key** and choose **Show hub private key**.

6. **Create a target and a policy.** Open **Targets** and create an S3 target with the endpoint, region, bucket, access key and secret key. Then open **Policies** and create a policy with a schedule such as `0 3 * * *`, that target and a retention. The first policy you create becomes the default policy.

   For a self-hosted S3 such as MinIO, enter its address as the endpoint, without `https://`, and turn on **Use path-style addressing**. Without TLS, also turn on **Allow plain HTTP (insecure)**. Leave the endpoint empty for Amazon S3, or enter `s3.<region>.amazonaws.com`.

7. **Label a container.** In its Compose file:

   ```yaml
   services:
     app:
       image: my-app
       labels:
         hortix.job: my-app
         hortix.volumes: uploads
   ```

   `hortix.volumes` names the volumes to back up. Recreate the container with `docker compose up -d`. [Your first backup](/hortix/getting-started/first-backup/) takes it from here.

Schedules run in UTC unless you set a time zone. To run `0 3 * * *` at 03:00 local time, add `HORTIX_AGENT_TIMEZONE: Europe/Berlin` (or your own zone) to the `environment` of the service. [Policies and retention](/hortix/guide/policies-and-retention/) has the details.

### Web address and TLS

The web interface listens on plain HTTP. Put a reverse proxy in front of it for TLS. Once the hub is reachable at an `https` address, tell it:

```yaml
    environment:
      HORTIX_HUB_PUBLIC_URL: https://hortix.example.com
```

The session cookie then becomes `Secure`, and a browser on plain `http` drops it. Open the web interface only at that address from then on. Without `HORTIX_HUB_PUBLIC_URL` the cookie works over plain HTTP. The public URL also becomes the link in e-mails and webhooks.

## Keep the keys

Two secrets decide whether you can ever get your data back.

**`HORTIX_SECRET_KEY`** is the hub's master key. It seals everything the hub stores in its database: the hub's own private age key, the key of its certificate authority, the logins of your S3 and SFTP targets, the database credentials, the secrets of notification channels and the two-factor secrets. If you lose it, the hub cannot open any of these. You would set the hub up again, enter the targets and credentials again and re-enroll every agent. Back up the `.env` file.

**The hub private key** is what opens your archives. Every archive is encrypted to the hub's public key, so only its private half can decrypt them. The web interface shows that private half exactly once:

1. Open **Encryption key** and choose **Show hub private key**.
2. Store the key offline, for example in a password manager or on paper.

If the hub is lost, this copy is the only way to read your archives, unless you also encrypted to a key of your own. You can add recipients so that archives open with a key you hold, independent of the hub. [Security](/hortix/guide/security/#the-keys-and-their-backup) describes how, and [Manual restore](/hortix/guide/manual-restore/) shows how an archive is opened with such a key.

:::danger
Anyone who has the hub private key can decrypt every archive made for it. Keep it offline and out of the same place as the archives.
:::

## A hub with agents on other hosts

To back up several Docker hosts from one web interface, run the hub on one host and an agent on each of the others. The hub needs two ports: `8080` for the web interface and `8443` for the agents.

Port `8443` carries each agent's connection with mutual TLS under the hub's own certificate authority. Publish it directly. Do not put a TLS-terminating proxy in front of it. The hub's certificate names the address agents dial, so set it:

```yaml
services:
  hub:
    image: ${HORTIX_IMAGE:-noixdev/hortix:1.0.0-rc.2}
    command: hub
    restart: unless-stopped
    ports:
      - "8080:8080"
      - "8443:8443"
    environment:
      HORTIX_SECRET_KEY: ${HORTIX_SECRET_KEY}
      HORTIX_HUB_GRPC_PUBLIC_ADDR: hortix.example.com:8443
    volumes:
      - hortix-data:/var/lib/hortix

volumes:
  hortix-data:
```

The hub's `command` is `hub`. It has no embedded agent and needs no Docker socket. Set up the first admin and save the key as above. Then add a host:

1. In the web interface open **Agents** and choose **Add host**. Enter the host's name, how many agents may enroll with the token (usually 1) and how long it stays valid. The dialog shows the token once, together with a Compose snippet for the new host. On the hub's host, `docker compose exec hub hortix token create` creates a token too.
2. On the new host, save this as `compose.yaml`. Use the token from the dialog:

   ```yaml
   services:
     agent:
       image: ${HORTIX_IMAGE:-noixdev/hortix:1.0.0-rc.2}
       command: agent
       restart: unless-stopped
       stop_grace_period: 2m
       environment:
         HORTIX_HUB_URL: hortix.example.com:8443
         HORTIX_AGENT_NAME: web-1
         HORTIX_AGENT_TIMEZONE: Europe/Berlin
         HORTIX_ENROLL_TOKEN: ${HORTIX_ENROLL_TOKEN:-}
       volumes:
         - /var/run/docker.sock:/var/run/docker.sock
         - hortix-agent-data:/var/lib/hortix

   volumes:
     hortix-agent-data:
   ```

3. Start the agent once with the token:

   ```sh
   HORTIX_ENROLL_TOKEN=hxa1.… docker compose up -d
   ```

The agent keeps its identity in its data volume. Later starts need no token. The host appears under **Agents** and its labelled containers show up as jobs. [Hosts and agents](/hortix/guide/hosts-and-agents/) covers tokens, names, offline detection and revoking a host.

## Next steps

- [Your first backup](/hortix/getting-started/first-backup/): label a container, run it and find the archive.
- [Storage targets](/hortix/guide/storage-targets/): S3 and SFTP in detail.
- [Config as code](/hortix/guide/config-as-code/): declare targets, policies and users in a file instead of the web interface.
