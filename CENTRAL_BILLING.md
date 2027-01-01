# ERP central billing adapter — separate test-only candidate

This draft adds a **second, deliberately separate billing integration** for the shared Hauzral Central Billing candidate. It does not replace ERP's existing Paystack sandbox, merchant sales, Pesapal integrations, invoices, journals or tax flows. The verified private ERP staging v2 and existing ERP v8 production are not modified by this draft.

The approved ERP SaaS price is KSh 2,000 per 30 days, manual renewal. This code is test-only and cannot grant production access, publish pricing, or collect real funds.

## Configuration (owner only; not configured or deployed)

The central service must first be reviewed, deployed to a new approved private/test-only endpoint and configured for the ERP test product. Do not insert Paystack credentials here. This adapter has two optional project-only settings:

- `ERP_CENTRAL_BILLING_SANDBOX` JSON, example: `{"mode":"test","enabled":true,"origin":"https://billing.example.test","workspace":"central-test-erp","namespace":"test-unique-fictional-erp-project","testEmail":"erp-central@example.com"}`
- `ERP_CENTRAL_TEST_ASSERTION_KEY`: unique ERP-only random 32-byte or longer key encoded as base64url (minimum 43 characters). Its matching secret belongs on the approved central test service `ERP_ASSERTION_KEY`; never copy Paystack or other product keys. Set via the provider's private project secret UI. No value in source/chat/frontend/account-wide vault grants.

Use only the exact verified central HTTPS origin (no untrusted redirect or host), unique **project-specific** namespace for a new synthetic workspace (prefix `central-test-`), and a reserved example.com/org/net fixture email. Do not reuse namespace across projects or configure real ERP workspaces. This identity namespace is intentionally stable across restarts for test recovery; changing it strands pending references and must require reconciliation. Owner creates a fictional Kenya/KES workspace and signs in to bind its existing administrator identity before using the sidebar's **Central billing · Test integration**. The optional adapter fails closed if settings are absent, invalid, or for another workspace. Existing direct sandbox and central sandbox should use separate fictional workspaces and must not be confused with each other.

## Identity and transport

The Hatchable route `POST /api/billing/central` is `access='user'`. It queries the ERP business by slug and independently checks ERP's own authenticated email **and durable bound subject ID** and active Administrator role. The browser may select a slug, but cannot invent membership. Only a configured fictional Kenya/KES workspace may call the central endpoint.

The adapter derives signed stable test tenant and actor IDs with SHA-256 of namespace, fixed product, authoritative workspace slug and bound authenticated user subject. No ERP member ID, actual email, customer data, price, phone number, stock, invoice or ledger is sent. Only reserved payer email is used. The exact HS256 central token uses issuer `erp`, audience `hauzral-central-billing-test`, scope `billing:admin`, signed test IDs, jti, and 90-second expiry. Only the product server holds the assertion key; the browser never sees the token. Body accepts action and appropriate channel/idempotency key/reference; submitted price/tenant/account/product/actor/email/mode are rejected.

The adapter validates exact upstream mode=test, product=erp, approved private test price KSh 2,000, no auto-renew, no production entitlement, trusted checkout host and coherent test receipt/status. A failure or unknown state never grants access. Recovery uses status and verify of the original central reference; resuming the known hosted checkout is explicit. Do not start a second payment or use real details. On a lost initialization response, central service keeps one pending intent, so the user must reconcile the same reference. M-Pesa uses manual 30-day renewal only.

**No production ERP entitlement enforcement is implemented.** A test pass is only a sandbox result. The shared billing service itself rejects live keys and all live/public activation; any commercial release requires separate live-mode design, verified merchant onboarding, app-side actual access enforcement and signed webhook/reconciliation/security tests.

Run `npm ci && npm test` locally. The new test exercises actual ERP signup and durable membership, independent JWT signature fixture, central status/checkout/verify payload, cross-tenant rejection, disconnected recovery and no writes to direct payment or merchant tables. All provider calls are simulated. Actual Hatchable deployment, central service connection and provider test checkout require separately authorized isolated staging, no change to current production or existing verified private ERP v2.

## Paystack Popup v0.2 test adapter

The central Popup candidate adds an owner-only `pending.accessCode` and `ownerMayResume`, `popupAvailable` booleans, while retaining the original checkout reference and URL. This adapter validates all these fields and test mode before giving the authorized ERP billing page the response. A different administrator can check/verify the existing reference but receives neither code nor hosted URL. Missing ownership fields are rejected (older central v0.1.0 is not compatible with this new adapter; use the previous draft revision for that fixture). The central v0.2 service's additive migration preserves old records as owner-authorized redirect only when the code is missing. The envelope encryption key belongs only to the central service, not ERP.

The page dynamically loads the official Paystack InlineJS CDN only when the authenticated initiating admin explicitly opens a server-initialized Popup, using `new PaystackPop().resumeTransaction(accessCode)`; no Paystack key is sent to the browser and no checkout code is written to local/session storage, logs, or URL. The same pending reference remains durable. If the Popup script is blocked or modal closes, use Verify / Check status, then explicitly choose the same hosted URL only if the modal is closed and no payment was submitted. Never initialize again to recover an existing session. The default resume method does not rely on undocumented callback overloads; server verification always required. No OTP/PIN/CVV/3DS inputs exist in ERP. Any provider-requested authorization takes place only inside Paystack or its official provider flow, using official test details in sandbox.

Confirmed local mock browser behavior is not evidence of actual hosted CDN/modal/OTP compatibility. The exact central Worker v0.2 local fixture, real D1 runtime, isolated private Hatchable deployment, CSP/SDK origin and provider-authorized test process must be validated in a separately approved staging release. The existing production ERP and private direct sandbox stay unchanged.

Official Kenya Popup/InlineJS documentation: https://paystack.com/docs/v2/ke/payments/online/checkout/popup and https://paystack.com/docs/v2/ke/developer-tools/inline-js.
