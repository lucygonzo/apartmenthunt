/**
 * Inspect RentSFNow page structure
 */

import * as cheerio from 'cheerio';

async function inspectRentSFNow() {
  try {
    const url = 'https://www.rentsfnow.com/neighborhood/hayes-valley/';
    console.log(`Fetching: ${url}\n`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });
    
    if (!response.ok) {
      console.error(`Failed: ${response.status} ${response.statusText}`);
      return;
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    console.log('Page title:', $('title').text());
    console.log('\nLooking for listing-like elements...\n');
    
    // Check various selectors
    const selectors = [
      '.property',
      '.listing',
      '.unit',
      '.apartment',
      '[class*="card"]',
      '[class*="listing"]',
      '[class*="property"]',
      '[class*="unit"]',
      'article',
      '[data-id]',
      '[data-listing]'
    ];
    
    selectors.forEach(sel => {
      const count = $(sel).length;
      if (count > 0) {
        console.log(`✓ Found ${count} elements with: ${sel}`);
        // Show first element's classes
        const first = $(sel).first();
        console.log(`  Classes: ${first.attr('class') || 'none'}`);
        console.log(`  Text preview: ${first.text().substring(0, 100).replace(/\n/g, ' ')}...`);
      }
    });
    
    // Look for price patterns
    console.log('\nLooking for price patterns...');
    const priceMatches = html.match(/\$[\d,]+/g);
    if (priceMatches) {
      console.log(`Found ${priceMatches.length} price mentions:`, priceMatches.slice(0, 10));
    }
    
    // Check for JSON data
    console.log('\nLooking for JSON-LD or script data...');
    $('script[type="application/json"], script[type="application/ld+json"]').each((i, el) => {
      console.log(`Found JSON script ${i + 1}`);
    });
    
    // Save HTML for inspection
    console.log('\nFirst 2000 chars of body:');
    console.log($('body').text().substring(0, 2000));
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

inspectRentSFNow();

