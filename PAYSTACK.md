# Hauzral ERP · Paystack sandbox SaaS billing

This additive pilot collects **no real money**. It is separate from ERP customer sales, receivables, Pesapal sandbox, stock, tax and ledger. Hosted Paystack checkout purchases a single non-renewing simulated 30-day SaaS access pass for one designated fictional Kenya/KES workspace. It intentionally does not enforce or grant production access. The test pass and verification records are separate durable PostgreSQL tables. No recurring card authorization, live keys, payout, real customer email or merchant transaction supported.

## Before an approved isolated staging deployment

1. Apply migration 006 on a staging/fork copy with fictional data; verify Hatchable auth, workspace isolation, backups, and routes. Do not deploy to production from this branch.
2. Create and sign in to a fictional Kenya/KES ERP workspace as its own administrator. Load normal workspace state first so the server binds membership to the authenticated user ID.
3. In Hatchable project's Setup, owner enters the optional secret `PAYSTACK_SAAS_SANDBOX` as JSON, for example:

       {"mode":"test","key":"sk_test_REPLACE_WITH_YOUR_TEST_KEY","workspace":"synthetic-workspace","testEmail":"payer@example.com","amount":10000}

   The amount is integer cents; example is KES100 exclusively for test. A configured price is a private test setting, not a published customer price. Use the exact approved test-mode key and fictional example.com/org/net address. No credential in GitHub, browser code or chat. The callback URL is fixed to the known ERP origin; for separate staging use the exact staging HTTPS origin by editing the server constant and test assertion before use. No caller-controlled redirect. Avoid crossing environments or reusing an existing real workspace.
4. Use **Paystack Test Mode** only. The endpoint `/api/billing/webhook` validates legacy `X-Paystack-Signature` (HMAC-SHA512 of raw body with the test key); if the account uses new dedicated signing secrets, configure the new signature scheme with independent tests first. Do not override an existing shared webhook destination: use a separate test endpoint/dispatcher only after coordination across all five apps. Never change the live webhook or payment settings. Verify that signed test events reach the deployed route; each successful webhook is reconciled independently against the verification endpoint and DB invoice.
5. In ERP, open **SaaS billing · Test mode** and start checkout. Use official Paystack test payment details only. Return to billing, verify; replay the signed event and verify again. Confirm exactly one test entitlement and no change to ERP invoices/ledger. Test credentials and external sandbox are not exercised by the automated suite.

A missing/invalid configuration returns disabled. Only the designated, actively authenticated and bound workspace administrator can initialize a test checkout. If payment initialization response is lost, the reference remains pending; verify it via server and dashboard before any manual reset. One test pass per workspace, no second charge or auto-renewal. A pending/verifier mismatch is not considered paid. No real processing or automated live subscription activation is implemented.

Source references:
- https://paystack.com/docs/api/transaction/
- https://paystack.com/docs/payments/webhooks/
- https://paystack.com/docs/v2/ke/payments/recurring
- https://support.paystack.com/en/articles/2128322

Run `npm ci && npm test` (local PGlite and mocked provider only). Host deployment, actual Paystack test account settings, signing format and an end-to-end sandbox checkout still require staging verification.
