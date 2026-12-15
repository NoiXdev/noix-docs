---
title: Your first backup
description: Label a container with a database and a volume, run its job by hand, and find the encrypted archive in your bucket.
sidebar:
  order: 3
---

This page assumes you finished [Installation](/hortix/getting-started/installation/): Hortix runs, and you created an S3 target and a policy. Now you back up one small application with a database and a volume.

## Label the containers

A job is every container that carries the same `hortix.job` label. This Compose file defines a job called `shop` from two containers: a PostgreSQL database and a web container with an uploads volume.

```yaml
services:
  shop-db:
    image: postgres:17
    environment:
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: change-me
      POSTGRES_DB: shop
    labels:
      hortix.job: shop
      hortix.db: postgres
      hortix.db.user-env: POSTGRES_USER
      hortix.db.password-env: POSTGRES_PASSWORD
    volumes:
      - shop-db-data:/var/lib/postgresql/data

  shop-web:
    image: my-shop-web
    labels:
      hortix.job: shop
      hortix.volumes: uploads
      hortix.exclude: "cache/**"
      hortix.stop: "true"
    volumes:
      - uploads:/srv/uploads

volumes:
  uploads:
  shop-db-data:
```

- `hortix.job: shop` puts both containers into one job and one archive.
- `hortix.db: postgres` dumps the databases of that container. `hortix.db.user-env` and `hortix.db.password-env` name the environment variables of the container that hold the login. Hortix reads them from the container, so the password never appears in a label. For the `postgres` and `mysql` images, the labels can be left out: Hortix then uses the image's own variables (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `MYSQL_ROOT_PASSWORD`).
- `hortix.volumes: uploads` backs up the volume mounted into this container as `uploads`. Its Compose project prefix is added for you.
- `hortix.exclude` leaves matching paths out of the copy, and `hortix.stop` stops the container while its volume is copied, so files are not written during the copy.

Recreate the containers with `docker compose up -d`. [Labels](/hortix/guide/labels/) lists every label and what it does.

## See the job

The agent rescans the containers every minute. After that the job appears under **Overview** with the host it runs on. Open it. The **Members** table shows the containers of the job and what is backed up from each one: `db postgres (all)` and `volume uploads, stop`.

If a label is wrong, it is listed under **Label problems** on the job page and the job health shows a warning. A job with label problems is still backed up, but its retention does not delete older archives until the problem is fixed.

## Run it now

Open the job and choose **Run now**. The run appears in the **Runs** table, first as running, then as `OK`. A run reaches `OK` only when every target of the policy has the archive. The run page lists the steps (`dump shop-db/shop`, `copy shop-web volume uploads`, `archive`) and what happened on each target.

What the run did:

1. Dumped every database of the container with `pg_dump` (for MySQL and MariaDB, `mariadb-dump` or `mysqldump`), without stopping the database.
2. Stopped `shop-web` (it has `hortix.stop`), copied the `uploads` volume without the excluded paths, and started the container again. A container that was not running is copied and not started.
3. Wrote one archive, encrypted to the hub's key, into the agent's data volume.
4. Uploaded it to every target of the policy, applied the retention, and deleted the local copy.

## Find the archive

In your bucket, below the prefix you entered in the target, you find:

```text
<prefix>/<host id>/shop/shop-20261215T093700Z.tar.zst.age
```

The file name holds the job and the UTC time of the run. The host id is the one the hub knows the host by, so archives of several hosts never mix. The job page lists the same archives in the **Archives** table, with a **Restore** link for each.

The archive is not readable without a key. [Manual restore](/hortix/guide/manual-restore/) shows how to open it with `age`.

## Scheduled runs

The policy's schedule starts the same run at the times you set. A run that cannot start because the previous one of the same job is still going is recorded as `Skipped (busy)`. A scheduled run that never arrives within 30 minutes of its slot is recorded as `Missed`. Add a [notification channel](/hortix/guide/notifications/) to hear about both.

## Before you rely on it

Check the whole path once, while nothing depends on it:

1. Run the job and confirm the archive is in the bucket.
2. [Restore](/hortix/guide/restore/) it onto a test host, or [by hand](/hortix/guide/manual-restore/).
3. Confirm the hub's private key is saved and readable.
