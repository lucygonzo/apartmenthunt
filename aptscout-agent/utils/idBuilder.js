/**
 * Builds apartment IDs using normalization rules
 * Format: {normalizedBuildingName}-{unitNumber} or {normalizedStreetAddress}
 */

import { normalizeAddress } from './normalize.js';

/**
 * Builds an apartment ID from building name, address, and unit number
 * @param {string} normalizedBuildingName - Normalized building name (or null)
 * @param {string} address - Full address string (will be normalized to street address)
 * @param {string|null} unitNumber - Unit number (or null)
 * @returns {string} The apartment ID
 */
export function buildApartmentId(normalizedBuildingName, address, unitNumber) {
  // Normalize street address (removes unit numbers)
  const normalizedStreetAddress = normalizeAddress(address);
  
  if (normalizedBuildingName && unitNumber) {
    // Format: {building-name}-{unit}
    return `${normalizedBuildingName}-${unitNumber}`;
  }
  
  if (normalizedBuildingName) {
    // Format: {building-name} (no unit)
    return normalizedBuildingName;
  }
  
  if (unitNumber) {
    // Format: {normalized-street-address}-{unit}
    return `${normalizedStreetAddress}-${unitNumber}`;
  }
  
  // Format: {normalized-street-address}
  return normalizedStreetAddress;
}

