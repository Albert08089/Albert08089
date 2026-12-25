# modern trades

Information is power.

A modern stock tracking app for well-known AI and tech names. The Next.js UI shows the session’s top movers, price charts, and headlines. A Rust API fetches market and news data from public internet sources and serves it to the frontend. The browser never calls third-party market APIs directly.

## What’s included

- **Frontend:** Next.js dashboard with a header stock search, live ticker tape, gainer/loser/most-active cards, sortable universe table, range charts, and news. A device-class switch serves a dedicated iPhone view and a dedicated wide PC desk; iPad currently keeps the existing desk until that view lands.
- **Backend:** Rust (Axum) service exposing quotes, charts, and news.
- **Universe:** NVDA, AMD, AVGO, TSM, ASML, ARM, MU, AMAT, INTC, QCOM, SMCI, AAPL, MSFT, GOOGL, AMZN, META, TSLA, ORCL, CRM, ADBE, NFLX, PLTR, SNOW, NOW, IBM.
- **Demo fallback:** if live feeds fail, or `MARKET_DATA_MODE=demo`, the API returns labeled sample data so the app still runs without secrets.

## Requirements

- Node.js 20+ and npm
- Rust stable (1.83+; current stable is fine)
- Network access for live quotes and news

## Run the backend

```bash
cd backend
cp .env.example .env   # optional
cargo run
```

The API listens on [http://localhost:8080](http://localhost:8080).

Useful routes:

| Route | Purpose |
| --- | --- |
| `GET /health` | Liveness and whether optional keys are configured |
| `GET /api/status` | Live vs demo source |
| `GET /api/search?q=` | Ticker and company search |
| `GET /api/stocks` | Tracked quotes, sparklines, and session leaders |
| `GET /api/stocks/:symbol` | One quote, including names outside the home universe |
| `GET /api/stocks/:symbol/chart?range=1d` | Chart points (`1d`, `5d`, `1mo`, `3mo`, `1y`) |
| `GET /api/stocks/:symbol/news` | Headlines for one ticker |
| `GET /api/news` | Headlines for the day’s leaders |

## Run the frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env.local   # optional
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use the header search to look up a ticker or company name. Stock detail pages live at `/stocks/NVDA` and other symbols.

The UI picks an iPhone, iPad, or PC view from the device class. Phone-sized screens get the dedicated iPhone layout. Wide desktop screens get the dedicated PC desk. iPad uses its own portrait and landscape desks. Add `?device=iphone`, `?device=ipad`, or `?device=pc` to force a view while testing.

A small **Donations 🙏** button sits in the bottom-right corner of every view. It opens a Stripe payment window. These are donations to build a better app. The visitor chooses the amount.

A donation alert can also ask for a donation and explain that the donations are to build a better app. The browser stores the last time the alert was shown and does not show it again until three days have passed. Reloads, new tabs, and other pages share that stored time.

The browser calls `/api/*` on the Next.js origin. Next.js proxies those requests to the Rust API, so the UI keeps working when the page is opened from another host or a forwarded URL. The Rust routes are also available directly on port 8080.

## Environment variables

Never commit real secrets. Copy the example files and fill in values locally.

### Backend (`backend/.env`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `HOST` | no | `0.0.0.0` | Bind address |
| `PORT` | no | `8080` | Bind port |
| `FRONTEND_ORIGIN` | no | `http://localhost:3000,http://127.0.0.1:3000` | CORS allow-list for direct browser calls to port 8080. Use `*` to allow any origin. |
| `MARKET_DATA_MODE` | no | `auto` | `auto`, `live`, or `demo` |
| `FINNHUB_API_KEY` | no | unset | Optional extra company news |
| `ALPHAVANTAGE_API_KEY` | no | unset | Optional quote fallback if Yahoo Finance fails |
| `QUOTE_CACHE_SECS` | no | `30` | Quote cache TTL |
| `CHART_CACHE_SECS` | no | `60` | Chart cache TTL |
| `NEWS_CACHE_SECS` | no | `300` | News cache TTL |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | no | unset (same-origin `/api` proxy) | Set only if the browser should call the Rust API directly |
| `BACKEND_URL` | no | `http://127.0.0.1:8080` | Rust API URL used by Next.js rewrites and server-side fetches |

No market API key is required for the default live path.

## Public APIs

The Rust backend is the only process that talks to these services:

- **Yahoo Finance chart & spark endpoints** — quotes, session stats, and OHLC chart series. No key.
- **Yahoo Finance search and RSS** — ticker lookup and headlines. No key.
- **Google News RSS** — extra headlines when Yahoo returns a thin set. No key.
- **Finnhub company news** — optional, used only when `FINNHUB_API_KEY` is set. Free keys: [https://finnhub.io](https://finnhub.io).
- **Alpha Vantage global quote** — optional quote fallback when `ALPHAVANTAGE_API_KEY` is set. Free keys: [https://www.alphavantage.co/support/#api-key](https://www.alphavantage.co/support/#api-key). Rate limits apply.

If those live sources fail and mode is `auto`, the UI shows a demo banner and sample figures.

## Production build

```bash
cd backend && cargo build --release
cd frontend && npm run build && npm start
```

Keep `BACKEND_URL` pointed at the deployed Rust API so the Next.js proxy can reach it. Set `FRONTEND_ORIGIN` if browsers will call the Rust API directly.

## Deploy on Vercel

The repository deploys as one Vercel project. [Vercel Services](https://vercel.com/docs/services) builds the Next.js app and the Rust API together. Services and the container runtime are in Beta.

- `frontend` serves the pages.
- `backend` runs [`backend/Dockerfile`](backend/Dockerfile) and listens on `PORT`.
- [`vercel.json`](vercel.json) sends `/api/*` and `/health` to the Rust service. Every other path goes to Next.js.

The browser keeps calling same-origin `/api/*`, so the deployed site does not need a separate API hostname. Local `next dev` still proxies those requests to `http://127.0.0.1:8080`. Next.js image optimization is turned off because this Services deployment does not serve `/_next/image`; the logo is served from `/logo.png`.

1. Import this repository in Vercel, or from the repository root run `vercel`.
2. Leave the project root at the repository root so Vercel can read `vercel.json`.
3. Set environment variables if you want them. The defaults work without market API keys.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `MARKET_DATA_MODE` | no | `auto` | `auto`, `live`, or `demo` |
| `FINNHUB_API_KEY` | no | unset | Optional extra company news |
| `ALPHAVANTAGE_API_KEY` | no | unset | Optional quote fallback if Yahoo Finance fails |
| `QUOTE_CACHE_SECS` | no | `30` | Quote cache TTL |
| `CHART_CACHE_SECS` | no | `60` | Chart cache TTL |
| `NEWS_CACHE_SECS` | no | `300` | News cache TTL |
| `FRONTEND_ORIGIN` | no | localhost origins | Set to `*` only if a browser calls the Rust API from another origin |

Quote, chart, and news caches live in the API process. A new instance refetches public market data.
