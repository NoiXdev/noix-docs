---
title: REST API
description: How scripts sign in to the Kontorfix REST API, what each kind of key may do, and where to find the full endpoint reference.
sidebar:
  order: 1
---

Kontorfix has a JSON REST API for scripts and integrations. It covers packages, registries, registry tokens, webhooks, organizations, users and robots. This page gives the overview. The full reference, with every field, is generated from the code and served by your own instance (see [Full reference](#full-reference)).

## Address and version

Every endpoint is under `/api/v1` on your instance, for example `https://packages.example.com/api/v1/packages`. Send `Accept: application/json`, and JSON bodies with `Content-Type: application/json`. IDs are UUIDs.

## Authentication

The API takes an **API key**, sent as a bearer token:

```http
Authorization: Bearer kfxapi_…
```

API keys start with `kfxapi_`. Registry tokens (`kfx_…`) are for Composer, npm, pip and Docker only, and the API refuses them. The API can create and revoke registry tokens, but you sign in to it with an API key. How to create a key, and why a robot account is the better owner for automation, is in [Tokens and API keys](/kontorfix/guide/tokens-and-api-keys/#api-keys).

A key acts as the account it belongs to. It has exactly that account's rights, and its permission narrows them further:

| Permission | May call |
|---|---|
| `read` | `GET`, `HEAD` and `OPTIONS` only |
| `write` | Every method, including `POST`, `PUT` and `DELETE` |

A key is shown once, when it is created. A missing, wrong, expired or revoked key gets `401`. A change with a `read` key gets `403`. See [REST API errors](/kontorfix/reference/troubleshooting/#rest-api-errors).

`expires_at`, for API keys and registry tokens created through the API, takes a date (`YYYY-MM-DD`, valid to the end of that day, tomorrow at the earliest) or a full ISO 8601 timestamp in the future. The operator can cap key lifetimes, see [Environment variables](/kontorfix/reference/environment-variables/#tokens-and-api-keys).

## Who may call what

What a key reaches depends on the role of its account:

| Endpoints | Who |
|---|---|
| Your own account: `GET me`, and `me/api-keys` to list, create and delete your own keys | Every key |
| Reading packages, registries (`groups`) with their domains, upstreams and packages, and `GET status/packages` (which of my packages failed to sync) | Every key. Results cover only the organizations the account belongs to. |
| Creating, re-syncing, abandoning and deleting packages; creating, changing and deleting registries; removing a domain, adding and removing upstreams, assigning packages; registry tokens | Admins and maintainers of an organization, for the organizations they administer |
| Adding a domain to a registry, webhooks, `GET status` (instance health), organizations, users and robots, issuing keys for another account | Super admins only |

Registries are called `groups` in the API.

## Main resources

| Resource | Endpoints |
|---|---|
| Account | `GET me`, `GET/POST me/api-keys`, `DELETE me/api-keys/{apiKey}` |
| Packages | `GET/POST packages`, `GET/DELETE packages/{package}`, `POST packages/{package}/resync`, `PUT packages/{package}/abandonment` |
| Registries | `GET/POST groups`, `GET/PUT/DELETE groups/{group}` |
| Registry parts | `groups/{group}/domains`, `groups/{group}/upstreams`, `GET/PUT groups/{group}/packages` |
| Registry tokens | `GET/POST registry-tokens`, `DELETE registry-tokens/{registryToken}` |
| Webhooks | `GET/POST webhooks`, `DELETE webhooks/{webhook}` |
| Status | `GET status`, `GET status/packages` |
| Organizations | `GET/POST organizations`, `GET/DELETE organizations/{organization}` |
| Users and robots | `GET/POST users`, `PUT/DELETE users/{user}`, `POST users/{user}/api-keys` |

A common use is a re-sync from CI after a push:

```bash
curl -s -X POST \
  -H "Authorization: Bearer $KONTORFIX_API_KEY" \
  -H "Accept: application/json" \
  https://packages.example.com/api/v1/packages/$PACKAGE_ID/resync
```

For a push from a Git host, an [incoming webhook](/kontorfix/guide/webhooks-and-notifications/#incoming-webhooks) does the same without a key.

## Rate limits

- 240 requests a minute per IP address, before the key is checked.
- 120 requests a minute per key.

Over the limit, the API answers `429` with a `Retry-After` header.

## Validation errors

A request with invalid fields gets `422` and an `errors` object keyed by field. The rules are the same as in the admin UI's forms.

## Full reference

- **On your instance:** `/docs/api` is an interactive reference of every endpoint, and `/docs/api.json` is the OpenAPI schema, for a client generator or an API tool. Only super admins can open them (every admin of the operator organization is one). In the admin UI, they find the page as *API-Browser* at the bottom of the sidebar. If the operator has set `KONTORFIX_API_DOCS_ENABLED=false`, both addresses are gone.
- **In the repository:** [`docs/rest-api.md`](https://github.com/NoiXdev/kontorfix/blob/main/docs/rest-api.md) has worked examples with `curl`, including registry and token automation, and notes on behaviour changes between releases.
