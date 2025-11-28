-- Migration: Canonical Schema Alignment
-- This migration updates the schema to match the canonical AptScout data model
-- with new status system, field renames, and user-managed workflow states

-- ============================================================================
-- STATUS SYSTEM CHANGES
-- ============================================================================

-- Step 1: Add follow_up_status column (user-managed workflow state)
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS follow_up_status TEXT 
CHECK (follow_up_status IN ('interested', 'contacted', 'in_communication', 'tour_booked', 'toured', 'uninterested'));

-- Step 2: Migrate existing status data before changing constraint
-- Map old statuses to new canonical values
UPDATE apartments 
SET 
  status = CASE 
    WHEN status = 'new' THEN 'active'
    WHEN status = 'interested' THEN 'active'
    WHEN status = 'rejected' THEN 'active'
    WHEN status = 'unavailable' THEN 'unavailable'
    ELSE 'unknown'
  END,
  follow_up_status = CASE 
    WHEN status = 'interested' THEN 'interested'
    WHEN status = 'rejected' THEN 'uninterested'
    ELSE NULL
  END
WHERE status IN ('new', 'interested', 'rejected', 'unavailable');

-- Step 3: Update status constraint to only allow canonical values
-- First, drop the known constraint by name (most reliable)
ALTER TABLE apartments DROP CONSTRAINT IF EXISTS apartments_status_check;

-- Then find and drop any other status-related constraints (in case of different naming)
DO $$ 
DECLARE
    constraint_record RECORD;
BEGIN
    -- Find all check constraints that reference the status column
    -- Check for various formats: IN (...), = ANY (ARRAY[...]), and old status values
    FOR constraint_record IN
        SELECT conname, pg_get_constraintdef(oid) as definition
        FROM pg_constraint
        WHERE conrelid = 'apartments'::regclass
        AND contype = 'c'  -- Check constraint type
        AND (
            pg_get_constraintdef(oid) LIKE '%status%' 
            OR conname LIKE '%status%'
            OR pg_get_constraintdef(oid) LIKE '%''new''%'
            OR pg_get_constraintdef(oid) LIKE '%new::text%'
            OR pg_get_constraintdef(oid) LIKE '%''interested''%'
            OR pg_get_constraintdef(oid) LIKE '%interested::text%'
            OR pg_get_constraintdef(oid) LIKE '%''rejected''%'
            OR pg_get_constraintdef(oid) LIKE '%rejected::text%'
            OR pg_get_constraintdef(oid) LIKE '%ARRAY%'
        )
    LOOP
        -- Drop each constraint found (skip if already dropped above)
        BEGIN
            EXECUTE format('ALTER TABLE apartments DROP CONSTRAINT %I', constraint_record.conname);
            RAISE NOTICE 'Dropped constraint: % with definition: %', constraint_record.conname, constraint_record.definition;
        EXCEPTION
            WHEN undefined_object THEN
                -- Constraint already dropped, continue
                NULL;
        END;
    END LOOP;
END $$;

-- Now add the new constraint (only if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'apartments'::regclass 
        AND conname = 'apartments_status_check'
    ) THEN
        ALTER TABLE apartments 
        ADD CONSTRAINT apartments_status_check 
        CHECK (status IN ('active', 'unavailable', 'pending', 'leased', 'removed', 'unknown'));
    END IF;
END $$;
-- ============================================================================
-- FIELD ADDITIONS
-- ============================================================================

-- Add listing_id (scraper identifier for deduplication)
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS listing_id TEXT;

-- Add parking_type (canonical parking field)
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS parking_type TEXT 
CHECK (parking_type IN ('street', 'garage', 'unknown'));

-- Add dog_breed_restrictions
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS dog_breed_restrictions TEXT;

-- Add thumbnail (first image URL)
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS thumbnail TEXT;

-- Add keywords array (extracted and merged keywords)
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS keywords TEXT[] DEFAULT '{}';

-- ============================================================================
-- FIELD RENAMES & CONVERSIONS
-- ============================================================================

-- Rename and convert distance fields from miles to meters
-- 1 mile = 1609.34 meters
-- Only rename if old column exists and new column doesn't exist

-- BART fields
DO $$
BEGIN
    -- Rename bart_station_name to nearest_bart
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'bart_station_name'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'nearest_bart'
    ) THEN
        ALTER TABLE apartments RENAME COLUMN bart_station_name TO nearest_bart;
    END IF;
    
    -- Rename distance_to_bart_miles to bart_distance_meters
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'distance_to_bart_miles'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'bart_distance_meters'
    ) THEN
        ALTER TABLE apartments RENAME COLUMN distance_to_bart_miles TO bart_distance_meters;
    END IF;
    
    -- Rename muni_station_name to nearest_muni
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'muni_station_name'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'nearest_muni'
    ) THEN
        ALTER TABLE apartments RENAME COLUMN muni_station_name TO nearest_muni;
    END IF;
    
    -- Rename distance_to_muni_miles to muni_distance_meters
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'distance_to_muni_miles'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'muni_distance_meters'
    ) THEN
        ALTER TABLE apartments RENAME COLUMN distance_to_muni_miles TO muni_distance_meters;
    END IF;
END $$;

-- Convert existing BART distances from miles to meters (only if column exists and has miles data)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'bart_distance_meters'
    ) THEN
        -- Only convert if values are less than 100 (likely in miles, not meters)
        UPDATE apartments 
        SET bart_distance_meters = ROUND(bart_distance_meters * 1609.34, 2)
        WHERE bart_distance_meters IS NOT NULL 
        AND bart_distance_meters < 100;
    END IF;
END $$;

-- Convert existing Muni distances from miles to meters (only if column exists and has miles data)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'apartments' 
        AND column_name = 'muni_distance_meters'
    ) THEN
        -- Only convert if values are less than 100 (likely in miles, not meters)
        UPDATE apartments 
        SET muni_distance_meters = ROUND(muni_distance_meters * 1609.34, 2)
        WHERE muni_distance_meters IS NOT NULL 
        AND muni_distance_meters < 100;
    END IF;
END $$;

-- ============================================================================
-- FIELD REMOVALS
-- ============================================================================

-- Remove move_in_date (use only available_date)
ALTER TABLE apartments 
DROP COLUMN IF EXISTS move_in_date;

-- Remove unit_type (derive from beds/baths, don't store)
ALTER TABLE apartments 
DROP COLUMN IF EXISTS unit_type;

-- ============================================================================
-- DEPRECATED FIELDS (add comments, keep for now)
-- ============================================================================

-- These fields are deprecated but kept for backward compatibility
-- They should not be populated by new scrapers
COMMENT ON COLUMN apartments.parking_available IS 'DEPRECATED: Use parking_type instead';
COMMENT ON COLUMN apartments.tags IS 'DEPRECATED: Use keywords instead';
COMMENT ON COLUMN apartments.is_interested IS 'DEPRECATED: Use follow_up_status instead';
COMMENT ON COLUMN apartments.is_contacted IS 'DEPRECATED: Use follow_up_status instead';

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Update indexes for renamed distance fields
DROP INDEX IF EXISTS idx_apartments_distance_bart;
DROP INDEX IF EXISTS idx_apartments_distance_muni;

CREATE INDEX IF NOT EXISTS idx_apartments_bart_distance_meters 
ON apartments(bart_distance_meters) 
WHERE bart_distance_meters IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_apartments_muni_distance_meters 
ON apartments(muni_distance_meters) 
WHERE muni_distance_meters IS NOT NULL;

-- Add index on listing_id for deduplication lookups
CREATE INDEX IF NOT EXISTS idx_apartments_listing_id 
ON apartments(listing_id) 
WHERE listing_id IS NOT NULL;

-- Add index on follow_up_status
CREATE INDEX IF NOT EXISTS idx_apartments_follow_up_status 
ON apartments(follow_up_status) 
WHERE follow_up_status IS NOT NULL;

-- Add index on parking_type
CREATE INDEX IF NOT EXISTS idx_apartments_parking_type 
ON apartments(parking_type) 
WHERE parking_type IS NOT NULL;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON COLUMN apartments.status IS 'Canonical listing availability status: active, unavailable, pending, leased, removed, unknown';
COMMENT ON COLUMN apartments.follow_up_status IS 'User-managed workflow state: interested, contacted, in_communication, tour_booked, toured, uninterested. Never set by scrapers.';
COMMENT ON COLUMN apartments.listing_id IS 'Original listing identifier from scraper source (for deduplication and cross-source correlation)';
COMMENT ON COLUMN apartments.parking_type IS 'Canonical parking type: street, garage, or unknown';
COMMENT ON COLUMN apartments.bart_distance_meters IS 'Distance to nearest BART station in meters';
COMMENT ON COLUMN apartments.muni_distance_meters IS 'Distance to nearest Muni Metro station in meters';
COMMENT ON COLUMN apartments.keywords IS 'Extracted and merged keywords from description, tags, and features (top 10 by relevance)';
COMMENT ON COLUMN apartments.thumbnail IS 'First image URL from image_urls array';

