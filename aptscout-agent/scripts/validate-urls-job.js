/**
 * URL Validation Job
 * Validates existing listing URLs (HTTP status check)
 * Called by GitHub Actions scheduled workflow
 */

import { runUrlValidation } from '../jobs/validate-urls.js';

runUrlValidation()
  .then(() => {
    console.log('\nURL validation completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nFatal error during URL validation:', error);
    process.exit(1);
  });

