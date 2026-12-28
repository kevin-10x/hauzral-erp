# Hauzral ERP | Kenya integration guide

## Scope and verification

Use a new Kenya workspace denominated in KES and fictional data. The deployed service accepts sandbox configuration for one designated workspace per provider. It cannot send requests to production endpoints. It uses Pesapal API 3.0 hosted checkout for M-Pesa. There is no need for a direct Daraja application for this path. The merchant must obtain Pesapal approval for Kenya and the desired payment methods.

| Flow | Evidence | Still required |
|---|---|---|
| Pesapal test API | The application client authenticated with Pesapal’s published Kenya demo account, registered a sandbox IPN URL, created a KES 100 checkout and retrieved pending status. This was a separate test outside the hosted ledger. | Set up your designated workspace. Confirm an actual sandbox completion and external notification. |
| Payments | PostgreSQL tests with simulated provider responses covered mismatched references, currency, amount, method, replay, status completion, delayed verification, reversal and interrupted checkout recovery. | Confirm enabled payment methods, actual settlement reports, merchant onboarding and real M-Pesa behavior with Pesapal. |
| OSCU | Simulated item, invoice, receipt, stock, credit, duplicate hold and supervised retry passed. | KRA sandbox activation, assigned codes and sequence numbers, acceptance testing, vetting and certification. |
| Operations | Hosted scheduler invocation succeeded. Invalid notification rejected. Scheduler endpoint inaccessible to anonymous callers. | Monitor the first scheduled check with a real pending sandbox order. |

## 1. Prepare Hatchable

1. Sign in to [Hauzral ERP](https://hauzral-erp.hatchable.site/) and create a dedicated Kenya test company. Use KES. Record your workspace ID exactly. Do not use a production database for sandbox postings. Test receipts and credits change the selected workspace's real internal ledger.
2. In [Hatchable console](https://hatchable.com/console/projects/hauzral-erp), open Setup. The hosting owner enters each JSON object below as a separate optional secret. Never place credentials in chat, browser source, screenshots or the ZIP archive. Only use credentials explicitly issued for sandbox. Leave an integration unset to disable it.
3. The project is private. External IPNs and browser returns hit Hatchable's sign-in wall. To test external delivery, the owner must choose Settings → Visibility → Public after reviewing exposure. Public visibility affects the whole site. Use a dedicated sandbox deployment if the project contains sensitive records. If moving the deployment, change the fixed site origin in lib/pesapal.js and register the new addresses. The hourly reconciliation job and authenticated Verify payment action work independently of inbound delivery.
4. The API routes used for Pesapal are https://hauzral-erp.hatchable.site/api/payments/ipn and https://hauzral-erp.hatchable.site/api/payments/return. Never register temporary preview URLs. The return page is not proof of payment.

## 2. Pesapal setup

Use the Kenya demo credentials from [Pesapal test data](https://developer.pesapal.com/start/test-data/) for fictional tests only. Those credentials are public and shared. Never put real customer details in a demo checkout. Prefer a dedicated test account where available.

Set PESAPAL_SANDBOX to the following structure, replacing placeholders.

```json
{
  "mode": "sandbox",
  "workspace": "your-kenya-test-id",
  "key": "KENYA_DEMO_CONSUMER_KEY",
  "secret": "KENYA_DEMO_CONSUMER_SECRET",
  "testEmail": "sandbox@example.com",
  "allowTestCards": true
}
```

- The provider documents test cards for the hosted sandbox. Setting allowTestCards to true permits Visa or Mastercard test completions to post to the separate Sandbox card account. Omit it or set false for M-Pesa-only verification. A test card will never be identified as M-Pesa. Payment method availability at checkout is controlled by Pesapal.
- Create a customer, product and order. In Invoices → View, an administrator selects Register IPN once per sandbox account and callback URL. Alternatively supply the matching active sandbox registration as an additional ipnId field. Do not share an account or reuse old registrations after a domain change.
- Select Create test checkout, then Open Pesapal test checkout. Follow Pesapal's test instructions. Do not enter real card data, phone numbers or a mobile money PIN. If the provider offers only cards, this validates the hosted checkout mechanics. An M-Pesa-specific end-to-end test remains separate.
- Return to the invoice. Select Verify payment. In Accounting, inspect the reconciliation list, receipts, journal and outstanding receivables. The gateway controls require Administrator or Accountant access.
- Test an unpaid invoice first. A redirect or an incoming notification alone cannot credit it. The server re-queries GetTransactionStatus using its own credentials. A completion must match the saved tracking ID, merchant reference, KES amount, payment method and confirmation code. Verified receipts debit Mobile money or Sandbox card and credit Receivables. A matching reversal posts an opposite journal entry and restores the outstanding balance. A payment reversal does not automatically constitute a tax credit or returned goods.
- For a failed payment, start a new checkout once confirmed failed. For a missing checkout response, use Retry same checkout. The original reference is reused. An administrator can instead recover a matching tracking ID. Never submit a second charge for an uncertain payment.
- Waiting means unpaid. Review requires checking the provider's transaction record. Do not manually post or void an invoice while a gateway attempt remains unresolved. The reference, tracking ID and verification timestamp appear on the invoice. A disputed or duplicate provider confirmation needs finance investigation.
- Reconciliation runs at minute 35 of each UTC hour, up to 12 due records per run. Pending and review records are checked hourly, completed records daily for 30 days. Later notifications and explicit verification can still check older payments. Monitor throttling, callback retries, provider outages and scheduler backlog in the hosting console. This matches payments against invoices and journals, not bank deposits, commissions or net settlement batches.

References: [Authentication](https://developer.pesapal.com/api/authentication/), [IPN registration](https://developer.pesapal.com/api/register-ipn/), [Order creation](https://developer.pesapal.com/api/submit-order/), [Authoritative status](https://developer.pesapal.com/api/transaction-status/).

## 3. Kenya eTIMS

1. Follow APPROVALS.md. Obtain explicit authorization for an OSCU sandbox device. Confirm the branch, equipment serial, current API version, required test cases and next valid invoice and stock sequence numbers with KRA. Use a single writer per assigned test device.
2. An authorized engineer can run the following on a private machine using Python 3.11+. Only initialize a new device after approval. The device response contains a secret. Store output in a protected directory outside source control, copy values directly to the approved vault, and follow your retention policy. After a timeout, check with KRA before any repeat.

```sh
python3 operations/oscu_setup.py initialize /private/new-device.json
python3 operations/oscu_setup.py codes /private/codes.json
python3 operations/oscu_setup.py classes /private/classes.json
python3 operations/oscu_setup.py items /private/items.json
```

The helper also supports branches and purchases for reference-data retrieval. It does not post supplier bills. Confirm the actual sandbox base path and response schema against the specification assigned by KRA.

3. Add the test product to Hauzral. Use the company administrator's export to look up the integer product ID. Set OSCU_SANDBOX to this structure. Substitute KRA-approved values. The example codes and sequence numbers illustrate the schema only.

```json
{
  "mode": "sandbox",
  "workspace": "your-kenya-test-id",
  "tin": "A123456789Z",
  "branch": "00",
  "cmcKey": "SANDBOX_COMMUNICATION_KEY",
  "nextInvoice": 1,
  "nextStock": 1,
  "items": {
    "1": {
      "code": "TEST1",
      "classification": "1234567890",
      "type": "2",
      "origin": "KE",
      "unit": "U",
      "pack": "NT",
      "registered": false
    }
  }
}
```

4. Set registered true only for an already registered matching item. Confirm original country, item type, unit, package, classification and tax class. This implementation uses one unit per package and one line per invoice. It supports the OSCU v2.0 test mappings for exempt A, 16% B, zero-rated C and non-VAT D. Other taxable rates are rejected. The gross-inclusive field convention follows the KRA example. Have KRA verify this mapping before reliance.
5. Use a fresh test invoice. In Invoices → View choose Start test invoice. Supply the sandbox buyer PIN if applicable. Open credit sales use code 02. For fully paid invoices confirm the actual method. Partial payments are held for review before submission. Test card transactions are not M-Pesa.
6. Run each indicated step. A new item is registered first, then the sale, stock movement and stock balance. Each step requires explicit confirmation. The server records the attempt before contacting KRA and preserves the returned receipt number, timestamp, signature and internal data. OSCU v2.0 uses API responses for this flow, not Pesapal callbacks. Receipt acceptance and stock completion are separate checks. A tax submission still in progress blocks competing stock changes.
7. For a permitted full credit, use a previously accepted unpaid invoice. Confirm the authorized KRA reason. Complete the credit, return movement and balance steps. The ERP reverses the unpaid invoice and restores stock after acceptance. Paid invoices require payment reversal first. Partial credits, arbitrary refunds and purchase-side posting require further work.
8. Sending, Rejected or Unknown must be investigated before retry. If KRA confirms the submission was accepted, preserve its receipt and reconcile manually with KRA support. Do not resend it. If KRA explicitly confirms non-acceptance, an administrator can add a confirmedAbsent object inside OSCU_SANDBOX with number (numeric document number), stage (exact stage), token (exact attempt ID) and ticket (evidence reference). Use Resume after KRA review. This is operator attestation, not an automatic query of KRA. The next attempt gets a new token. Remove the attestation after use.
9. Sequences are persisted after first use. Changing the initial settings does not reset them. Do not change devices or restore a snapshot into a connected workspace without first reconciling sequences with KRA. Confirm the assigned test cases for printed fiscal receipts, QR format, corrections and stock before seeking certification.

## 4. Reproduce the checks

Run npm ci --ignore-scripts then npm test from hosted. Run node testing/browser-server.mjs and python3 testing/browser.py for the separate loopback UI check with Playwright and Chromium installed. Automated tests use simulated providers and synthetic identities. No real customer accounts or live URLs are required.

Do not switch the sandbox hosts to production. Obtain separate approvals, isolate secrets per merchant, secure the callback domain, perform provider acceptance and settlement tests, implement monitoring and complete finance and privacy review before any live deployment.
