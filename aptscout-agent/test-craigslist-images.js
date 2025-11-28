/**
 * Test script to check if Craigslist listings have images in list view
 */

import * as cheerio from 'cheerio';

const url = 'https://sfbay.craigslist.org/search/sfc/apa?query=hayes+valley&availabilityMode=0&sale_date=all+dates';

try {
  const response = await fetch(url);
  const html = await response.text();
  const $ = cheerio.load(html);
  
  // Get first few listings
  const listings = $('li.cl-static-search-result').slice(0, 3);
  
  console.log(`Checking ${listings.length} listings for images...\n`);
  
  listings.each((i, element) => {
    const $el = $(element);
    const title = $el.find('.title').text().trim();
    const link = $el.find('a').attr('href');
    
    console.log(`\n--- Listing ${i + 1} ---`);
    console.log('Title:', title);
    console.log('Link:', link);
    
    // Check for images in list view
    const images = $el.find('img');
    console.log(`Images in list view: ${images.length}`);
    
    if (images.length > 0) {
      images.each((j, img) => {
        console.log(`  Image ${j + 1}:`, $(img).attr('src') || $(img).attr('data-src'));
      });
    } else {
      console.log('  No images in list view - would need to visit listing page');
      
      // Try to visit the listing page to get images
      if (link) {
        console.log('  Visiting listing page...');
        // This would require async/await in a loop, but for now just note it
      }
    }
  });
  
  // Also check JSON-LD for image data
  const jsonScript = $('script[type="application/ld+json"]#ld_searchpage_results').html();
  if (jsonScript) {
    const jsonData = JSON.parse(jsonScript);
    if (jsonData.itemListElement && jsonData.itemListElement.length > 0) {
      const firstItem = jsonData.itemListElement[0];
      console.log('\n--- JSON-LD First Item Image Data ---');
      console.log('Has image:', !!firstItem.item?.image);
      if (firstItem.item?.image) {
        console.log('Image:', firstItem.item.image);
      }
    }
  }
  
} catch (error) {
  console.error('Error:', error);
}

