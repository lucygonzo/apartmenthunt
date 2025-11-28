/**
 * AptScout Ingestion Agent
 * Main entry point for scraping, normalizing, validating, and upserting apartment listings
 */

import dotenv from 'dotenv';
import { createSupabaseClient } from './utils/supabaseClient.js';
import { normalizeListing } from './utils/normalize.js';
import { buildApartmentId } from './utils/idBuilder.js';
import { validateListing, bedsToUnitType, normalizeDate } from './utils/validate.js';
import { logScraperRun } from './utils/log.js';
import { getWalkScores } from './utils/walkScore.js';
import { calculateTransitDistances } from './utils/distance.js';
import { sendErrorNotification, sendInfoNotification, sendWarningNotification } from './utils/notifications.js';
import { findDuplicateListings, mergeDuplicateListings } from './utils/deduplicate.js';

/**
 * Extracts floor level from unit number (e.g., "810" -> "8")
 * @param {string|null} unitNumber - Unit number string
 * @returns {string|null} Floor level as string or null
 */
function extractFloorLevel(unitNumber) {
  if (!unitNumber) return null;
  const match = unitNumber.match(/^(\d+)/);
  if (match) {
    const num = parseInt(match[1]);
    if (num >= 100) {
      return String(Math.floor(num / 100)); // Return as string since column is TEXT
    }
  }
  return null;
}

// Import scrapers
import { scrapeRentSFNow } from './scrapers/rentsfnow.js';
import { scrapeGreystar } from './scrapers/greystar.js';
import { scrapeCraigslist } from './scrapers/craigslist.js';
import { scrapeZumper } from './scrapers/zumper.js';
import { scrapeApartmentsDotCom } from './scrapers/apartmentsdotcom.js';
import { scrapeZillow } from './scrapers/zillow.js';

dotenv.config();

/**
 * Processes a single scraper: scrape, normalize, validate, and upsert
 * @param {string} sourceName - Name of the source
 * @param {Function} scraperFunction - Scraper function to execute
 * @param {boolean} incrementalMode - If true, only process new/updated listings
 * @param {Set<string>} existingListingIds - Set of existing listing_id values (for incremental mode)
 * @returns {Promise<Object>} Results object with counts and errors
 */
async function processScraper(sourceName, scraperFunction, incrementalMode = false, existingListingIds = new Set()) {
  const results = {
    source: sourceName,
    unitsFound: 0,
    unitsInserted: 0,
    unitsUpdated: 0,
    errors: [],
    buildingName: null
  };
  
  try {
    console.log(`\n[${sourceName}] Starting scrape...`);
    
    // Scrape raw listings
    const rawListings = await scraperFunction();
    results.unitsFound = rawListings.length;
    console.log(`[${sourceName}] Found ${rawListings.length} raw listings`);
    
    if (rawListings.length === 0) {
      await logScraperRun(results);
      return results;
    }
    
    // Normalize and filter listings
    const normalizedListings = [];
    for (const rawListing of rawListings) {
      const normalized = normalizeListing(rawListing, sourceName);
      if (normalized) {
        normalizedListings.push(normalized);
      }
    }
    
    console.log(`[${sourceName}] ${normalizedListings.length} listings passed filters`);
    
    if (normalizedListings.length === 0) {
      await logScraperRun(results);
      return results;
    }
    
    // Get Supabase client
    const supabase = createSupabaseClient();
    
    // For incremental mode: filter to only new/updated listings
    let listingsToProcess = normalizedListings;
    if (incrementalMode) {
      listingsToProcess = normalizedListings.filter(listing => {
        const listingId = listing.listing_id;
        // Process if: no listing_id (new), or listing_id not in existing set (new/updated)
        return !listingId || !existingListingIds.has(listingId);
      });
      
      if (listingsToProcess.length < normalizedListings.length) {
        console.log(`[${sourceName}] Incremental mode: ${listingsToProcess.length} new/updated out of ${normalizedListings.length} total`);
      }
    }
    
    if (listingsToProcess.length === 0) {
      console.log(`[${sourceName}] No new/updated listings to process`);
      await logScraperRun(results);
      return results;
    }
    
    // Fetch existing records to check for price changes and get existing data
    const existingIds = listingsToProcess.map(listing => {
      const id = buildApartmentId(
        listing.buildingName,
        listing.address,
        listing.unitNumber
      );
      return id;
    });
    
    const { data: existingRecords, error: fetchError } = await supabase
      .from('apartments')
      .select('id, price, listing_id, total_monthly_cost, cheapest_price, cheapest_source, address, unit_number')
      .in('id', existingIds);
    
    if (fetchError) {
      results.errors.push(`Error fetching existing records: ${fetchError.message}`);
      console.error(`[${sourceName}] Error fetching existing records:`, fetchError);
      await sendErrorNotification(sourceName, 'Failed to fetch existing records', fetchError);
    }
    
    const existingMap = new Map();
    const existingByListingId = new Map();
    if (existingRecords) {
      existingRecords.forEach(record => {
        existingMap.set(record.id, {
          price: record.price,
          listing_id: record.listing_id,
          total_monthly_cost: record.total_monthly_cost,
          cheapest_price: record.cheapest_price,
          cheapest_source: record.cheapest_source,
          address: record.address,
          unit_number: record.unit_number
        });
        if (record.listing_id) {
          existingByListingId.set(record.listing_id, record);
        }
      });
    }
    
    // Build records for upsert
    const recordsToUpsert = [];
    
    for (const listing of listingsToProcess) {
      // listing is already normalized with canonical field names
      const id = buildApartmentId(
        listing.building_name,
        listing.original_address || listing.address,
        listing.unit_number
      );
      
      // Set building name for logging
      if (listing.building_name && !results.buildingName) {
        results.buildingName = listing.building_name;
      }
      
      // Normalize available date
      const availableDate = normalizeDate(listing.available_date);
      
      // Calculate distances to BART and Muni Metro if coordinates available
      let transitData = {};
      if (listing.latitude && listing.longitude) {
        transitData = calculateTransitDistances(listing.latitude, listing.longitude);
      }
      
      // Optionally fetch walk score if coordinates are available (async, non-blocking)
      let walkScore = listing.walk_score || null;
      let transitScore = listing.transit_score || null;
      let bikeScore = listing.bike_score || null;
      if (!walkScore && listing.latitude && listing.longitude) {
        // Fetch walk score asynchronously (don't block on this)
        getWalkScores(listing.latitude, listing.longitude, listing.original_address || listing.address)
          .then(scores => {
            if (scores.walkScore) {
              // Update walk score in database later if needed
              // For now, we'll skip async updates to keep things simple
            }
          })
          .catch(() => {
            // Silently fail - walk score is optional
          });
      }
      
      // Calculate cost components
      const parkingCost = listing.parking_cost || 0;
      const amenityFee = listing.amenity_fee || 0;
      const petRent = listing.pet_rent || 0;
      const utilityEstimate = listing.utility_estimate !== undefined ? listing.utility_estimate : 300;
      const otherFees = 0; // Not extracted yet, default to 0
      
      // Calculate deposit monthly equivalent
      const deposit = listing.deposit || null;
      const leaseTerm = listing.lease_term || null;
      const depositMonthlyEquivalent = (deposit && leaseTerm && leaseTerm > 0) 
        ? deposit / leaseTerm 
        : null;
      
      // Calculate gym cost (if has_gym is false, add $100/month)
      const hasGym = listing.has_gym || false;
      const gymCost = hasGym === false ? 100 : 0;
      
      // Calculate total monthly cost
      const totalMonthlyCost = listing.price 
        + parkingCost 
        + amenityFee 
        + utilityEstimate 
        + (depositMonthlyEquivalent || 0)
        + otherFees 
        + gymCost;
      
      // Determine status based on listing availability
      // If listing found → status = 'active'
      // If uncertain → status = 'unknown'
      // Status from normalizeListing is already canonical
      let status = listing.status || 'active';
      
      const record = {
        id: id,
        listing_id: listing.listing_id || null,
        source: sourceName,
        link: listing.link,
        address: listing.original_address || listing.address,
        neighborhood: 'Hayes Valley', // All listings are filtered to Hayes Valley
        building_name: listing.building_name,
        unit_number: listing.unit_number || null,
        beds: listing.beds !== undefined ? listing.beds : null,
        baths: listing.baths !== undefined ? listing.baths : null,
        sqft: listing.sqft || null,
        floor_level: listing.floor_level || null,
        latitude: listing.latitude || null,
        longitude: listing.longitude || null,
        // Individual cost fields
        price: listing.price,
        parking_type: listing.parking_type || 'unknown',
        parking_cost: parkingCost,
        amenity_fee: amenityFee,
        pet_rent: petRent,
        utility_estimate: utilityEstimate,
        deposit: deposit,
        lease_term: leaseTerm,
        deposit_monthly_equivalent: depositMonthlyEquivalent,
        other_fees: otherFees,
        gym_cost: gymCost,
        total_monthly_cost: totalMonthlyCost,
        // Location fields
        walk_score: walkScore || null,
        transit_score: transitScore || null,
        bike_score: bikeScore || null,
        nearest_bart: transitData.nearest_bart || null,
        bart_distance_meters: transitData.bart_distance_meters || null,
        nearest_muni: transitData.nearest_muni || null,
        muni_distance_meters: transitData.muni_distance_meters || null,
        // Date fields
        available_date: availableDate || new Date().toISOString().split('T')[0],
        posted_date: normalizeDate(listing.posted_date) || null,
        last_checked: new Date().toISOString(),
        // Amenity fields
        has_gym: hasGym,
        in_unit_laundry: listing.in_unit_laundry !== undefined ? listing.in_unit_laundry : null,
        has_pool: listing.has_pool || false,
        has_rooftop: listing.has_rooftop || false,
        has_elevator: listing.has_elevator || false,
        is_pet_friendly: listing.is_pet_friendly !== undefined ? listing.is_pet_friendly : null,
        dog_breed_restrictions: listing.dog_breed_restrictions || null,
        has_ac: listing.has_ac || false,
        has_heat: listing.has_heat || false,
        // Media and text fields
        description: listing.description || null,
        image_urls: listing.image_urls || [],
        thumbnail: listing.thumbnail || null,
        amenities: listing.amenities || [],
        keywords: listing.keywords || [],
        // Status fields
        status: status,
        unavailable: status === 'unavailable' || status === 'removed',
        is_active: status === 'active',
        is_removed: status === 'removed'
      };
      
      // Check if price changed and set previous_price
      const existingData = existingMap.get(id);
      if (existingData && existingData.price !== listing.price) {
        record.previous_price = existingData.price;
      }
      
      // Price tracking: compare total_monthly_cost across sources
      // If this listing has a cheaper total_monthly_cost, update cheapest_price and cheapest_source
      // Round to 2 decimal places for consistency
      const roundedTotalCost = Math.round(totalMonthlyCost * 100) / 100;
      
      if (existingData) {
        const currentCheapest = existingData.cheapest_price || existingData.total_monthly_cost || roundedTotalCost;
        if (roundedTotalCost < currentCheapest) {
          record.cheapest_price = roundedTotalCost;
          record.cheapest_source = sourceName;
        } else {
          // Keep existing cheapest values
          record.cheapest_price = existingData.cheapest_price;
          record.cheapest_source = existingData.cheapest_source;
        }
      } else {
        // New listing: this is the cheapest (and only) price
        record.cheapest_price = roundedTotalCost;
        record.cheapest_source = sourceName;
      }
      
      // Set last_scraped_at to track when listing was last seen
      record.last_scraped_at = new Date().toISOString();
      
      // Check for duplicates across sources (by address + unit)
      const duplicates = await findDuplicateListings(listing.address, listing.unit_number);
      if (duplicates.length > 0) {
        // Merge duplicates
        const merged = await mergeDuplicateListings(duplicates, record);
        // Use merged record instead of original
        recordsToUpsert.push(merged);
      } else {
        // Validate the record
        const validationErrors = validateListing(record);
        if (validationErrors.length > 0) {
          results.errors.push(`Validation errors for ${id}: ${validationErrors.join(', ')}`);
          console.error(`[${sourceName}] Validation errors for ${id}:`, validationErrors);
          await sendWarningNotification(sourceName, `Validation errors for ${id}`, { errors: validationErrors });
          continue;
        }
        
        recordsToUpsert.push(record);
      }
    }
    
    if (recordsToUpsert.length === 0) {
      console.log(`[${sourceName}] No valid records to upsert`);
      await logScraperRun(results);
      return results;
    }
    
    // Deduplicate records by ID (keep the last one if duplicates exist)
    const uniqueRecords = new Map();
    for (const record of recordsToUpsert) {
      uniqueRecords.set(record.id, record);
    }
    const deduplicatedRecords = Array.from(uniqueRecords.values());
    
    if (deduplicatedRecords.length !== recordsToUpsert.length) {
      console.log(`[${sourceName}] Deduplicated ${recordsToUpsert.length} records to ${deduplicatedRecords.length} unique records`);
    }
    
    console.log(`[${sourceName}] Upserting ${deduplicatedRecords.length} records...`);
    
    // Prepare upsert records
    // For new records: include all fields
    // For existing records: only include fields that should be updated (per plan)
    const upsertRecords = [];
    
    for (const record of deduplicatedRecords) {
      if (existingMap.has(record.id)) {
        // Existing record: update all scraper-managed fields
        // NEVER modify: follow_up_status, notes, rating, tour_date (user-managed fields)
        const updateRecord = {
          id: record.id,
          listing_id: record.listing_id,
          source: record.source, // Required field, must be included
          link: record.link, // Required field
          address: record.address, // Required field
          neighborhood: record.neighborhood, // Required field
          building_name: record.building_name,
          unit_number: record.unit_number,
          // Pricing fields
          price: record.price,
          cheapest_price: record.cheapest_price,
          cheapest_source: record.cheapest_source,
          parking_type: record.parking_type,
          parking_cost: record.parking_cost,
          amenity_fee: record.amenity_fee,
          pet_rent: record.pet_rent,
          utility_estimate: record.utility_estimate,
          deposit: record.deposit,
          lease_term: record.lease_term,
          deposit_monthly_equivalent: record.deposit_monthly_equivalent,
          other_fees: record.other_fees,
          gym_cost: record.gym_cost,
          total_monthly_cost: record.total_monthly_cost,
          // Date fields
          available_date: record.available_date,
          posted_date: record.posted_date,
          last_checked: record.last_checked,
          last_scraped_at: record.last_scraped_at,
          // Status fields (system-controlled)
          status: record.status,
          unavailable: record.unavailable,
          is_active: record.is_active,
          is_removed: record.is_removed,
          // Unit details
          beds: record.beds,
          baths: record.baths,
          sqft: record.sqft,
          floor_level: record.floor_level,
          // Location fields
          latitude: record.latitude,
          longitude: record.longitude,
          walk_score: record.walk_score,
          transit_score: record.transit_score,
          bike_score: record.bike_score,
          nearest_bart: record.nearest_bart,
          bart_distance_meters: record.bart_distance_meters,
          nearest_muni: record.nearest_muni,
          muni_distance_meters: record.muni_distance_meters,
          // Amenity fields
          has_gym: record.has_gym,
          in_unit_laundry: record.in_unit_laundry,
          has_pool: record.has_pool,
          has_rooftop: record.has_rooftop,
          has_elevator: record.has_elevator,
          is_pet_friendly: record.is_pet_friendly,
          dog_breed_restrictions: record.dog_breed_restrictions,
          has_ac: record.has_ac,
          has_heat: record.has_heat,
          // Media and text
          image_urls: record.image_urls || [],
          thumbnail: record.thumbnail,
          description: record.description,
          amenities: record.amenities || [],
          keywords: record.keywords || []
        };
        
        // Add previous_price if price changed
        if (record.previous_price !== undefined) {
          updateRecord.previous_price = record.previous_price;
        }
        
        upsertRecords.push(updateRecord);
      } else {
        // New record: include all fields including notes with extracted data
        upsertRecords.push(record);
      }
    }
    
    // Use upsert as specified in plan
    const { data: upsertedData, error: upsertError } = await supabase
      .from('apartments')
      .upsert(upsertRecords, {
        onConflict: 'id'
      })
      .select();
    
    if (upsertError) {
      results.errors.push(`Upsert error: ${upsertError.message}`);
      console.error(`[${sourceName}] Upsert error:`, upsertError);
      await sendErrorNotification(sourceName, 'Upsert failed', upsertError);
    } else {
      // Count inserts vs updates
      const existingIdsSet = new Set(existingMap.keys());
      
      for (const record of deduplicatedRecords) {
        if (existingIdsSet.has(record.id)) {
          results.unitsUpdated++;
        } else {
          results.unitsInserted++;
        }
      }
      
      console.log(`[${sourceName}] Inserted: ${results.unitsInserted}, Updated: ${results.unitsUpdated}`);
      
      // Send info notification on successful scrape
      if (results.unitsFound > 0) {
        await sendInfoNotification(sourceName, `Scraped ${results.unitsFound} listings`, {
          inserted: results.unitsInserted,
          updated: results.unitsUpdated,
          errors: results.errors.length
        });
      }
    }
    
  } catch (error) {
    const errorMessage = error.message || String(error);
    results.errors.push(errorMessage);
    console.error(`[${sourceName}] Error:`, error);
    await sendErrorNotification(sourceName, 'Scraper failed', error);
  }
  
  // Log the scraper run
  await logScraperRun(results);
  
  return results;
}

/**
 * Main ingestion function
 * Runs all scrapers and processes their results
 * @param {boolean} incrementalMode - If true, only process new/updated listings
 */
export async function runIngestion(incrementalMode = false) {
  const mode = incrementalMode ? 'INCREMENTAL' : 'FULL';
  console.log(`=== AptScout Ingestion Agent (${mode} MODE) ===`);
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  const supabase = createSupabaseClient();
  const allResults = [];
  
  // For incremental mode: fetch existing listing_ids before scraping
  let existingListingIds = new Set();
  if (incrementalMode) {
    console.log('Fetching existing listing_ids for incremental mode...');
    const { data: existingListings, error } = await supabase
      .from('apartments')
      .select('listing_id')
      .not('listing_id', 'is', null);
    
    if (error) {
      console.error('Error fetching existing listing_ids:', error);
      await sendErrorNotification('ingestion', 'Failed to fetch existing listing_ids', error);
    } else if (existingListings) {
      existingListingIds = new Set(existingListings.map(l => l.listing_id));
      console.log(`Found ${existingListingIds.size} existing listing_ids\n`);
    }
  }
  
  // Define all scrapers
  const scrapers = [
    { name: 'rentsfnow', fn: scrapeRentSFNow },
    { name: 'greystar', fn: scrapeGreystar },
    { name: 'craigslist', fn: scrapeCraigslist },
    { name: 'zumper', fn: scrapeZumper },
    { name: 'apartmentsdotcom', fn: scrapeApartmentsDotCom },
    { name: 'zillow', fn: scrapeZillow }
  ];
  
  // Process each scraper sequentially
  for (const scraper of scrapers) {
    try {
      const results = await processScraper(scraper.name, scraper.fn, incrementalMode, existingListingIds);
      allResults.push(results);
      
      // Rate limiting between scrapers
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`[${scraper.name}] Fatal error:`, error);
      await sendErrorNotification(scraper.name, 'Fatal scraper error', error);
      allResults.push({
        source: scraper.name,
        unitsFound: 0,
        unitsInserted: 0,
        unitsUpdated: 0,
        errors: [error.message || String(error)]
      });
    }
  }
  
  // For incremental mode: mark listings not found as removed/unavailable
  if (incrementalMode) {
    console.log('\nChecking for missing listings...');
    const { data: allListings, error } = await supabase
      .from('apartments')
      .select('id, listing_id, last_scraped_at, status')
      .not('listing_id', 'is', null)
      .eq('status', 'active');
    
    if (!error && allListings) {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const missingListings = allListings.filter(listing => {
        // Mark as removed if last_scraped_at is more than 24 hours ago
        if (listing.last_scraped_at) {
          const lastScraped = new Date(listing.last_scraped_at);
          return lastScraped < oneDayAgo;
        }
        return false;
      });
      
      if (missingListings.length > 0) {
        console.log(`Marking ${missingListings.length} listings as removed (not seen in 24h+)`);
        const updates = missingListings.map(listing => ({
          id: listing.id,
          status: 'removed',
          is_removed: true,
          is_active: false,
          unavailable: true
        }));
        
        const { error: updateError } = await supabase
          .from('apartments')
          .upsert(updates, { onConflict: 'id' });
        
        if (updateError) {
          console.error('Error marking missing listings:', updateError);
        }
      }
    }
  }
  
  // Summary
  console.log('\n=== Summary ===');
  const totalFound = allResults.reduce((sum, r) => sum + r.unitsFound, 0);
  const totalInserted = allResults.reduce((sum, r) => sum + r.unitsInserted, 0);
  const totalUpdated = allResults.reduce((sum, r) => sum + r.unitsUpdated, 0);
  const totalErrors = allResults.reduce((sum, r) => sum + r.errors.length, 0);
  
  console.log(`Total listings found: ${totalFound}`);
  console.log(`Total inserted: ${totalInserted}`);
  console.log(`Total updated: ${totalUpdated}`);
  console.log(`Total errors: ${totalErrors}`);
  console.log(`\nCompleted at: ${new Date().toISOString()}`);
  
  return allResults;
}

// If running directly (not imported), execute the ingestion
// Check if this is the main module
import { fileURLToPath } from 'url';

const isMainModule = import.meta.url === `file://${process.argv[1]}` || 
                     process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule || process.argv[1]?.endsWith('index.js')) {
  // Check for command line flags
  const args = process.argv.slice(2);
  const incrementalMode = args.includes('--incremental');
  const fullMode = args.includes('--full');
  
  // Default to full mode if no flag provided (backward compatible)
  const mode = incrementalMode ? true : (fullMode ? false : false);
  
  runIngestion(mode)
    .then(() => {
      console.log('\nIngestion completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\nFatal error during ingestion:', error);
      process.exit(1);
    });
}

