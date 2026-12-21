---
title: pip
description: Install Python packages from Kontorfix with pip, once on the command line or permanently with pip.conf and .netrc, and publish with twine.
sidebar:
  order: 6
---

pip installs from a package index. Kontorfix serves one for your organization and one for each registry. The portal shows the configuration on its *Einrichtung* (setup) page under *pip einrichten* (set up pip).

The examples below use placeholders:

- `packages.example.com`: your provider's address
- `acme`: the short name of your organization, as in your portal address `/c/acme/`
- `shop`: the short name of a registry
- `<token>`: your access token
- `<paket>`: the name of the package to install (*Paket* is German for package)

The portal fills in the real values for you. If you create a token there with *Erstellen & einsetzen* (create and insert), it replaces `<token>` too. See [Access tokens](/kontorfix/portal/access-tokens/).

## All registries of your organization

From the *Einrichtung* area at the top of the portal:

```ini
pip install --index-url https://token:<token>@packages.example.com/o/acme/simple/ <paket>

# oder dauerhaft — Token in ~/.netrc (chmod 600), nicht in pip.conf:
# ~/.config/pip/pip.conf:
[global]
index-url = https://packages.example.com/o/acme/simple/

# ~/.netrc:
machine packages.example.com
  login token
  password <token>
```

The block offers two ways:

- **Once, on the command line:** the first line. The user name `token` and your token are part of the index address, because pip takes no other form of credentials on the command line. The command ends up in your shell history, so prefer the second way on a machine you keep.
- **Permanently:** the comment says *oder dauerhaft — Token in ~/.netrc (chmod 600), nicht in pip.conf* (or permanently: token in ~/.netrc with mode 600, not in pip.conf).
  1. Put the `[global]` section into `~/.config/pip/pip.conf`. It contains the index address without the token.
  2. Put the `machine` entry into `~/.netrc` and make the file readable for you only with `chmod 600 ~/.netrc`. pip takes the user name `token` and your token from there.
  3. Install with a plain `pip install <paket>`.

`index-url` replaces the public Python Package Index: pip then installs only what your Kontorfix index serves.

## One registry

A registry's own *Einrichtung* tab shows the same block for that registry alone. Its index address is:

- `https://packages.example.com/r/acme/shop/simple/` for a registry under your provider's address
- `https://` followed by the registry's own hostname and `/simple/`, for a registry that has one, for example `https://packages.acme.example/simple/`

The `machine` line in `~/.netrc` is that same host, for example `packages.acme.example`.

## Install a package

Every Python package page in the portal shows the full command for that package under *Paket installieren* (install package), with the registry's index address:

```sh
pip install --index-url https://token:<token>@packages.example.com/r/acme/shop/simple/ acme-example
```

Always install with your Kontorfix index. A plain `pip install acme-example` without it asks the public index, which may have an unrelated package of the same name.

## Publish with twine

Publishing goes to one registry, never to the organization-wide address. A registry's *Einrichtung* tab has the block *Veröffentlichen mit twine* (publish with twine) for the twine configuration file `~/.pypirc`:

```ini
[distutils]
index-servers = kontorfix

[kontorfix]
repository = https://packages.example.com/r/acme/shop/
username = token
password = <token>
```

For a registry with its own hostname, `repository` is that address, for example `https://packages.acme.example/`.

Upload with `twine upload --repository kontorfix dist/*`. The token needs the right *Veröffentlichen* (publish) for that registry. Only admins and maintainers of your organization can create one. If you need to publish, ask your provider for the *Maintainer* role in your organization.

## When it fails

- `401`: pip sent no token, or the token was revoked, has expired or was copied incompletely. With `.netrc`, check that the `machine` line matches the host in `index-url`.
- `403` with *Dieses Token gilt nur für eine einzelne Registry* (this token is valid for a single registry only): the `/o/acme/` address needs an organization-wide token. Create one on the *Einrichtung* page at the top of the portal.
