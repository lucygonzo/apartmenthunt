# Supabase Setup for AptScout

## Prerequisites

1. Create a Supabase project at https://supabase.com
2. Get your project URL and anon key from Project Settings > API

## Environment Variables

Add these to your `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Database Setup

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste the contents of `supabase/migrations/001_initial_schema.sql`
4. Run the migration

### Option 2: Using Supabase CLI

```bash
# Install Supabase CLI (if not already installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

## Schema Overview

### `apartments` table
- Stores all apartment listings
- Status can be: `new`, `interested`, `rejected`, `unavailable`
- Score is 0-10 (nullable)
- Images stored as text array
- Auto-updates `updated_at` on changes

### `activities` table (optional)
- Tracks user activities per apartment
- Types: `messaged`, `called`, `toured`, `custom`
- Linked to apartments via foreign key

## Row Level Security (RLS)

Currently, all operations are allowed. To add user authentication:

1. Enable Supabase Auth
2. Update RLS policies to check `auth.uid()`
3. Add `user_id` column to apartments table

## Testing

The app will automatically fall back to mock data if Supabase credentials are missing, so you can develop locally without a database connection.

