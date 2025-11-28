/**
 * Test script for Greystar scraper
 */

import { scrapeGreystar } from './scrapers/greystar.js';

async function testGreystar() {
  console.log('Testing Greystar scraper...\n');
  
  try {
    const listings = await scrapeGreystar();
    console.log(`\n✅ Success! Found ${listings.length} total listings`);
    
    if (listings.length > 0) {
      console.log('\nSample listing:');
      console.log(JSON.stringify(listings[0], null, 2));
      console.log(`\nAll listings summary:`);
      listings.forEach((listing, i) => {
        console.log(`${i + 1}. ${listing.buildingName} - ${listing.address} - $${listing.price} - ${listing.beds}bed/${listing.baths}bath`);
      });
    } else {
      console.log('\n⚠️  No listings found - scraper may need adjustment');
    }
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  }
}

testGreystar();

