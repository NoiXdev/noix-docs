---
title: S3 connection actions and buckets
description: The Connection Actions menu for S3 connections, which rows are available where, and how to create a bucket.
sidebar:
  order: 12
---

:::note[Coming in the next release]
Everything on this page is new after v1.6.0. A v1.6.0 build has no Connection Actions menu, no way to create a bucket, and no per-file retention.
:::

A connection to S3-compatible storage has settings of its own: versioning, cross-origin rules, locking, and the buckets themselves. macSCP gathers them in one menu in the window's toolbar, next to the Upload and Download buttons.

## The Connection Actions menu

The menu is the circled-dots button labelled **Connection Actions**; its tooltip reads "Manage this connection". It appears while an S3 tab is connected. SFTP and WebDAV connections have no such menu, so nothing is drawn for them.

It always lists the same four rows:

| Row | Page |
|---|---|
| **Create Bucket…** | This page, [below](#creating-a-bucket) |
| **Versioning…** | [Versioning](/macscp/guide/s3-versioning/) |
| **CORS Rules…** | [CORS rules](/macscp/guide/s3-cors/) |
| **Object Lock…** | [Object Lock](/macscp/guide/s3-object-lock/) |

### Which rows you can use

A row that cannot be carried out on this connection, where you are now, is **greyed out, not hidden**. Whether it is live depends on where the remote pane is standing:

| Row | Live when |
|---|---|
| **Create Bucket…** | The connection starts at the bucket list **and** the remote pane is showing that list. Inside a bucket it is greyed out. |
| **Versioning…**, **CORS Rules…**, **Object Lock…** | There is a bucket to apply them to. On a connection to a single bucket that is always the case. On a connection that starts at the bucket list it is the bucket the remote pane is inside; at the list itself these three are greyed out. |

So the rows trade places as you move: open a bucket and **Create Bucket…** greys out while the other three become live; go back to the list and it is the other way round.

A connection to one bucket never offers **Create Bucket…**. A bucket made there would not appear anywhere in the browser. To make buckets, use a connection that starts at the bucket list (see [your first connection](/macscp/getting-started/first-connection/)).

Every setting needs your access key to be allowed to read and change it. When it is not, the sheet says "Your access key is not allowed to…" and names what it could not do. When the storage service does not support a setting or turns the request down for another reason, the sheet says the setting could not be read or could not be changed; it does not repeat the service's own wording.

Each change you make from these sheets is written to the connection's [audit log](/macscp/guide/audit-log/).

## Creating a bucket

Open the remote pane's bucket list, then choose **Connection Actions → Create Bucket…**.

1. Type a **bucket name**. The name has 3 to 63 characters, made of lowercase letters, digits, hyphens or dots; it starts and ends with a letter or a digit, and cannot look like an IP address. **A bucket cannot be renamed later.** The sheet names the first rule your text breaks as you type.
2. Decide on the two switches, **Versioning** and **Object Lock**. Both are covered below. Leave both off for a plain bucket.
3. Press **Create**. The sheet says "The bucket “…” was created." and the list refreshes, so the new bucket appears in it. **Close** ends the sheet.

### The two switches

Both are one-way, which the sheet says in plain words under each:

- **Versioning.** "Once switched on, versioning can be suspended later but not removed." While it is on, every earlier version of a file is kept and counts toward your storage costs. See [Versioning](/macscp/guide/s3-versioning/).
- **Object Lock.** "Object Lock can never be switched off for this bucket, and it keeps versioning on for good." Ticking it ticks **Versioning** too and holds it on: the Versioning box cannot be cleared while Object Lock is ticked. See [Object Lock](/macscp/guide/s3-object-lock/).

:::caution
macSCP can only switch Object Lock on **when the bucket is created**. It will not switch it on for a bucket that already exists, and nothing can switch it off afterwards. If you may want locked files in this bucket later, decide now.
:::

### Names that are already in use

The sheet compares your name with the buckets in the list the remote pane is showing. A name that is already there is refused: "Your list already has a bucket with this name. Choose a different name." If the list has not been loaded, for example because it failed to load, the sheet says it cannot check that the name is free and asks you to refresh the list first. **Create** stays off until it can check.

A name can still be refused by the service: "That bucket name is already taken by another account" (bucket names are shared by everyone using the service), or "You already own a bucket with that name" when the bucket exists but your list was out of date.

### When creating does not finish

If creating the bucket with versioning or Object Lock fails after the bucket itself was made, the sheet says so instead of just "failed": the bucket exists, but it may not have the settings you chose. Do not create it again. Open **Versioning…** and **Object Lock…** for it to see what it actually has. If a request was interrupted in a way that does not say whether the bucket was made, the sheet says the bucket may exist now; refresh the list and check.

## An account with no buckets

An account that has no buckets yet can now be opened. Up to and including v1.6.0, connecting with the bucket list as the starting point stopped with "This key can list buckets, but the account has none." Now the connection opens on an empty list, and **Create Bucket…** is live, so the first bucket is made from inside macSCP. A key that is not allowed to list buckets at all is still turned away, as before.
