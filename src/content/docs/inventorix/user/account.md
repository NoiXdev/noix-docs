---
title: Your Account
description: Edit your profile, change your password, and enable multi-factor authentication in Inventorix.
sidebar:
  order: 11
---

You can manage your own account — name, email, password, and two-factor authentication — from the profile page. Click your name or avatar in the bottom-left corner of the panel, then choose **Edit profile**.

## Editing your profile

On the profile page you can update:

- **Name** — your display name shown throughout the panel.
- **Email** — the address used for login.

Save changes with the **Save** button.

## Changing your password

On the same profile page, scroll to the password section. Enter your new password and confirm it, then save. Leave the password fields blank if you only want to update name or email.

## Multi-factor authentication (MFA)

Inventorix supports authenticator-app MFA (TOTP). Whether MFA is available — and whether it is required — depends on how the administrator has configured the instance (via `AUTH_MULTIFACTOR_AUTH_ENABLED` and `AUTH_MULTIFACTOR_AUTH_FORCE`).

:::note
If MFA is not shown on your profile page, it has been disabled for this instance. Contact your administrator.
:::

### Enrolling in MFA

1. Open your profile page.
2. In the **Two-factor authentication** section, click **Enable**.
3. A QR code is displayed. Open your authenticator app (e.g. Google Authenticator, Authy, or 1Password) and scan the code, or enter the setup key manually.
4. Enter the 6-digit code your app shows to confirm the enrollment.
5. Click **Save** or **Confirm**.

From this point on, you are prompted for a TOTP code each time you log in.

### Recovery codes

If the administrator has enabled recovery codes (`AUTH_MULTIFACTOR_AUTH_RECOVERABLE`), a set of one-time recovery codes is shown immediately after you enable MFA.

:::caution
Copy and store your recovery codes securely before closing the dialog. Each code can only be used once, and they cannot be retrieved again. If you lose both your authenticator app and your recovery codes, you will be locked out of your account.
:::

You can regenerate recovery codes from the profile page at any time. Regenerating invalidates all previously issued codes.

### Disabling MFA

If MFA is not enforced by the administrator, you can disable it from the profile page by clicking **Disable** in the two-factor authentication section.

If MFA is enforced (`AUTH_MULTIFACTOR_AUTH_FORCE = true`), the disable option is not available and MFA is mandatory for all users.

## Administrator account management

Administrators can enable or disable login access for users and manage user records in the Users section. See [Users & Access](/inventorix/user/users-and-access/) for the user-facing view, or [Security](/inventorix/admin/security/) for the admin view of authentication settings.
