/**
 * Incremental Scrape Job
 * Runs incremental scraping (only new/updated listings)
 * Called by GitHub Actions scheduled workflow
 */

import { runIngestion } from '../index.js';

runIngestion(true) // true = incremental mode
  .then(() => {
    console.log('\nIncremental scraping completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nFatal error during incremental scraping:', error);
    process.exit(1);
  });

