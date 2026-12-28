# Hauzral ERP | Commercial launch checklist

**Pilot only.** Use fictional records. The hosted edition uses Hatchable email authentication and PostgreSQL. Existing Python/SQLite accounts and business data remain separate. No live fiscal or payment credentials have been configured.

## Hosted pilot

Open [Hauzral ERP](https://hauzral-erp.hatchable.site). The project owner can enable public visitor access in [Hatchable settings](https://hatchable.com/console/projects/hauzral-erp) under Visibility. Keep the service private until you are ready for a public pilot. Public visibility opens the entry page and signup. Company records still require app sign-in and membership. A workspace ID is a locator, not a password.

1. Create a workspace with a unique lowercase ID. Verify your sign-in email using the hosted login. Keep a copy of the ID. Select the local currency for fiscal testing.
2. In Team add a colleague by their exact email address and share the ID privately. Check access with a second verified email. Roles can read operational data. Inventory has restricted customer and deal visibility. Sales can edit customers, deals and issue invoices. Inventory manages products and their tax classifications. Accountants post receipts, reversals and expenses. Administrators also manage membership. Restrict these roles to trusted testers.
3. Enter a customer and a tax-inclusive product. Choose Taxable and an approved percentage, Zero-rated, Exempt or Outside scope. Confirm category and percentage before selling. For example, a tax-inclusive price of KES 116 at 16% yields KES 100 net and KES 16 sales tax. The invoice freezes the rate, amount and customer name. Rounding is half up per invoice to the currency minor unit. UGX, BIF and RWF use whole units.
4. In Accounting compare the sales register and the journal. Unpaid invoice reversal posts an opposite entry and restores stock. This does not generate a statutory credit note. Tax payable tracks output tax before deductions. The register is not a VAT return.
5. For simulated receipts choose Invoices → View. Check the merchant statement independently, select the payment method and enter the reference and amount. Identical provider references are blocked within a company. These are manual postings. No money moves. Never enter a customer PIN.
6. Export from an administrator account for sandbox tests. Exports contain personal and financial information. Protect them and keep them out of public files.

## Country gates

These are separate implementation and approval tasks. No country has been certified. Changing the country or currency does not establish tax residence, registration or filing obligations.

| Jurisdiction | Authority and next verification | Release evidence |
|---|---|---|
| Kenya | [KRA VAT](https://www.kra.go.ke/individual/filing-paying/types-of-taxes/value-added-tax) and [eTIMS system integration](https://www.kra.go.ke/business/etims-electronic-tax-invoice-management-system/learn-about-etims/etims-system-to-system-integration) | Confirm liability for each supply, register branch and device, validate item master and stock flows, obtain sandbox receipts and KRA integrator clearance or use an approved integrator. |
| Tanzania | [TRA VAT](https://www.tra.go.tz/page/value-added-tax-vat) and [Zanzibar Revenue Authority](https://www.zra.go.tz/) | Determine mainland versus Zanzibar jurisdiction, applicable payment-specific treatment, fiscal device requirements, receipt verification and approved reporting route. |
| Uganda | [URA EFRIS](https://ura.go.ug/en/efris/) | Confirm registration, product codes, EFRIS onboarding, accredited integration route, fiscal document number and credit notes. |
| Somalia | [Ministry of Finance](https://www.mof.gov.so/) | Identify federal and member-state authority, supply location, sector, sales or turnover tax, collection and currency rules. Obtain written local advice before choosing rates. |
| Rwanda | [Rwanda Revenue Authority](https://www.rra.gov.rw/) | Confirm VAT classification, EBM approval and onboarding, stock and invoice sequencing and reversal workflow. |
| Burundi | [OBR electronic invoicing](https://www.obr.bi/index.php/systeme-de-facturation-electronique-ebms) | Confirm applicable TVA rules, EBMS interface and registration, invoice identifiers and correction process. |

For each company, get written review of registration thresholds, tax IDs, calculation method, currency conversion, invoice fields, retention, exemptions, input credits, withholding and return deadlines. Implement effective-dated rules with finance approval, period locks, credit notes, reconciled return exports and jurisdiction-specific filing. Keep sample invoices, authority acknowledgments, signed test results and evidence of local approval. Payroll, corporate income tax, customs and excise are outside this pilot.

## Kenya sandbox

See SANDBOX.md for the current Pesapal and OSCU setup, test cases, recovery steps and limits. The hosted sandbox supports a designated test workspace. Leave integrations unconfigured for offline use. Manual receipt entry is for independently verified payments without an active gateway attempt. Do not record gateway receipts twice.

## Production engineering gates

- Indexed history and pagination are deployed. Further partition master data and stream large exports before scaling. The revision check rejects stale concurrent writes. Reopen stale forms after refreshing. Load test with representative volumes before admitting paying customers.
- Establish tenant ownership verification, MFA policy, recovery and offboarding, least privilege, export restrictions, immutable audit records, alerting and abuse controls. Review hosting terms, data residency, privacy notices, processor agreements and retention with local counsel.
- Verify the hourly in-project snapshots, automate independently encrypted off-platform copies, rehearse tenant restoration, and document incidents, disaster recovery, rollback and support coverage. Reconcile migrated trial balances and stock before cutover. No migration was performed.
- Verify a second real account, hosted email flow, device and merchant approvals, accepted and rejected fiscal receipts, and end-to-end payment settlement in each relevant market. Obtain finance, security and operations sign-off before live use.

## Package structure

Only hatchable.toml, public/, api/, lib/ and migrations/ are hosted. testing/ and operations/ contain local utilities and tests. Do not deploy test files or credentials. The hosted API was exercised with the platform's simulated signed-in and anonymous users. Local browser checks used a test server with the same ledger code. No government, payment-provider or tax-professional acceptance was performed.
