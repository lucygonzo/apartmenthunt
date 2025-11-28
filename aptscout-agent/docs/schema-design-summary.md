# Unified Schema Design Summary

## Phase 2 Complete ✅

### What Was Done

1. **Analyzed 52+ sample listings** from 6 sources
2. **Created comprehensive field inventory** (`data-analysis.md`)
3. **Designed unified database schema** with all fields
4. **Created migration file** (`005_unified_schema.sql`)

## Key Schema Features

### Individual Cost Fields (All Stored Separately)
- `price` - Base monthly rent
- `parking_cost` - Monthly parking fee
- `amenity_fee` - Monthly amenity/community fee
- `pet_rent` - Monthly pet rent
- `utility_estimate` - Estimated monthly utilities (default $300)
- `deposit` - One-time security deposit
- `lease_term` - Lease duration in months
- `deposit_monthly_equivalent` - Calculated: deposit / lease_term
- `other_fees` - Application/admin fees amortized monthly
- `gym_cost` - Calculated: 100 if has_gym=false, 0 if has_gym=true

### Total Cost Calculation
- `total_monthly_cost` - **Stored** sum (for performance)
- `total_monthly_cost_computed` - **Computed column** (for validation)
- Formula: price + parking_cost + amenity_fee + utility_estimate + deposit_monthly_equivalent + other_fees + gym_cost

### Location & Distance Fields
- `latitude`, `longitude` - Coordinates
- `walk_score`, `transit_score`, `bike_score` - From Walk Score API
- `distance_to_bart_miles`, `bart_station_name` - Distance to nearest BART
- `distance_to_muni_miles`, `muni_station_name` - Distance to nearest Muni Metro

### Amenity Fields
- Boolean: `has_gym`, `has_pool`, `has_rooftop`, `has_elevator`, `has_ac`, `has_heat`
- 3-state (true/false/null): `in_unit_laundry`, `is_pet_friendly`, `parking_available`

### User-Managed Fields (Never Updated by Scraper)
- `notes`, `score`, `rating`, `is_interested`, `is_contacted`, `tour_date`, `tags`

### Future Fields
- `auto_rating` - Placeholder for preference-based auto-rating (NULL for now)

## Database Features

### Automatic Calculations
- **Triggers** automatically calculate:
  - `deposit_monthly_equivalent` when deposit/lease_term changes
  - `gym_cost` when has_gym changes
  - `total_monthly_cost` when any cost component changes

### Indexes
- Core: status, unavailable, is_active, updated_at, created_at
- Pricing: price, total_monthly_cost
- Location: neighborhood, latitude/longitude, distance fields
- User filters: is_interested, is_contacted, source
- Unit details: unit_type, beds, sqft

### Enhanced Activities Table
- New activity types: 'viewed', 'saved', 'applied'
- Existing: 'messaged', 'called', 'toured', 'custom'

## Next Steps

1. **Run the migration** in Supabase SQL Editor
2. **Update scrapers** to extract all available fields
3. **Update ingestion agent** to map all fields correctly
4. **Create distance calculation utility** for BART/Muni
5. **Update frontend types** to match new schema

