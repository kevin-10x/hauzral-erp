# Hauzral ERP

Hauzral Technologies builds this business management suite for teams in Kenya, Tanzania, Uganda, Somalia, Rwanda and Burundi. It combines CRM, stock, sales, accounting and team workflows in a shared PostgreSQL workspace.

## Run the checks

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm test
```

Tests use PGlite and simulated provider responses. No provider credentials are required. To explore the main interface locally, run `node testing/browser-server.mjs` and visit http://127.0.0.1:3401. This disposable harness uses one test identity, loses data on restart and omits hosted services. Never expose it publicly.

## Pilot features

- [Suite guide](SUITE.md) covers the v7 baseline. The current source adds a call center, team mail, small shared files, named acknowledgments, payroll and expense approvals, product listings, order requests, audience lists, campaign drafts and custom tables.
- In **Call center**, administrators, sales and support staff can claim or transfer calls, log outcomes, schedule callbacks and create tickets. Device dialing opens the local dialer. **Start browser call** creates a WebRTC room with a single-use guest link. Share the guest link privately. Signaling expires after 90 minutes. Use HTTPS and configure short-lived TURN access for restrictive networks. Carrier routing, a connected phone line and automatic call recording are absent.
- Team mail stays within the workspace. Campaign drafts open a mail client. Listings and order requests are internal records. Drive shares up to 20 files of 64 KiB each with all workspace members. Use trusted files only. Payroll deductions are manual. Recording a payment posts an expense without transferring funds.

## Hosting and release

Deploy the server functions and public assets together using Hatchable. Apply migrations 001 through 005 in order. Configure email authentication, PostgreSQL, storage, events and scheduled jobs. Keep provider secrets in host settings. GitHub Pages alone cannot run this backend.

Review [operations](OPERATIONS.md), [sandbox setup](SANDBOX.md), [provider approvals](APPROVALS.md) and the [launch checklist](LAUNCH.md). Test backup restoration and tenant isolation before admitting customers. Pesapal and KRA eTIMS require independent provider testing and approval. Country presets do not establish tax compliance. This pilot has no certification of production readiness or full Zoho One feature parity.
