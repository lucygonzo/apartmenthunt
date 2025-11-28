/**
 * Test script for Zillow scraper
 */

import { scrapeZillow } from './scrapers/zillow.js';

async function testZillow() {
  console.log('Testing Zillow scraper...\n');
  
  try {
    const listings = await scrapeZillow();
    console.log(`\n✅ Success! Found ${listings.length} listings`);
    
    if (listings.length > 0) {
      console.log('\nSample listing:');
      console.log(JSON.stringify(listings[0], null, 2));
      console.log(`\nFirst 5 listings summary:`);
      listings.slice(0, 5).forEach((listing, i) => {
        console.log(`${i + 1}. ${listing.address} - $${listing.price} - ${listing.beds}bed/${listing.baths}bath`);
      });
    } else {
      console.log('\n⚠️  No listings found - scraper may need adjustment');
    }
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  }
}

testZillow();

