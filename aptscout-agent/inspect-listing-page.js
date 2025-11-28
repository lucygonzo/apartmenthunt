/**
 * Inspect a real Craigslist listing page to see all available data
 */

import * as cheerio from 'cheerio';

// Use a real listing URL from our test
const listingUrl = 'https://sfbay.craigslist.org/sfc/apa/d/san-francisco-hayes-valley-15-hermann/7898619561.html';

console.log('Fetching listing page:', listingUrl);
console.log('---\n');

try {
  const response = await fetch(listingUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.statusText}`);
  }
  
  const html = await response.text();
  const $ = cheerio.load(html);
  
  console.log('=== PAGE STRUCTURE ===\n');
  
  // Check for images
  const images = [];
  $('img').each((i, img) => {
    const src = $(img).attr('src') || $(img).attr('data-src');
    if (src && !src.includes('icon') && !src.includes('logo')) {
      images.push(src);
    }
  });
  console.log(`Found ${images.length} images`);
  if (images.length > 0) {
    console.log('First 3 images:', images.slice(0, 3));
  }
  
  // Check for price
  const priceText = $('.price, [class*="price"]').first().text().trim();
  console.log('\nPrice:', priceText);
  
  // Check for attributes/attributes section
  console.log('\n=== ATTRIBUTES SECTION ===');
  $('.attrgroup, [class*="attr"], .mapAndAttrs').each((i, el) => {
    const $el = $(el);
    console.log(`\nAttribute group ${i + 1}:`);
    $el.find('span, b, strong').each((j, span) => {
      const text = $(span).text().trim();
      if (text) console.log(`  - ${text}`);
    });
  });
  
  // Check for posting body/description
  console.log('\n=== DESCRIPTION ===');
  const description = $('#postingbody, .postingbody, [id*="posting"]').text().trim();
  console.log(description.substring(0, 500));
  
  // Check for posting info (date, location, etc.)
  console.log('\n=== POSTING INFO ===');
  $('.postingtitletext, [class*="posting"]').each((i, el) => {
    console.log(`Posting info ${i + 1}:`, $(el).text().trim().substring(0, 200));
  });
  
  // Check for map/location data
  console.log('\n=== LOCATION DATA ===');
  const mapData = $('.mapbox, [class*="map"], [data-latitude], [data-longitude]');
  if (mapData.length > 0) {
    mapData.each((i, el) => {
      const $el = $(el);
      console.log(`Map element ${i + 1}:`);
      console.log('  Latitude:', $el.attr('data-latitude') || $el.attr('data-lat'));
      console.log('  Longitude:', $el.attr('data-longitude') || $el.attr('data-lng'));
      console.log('  Address:', $el.text().trim().substring(0, 100));
    });
  }
  
  // Check for available date
  console.log('\n=== AVAILABLE DATE ===');
  const availableText = html.match(/available.*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
  if (availableText) {
    console.log('Found available date:', availableText[1]);
  }
  
  // Check for utilities info
  console.log('\n=== UTILITIES INFO ===');
  const utilitiesText = html.match(/utilit(y|ies).*?(\$?\d+|\w+)/gi);
  if (utilitiesText) {
    console.log('Utilities mentions:', utilitiesText.slice(0, 5));
  }
  
  // Look for structured data (JSON-LD)
  console.log('\n=== JSON-LD DATA ===');
  $('script[type="application/ld+json"]').each((i, el) => {
    try {
      const data = JSON.parse($(el).html());
      console.log(`JSON-LD ${i + 1}:`, JSON.stringify(data, null, 2).substring(0, 1000));
    } catch (e) {
      // Not JSON
    }
  });
  
  // Check all text content for common patterns
  console.log('\n=== KEY PHRASES FOUND ===');
  const fullText = $('body').text().toLowerCase();
  const patterns = {
    'utilities': /utilit(y|ies)[:\s]*(\$?\d+|\w+)/gi,
    'available': /available.*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/gi,
    'move in': /move[-\s]?in.*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/gi,
    'sqft': /(\d+)\s*(sq|square)\s*(ft|feet|foot)/gi,
    'parking': /parking/gi,
    'laundry': /laundry/gi,
    'pets': /pet/gi
  };
  
  Object.entries(patterns).forEach(([key, pattern]) => {
    const matches = fullText.match(pattern);
    if (matches) {
      console.log(`${key}:`, matches.slice(0, 3));
    }
  });
  
  // Show raw HTML structure of key sections
  console.log('\n=== RAW HTML SAMPLE ===');
  const postingBody = $('#postingbody').html();
  if (postingBody) {
    console.log('Posting body HTML (first 1000 chars):', postingBody.substring(0, 1000));
  }
  
} catch (error) {
  console.error('Error:', error);
}

