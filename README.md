# Udyam Saathi — Grow Smarter. Sell Better.

Udyam Saathi is a full-stack operations copilot for small Indian businesses, grocery shops, retail stores, and local merchants.

## Key Features

- **First-Time Business Setup**: Captures required Business/Shop Name and optional Owner Name with dynamic greetings throughout the app.
- **Photo to Quote**: Upload a handwritten order photo (JPG/PNG or mobile camera), extract items via Gemini Vision (`gemini-4-hydrogen`), match products against live inventory, calculate exact totals from stored selling prices, review/edit lines, and approve/print/copy quotations.
- **Quotations & Sales Conversion**: Filter, view, edit, approve, reject, print/PDF, and convert approved quotations into sales with transactional inventory deduction that prevents negative stock.
- **Festival Intelligence**: Forecasts demand spikes ahead of Indian festivals (Diwali, Pongal, Onam, Ugadi, Eid, Navratri, Christmas) with suggested restocking quantities.
- **Opportunity Hunter**: Identifies co-purchase pairs, lapsed repeat buyers, and margin upsells from stored sales and inventory.
- **Inventory & Customer Management**: Add/edit/delete products, quick-adjust stock, monitor Low Stock / Out of Stock statuses, manage customer credit limits, and record payments.
- **Risk Alerts & Lost Sales Recovery**: Flags overdue payments, credit limit risks, and low stock; drafts polite editable follow-up messages for pending quotes and lapsed buyers.
- **Demo Mode**: Explore realistic sample store data in the browser or load sample products/customers into your PostgreSQL workspace.

## Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React, Recharts
- **Backend**: Express (`server.ts`) with Vite middleware in development
- **Database**: PostgreSQL (Cloud SQL) with Drizzle ORM (`src/db/schema.ts`)
- **Authentication**: Firebase Authentication (Google Sign-In) with server-side ID token verification
- **AI**: Google Gemini API (`@google/genai`) on the server

## Environment Variables

Configure via **Settings > Secrets** (or `.env` locally):

- `GEMINI_API_KEY`: Server-side Google Gemini API key for Vision order extraction and AI insights
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`: PostgreSQL connection variables

## Local Commands

```bash
npm install
npm run lint
npm run build
npm run dev
```

## Troubleshooting

- **Photo to Quote reports missing Gemini key**: Ensure `GEMINI_API_KEY` is configured in **Settings > Secrets**, or click **Try Sample Handwritten Order** to test the workflow in Demo Mode.
- **Database errors**: Verify PostgreSQL schema is pushed and `SQL_*` environment variables are present.
