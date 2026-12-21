---
title: Sign-in with OIDC
description: Connect an OpenID Connect identity provider so people sign in to Kontorfix with single sign-on.
sidebar:
  order: 4
---

Kontorfix can hand sign-in to an external identity provider that speaks OpenID Connect, such as Keycloak. Each active provider adds a button *Mit … anmelden* (sign in with …) to the sign-in page. You manage providers under *Verwaltung* (administration) → *OIDC-Provider* in the sidebar.

## Add a provider

Choose *Provider hinzufügen* (add provider). The form has four parts.

### Connection

The first part is *Verbindung* (connection).

| Field | Meaning |
|---|---|
| *Name* | Shown on the sign-in button. |
| *Slug* | Lowercase letters, digits and hyphens, for example `keycloak`. It is part of the redirect URI. |
| *Client-ID*, *Client-Secret* | From the application you registered at the provider. The secret is stored encrypted. |

### Endpoints

Under *Endpunkte* (endpoints), enter the *Issuer*, for example `https://idp.example.com/realms/main`, and choose *Aus Discovery laden* (load from discovery). Kontorfix reads the provider's `/.well-known/openid-configuration` and fills in *Authorization-Endpoint*, *Token-Endpoint*, *Userinfo-Endpoint (optional)* and *JWKS-URI*. You can also type them in by hand.

Every address must use `https`. *Scopes* defaults to `openid email profile` when left empty.

### Account creation

Under *Kontoanlage* (account creation), *Selbstregistrierung erlauben* (allow self-registration): when on, someone who signs in through this provider for the first time gets a new account. It is created in *Standard-Organisation (optional)* (default organization) with *Standard-Rolle* (default role). When off, an unknown person is turned away.

### Security

Under *Sicherheit* (security):

- *Aktiv* (active): only active providers appear on the sign-in page. Turning it off removes the button and keeps existing links between accounts and the provider.
- *E-Mail-Zusicherung vertrauen* (trust the email claim): off by default. See below.

## Redirect URI

The form shows the *Redirect-URI* to register at the provider, with a button to copy it. It has this form:

```
https://packages.example.com/auth/oidc/<slug>/callback
```

It starts with `APP_URL`. If you change the slug, the redirect URI changes with it, and you have to update it at the provider.

## Linking existing accounts

By default, a provider cannot take over an account that already exists. If someone signs in with an address that already has an account, the sign-in is refused.

*E-Mail-Zusicherung vertrauen* lets this provider link to an existing account by a verified email address alone. Turn it on only for a provider you fully trust: a less careful provider could claim someone else's address. Even then:

- the account must belong to the provider's *Standard-Organisation*, so a provider without one never links by email;
- privileged accounts are never linked automatically.

You can also switch trust on or off from the provider list, in the *E-Mail-Vertrauen* (email trust) column.

## Two-factor and OIDC

A successful sign-in through a provider replaces Kontorfix's own two-factor code. Two-factor for those accounts is the identity provider's job.

## Other actions

In the provider list you can rotate the client secret (*Client-Secret rotieren*) and delete a provider. Deleting also removes the links between accounts and that provider. The accounts stay, but can no longer sign in through it. To pause a provider instead, turn off *Aktiv*.
