---
title: Create a Bucket
description: Create a new S3 bucket in S3 Manager with a valid name, optional versioning, and optional Object Lock, and turn versioning on or off later.
sidebar:
  order: 9
---

You can create a new bucket directly from the sidebar. The bucket is created in the region of the current account.

## Opening the Create bucket dialog

Choose the account in the account picker at the top of the sidebar, then click **+ Create bucket** below the bucket tree. The **Create bucket** dialog opens.

## Bucket name

Enter a **Bucket name**. S3 Manager checks the name as you type and shows the naming rules below the field if the name does not meet them:

- 3 to 63 characters long.
- Lowercase letters, numbers, hyphens (`-`), and dots (`.`) only.
- Must start and end with a letter or number.
- No consecutive dots (`..`).
- Must not be formatted as an IP address (for example, `192.168.1.1` is not allowed).

The **Create bucket** button stays disabled until the name is valid.

## Options

### Enable Object Lock

Turn on **Enable Object Lock** to create the bucket with Object Lock active. Object Lock prevents objects from being deleted or overwritten for a defined period.

:::caution
Object Lock can only be enabled at bucket creation time. It cannot be added to an existing bucket.
:::

Enabling Object Lock also enables versioning, because S3 requires versioning for Object Lock to work. The **Enable versioning** switch turns on and is disabled while Object Lock is on.

After the bucket is created, set the default retention on the **Object Lock** tab of the bucket settings. See [Object Lock](/s3manager/guide/object-lock/).

### Enable versioning

Turn on **Enable versioning** to turn on S3 versioning for the bucket. Versioning keeps all versions of every object, so overwritten or deleted objects can be recovered.

Versioning can be enabled independently of Object Lock. If you enable Object Lock, versioning is included automatically.

## Creating the bucket

Click **Create bucket**. S3 Manager creates the bucket and, if versioning is requested (directly or because Object Lock is on), enables versioning on it. If versioning cannot be enabled after the bucket was created, S3 Manager says so: the bucket exists, but without versioning. You can turn it on later as described below.

After a successful creation, *Bucket created* confirms it, the dialog closes and the new bucket appears in the sidebar tree.

## Versioning on an existing bucket

To check or change versioning later, open the bucket's settings (the **Bucket settings** button on the Files screen, or **Bucket settings** in the bucket's menu in the sidebar tree) and click the **Versioning** tab.

The **Status** shows *Not enabled*, *Enabled* or *Suspended*.

- **Enable versioning** turns versioning on.
- **Suspend versioning** stops creating new versions, after the confirmation *Suspend versioning on this bucket? Existing versions are kept; new writes stop creating versions.*

Once enabled, versioning can only be suspended, not fully removed. To work with the versions of an object, use the **Versions** tab of the detail panel; see [Versions](/s3manager/guide/object-operations/#versions).
