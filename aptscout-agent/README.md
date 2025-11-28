# AptScout Ingestion Agent

A Node.js agent that scrapes multiple apartment listing sources, normalizes and validates the data, applies filtering rules, and inserts/updates listings in Supabase.

## Features

- Scrapes 6 apartment listing sources:
  - RentSFNow
  - Greystar buildings (Alchemy, NEMA, 855 Brannan, The Hayes, etc.)
  - Craigslist (San Francisco → apartments → Hayes Valley)
  - Zumper
  - Apartments.com
  - Zillow (HTML-only scraper)

- Normalizes building names and addresses
- Applies price and location filters (Hayes Valley only)
- Validates data before insertion
- Upserts listings with conflict handling
- Comprehensive logging to `aptscout_logs` table

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Add your Supabase credentials to `.env`:
```
SUPABASE_URL=https://xrmcaktjmbiqocqfxkxh.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

4. Run the database migration to create the `aptscout_logs` table:
```bash
# Apply migration via Supabase CLI or dashboard
```

## Usage

### Manual Execution

Run the agent manually:
```bash
node index.js
```

### Scheduled Execution

The agent exports a function that can be used with cron schedulers (Vercel Cron, GitHub Actions, etc.):

```javascript
import { runIngestion } from './index.js';

// Run on schedule
await runIngestion();
```

## Filtering Rules

- **Location**: Only Hayes Valley listings (address keywords + coordinate bounds)
- **Price Filters**:
  - 2-3 bedrooms: ≤ $6,000
  - Studio/1 bedroom: ≤ $4,250

## Data Normalization

- Building names are normalized: lowercase, spaces→hyphens, punctuation removed
- IDs are created as: `{normalizedBuildingName}-{unitNumber}` or `{normalizedAddress}-{unitNumber}`

## Upsert Behavior

On conflict (existing ID), only these fields are updated:
- `price`
- `move_in_date` (from `available_date`)
- `status`
- `unavailable`
- `previous_price` (if price changed)

Fields that are **never modified**:
- `notes`
- `score`
- `tags`
- `rating`
- `is_interested`
- `is_contacted`
- `tour_date`

## Logging

All scraper runs are logged to the `aptscout_logs` table with:
- Source name
- Building name
- Units found/inserted/updated counts
- Errors (if any)
- Raw payload for debugging

