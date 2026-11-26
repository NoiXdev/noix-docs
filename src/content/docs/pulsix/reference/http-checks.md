---
title: HTTP checks
description: Read values out of a JSON answer and send credentials with the http check.
sidebar:
  order: 2.65
---

The `http` check asks a URL from the Pulsix server and reports whether a response came
back, its status code and how long it took. Besides, it can **read values out of a JSON
answer** and **send credentials** kept in an [organization
secret](/pulsix/user/organization-secrets/). The basic parameters (**url**, **method**,
**follow_redirects**, **verify_tls**, **body_contains**, **timeout_s**) are described in
[Checks from the Pulsix server](/pulsix/reference/check-plugins/#checks-from-the-pulsix-server).

For statements about the whole response (status, timing, headers, body, selectors), see
[Assertions](/pulsix/reference/check-plugins/#assertions).

## Method, headers and body

By default the check sends a plain `GET`. Three optional parameters shape the request:

| Parameter | Values |
|---|---|
| **method** | `GET` (default), `HEAD`, `OPTIONS`, `POST`, `PUT`, `PATCH` or `DELETE` |
| **headers** | Up to 16 lines `Name: value`, each at most 1 024 bytes |
| **body** | Text sent with `POST`, `PUT` or `PATCH`, at most 8 KiB, UTF-8 without NUL characters |
| **content_type** | The body's media type; `application/json` when left empty |

**`POST`, `PUT`, `PATCH`, `DELETE` and any body are off unless the operator of your
Pulsix server turns them on** with
[`PULSIX_PROBE_WRITE_METHODS`](/pulsix/admin/configuration/environment-variables/). Such
a request changes something on the target at every interval, and the Pulsix server can
reach networks your members cannot. While the setting is off, saving such a check is
refused with a message naming the setting. A check stored while it was on shows that
reason on every reading and sends nothing; you can still pause, rename or retime it, or
turn it into a `GET`. `GET`, `HEAD` and `OPTIONS` with headers always work.

Header names follow these rules:

- Headers Pulsix sets itself are refused: `Host`, `Content-Length`, `Transfer-Encoding`,
  `Connection`, `User-Agent`, `Keep-Alive`, `Proxy-Connection`, `TE`, `Trailer`,
  `Upgrade`, `Expect`, `Accept-Encoding`, and `Content-Type` (use **content_type**).
- Headers that tell a server or proxy where a request came from or which method to use
  are refused: `Forwarded`, every `X-Forwarded-…`, `X-Real-IP`, `X-Original-URL`,
  `X-Rewrite-URL`, `X-HTTP-Method-Override`, `X-HTTP-Method` and `X-Method-Override`.
- Credentials do not belong in plain headers: `Authorization`, `Proxy-Authorization`,
  `Cookie`, and any name containing `token`, `secret`, `password`, `apikey`, `api-key`,
  `api_key`, `access-key`, `access_key` or `session`, or with `auth` as a part of its
  own (`X-Auth`, `X-Auth-User`; `X-Author` is fine), are refused. Put the credential in a
  [secret](#credentials) with the header-and-value form instead, so it is stored
  encrypted and never shown.

Redirects: `301`, `302` and `303` turn the request into a `GET` without the body;
`307` and `308` repeat it with the body. Your headers, like the secret, are not sent on
once a redirect leads to another scheme, host or port.

A check with headers, a body or a method other than `GET` and `HEAD` runs from the
Pulsix server only; monitoring groups as probing points cannot be set for it, because an
agent from an earlier release would send a plain `GET` instead.

## JSON values

**json_values** lists up to 32 entries, one per line, each `name=path`:

```
queue_depth=$.queues[0].depth
status=$.status
db=$.checks[?@.name == 'db'].status
```

- The name has 1 to 64 letters, digits, `_`, `.` or `-`, and each name is used once in a
  check. It becomes the item of the readings.
- The path is a JSONPath starting with `$`, at most 512 bytes.
- Only the method `GET` supports **json_values**; a check with `HEAD` is refused.

The check parses the body (any content type, the first 1 MiB) as JSON and evaluates every
path. A path has to select **exactly one number, string or boolean**:

| The path selects | Reading |
|---|---|
| A number | `http.json.value`, per name, a number |
| A string | `http.json.text`, per name. Cleaned of control characters and cut at 512 bytes; `(empty)` when empty |
| `true` or `false` | `http.json.text`, per name, as `true` or `false` |
| Anything else | An error on that name only |

The values are read from the body of any status, so an API's JSON error answer can be
read too. `http.up`, the status code and the response time are reported as always, even
when the JSON cannot be read. `http.json.text` is a word and has no graph.

### Supported JSONPath

Pulsix supports a subset of JSONPath (RFC 9535) and means the same by what it accepts:

| Works | Example |
|---|---|
| Member names | `$.status`, `$['name with space']` |
| Indexes, also from the end | `$.items[0]`, `$.items[-1]` |
| Wildcards | `$.items[*].id`, `$.*` |
| One descendant segment `..` per path | `$..depth`, `$..[0]` |
| Filters with `== != < <= > >=` against a number, a string, `true`, `false` or `null`, an existence test `@.field`, combined with `&&`, `||`, `!` and parentheses | `$.checks[?@.name == 'db' && @.ok == true].status` |

`@.field` on its own tests that the field exists, whatever its value: `@.ok` also
matches `"ok": false` and `"ok": null`. To test a value, compare it, as in `@.ok == true`.

These do not work, so that a service you monitor cannot make Pulsix do an unbounded
amount of work with a document it writes itself:

- lists of selectors (`[0,1]`) and slices (`[0:2]`);
- functions (`length`, `count`, `match`, `search`, `value`);
- `$` inside a filter, a filter inside a filter, and `*` or `..` inside a filter;
- a comparison with the value on the left, or of two fields.

A refused path is rejected when you save the check, with the reason. A filter may hold at
most 8 comparisons and tests and 32 operators, parentheses and comparisons together.

### Limits

| Limit | Value |
|---|---|
| Entries in **json_values** | 32 |
| Length of a path | 512 bytes |
| Descendant segments (`..`) per path | 1 |
| Comparisons and tests in a filter | 8 (32 with operators and parentheses) |
| Size of the body | 1 MiB |
| Nesting of the document | 64 levels of lists and objects |
| Length of a number in the document | 64 characters. Such a number is never equal to or ordered against anything, and when a path selects it the item reads "the number is out of range" |
| Work | Each path may look at 2 000 000 parts of the document, and all of a check's paths together at 8 000 000 |

A path whose work is too large reads "the path selected too much". Put the costliest paths
(`..` with a filter) last, or split them over several checks.

The Pulsix server reads at most two JSON responses at once. When a check has to wait
longer than its timeout, its JSON values read "the manager was too busy to read the JSON
response" while the other readings stand.

### Errors

An error is shown on the item of the entry. It is attached to the **numeric** reading
`http.json.value` of that name, **also for a value that is a string or a boolean**, so a
rule on the text reading never sees it.

| Text | Meaning |
|---|---|
| the path matched nothing | Nothing in the document is selected |
| the path matched *n* values | More than one value is selected |
| the path matched an object, a list or null | The one value is not a number, string or boolean |
| the number is out of range | A number outside the range of a 64-bit float, or longer than 64 characters |
| the path is not allowed | The path uses something outside the supported subset |
| the path selected too much | The path (or all paths of the check together) did too much work |
| the probe ran out of time | The timeout passed while reading; this entry and the ones after it |

These affect **every** entry:

| Text | Meaning |
|---|---|
| the response is not JSON | The body is not valid JSON |
| the response is larger than 1 MiB | The body is longer than the first 1 MiB |
| the response is nested too deeply | More than 64 levels |
| the response was cut short | The connection broke off or timed out while the body was read |
| the manager was too busy to read the JSON response | See above |

## Credentials

Name an organization secret in **secret** and the check sends it with every request. The
secret holds exactly one of these forms; other fields are ignored.

| Form | Fields | Sent as |
|---|---|---|
| Basic | **username** and **password** | `Authorization: Basic …`. The username may not contain `:` |
| Bearer | **token** | `Authorization: Bearer <token>` |
| Header | **header** and **value** | The header you name, with your value. The name follows the rules for [plain headers](#method-headers-and-body), except that credential names are what this form is for |

A secret with none of the forms, with parts of two, or with only part of one (a
**username** without a **password**, say) is reported as an error on every reading of the
check: `secret "<name>" must hold username and password, token, or header and value`. A
form whose field is invalid (a **username** with `:`, a **header** that is reserved) names
the secret and that field. Neither ever shows a value. A secret that
does not exist reads `secret "<name>" is not defined`.

- **Credentials never leave the origin.** When a redirect changes the scheme, the host or
  the port, the credentials are dropped for good and the following requests go without
  them, also if a later redirect leads back.
- A **url** with a user name or password in it is refused. Put the credentials in a
  secret.
- Values never appear in an error, the activity log or the page.
