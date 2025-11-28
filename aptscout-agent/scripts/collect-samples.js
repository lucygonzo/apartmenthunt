/**
 * Sample Data Collection Script
 * Collects raw listing data from all scrapers for analysis
 * Saves samples to /aptscout-agent/samples/{source}/{timestamp}-{index}.json
 */

import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// Import all scrapers
import { scrapeCraigslist } from '../scrapers/craigslist.js';
import { scrapeRentSFNow } from '../scrapers/rentsfnow.js';
import { scrapeGreystar } from '../scrapers/greystar.js';
import { scrapeZumper } from '../scrapers/zumper.js';
import { scrapeApartmentsDotCom } from '../scrapers/apartmentsdotcom.js';
import { scrapeZillow } from '../scrapers/zillow.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SAMPLES_DIR = join(__dirname, '..', 'samples');

// Configuration
const MIN_SAMPLES = 5;
const MAX_SAMPLES = 10;

/**
 * Ensures directory exists
 */
async function ensureDir(dirPath) {
  if (!existsSync(dirPath)) {
    await mkdir(dirPath, { recursive: true });
  }
}

/**
 * Saves a listing sample to file
 */
async function saveSample(source, index, listing, timestamp) {
  const sourceDir = join(SAMPLES_DIR, source);
  await ensureDir(sourceDir);
  
  const filename = `${timestamp}-${String(index).padStart(3, '0')}.json`;
  const filepath = join(sourceDir, filename);
  
  const sampleData = {
    source,
    timestamp: new Date().toISOString(),
    index,
    listing
  };
  
  await writeFile(filepath, JSON.stringify(sampleData, null, 2), 'utf-8');
  return filepath;
}

/**
 * Collects samples from a scraper
 */
async function collectSamplesFromSource(sourceName, scraperFunction) {
  console.log(`\n[${sourceName}] Starting sample collection...`);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
  const savedFiles = [];
  let errorCount = 0;
  
  try {
    const listings = await scraperFunction();
    console.log(`[${sourceName}] Found ${listings.length} listings`);
    
    if (listings.length === 0) {
      console.warn(`[${sourceName}] No listings found - skipping`);
      return { source: sourceName, collected: 0, saved: 0, errors: ['No listings found'] };
    }
    
    // Limit to MAX_SAMPLES, but ensure we have at least MIN_SAMPLES if available
    const samplesToCollect = Math.min(
      Math.max(MIN_SAMPLES, listings.length),
      MAX_SAMPLES
    );
    
    const samples = listings.slice(0, samplesToCollect);
    console.log(`[${sourceName}] Collecting ${samples.length} samples (min: ${MIN_SAMPLES}, max: ${MAX_SAMPLES})`);
    
    for (let i = 0; i < samples.length; i++) {
      try {
        const filepath = await saveSample(sourceName, i, samples[i], timestamp);
        savedFiles.push(filepath);
        console.log(`[${sourceName}] Saved sample ${i + 1}/${samples.length}: ${filepath}`);
      } catch (error) {
        errorCount++;
        console.error(`[${sourceName}] Error saving sample ${i + 1}:`, error.message);
      }
    }
    
    return {
      source: sourceName,
      collected: samples.length,
      saved: savedFiles.length,
      errors: errorCount > 0 ? [`Failed to save ${errorCount} samples`] : []
    };
    
  } catch (error) {
    console.error(`[${sourceName}] Error during scraping:`, error.message);
    return {
      source: sourceName,
      collected: 0,
      saved: 0,
      errors: [error.message]
    };
  }
}

/**
 * Main collection function
 */
async function collectAllSamples() {
  console.log('='.repeat(60));
  console.log('Starting Sample Data Collection');
  console.log(`Target: ${MIN_SAMPLES}-${MAX_SAMPLES} listings per source`);
  console.log('='.repeat(60));
  
  // Ensure samples directory exists
  await ensureDir(SAMPLES_DIR);
  
  // Define all sources and their scrapers
  const sources = [
    { name: 'craigslist', scraper: scrapeCraigslist },
    { name: 'rentsfnow', scraper: scrapeRentSFNow },
    { name: 'greystar', scraper: scrapeGreystar },
    { name: 'zumper', scraper: scrapeZumper },
    { name: 'apartmentsdotcom', scraper: scrapeApartmentsDotCom },
    { name: 'zillow', scraper: scrapeZillow }
  ];
  
  const results = [];
  
  // Collect samples from each source
  for (let i = 0; i < sources.length; i++) {
    const { name, scraper } = sources[i];
    const result = await collectSamplesFromSource(name, scraper);
    results.push(result);
    
    // Rate limiting between sources (except after last one)
    if (i < sources.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('Collection Summary');
  console.log('='.repeat(60));
  
  let totalCollected = 0;
  let totalSaved = 0;
  
  results.forEach(result => {
    const status = result.errors.length > 0 ? '⚠️' : '✅';
    console.log(`${status} ${result.source.padEnd(20)}: ${result.saved}/${result.collected} samples saved`);
    if (result.errors.length > 0) {
      result.errors.forEach(error => {
        console.log(`   Error: ${error}`);
      });
    }
    totalCollected += result.collected;
    totalSaved += result.saved;
  });
  
  console.log('='.repeat(60));
  console.log(`Total: ${totalSaved}/${totalCollected} samples saved across all sources`);
  console.log(`Samples saved to: ${SAMPLES_DIR}`);
  console.log('='.repeat(60));
  
  return results;
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  collectAllSamples()
    .then(() => {
      console.log('\n✅ Sample collection complete!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Sample collection failed:', error);
      process.exit(1);
    });
}

export { collectAllSamples };

