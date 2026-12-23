# CartPulse — Live Google Sheets E-Commerce Admin Dashboard

Practical Assignment capstone implementing **Option 1: E-Commerce Sales & Order Dashboard** using the **5-Second Rule**, inspired by [`arhamkhnz/next-shadcn-admin-dashboard`](https://github.com/arhamkhnz/next-shadcn-admin-dashboard), and wired to Google Sheets as a live cloud database via the official `googleapis` SDK.

## Features

- **5-Second Rule Executive Layout**:
  - **Header**: Dashboard title, `E-Commerce` domain badge, live/preview database pill, timeframe filter (`All Time`, `90d`, `30d`), Refresh button, Light/Dark theme toggle, and `+ New Order`.
  - **KPI Cards (Top Row)**:
    - **Total Revenue**: Sum of all `Completed` order amounts.
    - **Total Orders**: Count of all placed orders (with completion rate).
    - **Average Order Value (AOV)**: Exact assignment formula `Total Revenue ÷ Total Orders` (plus completed-order average context).
    - **Pending Orders Alert**: Count of `Pending` orders awaiting fulfillment with value breakdown — click to jump straight to Pending orders.
  - **Charts (Middle Row)**:
    - Monthly Revenue & Order Trend (`ComposedChart` toggling between `Revenue`, `Orders`, and `Cumulative`).
    - Interactive Donut breakdown toggling between `Sales by Category` and `Orders by Status`.
  - **Recent Orders Table (Bottom Row)**: 5 most recent records with color-coded status badges (`Completed`, `Pending`, `Cancelled`), customer avatars, tabular currency alignment, and click-to-inspect slide-over drawer.
- **Extra Operational Views**:
  - **Orders Ledger**: Full searchable, sortable, filterable, paginated table with inline status updater and CSV export (with formula-injection protection).
  - **Analytics**: Revenue by Category horizontal bar chart, monthly stacked order status chart, Top Products leaderboard, and Category Summary Matrix.
  - **Sheet Sync**: Live connection diagnostics (`GET /api/health`), 7-column Row 1 schema validator, step-by-step setup wizard, copyable `.env.local` template, and one-click `orders-seed.csv` download.
- **Two-Way Google Sheets Sync (`googleapis`)**:
  - Reads live data from `Orders!A:G` (`GET /api/orders`).
  - Appends new orders (`POST /api/orders`) and updates order statuses (`PATCH /api/orders`).
  - Falls back cleanly to `data/orders-seed.csv` (24 realistic sample orders spanning Jul–Dec 2026) until credentials are configured.

## Google Sheet Schema (`Orders` tab)

Row 1 headers in exact order:

```text
Order_ID,Customer_Name,Product_Name,Category,Amount_USD,Status,Order_Date
```

## Quick Start (Local Preview)

> Requires **Node.js 18+ (LTS)**.

```bash
cd capstone-04-ecommerce-dashboard
npm install
npm run dev
```

Open http://localhost:3000 in your browser. Out of the box, the dashboard loads the 24-row seed dataset from `data/orders-seed.csv` in **Sample Preview** mode.

## Connect Your Live Google Sheet

### Step 1: Set Up Cloud Data in Google Sheets
1. Create a Google Sheet named **`My Dashboard Database`**.
2. Rename the first tab to **`Orders`**.
3. Use **File → Import → Upload** and select `data/orders-seed.csv` (or paste headers from the **Sheet Sync** page).

### Step 2: Create a Service Account & Follow the Golden Permission Rule
1. Open [Google Cloud Console](https://console.cloud.google.com/), create a project, and enable the **Google Sheets API**.
2. Go to **IAM & Admin → Service Accounts**, create a service account (e.g., `my-dashboard-bot`), open **Keys → Add Key → Create new key (JSON)**, and download the JSON file.
3. Copy the `client_email` inside the JSON file.
4. **CRITICAL (The Golden Permission Rule):** Open your Google Sheet → click **Share** → paste the service account email → set role to **Editor** → click **Send**.

### Step 3: Configure `.env.local`
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in `GOOGLE_SHEET_ID` (the ID between `/d/` and `/edit` in your sheet URL) and **either**:
- **Method A (Inline env vars — recommended for deployment):** `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY`
- **Method B (JSON file path for local dev):** `GOOGLE_APPLICATION_CREDENTIALS=./secrets/service-account.json`

Restart `npm run dev` and open the **Sheet Sync** tab to click **Test Connection**. The badge in the header switches from `Sample Preview` to `Live Sheet`.

> **Security note:** `.env.local`, `secrets/`, and `*service-account*.json` are gitignored. Never commit your private key.

## Tech Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 3** + shadcn/ui-inspired semantic Light/Dark theme tokens
- **Recharts 2** + **Lucide React**
- **googleapis** (official Google Sheets API v4 Node.js client)

## Project Structure

```text
capstone-04-ecommerce-dashboard/
├── data/orders-seed.csv         # 24 realistic sample orders for Google Sheets import
├── src/app/
│   ├── api/orders/route.ts      # GET / POST / PATCH live Google Sheets endpoints
│   ├── api/health/route.ts      # Live connection & schema diagnostics
│   ├── globals.css              # Design tokens & Light/Dark themes
│   ├── layout.tsx               # Geist fonts & FOUC-free theme script
│   └── page.tsx                 # Server Component initial data loader
├── src/components/              # Modular UI (Sidebar, Header, KPIs, Charts, Table, Sync)
└── src/lib/                     # Types, analytics formulas, CSV parser, googleapis client
```
