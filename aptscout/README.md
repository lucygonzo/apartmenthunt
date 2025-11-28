## AptScout

Mobile-first apartment intelligence that mirrors the product spec:

- **Intake** (`/intake`): “Tinder for apartments” queue showing one new listing at a time with Yes/No actions, optional notes, and live progress tracking.
- **Manager** (`/manager`): Decision dashboard for all interested listings featuring score sliders, notes, price change tags, and quick actions.
- **Home** (`/`): Daily digest with new match counts, tours/tasks, and recent alerts.
- **Settings** (`/settings`): Preference + auto-rating controls (Phase 1 scaffolding).
- Persistent safe-area bottom navigation (Intake, AptScout, Manager, Settings).

### Tech + architecture

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 (layout only).
- Global design tokens (fonts, typography, colors, spacing) defined in `src/app/globals.css`.
- Zustand store (`src/state/use-apartment-store.ts`) owns apartment list, intake queue, and mutations (status, notes, scores).
- Local mock data (`src/lib/apartments.ts`) mirrors the future `apartments` table—ready to be swapped with Supabase data via `src/lib/apartment-service.ts`.
- Supabase client helper stub (`src/lib/supabase-client.ts`) for Phase 2.

### Running locally

```bash
npm install
npm run dev
# visit http://localhost:3000
```

### Supabase Setup

1. **Create a Supabase project** at https://supabase.com
2. **Get your credentials** from Project Settings > API:
   - Project URL
   - Anon/public key
3. **Set up environment variables** (copy `.env.example` to `.env.local`):
   ```bash
   cp .env.example .env.local
   # Then edit .env.local with your Supabase credentials
   ```
4. **Run the database migration**:
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Copy and paste the contents of `supabase/migrations/001_initial_schema.sql`
   - Run the migration

See `supabase/README.md` for detailed setup instructions.

**Note:** With no Supabase credentials, the UI automatically falls back to mock data, so you can develop locally without a database connection.

### Scripts

- `npm run dev` – Next.js dev server
- `npm run build` – Production build
- `npm run start` – Run the compiled app
- `npm run lint` – ESLint (recommended after edits)
