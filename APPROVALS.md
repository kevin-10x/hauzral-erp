# Hauzral Technologies | Kenya approval workbook

The hosted pilot can contact KRA and Pesapal sandbox services after configuration. It has no production destinations. The company officer should complete identity checks and sign agreements directly in the authorities’ portals. Never send PINs, one-time codes, private keys, passkeys, portal passwords or client secrets in chat.

## First decision for the founder

Hauzral sells software to other businesses. For the first Kenya pilot, select one consenting registered merchant. Use the merchant's own taxpayer identity, branch, settlement account and authorized payment shortcode. Keep Hauzral's own invoicing separate. Ask Pesapal about its approved multi-merchant model before onboarding customers. Do not pool merchant funds in a Hauzral shortcode on the strength of an API account.

Prepare a secure folder for each organization. Have the legal registration name and documents, business PIN, authorized representative details, accessible registered phone and company email, current contacts, settlement details and letter of authority available. The portal checklist depends on the entity and product. Provide sensitive documents only via verified provider channels.

## A. Kenya Revenue Authority — eTIMS

**1. Select the route.** For an always-connected ERP, start with Online Sales Control Unit (OSCU). For bulk or intermittently connected operations, evaluate VSCU. Decide whether to apply for Hauzral as a third-party integrator or contract an existing certified vendor. The [KRA system-to-system page](https://www.kra.go.ke/business/etims-electronic-tax-invoice-management-system/learn-about-etims/etims-system-to-system-integration) links the current integrator list and specifications. A taxpayer self-integration is a separate route. One company's approval does not authorize every customer.

**2. Check the vendor application.** Open [eTIMS](https://etims.kra.go.ke/) and locate the current system-to-system third-party vendor requirements. Obtain the bio-data and document checklist. Ask KRA for its current test scenarios, certification procedure, acceptable evidence and assigned contact. Save the case number. If the vendor option is unavailable, use KRA's eTIMS support channel from the official site.

**3. Register for sandbox access.** Go to [KRA sandbox](https://etims-sbx.kra.go.ke/), choose Sign Up, then PIN. Use the authorized testing company's PIN. Check the masked registered number, complete OTP verification and set a unique password. If the phone is wrong, resolve it with KRA before proceeding. KRA's [step-by-step guide](https://www.kra.go.ke/images/publications/OSCU_VSCU_Step-by-Step_Guide-on-how-to-sign-up.pdf) describes this flow.

**4. Request the device.** Sign in, choose Service Request, then eTIMS. Select OSCU. Complete the form and upload the current signed commitment form and other documents shown. Save the request ID. Wait for approval confirmation. This is a sandbox service request, separate from certification.

**5. Commission the sandbox.** The integration engineer must use KRA-issued details and current initialization instructions. Confirm the branch ID, equipment serial, PIN, environment and API base path. Initialize the device only as directed. Secure its communication key in a tenant-specific vault. Do not invent device identifiers or repeatedly initialize after an ambiguous response. The local script expects an already initialized test device. See [OSCU v2.0](https://www.kra.go.ke/images/publications/OSCU_Specification_Document_v2.0.pdf) and [Trader Invoicing System requirements](https://www.kra.go.ke/images/publications/TIS-for-OSCU--VSCU-Technical-Specifications-v2.0.pdf). Check for superseding versions.

**6. Test and complete the connector.** Start with a fictional KES credit sale as described in SANDBOX.md. Review the generated payload offline before enabling sandbox transmission. Confirm item classifications, packaging, quantities, buyer PIN handling, current tax codes, rounding and sequence numbers with KRA. Retain redacted request IDs, receipt numbers, signatures, timestamps and error evidence. Complete the assigned item, sales, purchases, stock, returns, credit-note, cancellation, outage and duplicate-recovery scenarios. Review outstanding provider-specific scenarios in SANDBOX.md.

**7. Submit for vetting.** Submit the vendor information, test outcomes and software version through the route KRA specifies. Schedule the demonstration if requested. Track each correction, retest, and obtain explicit written certification and production onboarding instructions. If using an approved integrator, verify its listing and contractual scope and test its actual interface instead.

**8. Pilot one taxpayer.** Have the merchant authorize its own production service and branch. Provision separate production credentials. Require accountant sign-off, correct statutory receipt output and secure receipt retention. Under authorization, verify one genuine invoice in KRA's system and reconcile its reference, amount, tax and ledger. Preserve the existing approved invoicing method as a contingency while avoiding duplicate fiscal issuance.

Suggested request to KRA

> Hauzral Technologies develops Hauzral ERP, a hosted multi-company invoicing platform. We would like the current third-party OSCU integrator application, company documentation checklist, sandbox activation procedure, test pack, certification process and per-taxpayer production onboarding instructions. Please confirm the current specification and submission channel.

## B. Pesapal for M-Pesa

1. Open [Pesapal’s sandbox guide](https://developer.pesapal.com/start/test-data/) and complete the tests in SANDBOX.md. Hauzral uses Pesapal hosted checkout. This path does not use direct Daraja credentials.
2. Have the merchant apply for the Kenya business account through [Pesapal](https://www.pesapal.com/ke). Obtain its current identity, business, beneficial-owner, settlement and authorization checklist. Complete checks through the approved portal.
3. Ask Pesapal to confirm M-Pesa availability, applicable fees, reversal and dispute procedures, settlement frequency, required integration evidence and merchant onboarding model. Request written guidance on supporting multiple independent companies. Do not use the public demo account for a real business.
4. Review the [go-live guidance](https://developer.pesapal.com/start/go-live/). Register approved public notification and return URLs for each environment. Complete the required merchant enablement and API credential process with Pesapal. Record approvals and settlement ownership.
5. A production adapter and per-merchant vault configuration are a separate controlled deployment. Test end-to-end M-Pesa success, cancellation, a reversal, duplicate IPNs, missed notifications and payout reconciliation with provider authorization before releasing. Do not paste live credentials into the sandbox.

Suggested message to Pesapal

> Hauzral Technologies develops Hauzral ERP, a multi-company business platform. We would like to integrate Pesapal API 3.0 hosted checkout with M-Pesa in Kenya. Please confirm your merchant or partner onboarding route, direct settlement options for each merchant, sandbox M-Pesa testing, documentation, callback requirements and production acceptance steps.

## Evidence to retain

| Gate | Responsible person | Completion evidence |
|---|---|---|
| KRA route and sandbox | Company officer | Case ID and service approval |
| KRA technical acceptance | Integration engineer | Passed test matrix and written clearance |
| Taxpayer activation | Merchant and accountant | Correct branch, production receipt and reconciliation |
| Merchant approval | Merchant signatory | Active merchant account and settlement confirmation |
| Pesapal activation | Business administrator | Authorized products and go-live confirmation |
| Payment verification | Finance and engineering | Receipt, settlement and exactly one journal entry |
| Release decision | Business owner | Security, recovery and finance approvals |

Official sources take precedence over this workbook. The provider portals are linked above. No application, fee, approval, credential provisioning or live transaction was completed by this work.
