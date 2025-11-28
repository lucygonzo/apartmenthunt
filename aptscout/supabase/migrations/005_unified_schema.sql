-- Migration: Unified Schema for Comprehensive Apartment Listings
-- This migration adds all new columns to the existing apartments table

-- ============================================================================
-- ADD MISSING COLUMNS TO EXISTING TABLE
-- ============================================================================

-- Core fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS building_name TEXT;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS unit_number TEXT;

-- Pricing fields (individual components)
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS parking_cost NUMERIC DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS amenity_fee NUMERIC DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS pet_rent NUMERIC DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS utility_estimate NUMERIC DEFAULT 300;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS deposit NUMERIC;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS lease_term INTEGER;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS deposit_monthly_equivalent NUMERIC;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS other_fees NUMERIC DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS gym_cost NUMERIC DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS total_monthly_cost NUMERIC;

-- Unit details
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS beds INTEGER DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS baths NUMERIC DEFAULT 0;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS sqft INTEGER;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS floor_level TEXT;

-- Location fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS latitude NUMERIC;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS longitude NUMERIC;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS walk_score INTEGER;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS transit_score INTEGER;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS bike_score INTEGER;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS distance_to_bart_miles NUMERIC;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS bart_station_name TEXT;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS distance_to_muni_miles NUMERIC;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS muni_station_name TEXT;

-- Date fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS available_date DATE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS posted_date DATE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS tour_date DATE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS last_checked TIMESTAMPTZ DEFAULT NOW();

-- Amenity fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS parking_available BOOLEAN;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_gym BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_pool BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_rooftop BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_elevator BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_ac BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_heat BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS in_unit_laundry BOOLEAN;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS is_pet_friendly BOOLEAN;

-- Media fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}';

-- Text fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS amenities TEXT[] DEFAULT '{}';

-- Status fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS is_removed BOOLEAN DEFAULT FALSE;

-- User-managed fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 0 AND rating <= 10);
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS is_interested BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS is_contacted BOOLEAN DEFAULT FALSE;
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Future fields
ALTER TABLE apartments ADD COLUMN IF NOT EXISTS auto_rating NUMERIC;

-- ============================================================================
-- COMPUTED COLUMNS
-- ============================================================================

-- Create computed column for total_monthly_cost (for validation)
-- This is calculated on-the-fly and should match the stored total_monthly_cost
ALTER TABLE apartments 
ADD COLUMN IF NOT EXISTS total_monthly_cost_computed NUMERIC 
GENERATED ALWAYS AS (
  price 
  + COALESCE(parking_cost, 0)
  + COALESCE(amenity_fee, 0)
  + COALESCE(utility_estimate, 300)
  + COALESCE(deposit_monthly_equivalent, 0)
  + COALESCE(other_fees, 0)
  + COALESCE(gym_cost, 0)
) STORED;

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to calculate deposit_monthly_equivalent
CREATE OR REPLACE FUNCTION calculate_deposit_monthly_equivalent()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.deposit IS NOT NULL AND NEW.lease_term IS NOT NULL AND NEW.lease_term > 0 THEN
    NEW.deposit_monthly_equivalent := NEW.deposit / NEW.lease_term;
  ELSE
    NEW.deposit_monthly_equivalent := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate gym_cost
CREATE OR REPLACE FUNCTION calculate_gym_cost()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.has_gym = FALSE THEN
    NEW.gym_cost := 100;
  ELSE
    NEW.gym_cost := 0;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate and store total_monthly_cost
CREATE OR REPLACE FUNCTION calculate_total_monthly_cost()
RETURNS TRIGGER AS $$
BEGIN
  NEW.total_monthly_cost := 
    NEW.price 
    + COALESCE(NEW.parking_cost, 0)
    + COALESCE(NEW.amenity_fee, 0)
    + COALESCE(NEW.utility_estimate, 300)
    + COALESCE(NEW.deposit_monthly_equivalent, 0)
    + COALESCE(NEW.other_fees, 0)
    + COALESCE(NEW.gym_cost, 0);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to calculate deposit_monthly_equivalent before insert/update
DROP TRIGGER IF EXISTS trigger_calculate_deposit_monthly ON apartments;
CREATE TRIGGER trigger_calculate_deposit_monthly
  BEFORE INSERT OR UPDATE OF deposit, lease_term ON apartments
  FOR EACH ROW
  EXECUTE FUNCTION calculate_deposit_monthly_equivalent();

-- Trigger to calculate gym_cost before insert/update
DROP TRIGGER IF EXISTS trigger_calculate_gym_cost ON apartments;
CREATE TRIGGER trigger_calculate_gym_cost
  BEFORE INSERT OR UPDATE OF has_gym ON apartments
  FOR EACH ROW
  EXECUTE FUNCTION calculate_gym_cost();

-- Trigger to calculate total_monthly_cost before insert/update
DROP TRIGGER IF EXISTS trigger_calculate_total_monthly_cost ON apartments;
CREATE TRIGGER trigger_calculate_total_monthly_cost
  BEFORE INSERT OR UPDATE OF 
    price, parking_cost, amenity_fee, utility_estimate, 
    deposit_monthly_equivalent, other_fees, gym_cost ON apartments
  FOR EACH ROW
  EXECUTE FUNCTION calculate_total_monthly_cost();

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_apartments_updated_at ON apartments;
CREATE TRIGGER update_apartments_updated_at
  BEFORE UPDATE ON apartments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Core query indexes
CREATE INDEX IF NOT EXISTS idx_apartments_status ON apartments(status);
CREATE INDEX IF NOT EXISTS idx_apartments_unavailable ON apartments(unavailable);
CREATE INDEX IF NOT EXISTS idx_apartments_is_active ON apartments(is_active);
CREATE INDEX IF NOT EXISTS idx_apartments_updated_at ON apartments(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_apartments_created_at ON apartments(created_at DESC);

-- Pricing indexes
CREATE INDEX IF NOT EXISTS idx_apartments_price ON apartments(price);
CREATE INDEX IF NOT EXISTS idx_apartments_total_monthly_cost ON apartments(total_monthly_cost);

-- Location indexes
CREATE INDEX IF NOT EXISTS idx_apartments_neighborhood ON apartments(neighborhood);
CREATE INDEX IF NOT EXISTS idx_apartments_latitude_longitude ON apartments(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_apartments_distance_bart ON apartments(distance_to_bart_miles) WHERE distance_to_bart_miles IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_apartments_distance_muni ON apartments(distance_to_muni_miles) WHERE distance_to_muni_miles IS NOT NULL;

-- User filter indexes
CREATE INDEX IF NOT EXISTS idx_apartments_is_interested ON apartments(is_interested) WHERE is_interested = TRUE;
CREATE INDEX IF NOT EXISTS idx_apartments_is_contacted ON apartments(is_contacted) WHERE is_contacted = TRUE;
CREATE INDEX IF NOT EXISTS idx_apartments_source ON apartments(source);

-- Unit type and size indexes
CREATE INDEX IF NOT EXISTS idx_apartments_unit_type ON apartments(unit_type);
CREATE INDEX IF NOT EXISTS idx_apartments_beds ON apartments(beds);
CREATE INDEX IF NOT EXISTS idx_apartments_sqft ON apartments(sqft) WHERE sqft IS NOT NULL;

-- ============================================================================
-- ACTIVITIES TABLE - Enhanced
-- ============================================================================

-- Update activities table to include new activity types
ALTER TABLE activities 
DROP CONSTRAINT IF EXISTS activities_type_check;

ALTER TABLE activities
ADD CONSTRAINT activities_type_check 
CHECK (type IN ('viewed', 'saved', 'applied', 'messaged', 'called', 'toured', 'custom'));

-- Add index for activity queries
CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_type ON activities(type);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE apartments IS 'Comprehensive apartment listings with all extracted fields and calculated costs';
COMMENT ON COLUMN apartments.total_monthly_cost IS 'Stored sum of all monthly cost components (for performance)';
COMMENT ON COLUMN apartments.total_monthly_cost_computed IS 'Computed column for validation - should match total_monthly_cost';
COMMENT ON COLUMN apartments.gym_cost IS 'Calculated: 100 if has_gym=false, 0 if has_gym=true';
COMMENT ON COLUMN apartments.deposit_monthly_equivalent IS 'Calculated: deposit / lease_term (monthly equivalent of deposit)';
COMMENT ON COLUMN apartments.auto_rating IS 'Placeholder for future preference-based auto-rating (NULL for now)';
COMMENT ON COLUMN apartments.in_unit_laundry IS '3-state: true/false/null (null means not mentioned/N/A)';
COMMENT ON COLUMN apartments.is_pet_friendly IS '3-state: true/false/null (null means not mentioned/N/A)';

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS
ALTER TABLE apartments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Create policies (adjust based on your auth setup)
-- For now, allow all operations (you can restrict later with user auth)
DROP POLICY IF EXISTS "Allow all operations on apartments" ON apartments;
CREATE POLICY "Allow all operations on apartments" ON apartments
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all operations on activities" ON activities;
CREATE POLICY "Allow all operations on activities" ON activities
  FOR ALL USING (true) WITH CHECK (true);