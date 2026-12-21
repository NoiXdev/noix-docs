---
title: npm
description: Route your scoped npm packages to Kontorfix with two lines in .npmrc, and publish to a registry with a publish token.
sidebar:
  order: 5
---

npm reads its registry settings from an `.npmrc` file, in your project or in your home directory. The portal shows the lines for it on its *Einrichtung* (setup) page under *npm einrichten* (set up npm).

The examples below use placeholders:

- `packages.example.com`: your provider's address
- `acme`: the short name of your organization, as in your portal address `/c/acme/`
- `shop`: the short name of a registry
- `@acme`: an npm scope, the part before the slash in a package name such as `@acme/ui`
- `<token>`: your access token

The portal fills in the real values for you. If you create a token there with *Erstellen & einsetzen* (create and insert), it replaces `<token>` too. See [Access tokens](/kontorfix/portal/access-tokens/).

## All registries of your organization

From the *Einrichtung* area at the top of the portal:

```ini
# Pfad-Variante — funktioniert sofort, ohne DNS-Eintrag
@acme:registry=https://packages.example.com/o/acme/
//packages.example.com/o/acme/:_authToken=<token>
```

The first line is a comment: *Pfad-Variante* (path variant), which works right away without a DNS entry.

The block has one `@scope:registry=` line for each scope among your packages, and one `_authToken` line at the end. npm sends that token as a bearer token to every address that starts with the part after `//`.

Keep the `_authToken` line out of version control: it contains your token. A project `.npmrc` is often committed, so put the `@scope:registry=` lines there if you like, and the `//…:_authToken=` line into `.npmrc` in your home directory. npm combines both files. Never commit a project `.npmrc` that contains the token.

Only packages whose names start with a listed scope come from Kontorfix. Everything else is still installed from the public npm registry. If your organization has no scoped npm package yet, the line reads `@<scope>:registry=…`: replace `@<scope>` with the scope you will use.

## One registry

A registry's own *Einrichtung* tab shows the lines for that registry alone. For a registry under your provider's address:

```ini
# Pfad-Variante — funktioniert sofort, ohne DNS-Eintrag
@acme:registry=https://packages.example.com/r/acme/shop/
//packages.example.com/r/acme/shop/:_authToken=<token>
```

If the registry has a hostname of its own, a second block follows:

```ini
# Pfad-Variante — funktioniert sofort, ohne DNS-Eintrag
@acme:registry=https://packages.example.com/r/acme/shop/
//packages.example.com/r/acme/shop/:_authToken=<token>

# Domain-Variante — empfohlen im Betrieb, sobald der DNS-Eintrag steht
@acme:registry=https://packages.acme.example/
//packages.acme.example/:_authToken=<token>
```

Use one of the two blocks, not both: they set the same scope. As above, the `_authToken` line belongs in `.npmrc` in your home directory, not in a committed project file. The *Domain-Variante* (domain variant) is the one to use in production once its DNS entry exists. The *Pfad-Variante* works under your provider's address from the start.

## Install a package

```sh
npm install @acme/example
```

Every package page in the portal shows this command for that package under *Paket installieren* (install package).

## Publish

Publishing goes to one registry, never to the organization-wide address. That address answers every upload with *Veröffentlichen ist nur je Registry möglich — nutzen Sie die Registry-eigene Adresse.* (publishing is only possible per registry, use the registry's own address).

1. Use the lines from the registry's own *Einrichtung* tab.
2. Use a token with the right *Veröffentlichen* (publish) for that registry. If you do not have one, see [If you need to publish](/kontorfix/portal/access-tokens/#if-you-need-to-publish).
3. Run `npm publish` in your package. Its name must start with the scope from `.npmrc`.

## When it fails

- `401`: npm sent no token, or the token was revoked, has expired or was copied incompletely. Check that the address after `//` matches the registry line exactly, including the trailing slash.
- `403` with *Dieses Token gilt nur für eine einzelne Registry* (this token is valid for a single registry only): the `/o/acme/` address needs an organization-wide token. Create one on the *Einrichtung* page at the top of the portal.
- The package is fetched from the public registry instead: its scope has no `@scope:registry=` line.
