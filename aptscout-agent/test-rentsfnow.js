/**
 * Test script for RentSFNow scraper
 */

import { scrapeRentSFNow } from './scrapers/rentsfnow.js';

async function testRentSFNow() {
  console.log('Testing RentSFNow scraper...\n');
  
  try {
    const listings = await scrapeRentSFNow();
    console.log(`\n✅ Success! Found ${listings.length} listings`);
    
    if (listings.length > 0) {
      console.log('\nSample listing:');
      console.log(JSON.stringify(listings[0], null, 2));
      console.log(`\nFirst 3 listings summary:`);
      listings.slice(0, 3).forEach((listing, i) => {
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

testRentSFNow();

