---
title: Composer
description: Point Composer at your Kontorfix registry with a repository entry in composer.json and your token in auth.json.
sidebar:
  order: 4
---

Composer needs two things: where your packages are (a repository entry in `composer.json`) and how to sign in (your token in `auth.json`). The portal shows both, ready to copy, on its *Einrichtung* (setup) page under *Composer einrichten* (set up Composer) and *Composer-Zugang (auth.json)* (Composer access).

The examples below use placeholders:

- `packages.example.com`: your provider's address
- `acme`: the short name of your organization, as in your portal address `/c/acme/`
- `shop`: the short name of a registry
- `<token>`: your access token

The portal fills in the real values for you. If you create a token there with *Erstellen & einsetzen* (create and insert), it replaces `<token>` too. See [Access tokens](/kontorfix/portal/access-tokens/).

## All registries of your organization

The *Einrichtung* area at the top of the portal gives one address for every registry of your organization. Add this to your project's `composer.json`:

```json
{
    "repositories": [
        {
            "type": "composer",
            "url": "https://packages.example.com/o/acme"
        }
    ]
}
```

If your `composer.json` already has a `repositories` list, add the entry to it.

## Sign in with auth.json

Composer sends your token with HTTP basic authentication. The user name is the word `token`, the password is the token itself:

```json
{
    "http-basic": {
        "packages.example.com": {
            "username": "token",
            "password": "<token>"
        }
    }
}
```

Save this as `auth.json` next to your `composer.json`, or merge it into Composer's global `auth.json` to use it in every project. Keep `auth.json` out of version control: it contains your token.

## One registry

A registry's own *Einrichtung* tab shows the same two blocks for that registry alone. The `url` is the registry's address:

- `https://packages.example.com/r/acme/shop` for a registry under your provider's address
- `https://` followed by the registry's own hostname, for a registry that has one, for example `https://packages.acme.example`

The key under `http-basic` is that same host, without `https://` and without the path, for example `packages.acme.example`.

## Install a package

With the repository and `auth.json` in place, install as usual:

```sh
composer require acme/example
```

Every package page in the portal shows this command for that package under *Paket installieren* (install package).

## When it fails

- Composer asks for a user name and password: `auth.json` is missing, or its host does not match the host in the `url`.
- `401`: Composer sent no token, or the token was revoked, has expired or was copied incompletely. Create a new one.
- `403` with *Dieses Token gilt nur für eine einzelne Registry* (this token is valid for a single registry only): the `/o/acme` address needs an organization-wide token. Create one on the *Einrichtung* page at the top of the portal.
- `404` for a package you had before: your access to it has ended. The package list marks it *abgelaufen* (expired). Ask your provider to extend your licence for that package.
