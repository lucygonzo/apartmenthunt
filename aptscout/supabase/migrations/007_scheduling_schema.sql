-- Migration: Scheduling & Incremental Scraping Schema
-- This migration adds fields for scheduling, price tracking, notifications, and URL validation

-- ============================================================================
-- PRICE TRACKING (Minimal Approach)
-- ============================================================================

-- Add cheapest_price and cheapest_source fields
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS cheapest_price NUMERIC,
ADD COLUMN IF NOT EXISTS cheapest_source TEXT;

-- If column already exists as INTEGER, alter it to NUMERIC
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'apartments' 
    AND column_name = 'cheapest_price' 
    AND data_type = 'integer'
  ) THEN
    ALTER TABLE apartments ALTER COLUMN cheapest_price TYPE NUMERIC USING cheapest_price::NUMERIC;
  END IF;
END $$;

-- Add comment explaining price tracking
COMMENT ON COLUMN apartments.cheapest_price IS 'Lowest total_monthly_cost seen across all sources for this listing';
COMMENT ON COLUMN apartments.cheapest_source IS 'Source that provided the cheapest price';

-- ============================================================================
-- NOTIFICATIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS scraper_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('error', 'warning', 'info')),
  source TEXT,
  message TEXT NOT NULL,
  details JSONB,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for notifications
CREATE INDEX IF NOT EXISTS idx_scraper_notifications_read ON scraper_notifications(read);
CREATE INDEX IF NOT EXISTS idx_scraper_notifications_created_at ON scraper_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scraper_notifications_source ON scraper_notifications(source);

-- ============================================================================
-- SCHEDULING METADATA
-- ============================================================================

-- Add last_scraped_at to track when listing was last seen in scrape
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS last_scraped_at TIMESTAMPTZ;

-- Add URL validation fields
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS url_status TEXT CHECK (url_status IN ('live', 'dead', 'unknown', 'checking')),
ADD COLUMN IF NOT EXISTS url_last_checked TIMESTAMPTZ;

-- Add comments
COMMENT ON COLUMN apartments.last_scraped_at IS 'When this listing was last seen in a scraper run';
COMMENT ON COLUMN apartments.url_status IS 'HTTP status of listing URL: live, dead, unknown, checking';
COMMENT ON COLUMN apartments.url_last_checked IS 'When the URL was last validated';

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Index on listing_id for fast lookups (if not already exists)
CREATE INDEX IF NOT EXISTS idx_apartments_listing_id ON apartments(listing_id) WHERE listing_id IS NOT NULL;

-- Index on last_scraped_at for incremental queries
CREATE INDEX IF NOT EXISTS idx_apartments_last_scraped_at ON apartments(last_scraped_at) WHERE last_scraped_at IS NOT NULL;

-- Index on url_status for validation queries
CREATE INDEX IF NOT EXISTS idx_apartments_url_status ON apartments(url_status) WHERE url_status IS NOT NULL;

-- Index on url_last_checked for validation queries
CREATE INDEX IF NOT EXISTS idx_apartments_url_last_checked ON apartments(url_last_checked) WHERE url_last_checked IS NOT NULL;

