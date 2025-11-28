/**
 * Logging utilities for scraper runs
 * Inserts logs into aptscout_logs table
 */

import { createSupabaseClient } from './supabaseClient.js';

/**
 * Logs a scraper run to the aptscout_logs table
 * @param {Object} logData - Log data object
 * @param {string} logData.source - Source name (e.g., 'rentsfnow', 'greystar')
 * @param {string|null} logData.buildingName - Building name (if applicable)
 * @param {number} logData.unitsFound - Number of units found
 * @param {number} logData.unitsInserted - Number of units inserted
 * @param {number} logData.unitsUpdated - Number of units updated
 * @param {Array} logData.errors - Array of error messages
 * @param {Object|null} logData.rawPayload - Raw payload for debugging (optional)
 * @returns {Promise<void>}
 */
export async function logScraperRun({ source, buildingName, unitsFound, unitsInserted, unitsUpdated, errors = [], rawPayload = null }) {
  const supabase = createSupabaseClient();
  
  const logEntry = {
    source,
    building_name: buildingName || null,
    units_found: unitsFound || 0,
    units_inserted: unitsInserted || 0,
    units_updated: unitsUpdated || 0,
    errors: errors.length > 0 ? errors : [],
    raw_payload: rawPayload || null,
    timestamp: new Date().toISOString()
  };
  
  const { error } = await supabase
    .from('aptscout_logs')
    .insert(logEntry);
  
  if (error) {
    console.error(`Failed to log scraper run for ${source}:`, error);
  }
}

