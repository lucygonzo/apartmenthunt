/**
 * Full Ingestion Script
 * Runs complete scrape of all sources (no filtering by last_scraped_at)
 * Can be run manually: node scripts/full-ingestion.js
 */

import { runIngestion } from '../index.js';

runIngestion(false) // false = full mode
  .then(() => {
    console.log('\nFull ingestion completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nFatal error during full ingestion:', error);
    process.exit(1);
  });

