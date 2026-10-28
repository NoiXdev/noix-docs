---
title: Server Protocol
description: Reference for building a server for nfc-keyboard-emulator — scan payload, HTTP push, WebSocket messages, config file, configuration link and JSON Schema.
sidebar:
  order: 6
---

This page is for developers who build the server side of the [server integration](/nfc-keyboard-emulator/guide/server-integration/). It describes everything the app sends and accepts. Protocol version: **1**.

## Overview

The app knows a server address and a token, and nothing else about your system. Your server decides what a scan means.

| Mode | Transport | Trigger |
|---|---|---|
| HTTP push | The app sends one HTTP `POST` per scan. | Every scan |
| WebSocket stream | The app opens a WebSocket and sends a message per scan. | Every scan |
| WebSocket request | Same WebSocket. Your server sends a `scan_request`. | The next scan only, as the answer to that request |

All messages are JSON objects with a `type` field. Rules that apply everywhere:

- **Ignore unknown fields.** New optional fields can be added within version 1 without changing `protocolVersion`.
- Only successful reads are sent. A card that could not be read produces no message.
- The device name (set per station) is sent with every `scan`, `scan_response`, `hello` and `test` message. Every scan carries a `scanId` (a new UUID per scan).
- Failed deliveries are not queued or retried. If your server is down, the scan is lost.

## Messages from the app

### scan

Sent for every scan by HTTP push and WebSocket stream.

```json
{
  "type": "scan",
  "protocolVersion": 1,
  "scanId": "6f1c9a52-6c1e-4a59-9a43-1d1f5b0f2b7e",
  "device": "Reception",
  "reader": "ACS ACR122U PICC Interface",
  "uid": "04A2B3C4D5E6F7",
  "uidFormatted": "04:A2:B3:C4:D5:E6:F7",
  "uidLength": 7,
  "timestamp": "2026-10-28T13:45:21.123Z"
}
```

| Field | Description |
|---|---|
| `type` | `"scan"`. |
| `protocolVersion` | `1`. |
| `scanId` | A new UUID for every scan. |
| `device` | The device name from the station's settings, or the computer's host name if none is set. Also sent in `hello` and `test`. |
| `reader` | The name of the reader that saw the card. |
| `uid` | The card UID in canonical form: uppercase hex, no separators, in the order the reader returned it. It does **not** depend on the user's output format settings, so rely on this field. |
| `uidFormatted` | The UID as the user's output format renders it (case, separator, byte order, prefix). Not meant for matching; use `uid`. |
| `uidLength` | Length of the UID in bytes. |
| `timestamp` | When the scan happened: RFC 3339 in UTC with millisecond precision and a `Z` suffix, as in `2026-10-28T13:45:21.123Z`. |

### hello

Sent by the app right after the WebSocket connects. It tells the server which modes are on, so a server can decide whether sending `scan_request` makes sense.

```json
{
  "type": "hello",
  "protocolVersion": 1,
  "device": "Reception",
  "appVersion": "1.1.0",
  "modes": { "stream": true, "request": true }
}
```

The app sends `hello` again on the same connection if the user switches the stream or request toggle. If the device name, URL or token change, the app reconnects instead.

### scan_response

Sent when a scan answers a `scan_request`. It has all fields of `scan`, with `type` set to `scan_response` and the added `requestId`.

```json
{
  "type": "scan_response",
  "requestId": "abc",
  "protocolVersion": 1,
  "scanId": "6f1c9a52-6c1e-4a59-9a43-1d1f5b0f2b7e",
  "device": "Reception",
  "reader": "ACS ACR122U PICC Interface",
  "uid": "04A2B3C4D5E6F7",
  "uidFormatted": "04:A2:B3:C4:D5:E6:F7",
  "uidLength": 7,
  "timestamp": "2026-10-28T13:45:21.123Z"
}
```

If **stream** is also on, the same scan is sent as a separate `scan` message right after the `scan_response`, with the same `scanId`. If HTTP push is on, it is pushed too. A server that handles both messages should use `scanId` to avoid processing the scan twice.

### scan_request_ended

Sent whenever a request ends without a scan answering it.

```json
{ "type": "scan_request_ended", "requestId": "abc", "reason": "timeout" }
```

| `reason` | When |
|---|---|
| `timeout` | The time limit passed. |
| `cancelled` | The server sent `scan_request_cancel`, or the user switched **Answer scan requests** off. |
| `superseded` | A request with a different `requestId` arrived and replaced this one. |
| `disabled` | The request was refused because **Answer scan requests** is off. |

If the connection drops while a request is pending, the request is dropped and no message can be sent. Request again after the app reconnects (it sends a new `hello`).

### test (HTTP only)

Sent by the **Test** button of the HTTP card. Answer with a 2xx status.

```json
{ "type": "test", "protocolVersion": 1, "device": "Reception" }
```

## Messages to the app

Only on the WebSocket, and only used by the request mode.

### scan_request

Asks for the next scan.

```json
{ "type": "scan_request", "requestId": "abc", "timeoutMs": 30000 }
```

| Field | Description |
|---|---|
| `requestId` | Required string. Echoed in `scan_response` and `scan_request_ended`. |
| `timeoutMs` | Optional. How long the app waits for a card. Default 30 000 (30 s). Values are clamped to between 1 and 300 000 (5 minutes). If `timeoutMs` is present but is not a non-negative integer, the app ignores the whole `scan_request`. |

### scan_request_cancel

Cancels the pending request with that id. The app answers with `scan_request_ended` and reason `cancelled`. A cancel for an unknown id is ignored.

```json
{ "type": "scan_request_cancel", "requestId": "abc" }
```

## HTTP push

For every scan, the app sends:

```http
POST /api/scans HTTP/1.1
Content-Type: application/json
Authorization: Bearer <token>
User-Agent: nfc-keyboard-emulator/1.1.0
```

with a `scan` message as the body. The request goes to the configured URL; the path `/api/scans` above is only an example. The `Authorization` header is left out if no token is set.

How the app treats your answer:

| Your response | Result in the app |
|---|---|
| Any `2xx` status | Success. The response body is ignored. |
| `401` or `403` | **Token rejected.** Reported separately from an unreachable server. |
| Any other status, including `3xx` and `5xx` | Error: **Server answered with HTTP *n***. |
| No answer within **5 seconds**, or no connection | Error: **Server did not answer in time**, or **Server unreachable**. |

The app does **not follow redirects**. A redirect would turn the `POST` into a `GET` or send scan data to a host the user never configured, so a `3xx` is reported as an HTTP status error. Always configure the final URL.

Answer quickly and do slow work after responding. Errors are reported to the user and the scan is not sent again.

## WebSocket

### Connecting

- The app connects to the configured `ws://` or `wss://` URL. Opening the connection times out after **10 seconds**.
- The token is sent as `Authorization: Bearer <token>` on the HTTP upgrade request (not in a message). Check it there, before accepting the upgrade. Answer `401` or `403` to refuse a token.
- After the connection opens, the app sends `hello`.
- All messages are JSON in text frames. Binary frames and unknown message types are ignored.

### Keepalive and reconnecting

- The app sends a WebSocket **ping every 30 seconds**. Answer with the usual pong (most WebSocket libraries do this on their own).
- If the app hears nothing from the server for more than **40 seconds** (one ping interval plus 10 seconds), not even a pong, it drops the connection at the next ping and reconnects. The same happens when a message cannot be written within **10 seconds**. The user sees the reason `no response`. This catches connections that died without being closed, for example after the computer slept or changed networks.
- If the connection drops or cannot be opened, the app reconnects with exponential backoff: 1 second, doubling up to 60 seconds, each delay varied randomly by ±20 %. The backoff is only reset once a connection has stayed open for **30 seconds**. A server that accepts the upgrade and then closes the connection at once is therefore retried with growing delays, not every second.
- If the upgrade is refused with **401 or 403**, the app **stops retrying** and shows **token rejected**. It only tries again when the user changes the URL or token, or clicks **Reconnect**. A revoked station therefore does not keep hitting your server. Other failures, including other HTTP statuses, are retried.

### Scan requests

1. Your server sends `scan_request`. The app arms: the status bar shows **waiting for scan** and, if notifications are on, a notification appears.
2. The next successful scan answers it with `scan_response`. That scan is **not typed** as keystrokes, even when typing is armed, because the user is most likely looking at the browser page that asked for it. In the app's log it has the status **Answered server request**.
3. Only **one request is pending** at a time. A new `scan_request` replaces the old one, which ends with `superseded`. Repeating the same `requestId` just restarts the timer.
4. A request ends with `scan_request_ended` if it times out, is cancelled, is superseded or is refused (see [above](#scan_request_ended)).
5. If **Answer scan requests** is switched off, the app does not arm and immediately answers with `scan_request_ended` and reason `disabled`.

A scan that arrives while no request is pending is a normal scan: typed if typing is armed, and sent as `scan` if stream is on.

### Delivery semantics

Protocol version 1 has no acknowledgement. The app counts a WebSocket scan as delivered once it has been written to an open connection. A future version can add an optional acknowledgement message without a version bump, because apps ignore message types they do not know.

## Config file

Server settings can be exported and imported as a JSON file, so your server can generate a ready-made configuration for each station.

```json
{
  "$schema": "https://docs.noix.dev/nfc-keyboard-emulator/server-config.v1.schema.json",
  "format": "nfc-keyboard-emulator/server-config",
  "version": 1,
  "deviceName": "Reception",
  "http": {
    "enabled": true,
    "url": "https://example.com/api/scans",
    "token": "station-token"
  },
  "ws": {
    "url": "wss://example.com/scanner",
    "token": "station-token",
    "stream": true,
    "request": true
  }
}
```

| Key | Type | Description |
|---|---|---|
| `$schema` | string | Optional. Ignored by the app. |
| `format` | string | **Required.** Must be `nfc-keyboard-emulator/server-config`. |
| `version` | integer | **Required.** Must be `1`. A higher version is rejected with a message asking the user to update the app. |
| `deviceName` | string | Name sent with every scan, `hello` and `test` message. An empty string clears it, which means the computer's host name. |
| `http.enabled` | boolean | Switches HTTP push on or off. |
| `http.url` | string | Empty, or an absolute `http://` or `https://` URL with a host. The scheme must be lowercase. |
| `http.token` | string | Sent as `Authorization: Bearer <token>`. Only visible ASCII characters (`!` to `~`): no spaces, line breaks, control characters or non-ASCII letters. |
| `ws.url` | string | Empty, or an absolute `ws://` or `wss://` URL with a host. The scheme must be lowercase. Shared by stream and request mode. |
| `ws.token` | string | Sent as `Authorization: Bearer <token>` on the upgrade request. Same characters as `http.token`. |
| `ws.stream` | boolean | Send every scan over the WebSocket. |
| `ws.request` | boolean | Answer scan requests. |

Strings are trimmed of surrounding whitespace. Unknown keys are ignored. A file that is not JSON, has another `format`, or contains an invalid URL or a token with other characters is rejected as a whole.

### Absent versus empty

Every key except `format` and `version` is optional, and so is every key inside `http` and `ws`.

- **Absent key or section:** that setting stays as it is.
- **Present key:** the setting is replaced, even with an empty string.

To clear a value, send it explicitly, for example `"token": ""`. This lets you change a URL without sending the token again:

```json
{
  "format": "nfc-keyboard-emulator/server-config",
  "version": 1,
  "http": { "url": "https://new.example.com/api/scans" }
}
```

The user always sees a preview of the result and must confirm before anything is applied. Tokens are never shown in the preview, only whether they stay unchanged, are set, or are cleared. The preview shows each server address before and after the import, and warns when a stored token would be sent to a different address, or when `https://` or `wss://` would become `http://` or `ws://`. To move a station to a new server without that warning, send the new token along with the new URL.

Export writes all keys, including the tokens.

### JSON Schema

The schema for version 1 is published at:

```text
https://docs.noix.dev/nfc-keyboard-emulator/server-config.v1.schema.json
```

Use it to validate the files you generate.

## Configuration link

A web page can apply a configuration by linking to the app:

```text
nfc-keyboard-emulator://configure?config=<base64url(JSON)>
```

`<base64url(JSON)>` is the config file above, UTF-8 encoded and written in URL-safe Base64 (`-` and `_` instead of `+` and `/`) **without** `=` padding. The app also accepts the standard alphabet and padding, but generate the URL-safe form.

Opening the link starts the app, or brings the running app to the front, and shows the same preview as a file import. Nothing is applied without the user's confirmation. If the link cannot be decoded, the app shows **This link is not a valid server configuration.** If it decodes but the configuration is invalid, the app shows the same errors as for a file import (wrong format, unsupported version, invalid URL). The app must be installed for the link to work, and the browser may ask the user before opening it.

```js
// Builds a configuration link for one station.
function configLink(config) {
  const bytes = new TextEncoder().encode(JSON.stringify(config));
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  const base64url = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `nfc-keyboard-emulator://configure?config=${base64url}`;
}

const href = configLink({
  format: "nfc-keyboard-emulator/server-config",
  version: 1,
  deviceName: "Reception",
  ws: {
    url: "wss://example.com/scanner",
    token: "station-token",
    stream: true,
    request: true,
  },
});
```

## Example server

A small Node.js server that handles HTTP push, stream and scan requests, with a demo page, is in the app repository: [`examples/server`](https://github.com/NoiXdev/nfc-keyboard-emulator/tree/main/examples/server). It needs Node.js 22 or newer.

```bash
cd examples/server
npm install
TOKEN=dev node server.mjs
```

The server listens on `127.0.0.1:8787` only. Open `http://localhost:8787/` for the demo page and enter these in the app's **Server** view, using `dev` as the token:

| Mode | URL |
|---|---|
| HTTP push | `http://localhost:8787/scans` |
| WebSocket (stream and request) | `ws://localhost:8787/scanner` |

In the demo page, click **Scan** and hold a card to the reader to see a request being answered. The comments in `server.mjs` explain each protocol rule. It is reference code, not production code: the page's own socket has no authentication and all state is kept in memory.

## Security notes for integrators

- **Issue one token per station** (or per user), so you can tell stations apart and revoke one without touching the others. Compare tokens in constant time.
- **Check the token before anything else**: on the HTTP request, and on the WebSocket upgrade request. Answer `401` or `403`; the app reports it as a rejected token and stops reconnecting.
- **Use `https://` and `wss://`.** Over `http://` and `ws://` the token travels in clear text.
- **Generate configuration links on demand** for the logged-in user. A link carries a token, so do not store links, put them in emails, or share them. Prefer short-lived or single-use tokens where you can.
- **Never log tokens**, in the `Authorization` header, in config files or in links. The same goes for access logs that record URLs, if you put a token in a link.
- **Treat `uid` as data, not as proof.** A UID is an identifier and can be cloned. Decide on the server which user a token belongs to and what that user may do.
- **Validate input.** Ignore unknown fields, and reject messages that do not match the shape you expect.
