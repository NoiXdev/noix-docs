---
title: Docker
description: Sign in to a Kontorfix registry with docker login and your token, pull images, and push with a publish token.
sidebar:
  order: 7
---

Docker images always come from one registry. There is no organization-wide address for them. The portal shows the commands on its *Einrichtung* (setup) page under *Docker einrichten* (set up Docker).

The examples below use placeholders:

- `packages.example.com`: your provider's address
- `acme`: the short name of your organization, as in your portal address `/c/acme/`
- `shop`: the short name of a registry
- `<repository>`: the name of an image, for example `webapp`
- `<tag>`: a tag of that image, for example `1.4.0`

## The commands

A registry's own *Einrichtung* tab shows this block. For a registry under your provider's address:

```sh
# Anmelden — Benutzername beliebig, Passwort ist das Token
docker login packages.example.com -u token

# Herunterladen
docker pull packages.example.com/acme/shop/<repository>:<tag>

# Hochladen — braucht ein Publish-Token
docker tag <repository>:<tag> packages.example.com/acme/shop/<repository>:<tag>
docker push packages.example.com/acme/shop/<repository>:<tag>
```

The comments say:

- *Anmelden — Benutzername beliebig, Passwort ist das Token* (sign in: any user name, the password is the token). `docker login` asks for the password. Paste your access token there. The block never contains the token, so it does not end up in your shell history. See [Access tokens](/kontorfix/portal/access-tokens/).
- *Herunterladen* (download): pull an image.
- *Hochladen — braucht ein Publish-Token* (upload, needs a publish token): tag a local image with the registry's address and push it.

If the registry already has an image, the portal puts its real name in place of `<repository>`. `<tag>` always stays a placeholder.

### A registry with its own hostname

The image name is shorter there, because your organization and the registry are not part of it:

```sh
# Anmelden — Benutzername beliebig, Passwort ist das Token
docker login packages.acme.example -u token

# Herunterladen
docker pull packages.acme.example/<repository>:<tag>

# Hochladen — braucht ein Publish-Token
docker tag <repository>:<tag> packages.acme.example/<repository>:<tag>
docker push packages.acme.example/<repository>:<tag>
```

A registry without a hostname of its own shows a note below the block: *Diese Registry hat noch keinen eigenen Hostnamen.* (this registry does not have its own hostname yet). The commands work as they are. A hostname of its own only makes the address shorter. If you want one, ask your provider to set up a hostname for that registry.

### On the organization-wide setup page

The *Einrichtung* area at the top of the portal shows the same block once for every registry of your organization, each under a comment with the registry's name, for example `# Shop`. A registry the portal does not list otherwise is marked `(Sammlung)` (collection). These blocks always use `<repository>`.

## Pull an image

Every image page in the portal shows the pull command for that image under *Image beziehen* (pull image), with its newest tag:

```sh
docker pull packages.example.com/acme/shop/webapp:1.4.0
```

The page reminds you with *Setzt docker login … voraus.* (requires docker login …) that you sign in to that host first.

## Push an image

Pushing needs a token with the right *Veröffentlichen* (publish) for that registry. Only admins and maintainers of your organization can create one. If you need to push, ask your provider for the *Maintainer* role in your organization. Whether a push may create an image that does not exist in the registry yet is a setting your provider makes for your organization. If pushing a new image is refused, ask your provider to allow *Repositories beim Push anlegen* (create repositories on push) for your organization.

## When it fails

- `unauthorized` on `docker login`: the token was revoked, has expired or was copied incompletely. Create a new one.
- `docker pull` cannot find the image: check that the image name includes `acme/shop/` on your provider's address, and leaves it out on a registry's own hostname.
- `docker push` is refused: the token has only the right *Lesen* (read), or the image is new and your organization may not create images by pushing (see [Push an image](#push-an-image)).
