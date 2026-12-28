# Hauzral ERP | Suite guide

Hauzral Technologies · Hosted pilot v7

[Open Hauzral ERP](https://hauzral-erp.hatchable.site/) and choose **All apps**. Administrators have 39 launcher entries including the original dashboard, sales, accounting and administration views. The platform uses its own data model and workflows. No Zoho license, Zoho sign-in or Zoho API is required. The hosted version depends on Hatchable for email authentication, PostgreSQL, storage, server functions and scheduling.

## Start with a test company

Create a company using a unique workspace ID. Choose a country and currency. Use fictional data only. The project is private. The owner manages visibility in the [hosting console](https://hatchable.com/console/projects/hauzral-erp). App membership is separate from project access.

1. In Team, add a second authorized reviewer. A requester cannot approve their own leave or timesheet. Use separate verified email accounts.
2. In Automation, create a lead rule with an assignee and a delay of one day. Use names you are comfortable sharing with the whole team. Rules create team-visible tasks containing the triggering record title.
3. In Campaigns, enter a campaign budget and reach. Add a lead linked to it, with source and owner. Check My work and Calendar for the resulting follow-up task. In Leads, mark the lead Qualified, then select Convert to customer.
4. In Inventory, add a product with available stock and a tax-inclusive selling price. Confirm the applicable tax treatment before relying on any amount. In Quotes choose the customer and product. Once accepted, select Issue invoice. The order and ledger update together. Repeat invoicing of the same quote is blocked.
5. In Invoices, select View for a printable sandbox copy. For a Kenya KES workspace with configured provider secrets, follow SANDBOX.md. Never duplicate an automatic receipt with manual entry.
6. Use Projects, Tasks, Issues and Timesheets to coordinate delivery. Open a task to comment or edit its status. Reports shows project progress and approved time visible to your account.
7. Create a Help desk ticket linked to the customer. Assign a staff member. Enter a resolution before marking it Resolved. Schedule an on-site visit in Field service. Bookings, Meetings and Field service check for overlaps for the same assignee.
8. Create a supplier, mark a purchase order Ordered and receive the stock. Receiving increases inventory once. Supplier bills, payable entries and inventory valuation remain outside this workflow.

## Capability map

This comparison uses the [Zoho One suite overview](https://www.zoho.com/one/apps.html) as a reference for business functions. It is not a feature-by-feature certification.

| Area | Hauzral workflows available | Gaps and operating limits |
|---|---|---|
| CRM | Customers, leads, deals, source attribution, follow-up tasks, quotes, order conversion, bookings | No telephony, automatic inbox capture or predictive lead scoring |
| Marketing | Campaign planning, budgets, events, lead attribution, internal surveys | No bulk delivery, social publishing, public campaign sites, journey builder or advertising connectors |
| Service | Assigned tickets, priorities, resolution checks, discussions, knowledge articles, field visits | No customer portal, omnichannel inbox, live chat, remote desktop or SLA escalation engine |
| Projects | Projects, issues, task boards, due dates, workload, timesheets, review | No Gantt dependencies, sprint engine, project invoicing or resource forecasts |
| Finance | Sales tax register, journal, receivables, expenses, subscription schedules, invoices and receipts | Subscription billing is operator-triggered. No full statutory accounting, bank feeds, payroll, automated filings or country certification |
| Operations | Products, stock, suppliers, purchasing, goods received, assets, contracts | No multi-warehouse transfers, fulfillment integration, storefront, manufacturing or automated procurement accounting |
| HR | Employee records, recruitment, hire from offer, attendance, leave review and training | No biometric attendance, statutory payroll, automated background checks, benefits or full learning management |
| Collaboration | Shared feed, comments, notes, document revisions, calendars and meeting coordination | No hosted mailbox, instant messaging infrastructure, video conferencing, cloud drive or e-signatures |
| Office | Plain-text documents, small formula sheets, slide creation and print/PDF via browser | No rich office-file import, simultaneous editing, advanced formulas, charts in sheets or native file editors |
| Platform | Nine roles, membership, internal forms, rule-based task creation, search and dashboards | No low-code application designer, public survey links, third-party connector marketplace, AI assistant, full BI designer, enterprise SSO or native mobile apps |

## Working with office tools

- **Documents** stores plain text. Save revisions and inspect them under Previous versions. Publish to share beyond the author and authorized administrators.
- **Spreadsheets** supports 8 columns by 25 rows, up to 3,500 stored characters. Paste tab-separated data or type individual cells. Use formulas such as =A1*B1, =A1+10, =SUM(A1:A5), =AVERAGE(B1:B5), =MIN(A1:B2) or =MAX(A1:B2). Saving and opening the sheet shows calculated results. Invalid inputs and circular references can show #ERROR. The grid does not execute scripts or unrestricted expressions.
- **Presentations** uses the first line as the title. Separate slides with a line containing exactly three hyphens. Print to PDF from a desktop browser. A slide with lengthy content may span pages.
- **Forms & surveys** supports up to 12 short questions, one per line. Open the form for team members. Each user submits once. After the first answer the questions are locked. Responses are visible to authorized form managers. Forms are internal and identifiable.
- **Search** under All apps matches permitted app names and records. History pages search their current 50 rows. Use the next and previous controls for other periods.

## Access and data

Administrator manages core company data, membership and work areas. Sales manages the customer pipeline and billing workflows. Inventory manages products, purchasing and assets. Accountant manages financial transactions, procurement and agreements. HR manages employees, candidates and leave. Projects manages delivery and timesheet reviews. Marketing manages campaign and form workflows. Support manages tickets and knowledge articles. Viewer can read permitted shared information, answer open forms and complete lessons.

The team feed, tasks, issues, published content, projects and shared calendars are designed for collaboration. Use restricted HR workflows for personnel records. Author-only notes are filtered out of other members' views and company exports, but infrastructure-level backups include them. Never store passwords or API keys there. Review role access using separate accounts before entering sensitive information.

New modules use the existing company revision checks and snapshot mechanism. Work records and revisions count toward the shared 1.5-million-character directory limit. Large deployments need separate indexed work tables, pagination and storage for attachments. Directory size, shared task visibility and hosting quotas should be reviewed before onboarding paying customers.

## Deployment and verification

Deploy hatchable.toml, public/, api/, lib/ and migrations/ to Hatchable. Keep all testing and operations tools private. The local test environment is not a production authentication service.

- Run npm ci --ignore-scripts and npm test with Node 22.12+.
- Run node testing/browser-server.mjs for the isolated test server on loopback port 3401. Run python3 testing/suite-browser.py and python3 testing/browser.py in another terminal with Chromium and Playwright available. The local server uses a synthetic identity.
- See OPERATIONS.md for monitoring and recovery, SANDBOX.md for the integration boundaries, APPROVALS.md for provider onboarding and LAUNCH.md for market-specific gates.

Provider certification, live payments and external IPN delivery remain separate from the suite rollout. No signed authorization or government acceptance is implied.
