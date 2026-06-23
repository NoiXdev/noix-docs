---
title: Users and Access
description: How to create and manage user accounts in Inventorix — including login settings, the users table, and viewing assets per user.
sidebar:
  order: 5
---

User accounts in Inventorix represent people who can own assets and, optionally, sign in to the panel. Both capabilities are managed from the **Allgemein > Users** section.

## The users table

The users list shows all people in the system, whether or not they can sign in.

### Columns

| Column | Searchable | Sortable | Toggleable |
|--------|-----------|---------|-----------|
| Display name (Anzeigename) | Yes | Yes | Yes (hidden by default) |
| First name (Vorname) | Yes | Yes | No |
| Last name (Nachname) | Yes | Yes | No |
| E-mail address | Yes | Yes | No |

The navigation badge for the Users section shows the count of enabled vs. disabled logins (e.g. `3/2` means 3 enabled, 2 disabled).

## Creating a user

Click **New user** from the users list. The form is organised into tabs.

### Allgemein (General) tab

| Field | Required | Description |
|-------|----------|-------------|
| First name (Vorname) | Yes | The person's given name |
| Last name (Nachname) | Yes | The person's family name |

On the **edit** form (not create), a **Display name (Anzeigename)** field also appears. It defaults to `firstname lastname` and can be regenerated from the first/last name fields using the refresh icon button.

### Login tab

| Field | Required | Condition | Description |
|-------|----------|-----------|-------------|
| Login enabled | No | Always visible | Toggle — enables or disables panel sign-in for this user |
| E-mail address | Yes (if login enabled) | Visible only when login enabled | The e-mail used to sign in |
| Password | Yes (if login enabled) | Visible on create only | The initial password — not shown when editing |

:::caution
Setting **Login enabled** to off prevents the user from signing in to the panel, regardless of whether a password is set. The user can still own assets.
:::

On edit, the e-mail and password management are visible only when **Login enabled** is on. To reset a password, disable and re-enable the toggle, which will re-show the password field.

### Assets tab

The **Assets** tab on the user form shows a searchable, multi-select combobox listing all assets in the system. Assets are displayed as `(Manufacturer) Model name`. You can assign or remove asset ownership directly from here.

:::note
Asset ownership is also changed automatically when you complete a handover. Managing it here is useful for correcting ownership directly without creating a formal handover record.
:::

## Editing a user

From the users list, click the **Edit** action on any row. The edit form adds:

- **Created at** and **Last modified at** timestamps in the header.
- The **Display name** field (hidden on create, shown on edit).

## Deleting a user

From the users list, click **Delete** on the row. Bulk delete is also available via the checkbox selection and the bulk actions toolbar.

:::caution
Deleting a user does not delete their assets. Assets owned by a deleted user will show a "Former user" label in history entries.
:::

## Per-user asset view

On the user edit page, an **Assets** relation manager tab below the form shows all assets currently owned by that user. The table includes columns for state, asset type, place, model, serial number, purchase date, purchase type, purchase price, warranty end, and invoice.

From this tab you can also create new assets directly assigned to the user, or remove existing ones.

## Related pages

- [Assets](/inventorix/user/assets/) — set an asset's owner from the asset form
- [Handovers](/inventorix/user/handovers/) — formally transfer asset ownership with a signed record
