# Avinash Trading Dashboard

A personal PrimeXBT trading analytics application and performance dashboard focused on XAU/USD (Gold).

## Features
- **Account Overview:** Real-time balance, equity, unrealized P&L, available margin, and margin ratios.
- **PrimeXBT v3 Integration:** Secure Ed25519 authenticated requests with read-only keys.
- **Historical Synchronization:** Full & incremental synchronization of fills, orders, transfers, and open positions into a local SQLite database (`trading.db`).
- **XAU/USD Analytics:** Dedicated metrics and tracking for Gold trades.
- **Trade Journal:** Log thoughts, emotion tags, trade notes, and lessons.
- **Password Authentication:** Single-user dashboard protection via NextAuth.

## Getting Started

### 1. Install dependencies (already completed)
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in your credentials:
```env
# PrimeXBT API Credentials (Read-only key only)
PRIMEXBT_API_KEY=pxk_your_api_key_here
PRIMEXBT_API_SECRET_BASE64=your_base64_encoded_ed25519_private_key_here

# NextAuth secret (any random 32-character string)
AUTH_SECRET=your_auth_secret_here

# Dashboard password (default: avinash123)
DASHBOARD_PASSWORD=your_custom_password
```

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

- Default login password: `avinash123` (or whatever you set in `DASHBOARD_PASSWORD`).
- Go to **Settings** to test your PrimeXBT API connection or click **Sync** in the top bar.
