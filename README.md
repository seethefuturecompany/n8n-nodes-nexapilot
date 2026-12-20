# n8n-nodes-nexapilot

Official **n8n community node** for [NexaPilot](https://nexapilot.xyz) — automated B2B overdue invoice follow-ups across Email, WhatsApp, and SMS, with payment-promise tracking, partial-payment reconciliation, and instant auto-stop when settled.

## Supported Operations

- **Customers:** List Customers (`GET /v1/customers`), Create Customer (`POST /v1/customers`)
- **Invoices:** List Invoices with live balances and status filter (`GET /v1/invoices`), Create Multi-Currency Invoice across 17 ISO currencies (`POST /v1/invoices`)
- **Payments:** Record Full or Partial Payment (`POST /v1/payments`) — stops overdue follow-ups automatically once settled
- **Payment Promises:** List Customer Payment Commitments (`GET /v1/promises`)

## Authentication

1. Generate a scoped API key (`np_live_...`) in **NexaPilot -> Settings -> Developers** (`https://nexapilot.xyz/developers`).
2. Add a new **NexaPilot API** credential in n8n and paste your key.

## Build From Source

```bash
npm install
npm run build
```

## Agency & White-Label Use

Building automated accounts-receivable workflows for multiple accounting, QuickBooks, Xero, or Odoo clients?

- Interactive sandbox demo (no signup): https://nexapilot.xyz/demo
- Multi-client white-label & 48-hour agency bundles: https://nexapilot.xyz/white-label
- 40% recurring partner program: https://nexapilot.xyz/partners
- Free multi-currency n8n JSON workflow template: https://nexapilot.xyz/templates/nexapilot-n8n-whatsapp-ar.json
- Official MCP Registry server: `io.github.seethefuturecompany/nexapilot-mcp`
- Official Odoo Apps Store connector (17.0 & 18.0): https://apps.odoo.com/apps/modules/18.0/nexapilot_ar_connector

## License

MIT
