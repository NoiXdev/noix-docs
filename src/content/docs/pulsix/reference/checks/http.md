---
title: HTTP check
description: Requests a URL from the Pulsix server and reports whether it answers, its status, timing and certificate, values from a JSON answer and assertions about the response.
sidebar:
  label: HTTP
  order: 75
---

The `http` check requests a URL the way a visitor would and reports whether a response
came back, its status code, how long each part of the request took and, over https, the
certificate. It can also send a method other than `GET`, headers, a body and
credentials, read values out of a JSON answer, and judge the response with
[assertions](/pulsix/reference/checks/assertions/). It runs on the Pulsix server, not on
the host, and is not set up for new organizations. In the check form's plugin picker it
is *HTTP(S)*.

## When to use it

- Watch that a website, an API or a health endpoint answers, from outside the host.
- Alert on a slow response, an unexpected status code or text, or a certificate that is
  about to expire.
- Read a number or a word out of a JSON status endpoint (a queue depth, a version) and
  put a rule on it.
- Check a device or appliance with a web interface that cannot run an agent.

The check only requests the URL. With `GET`, `HEAD` and `OPTIONS` it changes nothing on
the target; `POST`, `PUT`, `PATCH`, `DELETE` and request bodies are off unless the
operator of your Pulsix server turns them on (see [Method, headers and
body](#method-headers-and-body)). It does not render pages or run their scripts, and it
does not follow a flow of several steps.

## Platforms

The check runs on the Pulsix server, whatever system the host runs. The host needs
**monitored** switched on; it needs an **address** only when the URL contains
`{address}`, and no agent. A host that has an agent gets the check as well, next to its
agent's checks. See [Checks from the Pulsix
server](/pulsix/reference/checks/server-checks/) for the target and the addresses that
are never checked.

It can also be probed from agents in your monitoring groups (see [Vantage
points](/pulsix/reference/checks/vantage-points/)), with two exceptions: a check that
names a **secret**, and a check that sends headers, a body or a method other than `GET`
and `HEAD`, runs from the Pulsix server only. An agent from an earlier release would
send a plain `GET` instead.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, where it applies,
on or off) are described on [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `url` | URL | text | none, required | An `http://` or `https://` URL with a host, at most 500 bytes, without a user name or password. May contain `{address}` |
| `method` | Method | choice | `GET` | `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`. `POST`, `PUT`, `PATCH` and `DELETE` only where the server allows them |
| `headers` | Request headers (one per line, Name: value) | list (one entry per line in the form) | empty | At most 16 lines `Name: value`, each at most 1 024 bytes; see [the rules for names](#method-headers-and-body) |
| `body` | Request body | text (several lines) | none | Only with `POST`, `PUT` or `PATCH`: 1 byte to 8 KiB of UTF-8 text without NUL characters |
| `content_type` | Content type of the body | text | `application/json` for a body | Only with a body: a media type such as `text/plain; charset=utf-8`, at most 255 bytes |
| `secret` | Secret | text | none | The name of an [organization secret](/pulsix/user/organization-secrets/): 1 to 64 letters, digits, `_`, `.` or `-` |
| `body_contains` | Body contains | text | none | 1 to 500 bytes |
| `json_values` | JSON values (one per line, name=JSONPath) | list (one entry per line in the form) | empty | At most 32 lines `name=JSONPath`; not with `HEAD`. See [JSON values](#json-values) |
| `assertions` | Assertions (one per line, name=assertion) | list (rows in the form) | empty | At most 32 lines of at most 512 bytes. See [Assertions](#assertions) |
| `timeout_s` | Timeout (seconds) | number | 10 | 1 to 60 |
| `follow_redirects` | Follow redirects (up to 10) | on/off | on | |
| `verify_tls` | Verify the TLS certificate | on/off | on | |
| `vantage_manager`, `vantage_groups`, `agents_per_group`, `fail_policy` | Probing points | | Pulsix server only | See [Vantage points](/pulsix/reference/checks/vantage-points/#parameters) |

**url** is the address to request. `{address}` in it is replaced with the host's
address (an IPv6 address in brackets), so one definition bound to a monitoring group
checks every host in it: `https://{address}/health`. A host without an address then
shows *collection failed* with "host has no address". A URL without `{address}` is
requested as written, for every host the check applies to.

**timeout_s** bounds the whole attempt: every redirect, reading the body, the JSON values
and the assertions. An attempt that takes longer reads `http.up = 0` with the failure
`timeout`.

**follow_redirects** follows up to 10 redirects; one more is a failed attempt with the
failure `redirects`. Off, the redirect itself is the response: its status code (`301`,
`302`, …) is reported and `http.redirects` is 0.

**verify_tls** on refuses a certificate that is not trusted or does not match the name,
which reads `http.up = 0` with the failure `certificate`, and needs TLS 1.2 or newer.
Switch it off for a service with a certificate of its own, such as an old appliance;
the check then accepts any certificate and also TLS 1.0 and 1.1. To watch a
certificate rather than the service, use the [TLS check](/pulsix/reference/checks/tls/),
which reports an untrusted certificate as up.

**body_contains** is looked for in the first 1 MiB of the body, with case, and reported
as `http.body_match`. A `HEAD` request has no body, so it then reads 0.

Every request carries the header `User-Agent: Pulsix-Probe/1`, goes directly to the
target (no proxy) and uses a new connection. A compressed body is unpacked before it is
read.

### In the web interface

Add a check on the host, or on a monitoring group, and pick *HTTP(S)*. For example:

| Field | Value |
|---|---|
| Key | `http` |
| URL | `https://{address}/health` |
| Method | `GET` |
| Assertions | `ok=status in 200..299` and `fast=response_ms < 800 @warn` as two rows |
| Timeout (seconds) | `10` |

The fields under *Probing points* set where the check is probed from; see [Vantage
points](/pulsix/reference/checks/vantage-points/).

### In agent.yaml

The `http` check runs on the Pulsix server, so it cannot be defined in an agent's
`agent.yaml`.

### Secret

**secret** names a secret from *Settings → Organization → Secrets*. Its fields are
`username` and `password` (Basic), `token` (Bearer) or `header` and `value` (any one
header); see [Credentials](#credentials). Create the secret first, then name it in the
check. A check that names a secret is probed from the Pulsix server only, and the
secret's values never leave it. A definition several organizations use reads each
organization's own secret of that name.

## Readings

All of them are reported on the host, except the ones per **json_values** and
**assertions** entry.

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `http.up` | the host | 1 or 0 | 1 when a response came back, whatever its status code; 0 when none did |
| `http.failure` | the host | word: `none`, `dns`, `refused`, `timeout`, `unreachable`, `reset`, `tls`, `certificate`, `protocol`, `redirects` or `error` | Why the attempt failed, `none` while up; see [Failure reasons](/pulsix/reference/checks/server-checks/#failure-reasons) |
| `http.status_code` | the host | number | The final response's status code |
| `http.response_ms` | the host | milliseconds | From sending the request to the end of the body, redirects included |
| `http.dns_ms` | the host | milliseconds | Looking up names, summed over every hop; absent when the URL is an IP address |
| `http.connect_ms` | the host | milliseconds | Opening the connection, summed over every hop |
| `http.tls_ms` | the host | milliseconds | The TLS handshake, summed over every hop; absent without https |
| `http.ttfb_ms` | the host | milliseconds | From sending the last request to the first byte of its answer |
| `http.transfer_ms` | the host | milliseconds | From the first byte to the end of the body; 0 for `HEAD` |
| `http.redirects` | the host | count | Redirects followed |
| `http.content_bytes` | the host | bytes | The body's size after unpacking; see [Timing and certificate](#timing-and-certificate) |
| `http.cert_expiry_days` | the host | days | Days until the final https hop's certificate expires, with a fraction; negative once it has. Only for https |
| `http.cert_issuer` | the host | word | Who issued that certificate: its common name, else its organization, else its full name, at most 128 bytes. Only for https |
| `http.body_match` | the host | 1 or 0 | 1 when the body contains **body_contains**. Only with **body_contains** |
| `http.json.value` | each **json_values** entry (item = its name) | number | The number the path selected |
| `http.json.text` | each **json_values** entry (item = its name) | word | The string, `true` or `false` the path selected |
| `http.assertion` | each assertion (item = its name) | word: `pass`, `warn` or `crit` | The assertion's result |
| `http.assertion_actual` | each assertion (item = its name) | word | What was seen |

A status code is not a failure: a server that answers `500` reads `http.up = 1` and
`http.status_code = 500`. Add an assertion such as `ok=status in 200..299` or a rule on
`http.status_code` to alert on it.

Only `http.up` and `http.failure` are reported when the attempt fails; the other readings
go stale until the check is up again. `http.failure`, `http.cert_issuer`,
`http.json.text` and the two assertion readings are words and have no graph.

## Method, headers and body

By default the check sends a plain `GET`. Three optional parameters shape the request:

| Parameter | Values |
|---|---|
| **method** | `GET` (default), `HEAD`, `OPTIONS`, `POST`, `PUT`, `PATCH` or `DELETE` |
| **headers** | Up to 16 lines `Name: value`, each at most 1 024 bytes, the name at most 128 characters. No name twice |
| **body** | Text sent with `POST`, `PUT` or `PATCH`, at most 8 KiB, UTF-8 without NUL characters |
| **content_type** | The body's media type; `application/json` when left empty. Only with a body |

**`POST`, `PUT`, `PATCH`, `DELETE` and any body are off unless the operator of your
Pulsix server turns them on** with
[`PULSIX_PROBE_WRITE_METHODS`](/pulsix/admin/configuration/environment-variables/). Such
a request changes something on the target at every interval, and the Pulsix server can
reach networks your members cannot. While the setting is off, saving such a check is
refused with a message naming the setting. A check stored while it was on shows
*collection failed* with "state-changing requests are turned off on this server
(PULSIX_PROBE_WRITE_METHODS)" on every reading and sends nothing; you can still pause,
rename or retime it, or turn it into a `GET`. `GET`, `HEAD` and `OPTIONS` with headers
always work.

Header names follow these rules:

- Headers Pulsix sets itself are refused: `Host`, `Content-Length`, `Transfer-Encoding`,
  `Connection`, `User-Agent`, `Keep-Alive`, `Proxy-Connection`, `TE`, `Trailer`,
  `Upgrade`, `Expect`, `Accept-Encoding`, and `Content-Type` (use **content_type**).
- Headers that tell a server or proxy where a request came from or which method to use
  are refused: `Forwarded`, `X-Forwarded` and every `X-Forwarded-…`, `X-Real-IP`,
  `X-Original-URL`, `X-Rewrite-URL`, `X-HTTP-Method-Override`, `X-HTTP-Method` and
  `X-Method-Override`.
- Credentials do not belong in plain headers: `Authorization`, `Proxy-Authorization`,
  `Cookie`, and any name containing `token`, `secret`, `password`, `apikey`, `api-key`,
  `api_key`, `access-key`, `access_key` or `session`, or with `auth` as a part of its
  own (`X-Auth`, `X-Auth-User`; `X-Author` is fine), are refused. Put the credential in a
  [secret](#credentials) with the header-and-value form instead, so it is stored
  encrypted and never shown.
- A value may not contain line breaks or other control characters except a tab.

Redirects: `301`, `302` and `303` turn the request into a `GET` without the body;
`307` and `308` repeat it with the body. Your headers, like the secret, are not sent on
once a redirect leads to another scheme, host or port, and stay off for the rest of
that attempt.

A check with headers, a body or a method other than `GET` and `HEAD` runs from the
Pulsix server only; monitoring groups as probing points cannot be set for it, because an
agent from an earlier release would send a plain `GET` instead.

## Timing and certificate

Besides `http.response_ms`, an `http` check splits the time up:

| Reading | Meaning |
|---|---|
| `http.dns_ms` | looking up names, summed over every hop; absent when the URL is an IP address |
| `http.connect_ms` | opening the connection, summed over hops |
| `http.tls_ms` | the TLS handshake, summed over hops; absent without https |
| `http.ttfb_ms` | from sending the last request to the first byte of the answer |
| `http.transfer_ms` | from the first byte to the end of the body |
| `http.redirects` | redirects followed (0 when **follow_redirects** is off) |
| `http.content_bytes` | body size, counted after unpacking; see below for bodies over 1 MiB. Never an error |
| `http.cert_expiry_days` | days until the final https hop's certificate expires (negative once it has); only for https |
| `http.cert_issuer` | who issued that certificate (its common name, else its organization, else its full name); only for https |

The TLS check reports `tls.cert_issuer` the same way. The host page draws the latest
split as a bar, *Timing of* the check. A failed attempt reports `http.failure` and none
of these; they go stale until the check is up again.

The body is read up to 1 MiB and kept for **body_contains**, **json_values** and the
assertions. For a longer body, `http.content_bytes` is the length the server declared
(its `Content-Length`), or 1 MiB when it declared none. Only a check with a `size`
assertion reads further, up to 16 MiB, to count the body; past that the same rule
applies with 16 MiB. Response headers are read up to 1 MiB as well.

## JSON values

**json_values** lists up to 32 entries, one per line, each `name=path`:

```text
queue_depth=$.queues[0].depth
status=$.status
db=$.checks[?@.name == 'db'].status
```

- The name has 1 to 64 letters, digits, `_`, `.` or `-`, and each name is used once in a
  check, also across **json_values** and **assertions**. It becomes the item of the
  readings.
- The path is a JSONPath starting with `$`, at most 512 bytes.
- A check with the method `HEAD` cannot have **json_values**: a `HEAD` response has no
  body. Every other method can.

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
| Filters with `== != < <= > >=` against a number, a string, `true`, `false` or `null`, an existence test `@.field`, combined with `&&`, `\|\|`, `!` and parentheses | `$.checks[?@.name == 'db' && @.ok == true].status` |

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

### When a value cannot be read

An error is shown on the item of the entry. It is attached to the **numeric** reading
`http.json.value` of that name, **also for a value that is a string or a boolean**, so a
rule on the text reading never sees it.

| Text | Meaning |
|---|---|
| the path matched nothing | Nothing in the document is selected |
| the path matched *n* values | More than one value is selected |
| the path matched an object | The one value is an object |
| the path matched a list | The one value is a list |
| the path matched null | The one value is `null` |
| the number is out of range | A number outside the range of a 64-bit float, or longer than 64 characters |
| the path is not allowed | The path uses something outside the supported subset |
| the path selected too much | The path (or all paths of the check together) did too much work |
| the probe ran out of time | The timeout passed while reading; this entry and the ones after it |

These affect **every** entry:

| Text | Meaning |
|---|---|
| the response is not JSON | The body is not one valid JSON value |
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
the secret and that field: `secret "<name>": field "username" must not contain a colon`.
Neither ever shows a value. A secret that does not exist reads `secret "<name>" is not
defined`.

- **Credentials never leave the origin.** When a redirect changes the scheme, the host or
  the port, the credentials are dropped for good and the following requests go without
  them, also if a later redirect leads back.
- A **url** with a user name or password in it is refused. Put the credentials in a
  secret.
- Values never appear in an error, the activity log or the page.

## Assertions

**assertions** states what a good response looks like, one statement per line, such as
`ok=status == 200` or `fast=response_ms < 800 @warn`. The syntax, the operators, the
two readings `http.assertion` and `http.assertion_actual` and the default rules are the
same for every check and are described on [Assertions](/pulsix/reference/checks/assertions/).
The `http` check's subjects:

| Subject | What it is | Operators |
|---|---|---|
| `status` | The final response's status code | numeric |
| `response_ms` | `http.response_ms` | numeric |
| `ttfb_ms` | `http.ttfb_ms` | numeric |
| `size` | `http.content_bytes`, with the body counted up to 16 MiB | numeric |
| `redirects` | `http.redirects` | numeric |
| `cert_days` | `http.cert_expiry_days` | numeric |
| `html("selector") count` | How many elements match the [selector](#selectors) | numeric |
| `cert_issuer` | `http.cert_issuer` | text |
| `body` | The first 1 MiB of the body as text | text |
| `header("Name")` | The final response's header, the name without regard to case; several values joined with ", " | text, `exists`, `!exists` |
| `json("$.path")` | The value at a JSONPath, in the [subset of **json_values**](#supported-jsonpath) | text, `exists`, `!exists` |
| `html("selector")` | The text of the first element that matches the [selector](#selectors), its whitespace collapsed | text, `exists`, `!exists` |

Numeric subjects take `<` `<=` `>` `>=` `==` `!=` `in a..b`; text subjects `==` `!=`
`contains` `!contains` `matches` `!matches`.

```text
ok=status == 200
fast=response_ms < 800 @warn
cert=cert_days > 14 @warn
no_error=body !contains "Internal Server Error"
version=json("$.version") matches "^2\\."
title=html("h1") == "Welcome"
cards=html("ul.products > li") count in 3..50
cache=header("Cache-Control") exists
redirect_free=redirects == 0
```

Details:

- `body`, `json`, `html` and `size` need a body; a check with the method `HEAD` and such
  an assertion is refused.
- An assertion's name must differ from every **json_values** name.
- **JSON values**: a string compares by its value, a number by its text (`2.0` as `2`),
  `true`, `false` and `null` by their spelling. A path that selects an object or a list
  passes `exists` and fails every other operator, `!=` included; the value seen is
  `object` or `array`. A path that selects several values passes `exists`, fails
  `!exists` (the value seen is "*n* values"), and is an error for every other operator.
- **A header** `Set-Cookie` is judged but its value is never stored: the value seen is
  `(hidden)`.
- `html("…") count` is 0 when nothing matches; `html("…")` is then *absent*.

### Selectors

`html(...)` takes a supported subset of CSS selectors: type names and `*`, `#id`, `.class`,
`[attr]`, `[attr="v"]` and the forms `~=` `^=` `$=` `*=`, and combinations of these.
Elements combine with four combinators: descendant (space), child (`>`), the element
directly after another at the same level (`+`) and any later element at the same level
(`~`). Groups are separated by commas.

The position and state helpers are `:first-child`, `:last-child`, `:only-child`,
`:nth-child()` and `:nth-last-child()` (counted from the end); `:first-of-type`,
`:last-of-type`, `:only-of-type`, `:nth-of-type()` and `:nth-last-of-type()`, which count
only elements with the same tag name; `:empty` (no child elements and no text); `:root`
(the page's top element); and `:not()`, which leaves out elements matching any of one or
more simple selectors separated by commas, such as `li:not(.ad, [hidden])`. The `nth`
forms take a number, `odd`, `even` or a pattern `An+B`: `2n+1` is every second element
starting with the first, `-n+3` the first three. A and B are at most 1 000 000.

Examples:

```text
html("h2 + p") contains "In stock"
html("tr:nth-child(2n) td:last-child") count == 10
html("li:not(.ad)") count >= 5
```

Not supported, and refused when the check is saved with a message naming the part:
`:has`, `:is`, `:where`, `:nth-child(… of S)`, states such as `:hover`, `:checked` or
`:disabled`, `:lang`, `:dir`, `:link`, pseudo-elements, combinators or another `:not`
inside `:not()`, the attribute forms `|=` and flags such as `i`, escapes (`\`),
comments, and more than one `#id` in a compound. At most 256 bytes, 8 compound
selectors per comma-separated part and 16 simple selectors per compound; inside
`:not()` every simple selector counts toward the 16, and the `:not` itself as one more.

An agent used as a probing point reads the sibling combinators and the newer helpers
only once it runs the release that brought them. Until it is updated, it reports such an
assertion as not valid rather than judging it differently.

Tag and attribute names ignore case; attribute values, ids and classes are
case-sensitive. Attributes with a namespace prefix (such as SVG's `xlink:href`) never
match. Pulsix reads the page with a simple parser: it does not add `html`, `head` or
`body` that the page leaves out, and broken markup can group differently than in a
browser.

### When an HTTP assertion cannot be judged

Assertions are judged only when the check is up. Besides the [cases every check
has](/pulsix/reference/checks/assertions/#when-an-assertion-cannot-be-judged), an
`http` assertion is an error on its readings, not a failure, when:

- the body is longer than 1 MiB and the statement needs the whole body (`!contains`,
  `!matches`, `!exists`, anything on `json` or `html`): "the response is larger than
  1 MiB". `contains`, `matches` and `exists` still pass when they find what they look for
  in the first 1 MiB, and `==` and `!=` on `body` are still judged, since such a body
  equals no statement;
- the body's transfer broke off: "the response was cut short". Then `==` and `!=` on
  `body` cannot be judged either;
- `size` is asked of a body longer than 16 MiB whose server declared no length: "the
  response is larger than 16 MiB";
- the JSON cannot be read: "the response is not JSON", "the response is nested too
  deeply", "the path selected too much", "the path matched *n* values" (except with
  `exists` and `!exists`) or "the number is out of range";
- the HTML cannot be read: "the page is too complex to parse" or "the selector took too
  much work";
- `cert_days` or `cert_issuer` is asked of a response that did not arrive over https:
  "the response did not arrive over https";
- the Pulsix server was too busy to read the body for `json` and `html` before the
  timeout: "the manager was too busy to read the response", or the timeout passed while
  they were judged: "the probe ran out of time".

## Default rules

| Rule | Condition | Severity |
|---|---|---|
| HTTP check down | `http.up < 1` | critical |
| Web assertion failed | `http.assertion` is `warn` | warning |
| Web assertion failed (critical) | `http.assertion` is `crit` | critical |

Every organization has them, and they judge every `http` check, whatever its key. The
alert of *HTTP check down* names the failure reason; see [Default
rules](/pulsix/reference/checks/server-checks/#default-rules) and
[Assertions](/pulsix/reference/checks/assertions/#default-rules).

Example rules of your own:

- `http.status_code >= 500`, critical: the server answers with an error.
- `http.cert_expiry_days < 14`, warning: renew the certificate.
- `http.response_ms > 2000` for 10 minutes, warning: the site is slow.

## Errors

A request that fails reads `http.up = 0` with a [failure
reason](/pulsix/reference/checks/server-checks/#failure-reasons); that is a reading, not
an error. A check that cannot be attempted at all shows *collection failed* on its
readings instead:

| Text | Meaning and what to do |
|---|---|
| host has no address | The URL contains `{address}` and the host has none. Give the host an address |
| target address not allowed | The address is one the Pulsix server never checks; see [Addresses that are never checked](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked) |
| `secret "<name>" is not defined` | Create the secret under *Settings → Organization → Secrets*, or correct the name |
| `secret "<name>" must hold username and password, token, or header and value` | The secret holds none of the [forms](#credentials), or parts of two |
| `secret "<name>": field "<field>" …` | One field of the secret is invalid; the text says why |
| state-changing requests are turned off on this server (PULSIX_PROBE_WRITE_METHODS) | The check sends `POST`, `PUT`, `PATCH`, `DELETE` or a body, and the server no longer allows it. Turn it into a `GET` or ask the operator |

Errors of single JSON values and assertions are listed under [When a value cannot be
read](#when-a-value-cannot-be-read) and [When an HTTP assertion cannot be
judged](#when-an-http-assertion-cannot-be-judged).

## Examples

### A website's health

| Field | Value |
|---|---|
| URL | `https://{address}/health` |
| Assertions | `ok=status in 200..299`, `fast=response_ms < 800 @warn`, `cert=cert_days > 14 @warn` |

Bound to the monitoring group of your web servers, it checks each of them. A server that
stops answering raises *HTTP check down*; a wrong status raises *Web assertion failed
(critical)*; a slow answer or a certificate that expires within 14 days raises *Web
assertion failed*.

### A value from a JSON API

Create a secret `api-token` with the field `token`. Add a check with:

| Field | Value |
|---|---|
| URL | `https://api.example.com/status` |
| Secret | `api-token` |
| JSON values | `queue_depth=$.queues[0].depth` and `version=$.version` |

`queue_depth` is reported as `http.json.value` on the item `queue_depth`; a rule on
`http.json.value` bound to that item warns when it passes 1 000. `version` is a word
(`http.json.text`) shown on the host page.

### A health check that needs a POST

With `PULSIX_PROBE_WRITE_METHODS` turned on by the operator:

| Field | Value |
|---|---|
| URL | `https://{address}/api/ping` |
| Method | `POST` |
| Request headers | `Accept: application/json` |
| Request body | `{"ping": true}` |
| Assertions | `pong=json("$.pong") == "true"` |

The check runs from the Pulsix server only, because it sends a body.

## Related pages

- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/) — the target,
  failure reasons, addresses that are never checked
- [Assertions](/pulsix/reference/checks/assertions/)
- [Vantage points](/pulsix/reference/checks/vantage-points/)
- [TLS check](/pulsix/reference/checks/tls/)
- [Organization secrets](/pulsix/user/organization-secrets/)
- [Environment variables](/pulsix/admin/configuration/environment-variables/) —
  `PULSIX_PROBE_WRITE_METHODS`
- [Rules and states](/pulsix/user/rules-and-states/)
