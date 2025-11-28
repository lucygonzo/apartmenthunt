/**
 * URL Validation Job
 * Checks if existing listing URLs are still live (HTTP status check only)
 * Runs before incremental scraping to clean up dead listings
 */

import { createSupabaseClient } from '../utils/supabaseClient.js';
import { logScraperRun } from '../utils/log.js';
import { sendErrorNotification, sendInfoNotification } from '../utils/notifications.js';

/**
 * Validates a single URL by checking HTTP status
 * @param {string} url - URL to validate
 * @returns {Promise<{status: string, httpStatus: number|null}>} Validation result
 */
async function validateUrl(url) {
  try {
    const response = await fetch(url, {
      method: 'HEAD', // Use HEAD to avoid downloading full page
      redirect: 'follow',
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });
    
    const httpStatus = response.status;
    
    if (httpStatus === 200) {
      return { status: 'live', httpStatus };
    } else if (httpStatus === 404 || httpStatus === 410) {
      return { status: 'dead', httpStatus };
    } else {
      return { status: 'unknown', httpStatus };
    }
  } catch (error) {
    // Timeout, network error, etc.
    return { status: 'unknown', httpStatus: null, error: error.message };
  }
}

/**
 * Main URL validation job
 * Queries all listings that need validation and checks their URLs
 */
export async function runUrlValidation() {
  console.log('=== URL Validation Job ===');
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  const supabase = createSupabaseClient();
  const results = {
    source: 'url-validation',
    unitsFound: 0,
    unitsInserted: 0,
    unitsUpdated: 0,
    errors: [],
    buildingName: null
  };
  
  try {
    // Query listings that need validation:
    // - url_status != 'dead' OR url_status IS NULL
    // - url_last_checked < NOW() - INTERVAL '24 hours' OR url_last_checked IS NULL
    const { data: listings, error: fetchError } = await supabase
      .from('apartments')
      .select('id, link, url_status, url_last_checked, status')
      .or('url_status.neq.dead,url_status.is.null')
      .or('url_last_checked.lt.' + new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() + ',url_last_checked.is.null')
      .limit(1000); // Limit to 1000 per run to avoid timeout
    
    if (fetchError) {
      results.errors.push(`Error fetching listings: ${fetchError.message}`);
      console.error('Error fetching listings:', fetchError);
      await sendErrorNotification('url-validation', 'Failed to fetch listings for validation', fetchError);
      await logScraperRun(results);
      return results;
    }
    
    if (!listings || listings.length === 0) {
      console.log('No listings need validation');
      await logScraperRun(results);
      return results;
    }
    
    results.unitsFound = listings.length;
    console.log(`Validating ${listings.length} URLs...`);
    
    let liveCount = 0;
    let deadCount = 0;
    let unknownCount = 0;
    
    // Process listings in batches with rate limiting
    const batchSize = 10;
    const delayBetweenBatches = 2000; // 2 seconds
    
    for (let i = 0; i < listings.length; i += batchSize) {
      const batch = listings.slice(i, i + batchSize);
      
      // Validate URLs in parallel within batch
      const validationPromises = batch.map(async (listing) => {
        const validation = await validateUrl(listing.link);
        
        const update = {
          id: listing.id,
          url_status: validation.status,
          url_last_checked: new Date().toISOString()
        };
        
        // If URL is dead, mark listing as removed
        if (validation.status === 'dead') {
          update.status = 'removed';
          update.is_removed = true;
          update.is_active = false;
          update.unavailable = true;
        }
        
        return { listing, update, validation };
      });
      
      const batchResults = await Promise.all(validationPromises);
      
      // Update database
      const updates = batchResults.map(r => r.update);
      const { error: updateError } = await supabase
        .from('apartments')
        .upsert(updates, { onConflict: 'id' });
      
      if (updateError) {
        results.errors.push(`Batch update error: ${updateError.message}`);
        console.error('Batch update error:', updateError);
      } else {
        // Count statuses
        batchResults.forEach(({ validation }) => {
          if (validation.status === 'live') liveCount++;
          else if (validation.status === 'dead') deadCount++;
          else unknownCount++;
        });
        
        results.unitsUpdated += batch.length;
      }
      
      // Rate limiting between batches
      if (i + batchSize < listings.length) {
        await new Promise(resolve => setTimeout(resolve, delayBetweenBatches));
      }
    }
    
    console.log(`\nValidation complete:`);
    console.log(`  Live: ${liveCount}`);
    console.log(`  Dead: ${deadCount}`);
    console.log(`  Unknown: ${unknownCount}`);
    
    // Send info notification
    await sendInfoNotification('url-validation', `Validated ${listings.length} URLs`, {
      live: liveCount,
      dead: deadCount,
      unknown: unknownCount
    });
    
  } catch (error) {
    const errorMessage = error.message || String(error);
    results.errors.push(errorMessage);
    console.error('URL validation error:', error);
    await sendErrorNotification('url-validation', 'URL validation job failed', error);
  }
  
  await logScraperRun(results);
  console.log(`\nCompleted at: ${new Date().toISOString()}`);
  
  return results;
}

// If running directly, execute the validation
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('validate-urls.js')) {
  runUrlValidation()
    .then(() => {
      console.log('\nURL validation completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\nFatal error during URL validation:', error);
      process.exit(1);
    });
}

