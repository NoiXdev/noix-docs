---
title: Manual restore
description: Open a Hortix archive without Hortix, using age, zstd and tar, then load the database dumps and copy the volume files back.
sidebar:
  order: 6
---

An archive is an ordinary tar stream, compressed with zstd and encrypted with age. Nothing in it needs Hortix to read. If the hub is gone, if you want to look inside an archive, or if you simply want to know that you can get your data back, this page is the whole procedure.

You need three things:

1. **The archive file** from your storage target.
2. **A key that opens it**: the hub private key you saved at setup, the age key of your own that you added as a recipient, or the key of the host that made the archive.
3. **The tools** `age`, `zstd` and `tar`.

:::caution
Without a key, an archive cannot be opened. Not by you, not by anyone else. See [Installation](/hortix/getting-started/installation/#keep-the-keys).
:::

Work in **one directory** for the whole page: the one that holds the archive and the key file (`hub-key.txt`). Every command below is run from it and never changes directory. The unpacked archive goes into a subdirectory `out/`.

The commands below are the ones used to restore the `shop` job of the [first backup](/hortix/getting-started/first-backup/) on a machine that had nothing of Hortix installed.

## 1. Get the archive

Archives sit in the target under the host id and the job name (see [Storage targets](/hortix/guide/storage-targets/#where-archives-land)):

```text
<prefix>/<host id>/shop/shop-20261215T093700Z.tar.zst.age
```

Download the file with whatever you have: the storage provider's console, `aws s3 cp`, `mc cp`, `rclone copy`, or `sftp` for an SFTP target. The file name ends in `.tar.zst.age`. Save it as is.

In the web interface the **Archives** table of the job lists the same files with their names and times. Safety backups are in the `pre-restore/` folder.

## 2. Get the key

The hub private key is shown once under **Encryption key**, as a single line that starts with `AGE-SECRET-KEY-`. Save that line as a text file, for example `hub-key.txt`, and keep the file private:

```sh
chmod 600 hub-key.txt
```

An age identity file of your own works the same way. The Hortix image creates one and prints its public recipient (the file is written with mode 0600):

```sh
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/keys noixdev/hortix:1.0.0-rc.2 keygen --out /keys/mykey.txt
```

Add the printed recipient, which starts with `age1`, to `encryption.recipients` in the [config file](/hortix/guide/config-as-code/) to have every new archive also open with that key. Keep the file offline.

### Restore with a key of a host

If your host has an age key of its own, for instance because you are a customer of a service that runs the hub, that key opens the archives of your host. Use it in place of `hub-key.txt` in every command on this page:

```sh
age -d -i my-key.txt shop-20261215T093700Z.tar.zst.age | zstd -d | tar x -C out
```

Your key opens only the archives that were encrypted to it: those of your host, made after the key was added. If `age` answers `no identity matched any of the recipients`, the archive is from another host or from before your key was added. `archive inspect` with `--identity my-key.txt` lists the keys an archive was encrypted to under `Recipients:`.

## 3. Install the tools

Most systems have them in their package manager:

```sh
brew install age zstd          # macOS
sudo apt install age zstd      # Debian, Ubuntu
```

If you would rather not install anything, run the same commands in a throwaway container. Mount the directory that holds the archive and the key. This command already decrypts and unpacks the archive into `out/`, so it **replaces step 4**: continue with step 5.

```sh
docker run --rm -v "$PWD":/work -w /work alpine:3.22 sh -c \
  'apk add --no-cache age zstd >/dev/null && mkdir -p out && age -d -i hub-key.txt shop-20261215T093700Z.tar.zst.age | zstd -d | tar x -C out'
```

## 4. Decrypt and unpack

Skip this step if you used the container command in step 3.

```sh
mkdir -p out
age -d -i hub-key.txt shop-20261215T093700Z.tar.zst.age | zstd -d | tar x -C out
```

The three tools run as one pipe. Nothing unencrypted is written until `tar` unpacks it. Newer versions of `age` print a warning that the file could be opened by a future quantum computer. It is harmless and can be ignored.

If `age` answers `no identity matched any of the recipients`, the key is not one of the archive's recipients. If `zstd` or `tar` complain about the end of the file, `age` failed first. Look at its message.

Extract as the user you need the files for. As `root`, `tar` restores owners and permissions as stored. As another user it applies your umask and your ownership. For volumes, the [container route in step 7](#7-copy-volumes-and-paths-back) keeps them.

## 5. What is inside

```text
db/shop-db/shop.dump                    one dump per database (PostgreSQL: .dump)
db/shop-db/_globals.sql                 the server's roles (PostgreSQL only)
volumes/shop-web/uploads/...            the files of one volume
paths/<service>/<path>/...              the files of one path
manifest.json                           what the archive holds
```

Below `db/`, `volumes/` or `paths/` every entry has two path components: the service, then a name. The name of a volume is the label's value. The name of a path is the path with the leading `/` removed and every `/` written as `__`, so `/srv/wiki` becomes `srv__wiki`. A MySQL or MariaDB database is a `.sql` file.

`manifest.json` is the last member. It lists each entry with its kind, service, name, image, size and SHA-256, plus the job, the host, the Hortix version and the time:

```json
{
  "format": 1,
  "hortix_version": "v1.0.0-rc.2",
  "agent_id": "…",
  "agent_name": "local",
  "job": "shop",
  "created_at": "2026-12-15T09:37:00Z",
  "entries": [
    {
      "kind": "db", "service": "shop-db", "name": "shop",
      "path": "db/shop-db/shop.dump", "db_kind": "postgres",
      "sha256": "a8681bea…", "size": 2732
    },
    {
      "kind": "volume", "service": "shop-web", "name": "uploads",
      "path": "volumes/shop-web/uploads",
      "volume_name": "shop_uploads", "mount_destination": "/srv/uploads"
    }
  ]
}
```

(Shortened. A real manifest lists every entry with its SHA-256 and size.) `mount_destination` tells you where a volume was mounted in its container. For a database entry the SHA-256 is that of the dump file, so `sha256sum out/db/shop-db/shop.dump` (on macOS `shasum -a 256 out/db/shop-db/shop.dump`) should print the value in the manifest.

You can also let Hortix list an archive. With the image and the key file:

```sh
docker run --rm -v "$PWD":/work -v "$PWD/hub-key.txt":/key.txt:ro noixdev/hortix:1.0.0-rc.2 \
  archive inspect /work/shop-20261215T093700Z.tar.zst.age --identity /key.txt
```

## 6. Load the databases

**PostgreSQL.** The dump is in custom format and is restored with `pg_restore`. `--create` makes the database from the dump. Run it against a server and a login that may create databases. For a container called `pg`:

```sh
docker cp out/db/shop-db/shop.dump pg:/tmp/shop.dump
docker exec pg pg_restore -U postgres --create -d postgres /tmp/shop.dump
```

`-d postgres` is only the database `pg_restore` connects to. The data lands in a new database with the original name, `shop`. If a database of that name exists, drop it first (`dropdb`) or use `--clean --if-exists`. If the dump's owner role does not exist on the new server, create it first, or restore the roles from `_globals.sql`.

`_globals.sql` is plain SQL: `psql -U postgres -f out/db/shop-db/_globals.sql`. It creates the roles and **may overwrite the passwords of roles that already exist**, including the superuser. Load it into a new server, and skip it when you only need the data.

**MySQL and MariaDB.** The dump is a `.sql` file without `CREATE DATABASE`. Create the database, then load the file into it:

```sh
docker exec db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "CREATE DATABASE app"'
docker exec -i db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" app' < out/db/app-db/app.sql
```

Use `mysql` instead of `mariadb` on a MySQL server.

## 7. Copy volumes and paths back

The files of a volume are in `volumes/<service>/<name>/`, with the paths inside the volume as they were. The simplest way to put them into a Docker volume, keeping owners and permissions, is to let `tar` run in a container as `root`. This streams the archive straight into the volume, with no unpacked copy on disk. The `age` and `zstd` commands run on the host here, so install them (step 3) even if you unpacked in a container; only `tar` runs in the container:

```sh
docker volume create shop_uploads
age -d -i hub-key.txt shop-20261215T093700Z.tar.zst.age | zstd -d \
  | docker run --rm -i -v shop_uploads:/restore alpine:3.22 \
      tar x -C /restore --strip-components=3 volumes/shop-web/uploads
```

`--strip-components=3` drops `volumes/shop-web/uploads` so the volume gets the files themselves. To restore a path, use its entry instead, for example `paths/wiki/srv__wiki` with `--strip-components=3`.

If you already unpacked the archive, copy from the directory instead. Ownership then is whatever your unpacking gave the files:

```sh
SRC=out/volumes/shop-web/uploads
if [ -z "$(ls -A "$SRC" 2>/dev/null)" ]; then
  echo "nothing to copy from $SRC"
else
  docker run --rm -v shop_uploads:/dest -v "$PWD/$SRC":/src:ro alpine:3.22 cp -a /src/. /dest/
fi
```

The check stops when the source directory is missing or empty. Without it, Docker would create an empty directory for a wrong path and `cp` would copy nothing and still succeed. Look at the volume afterwards (`docker run --rm -v shop_uploads:/d alpine:3.22 ls -la /d`).

Start your containers with the volume mounted as before.

If a volume had `hortix.exclude` patterns, the archive does not contain the excluded files. They were never backed up.

## What a manual restore does not do

A manual restore has none of Hortix's care: nothing is stopped for you, no safety backup is taken, nothing is checked against the running containers. Restore onto a spare machine or into new volumes first, and look at the result before you replace anything.
