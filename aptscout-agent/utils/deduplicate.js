/**
 * Deduplication utility for finding and merging duplicate listings
 * Uses normalized address + unit number to identify duplicates across sources
 */

import { createSupabaseClient } from './supabaseClient.js';
import { normalizeAddress } from './normalize.js';

/**
 * Finds duplicate listings based on normalized address and unit number
 * @param {string} address - Street address
 * @param {string|null} unitNumber - Unit number (optional)
 * @returns {Promise<Array>} Array of duplicate apartment IDs
 */
export async function findDuplicateListings(address, unitNumber = null) {
  const supabase = createSupabaseClient();
  
  // Normalize the address
  const normalizedAddress = normalizeAddress(address);
  
  // Build query: match on normalized address
  let query = supabase
    .from('apartments')
    .select('id, listing_id, source, last_scraped_at, total_monthly_cost, address, unit_number')
    .ilike('address', `%${normalizedAddress}%`);
  
  // If unit number provided, also filter by unit number
  if (unitNumber) {
    query = query.or(`unit_number.eq.${unitNumber},unit_number.is.null`);
  }
  
  const { data, error } = await query;
  
  if (error) {
    console.error(`Error finding duplicates: ${error.message}`);
    return [];
  }
  
  if (!data || data.length === 0) {
    return [];
  }
  
  // Filter to exact matches (normalized address should match)
  // For now, return all matches - caller can decide which to merge
  return data.map(record => ({
    id: record.id,
    listing_id: record.listing_id,
    source: record.source,
    last_scraped_at: record.last_scraped_at,
    total_monthly_cost: record.total_monthly_cost,
    address: record.address,
    unit_number: record.unit_number
  }));
}

/**
 * Merges duplicate listings
 * Keeps the listing with the most recent last_scraped_at
 * Merges listing_id, keeps cheapest price, merges amenities/images/keywords
 * @param {Array} duplicates - Array of duplicate listing records
 * @param {Object} newListing - New listing data to merge
 * @returns {Promise<Object>} Merged listing record
 */
export async function mergeDuplicateListings(duplicates, newListing) {
  if (!duplicates || duplicates.length === 0) {
    return newListing;
  }
  
  // Find the listing with most recent last_scraped_at (or earliest created_at if null)
  const sortedDuplicates = [...duplicates].sort((a, b) => {
    const aTime = a.last_scraped_at ? new Date(a.last_scraped_at).getTime() : 0;
    const bTime = b.last_scraped_at ? new Date(b.last_scraped_at).getTime() : 0;
    return bTime - aTime; // Most recent first
  });
  
  const primaryListing = sortedDuplicates[0];
  
  // Merge listing_ids (keep all unique listing_ids)
  const allListingIds = [
    ...duplicates.map(d => d.listing_id).filter(Boolean),
    newListing.listing_id
  ].filter(Boolean);
  const uniqueListingIds = [...new Set(allListingIds)];
  
  // Find cheapest price across all duplicates + new listing
  const allPrices = [
    ...duplicates.map(d => d.total_monthly_cost).filter(p => p !== null && p !== undefined),
    newListing.total_monthly_cost
  ].filter(p => p !== null && p !== undefined);
  
  const cheapestPrice = allPrices.length > 0 ? Math.min(...allPrices) : newListing.total_monthly_cost;
  
  // Find source with cheapest price
  let cheapestSource = newListing.source;
  for (const dup of duplicates) {
    if (dup.total_monthly_cost === cheapestPrice) {
      cheapestSource = dup.source;
      break;
    }
  }
  if (newListing.total_monthly_cost === cheapestPrice) {
    cheapestSource = newListing.source;
  }
  
  // Merge sources (comma-separated)
  const allSources = [
    ...duplicates.map(d => d.source),
    newListing.source
  ];
  const uniqueSources = [...new Set(allSources)];
  const mergedSource = uniqueSources.join(',');
  
  // Build merged record
  const merged = {
    ...newListing,
    id: primaryListing.id, // Use primary listing's ID
    listing_id: uniqueListingIds.length > 0 ? uniqueListingIds[0] : null, // Use first listing_id
    source: mergedSource, // Comma-separated sources
    total_monthly_cost: cheapestPrice,
    cheapest_price: cheapestPrice,
    cheapest_source: cheapestSource,
    // Merge arrays (amenities, images, keywords) - combine and dedupe
    amenities: [
      ...new Set([
        ...(newListing.amenities || []),
        ...duplicates.flatMap(d => d.amenities || [])
      ])
    ],
    image_urls: [
      ...new Set([
        ...(newListing.image_urls || []),
        ...duplicates.flatMap(d => d.image_urls || [])
      ])
    ],
    keywords: [
      ...new Set([
        ...(newListing.keywords || []),
        ...duplicates.flatMap(d => d.keywords || [])
      ])
    ]
  };
  
  return merged;
}

