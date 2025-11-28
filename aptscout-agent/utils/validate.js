/**
 * Validation utilities for apartment listings
 * Ensures required Supabase fields exist before insertion
 */

/**
 * Validates a normalized listing has all required fields
 * Required fields: id, source, link, address, neighborhood, price, available_date, status
 * @param {Object} listing - Normalized listing to validate
 * @returns {Array<string>} Array of validation errors (empty if valid)
 */
export function validateListing(listing) {
  const errors = [];
  
  if (!listing.id) {
    errors.push('Missing required field: id');
  }
  
  if (!listing.source) {
    errors.push('Missing required field: source');
  }
  
  if (!listing.link) {
    errors.push('Missing required field: link');
  }
  
  if (!listing.address) {
    errors.push('Missing required field: address');
  }
  
  if (!listing.neighborhood) {
    errors.push('Missing required field: neighborhood');
  }
  
  if (listing.price === undefined || listing.price === null || listing.price <= 0) {
    errors.push('Missing or invalid required field: price');
  }
  
  if (!listing.available_date) {
    errors.push('Missing required field: available_date');
  }
  
  if (!listing.status) {
    errors.push('Missing required field: status');
  }
  
  // Validate status is one of the canonical values
  const validStatuses = ['active', 'unavailable', 'pending', 'leased', 'removed', 'unknown'];
  if (listing.status && !validStatuses.includes(listing.status)) {
    errors.push(`Invalid status: ${listing.status}. Must be one of: ${validStatuses.join(', ')}`);
  }
  
  // Validate parking_type if provided
  const validParkingTypes = ['street', 'garage', 'unknown'];
  if (listing.parking_type && !validParkingTypes.includes(listing.parking_type)) {
    errors.push(`Invalid parking_type: ${listing.parking_type}. Must be one of: ${validParkingTypes.join(', ')}`);
  }
  
  // Validate follow_up_status is never set by scrapers (should be null/undefined)
  if (listing.follow_up_status !== undefined && listing.follow_up_status !== null) {
    errors.push('follow_up_status must not be set by scrapers (user-managed field)');
  }
  
  return errors;
}

/**
 * Converts beds to unit_type string
 * @param {number} beds - Number of bedrooms
 * @returns {string} Unit type (studio, 1br, 2br, 3br, etc.)
 */
export function bedsToUnitType(beds) {
  if (beds === 0) return 'studio';
  if (beds === 1) return '1br';
  if (beds === 2) return '2br';
  if (beds === 3) return '3br';
  return `${beds}br`;
}

/**
 * Normalizes a date string to YYYY-MM-DD format
 * Handles various date formats from scrapers
 * @param {string|null|undefined} dateStr - Date string in various formats
 * @returns {string|null} Normalized date in YYYY-MM-DD format or null
 */
export function normalizeDate(dateStr) {
  if (!dateStr) return null;
  
  // If already in YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  
  // Try to parse as Date
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  // If parsing fails, return null
  return null;
}

