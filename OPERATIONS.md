# Hauzral ERP v7 | Operations and release gates

## Deployment

The [hosted pilot](https://hauzral-erp.hatchable.site/) is private. Sign in as a hosting collaborator and then as the authorized app user. Hosting administrators and company administrators are separate identities. Keep sample data only until commercial release controls pass. Do not make this deployment public without reviewing callback exposure. See SANDBOX.md for options.

The live source consists of hatchable.toml, public, api, lib and migrations. package.json installs only local test and recovery dependencies. No npm runtime is required on Hatchable. Keep the local operations and testing directories private.

## Daily operating checklist

1. As a hosting administrator open the [recovery console](https://hauzral-erp.hatchable.site/recovery.html). Confirm the hourly job was checked within two hours, no workspace backlog remains, and the expected changed company has a recovery point. Investigate discrepancies with the deployment logs. Health reflects the last job, not every change since then.
2. Check errors, database and object storage usage, requests and latency in [Hatchable](https://hatchable.com/console/projects/hauzral-erp). Review new members and remove access immediately on departure. Use a separate verified administrator account as a recovery contact. Keep hosting administrator access minimal. Require strong authentication and passkeys or MFA where supported.
3. Compare orders, receipts, merchant statements and journal balances. Reconcile uncertain provider results before any retry. Export is restricted to company administrators. The app verifies configured sandbox checkouts. Merchant statement and payout reconciliation remain separate controls.
4. Store a verified snapshot and its checksum separately in an approved, encrypted, access-controlled destination outside the project. Protect snapshots as sensitive customer data. Establish an independent scheduled copy and an external missed-job alert before commercial use. No external storage credentials or monitoring destination were available here.

## Hourly backup behavior

The scheduler invokes POST /api/jobs/backup at minute 12 UTC of each hour, subject to platform timing. Each run saves up to 12 changed workspaces to private object storage. Unchanged revisions need no duplicate. The job verifies SHA-256 after reading the saved bytes, records metadata in PostgreSQL, restores the newest snapshot into an isolated table, compares JSON content and clears the test row. It removes up to 32 older snapshots beyond 30 days per run if a newer revision exists, retaining the latest for inactive companies. Legal retention policies and customer deletion requirements still need review.

This protects against some accidental changes, not loss of the hosting account. The data, metadata and object storage share one project. Auth credentials, provider secrets, hosting configuration and application source are outside the snapshot. Preserve deployment source and the vault recovery procedure separately. Recovery time and maximum data loss have not been guaranteed. Backlogs, a failing company, provider quotas and large exports can delay jobs.

## Restore without replacing production

1. Pause writes if a real incident is suspected. Preserve the current state before intervention. Identify the workspace and the most recent good revision. Use Test restore in the hosting recovery console.
2. Choose Download verified copy. Record the SHA-256 value separately. Check that the chosen record predates the incident and belongs to the correct tenant. Avoid sharing the file by email or chat.
3. In a protected environment with Node.js 22.12 or later, extract the package and enter hosted. Install the locked local development dependency using npm ci --ignore-scripts. Run the following command using actual paths, digest and a new directory.

```sh
node operations/recover.mjs /secure/copy.json SHA256_FROM_CONSOLE /secure/new-recovery-db
```

4. The command refuses an existing directory or a mismatched digest. It reconstructs an isolated PGlite database, runs the migrations, compares all original records, verifies stored totals where present and checks receivables and the journal balance. A failed run must be investigated in isolation. Do not point the live service at this directory.
5. Have finance verify sample invoices, stock, balances and transactions since the selected recovery point. Reconcile against independent records. Revalidate memberships and disabled accounts. Hosting identity IDs may change in a replacement project.
6. Restore into an isolated staging project first. Obtain an approved change window, freeze writes, preserve the pre-cutover copy, apply only reviewed company-specific changes under a transaction, test sign-in and authorization, then reconcile and resume. Live replacement is deliberately manual. No live database was overwritten during testing.

## Validation and capacity

Run npm ci --ignore-scripts, then npm test. For browser checks start node testing/browser-server.mjs and run python3 testing/browser.py with Playwright and Chromium available. The loopback test server supplies a synthetic identity and must never be published.

- The test migration imports legacy data twice to check repeatability. It covers 55 original invoices, stale writes, duplicate payment protection, pagination, account binding and role access.
- A local fixture used 10,000 orders and 20,000 journal entries. The isolated rebuild passed. A sequential scan of 200 pages of 50 orders took approximately 264 ms after switching to indexed sequence ranges on the test machine. This is a local synthetic measurement, not a hosted concurrency guarantee.
- Snapshot tests invoked the deployed scheduler handler manually. Monitor the next automatic run independently. Test the largest expected tenant and concurrent staff in staging. Invoices, journal entries, receipts and audit records use indexed rows. Master data still uses one per-company document with a 1.5-million-character guard. Writes use company-wide revision checks. Full exports and snapshots still assemble a whole company in memory. Split large directories and stream exports before approaching platform memory limits.
- The API limits one verified identity to 120 requests per minute, five workspace creation attempts per 24 hours and five export attempts per ten minutes. Adjust after measuring. Membership binds to the verified hosting identity at first access. Use a separate email for a replacement member. An account change can require administrator support. Inventory staff cannot see customer email, phone or deal details. Sales and Viewer still see operational data as documented. Review least privilege against each customer's needs.
- Remaining gates include an independent security review, account recovery and enforced MFA policy, abuse monitoring, data protection and residency review, independent backups and alerting, production load and disaster recovery exercises, immutable financial audit controls, applicable tax integrations, payment verification and provider certification. No government or payment approval is implied.
