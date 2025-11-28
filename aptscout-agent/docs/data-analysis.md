# Data Analysis: Apartment Listing Fields

## Overview

Analysis of 52+ sample listings from 6 sources to identify all available fields and design unified schema.

**Sources Analyzed:**
- Craigslist (10 samples)
- RentSFNow (8 samples)
- Greystar (10 samples)
- Zumper (10 samples)
- Apartments.com (5 samples)
- Zillow (9 samples)

## Field Inventory by Source

### Core Listing Fields

| Field | Craigslist | RentSFNow | Greystar | Zumper | Apartments.com | Zillow |
|-------|------------|-----------|---------|--------|----------------|--------|
| `buildingName` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `address` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `unitNumber` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| `price` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `beds` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `baths` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `sqft` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| `link` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `images` | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ |
| `description` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |

### Pricing Fields

| Field | Craigslist | RentSFNow | Greystar | Zumper | Apartments.com | Zillow |
|-------|------------|-----------|---------|--------|----------------|--------|
| `price` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `parkingCost` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `amenityFee` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `petRent` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `utilityEstimate` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `deposit` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `leaseTerm` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `otherFees` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

### Location Fields

| Field | Craigslist | RentSFNow | Greystar | Zumper | Apartments.com | Zillow |
|-------|------------|-----------|---------|--------|----------------|--------|
| `latitude` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `longitude` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `walkScore` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `transitScore` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `bikeScore` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `distanceToBartMiles` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `distanceToMuniMiles` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

### Date Fields

| Field | Craigslist | RentSFNow | Greystar | Zumper | Apartments.com | Zillow |
|-------|------------|-----------|---------|--------|----------------|--------|
| `availableDate` | ✅ (null) | ❌ | ❌ | ❌ | ❌ | ❌ |
| `postedDate` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `moveInDate` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

### Amenity Fields (Boolean)

| Field | Craigslist | RentSFNow | Greystar | Zumper | Apartments.com | Zillow |
|-------|------------|-----------|---------|--------|----------------|--------|
| `hasGym` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `hasPool` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `hasRooftop` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `hasElevator` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `hasAc` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `hasHeat` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `inUnitLaundry` | ✅ (null) | ❌ | ❌ | ❌ | ❌ | ❌ |
| `isPetFriendly` | ✅ (null) | ❌ | ❌ | ❌ | ❌ | ❌ |

### Other Fields

| Field | Craigslist | RentSFNow | Greystar | Zumper | Apartments.com | Zillow |
|-------|------------|-----------|---------|--------|----------------|--------|
| `utilities` | ✅ (null) | ❌ | ❌ | ❌ | ❌ | ❌ |
| `amenities` (array) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `floorLevel` | ✅ (null) | ❌ | ❌ | ❌ | ❌ | ❌ |
| `parkingAvailable` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

## Field Availability Summary

### Always Available (All Sources)
- `source` (metadata)
- `buildingName` or `address`
- `price`
- `beds`
- `baths`
- `link`
- `postedDate`

### Commonly Available (Most Sources)
- `images` (5/6 sources)
- `description` (5/6 sources)
- `unitNumber` (4/6 sources)
- `sqft` (2/6 sources - Craigslist, Zillow)

### Rarely Available (1-2 Sources)
- `latitude`/`longitude` (Craigslist only)
- `parkingCost`, `amenityFee`, `petRent`, `utilityEstimate` (Craigslist only)
- `deposit`, `leaseTerm` (Craigslist only)
- `hasGym`, `hasPool`, `hasRooftop`, `hasElevator`, `hasAc`, `hasHeat` (Craigslist only)
- `parkingAvailable` (Craigslist only)
- `floorLevel` (Craigslist only)

### Never Available (Need to Calculate/Fetch)
- `walkScore`, `transitScore`, `bikeScore` (need Walk Score API)
- `distanceToBartMiles`, `distanceToMuniMiles` (need to calculate from lat/lng)
- `otherFees` (application fees, admin fees - need to extract from text)
- `gymCost` (need to calculate: if has_gym=false then 100, else 0)
- `totalMonthlyCost` (need to calculate from all cost components)
- `autoRating` (future feature - placeholder)

## Data Type Analysis

### Numeric Fields
- `price`: INTEGER (stored as cents) or NUMERIC (dollars)
- `beds`: INTEGER (0 for studio)
- `baths`: NUMERIC (can be 1.5, 2.5, etc.)
- `sqft`: INTEGER or NULL
- `parkingCost`, `amenityFee`, `petRent`, `utilityEstimate`: NUMERIC (dollars)
- `deposit`: NUMERIC (one-time)
- `leaseTerm`: INTEGER (months)
- `otherFees`: NUMERIC (monthly equivalent)
- `gymCost`: NUMERIC (calculated: 0 or 100)
- `totalMonthlyCost`: NUMERIC (calculated)
- `walkScore`, `transitScore`, `bikeScore`: INTEGER (0-100) or NULL
- `distanceToBartMiles`, `distanceToMuniMiles`: NUMERIC (miles) or NULL
- `autoRating`: NUMERIC (0-10) or NULL

### Text Fields
- `source`: TEXT (enum-like: 'craigslist', 'rentsfnow', 'greystar', 'zumper', 'apartmentsdotcom', 'zillow')
- `address`: TEXT (required)
- `buildingName`: TEXT or NULL
- `unitNumber`: TEXT or NULL (can be "305", "S2", "16A", etc.)
- `link`: TEXT (URL, required)
- `title`: TEXT (derived from buildingName or address)
- `neighborhood`: TEXT (default: 'Hayes Valley')
- `unitType`: TEXT (derived from beds: 'studio', '1br', '2br', etc.)
- `floorLevel`: TEXT or NULL (e.g., "3", "8")
- `description`: TEXT or NULL
- `bartStationName`: TEXT or NULL
- `muniStationName`: TEXT or NULL

### Boolean Fields
- `parkingAvailable`: BOOLEAN or NULL
- `hasGym`: BOOLEAN (default false)
- `hasPool`: BOOLEAN (default false)
- `hasRooftop`: BOOLEAN (default false)
- `hasElevator`: BOOLEAN (default false)
- `hasAc`: BOOLEAN (default false)
- `hasHeat`: BOOLEAN (default false)
- `unavailable`: BOOLEAN (default false)
- `isActive`: BOOLEAN (default true)
- `isRemoved`: BOOLEAN (default false)
- `isInterested`: BOOLEAN (default false, user-managed)
- `isContacted`: BOOLEAN (default false, user-managed)

### Nullable Boolean Fields (3-state: true/false/null)
- `inUnitLaundry`: BOOLEAN or NULL ('N/A' if not mentioned)
- `isPetFriendly`: BOOLEAN or NULL ('N/A' if not mentioned)

### Array Fields
- `images`: TEXT[] (array of image URLs)
- `imageUrls`: TEXT[] (duplicate for compatibility)
- `amenities`: TEXT[] (array of amenity names)
- `tags`: TEXT[] (user-managed tags)

### Date Fields
- `moveInDate`: DATE (required, default to today if not available)
- `availableDate`: DATE or NULL (separate from move_in_date)
- `postedDate`: DATE or NULL
- `tourDate`: DATE or NULL (user-managed)
- `createdAt`: TIMESTAMPTZ (auto-generated)
- `updatedAt`: TIMESTAMPTZ (auto-updated)
- `lastChecked`: TIMESTAMPTZ (when scraper last checked this listing)

### User-Managed Fields (Never Updated by Scraper)
- `notes`: TEXT or NULL
- `score`: INTEGER (0-10) or NULL
- `rating`: INTEGER (0-10) or NULL
- `isInterested`: BOOLEAN
- `isContacted`: BOOLEAN
- `tourDate`: DATE
- `tags`: TEXT[]
- `status`: TEXT (enum: 'new', 'interested', 'rejected', 'unavailable')

## Cost Calculation Logic

### Total Monthly Cost Formula
```
total_monthly_cost = 
  price (base rent)
  + parking_cost
  + amenity_fee
  + utility_estimate
  + deposit_monthly_equivalent (deposit / lease_term)
  + other_fees
  + gym_cost (if has_gym = false then 100, else 0)
```

### Individual Cost Components
All stored separately for transparency:
- `price`: Base monthly rent
- `parking_cost`: Monthly parking fee (default 0)
- `amenity_fee`: Monthly amenity/community fee (default 0)
- `pet_rent`: Monthly pet rent (default 0)
- `utility_estimate`: Estimated monthly utilities (default 300 if not included)
- `deposit`: One-time security deposit
- `lease_term`: Lease duration in months
- `deposit_monthly_equivalent`: Calculated (deposit / lease_term)
- `other_fees`: Application fees, admin fees amortized monthly (default 0)
- `gym_cost`: Calculated (0 if has_gym=true, 100 if has_gym=false)
- `total_monthly_cost`: Stored sum (for performance)
- `total_monthly_cost_computed`: Computed column (for validation)

## Distance Calculation

### BART Stations (Nearest)
- Calculate distance from listing lat/lng to all BART stations
- Store: `distance_to_bart_miles` (NUMERIC)
- Store: `bart_station_name` (TEXT) - name of nearest station

### Muni Metro Stations (Nearest)
- Calculate distance from listing lat/lng to all Muni Metro stations
- Store: `distance_to_muni_miles` (NUMERIC)
- Store: `muni_station_name` (TEXT) - name of nearest station

### Walk Score API
- Fetch if `WALK_SCORE_API_KEY` is set
- Store: `walk_score`, `transit_score`, `bike_score` (INTEGER 0-100)

## Recommendations

1. **Store all fields** - Even if only one source provides them, store in unified schema
2. **Default values** - Use sensible defaults (e.g., utility_estimate = 300)
3. **Nullable fields** - Mark fields as NULL if not available (don't use empty strings for missing data)
4. **Computed fields** - Store `total_monthly_cost` for performance, but also have computed column for validation
5. **User-managed fields** - Never update on conflict, only on initial insert
6. **Indexes** - Create indexes on commonly queried fields (status, price, total_monthly_cost, distance fields)

