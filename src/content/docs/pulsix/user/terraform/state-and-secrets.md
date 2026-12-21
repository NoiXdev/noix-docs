---
title: State and secrets
description: Where the state lives, how provider credentials reach a run, and what a plan can reveal to the people who review it.
---

## The S3 state backend

The state of a workspace is kept in an S3 bucket, AWS or any S3-compatible storage you run yourself. Pulsix never stores the state, and it never writes it to a log. You describe the bucket with a credential of the kind "S3 state backend" (Credentials). One credential serves one workspace.

| Field | Meaning |
|---|---|
| Endpoint | Leave empty for AWS. |
| Region | Required by OpenTofu; most S3-compatible storages accept any value. |
| Bucket | The bucket that holds the state. |
| Key prefix | A folder in the bucket. Every state of the credential lies inside it. |
| Path-style addressing | For storages that do not use bucket host names. |
| Server-side encryption | Off by default. Some storages refuse it without a key service. |
| Skip S3 compatibility checks | For non-AWS endpoints: OpenTofu then skips its AWS-only validations so that a non-AWS region name is accepted. |
| Access key ID and Secret access key | Write-only. "Leave both empty to keep the stored keys." Enter both, or neither. |

### Test

"Test" checks the stored settings and keys against the endpoint with a short sequence of list, put, conditional put and delete calls and tells you which step failed. Save the credential first: "Save the credential, then test it from its details: the test uses the stored settings and keys." If the endpoint does not honour conditional writes you get "This endpoint does not honour conditional writes; the state lock needs them".

### Conditional writes

Locking uses a lock file in the bucket that is created with a conditional write, so the storage has to refuse a second create of the same object. AWS S3 does. Some S3-compatible storages do not, or only in recent versions, and a storage without it cannot protect a state from two runs at once. There is no separate lock table.

### The state key

Each workspace has one "State key", the object in the bucket that holds its state. The default is the key prefix, the workspace id and the state file. A key you choose lies inside the credential's key prefix, is a clean path (no leading, trailing or doubled slash and no `.` segment) and never lies in a `.pulsix-plans` folder. Changing the key of a workspace that already has a state switches it to another state: the old state stays where it was and the workspace starts from the new, probably empty, one.

### Keep workspaces apart

Two S3 state credentials of one organization must not reach the same objects, so that no workspace can read or overwrite another workspace's state through its own credential. A credential whose location lies inside a prefix of another workspace's credential, or contains it, is refused, and the message names the credential it overlaps. Concretely, the same endpoint and bucket with one key prefix equal to or inside the other is an overlap, and an empty key prefix covers the whole bucket, so it overlaps every other credential on that bucket. Give every workspace its own prefix, or its own bucket, and keep the bucket of a workspace free of other data: Pulsix deletes the plan objects it made under `<key prefix>/.pulsix-plans/`, and a lifecycle rule you add there must not touch anything else.

### Saved plans in the bucket

A saved plan is as sensitive as the state: it contains the prior state and the planned values. Plans are kept in the same bucket under `<key prefix>/.pulsix-plans/<workspace id>/`, encrypted with a key per plan that Pulsix holds; neither the bucket alone nor Pulsix alone opens a plan, and the key is destroyed when the plan ends. Objects of ended plans are deleted by the next run of the workspace. As a backstop, add a lifecycle rule that expires the `.pulsix-plans/` prefix after a few days.

A minimal bucket policy for the keys lets the credential read and write the state object and its lock file, and read, write and delete under the `.pulsix-plans/` prefix of its own key prefix.

## Credentials for providers

Provider credentials come from credentials of the kind "Environment variables". A workspace lists them under "Secrets", and every run of the workspace receives their variables. Values are write-only: they cannot be read back after saving, and saving new variables replaces the whole set. An exact occurrence of a stored value of four characters or more is masked in logs; a value that is encoded or transformed is not caught.

A name starts with a letter or underscore and holds letters, digits and underscores only (at most 128 characters), and a credential holds at most 100 variables of at most 32 KiB each.

### Names that are refused

Names that steer the run itself cannot be set here: "This name is one the run itself uses and cannot be set here." They are refused in any letter case:

- `PATH`, `HOME` and `TMPDIR`;
- every name starting with `LD_`, `DYLD_`, `TF_CLI_` (including `TF_CLI_ARGS`), `TF_PLUGIN_CACHE`, `TF_LOG` or `PULSIX_`;
- these exact names: `TF_CLI_CONFIG_FILE`, `TF_DATA_DIR`, `TF_IN_AUTOMATION`, `TF_INPUT`, `TF_WORKSPACE`, `TF_IGNORE`, `TF_REATTACH_PROVIDERS` and `TOFU_X_EXPERIMENTAL_RUNTIME`;
- names that redirect the state backend, the proxy or TLS: every name starting with `AWS_ENDPOINT_URL`, every name ending in `_PROXY` (`HTTPS_PROXY`, `ALL_PROXY` and the rest), and these exact names: `NO_PROXY`, `AWS_S3_ENDPOINT`, `AWS_STS_ENDPOINT`, `AWS_IAM_ENDPOINT`, `AWS_DYNAMODB_ENDPOINT`, `AWS_EC2_METADATA_SERVICE_ENDPOINT`, `AWS_SHARED_CREDENTIALS_FILE`, `AWS_SHARED_CONFIG_FILE`, `AWS_CONFIG_FILE`, `AWS_PROFILE`, `AWS_CA_BUNDLE`, `SSL_CERT_FILE` and `SSL_CERT_DIR`.

Everything else is allowed on purpose: `TF_VAR_*`, `TF_TOKEN_*` registry tokens, `TF_ENCRYPTION`, the other `AWS_*` variables and a provider's own variables (`HCLOUD_TOKEN` and so on). The S3 keys of the state backend never reach the environment of a run: the backend reads them from a file that exists only for the run.

### Secret inputs: `TF_VAR_`

Input variables on the Input variables card are not secret: everybody who can read the workspace sees them. Put a secret input variable into an "Environment variables" credential as `TF_VAR_<name>` instead: "Put a secret input variable into a provider secret as TF_VAR_<name>".

## What a plan can reveal

Pulsix masks exact occurrences of the secret values it knows (environment variables of four characters or more and the S3 keys) in logs, overviews and messages, marks sensitive attributes "(sensitive)" and drops output values. It cannot see inside your code. A crafted provider attribute, an external data source or a `local-exec` provisioner can read a provider secret while a plan runs and put it into a value, a resource name or an error that the plan overview then shows. Anyone who can review plans of a workspace can see what the overview shows, so give the permission to plan and apply only to people you would also trust with the provider secrets, and give the provider secrets only the rights the code needs. "Show names only" hides attribute values from the overview, but not the names of resources, and plans made before you turned it on keep the values they stored.

Plans run as code from your repository: whoever can push to the branch of a workspace decides what runs with the secrets. Protect that branch with required reviews.
