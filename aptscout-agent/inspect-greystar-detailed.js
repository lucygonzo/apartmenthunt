/**
 * Detailed inspection of Greystar building pages
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

const buildings = [
  { name: 'Alchemy', url: 'https://www.alchemysf.com' },
  { name: 'NEMA', url: 'https://www.rentnema.com' },
  { name: '855 Brannan', url: 'http://www.equityapartments.com/developments/san-francisco/855-brannan-apartments/855-brannan-apartments.html' }
];

async function inspectBuilding(building) {
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Inspecting: ${building.name}`);
    console.log(`URL: ${building.url}`);
    console.log('='.repeat(60));
    
    await page.goto(building.url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // Look for price patterns in the HTML
    console.log('\n=== Price Patterns ===');
    const priceMatches = html.match(/\$[\d,]+/g);
    if (priceMatches) {
      const uniquePrices = [...new Set(priceMatches)].slice(0, 10);
      console.log(`Found ${priceMatches.length} price mentions`);
      console.log('Sample prices:', uniquePrices);
    }
    
    // Look for bed/bath patterns
    console.log('\n=== Bed/Bath Patterns ===');
    const bedBathMatches = html.match(/(\d+)\s*(?:bed|br|bedroom).*?(\d+(?:\.\d+)?)\s*(?:bath|ba|bathroom)/gi);
    if (bedBathMatches) {
      console.log(`Found ${bedBathMatches.length} bed/bath mentions`);
      console.log('Samples:', bedBathMatches.slice(0, 5));
    }
    
    // Check for common listing container patterns
    console.log('\n=== Container Elements ===');
    const containers = [
      '.floor-plan',
      '.unit-card',
      '.plan-card',
      '.available-unit',
      '.listing',
      '.apartment',
      '[data-unit]',
      '[data-plan]',
      '.property-card',
      'article',
      '.plan-details',
      '.unit-details'
    ];
    
    containers.forEach(sel => {
      const els = $(sel);
      if (els.length > 0) {
        console.log(`✓ ${sel}: ${els.length} elements`);
        const first = els.first();
        console.log(`  Classes: ${first.attr('class') || 'none'}`);
        console.log(`  Text preview: ${first.text().substring(0, 150).replace(/\s+/g, ' ')}...`);
      }
    });
    
    // Look for JSON data
    console.log('\n=== JSON Data ===');
    $('script').each((i, el) => {
      const content = $(el).html();
      if (content && (content.includes('price') || content.includes('bed') || content.includes('bath') || content.includes('sqft'))) {
        try {
          // Try to parse as JSON
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            console.log(`Script ${i} contains potential JSON data`);
            if (content.length < 1000) {
              console.log(`  Content: ${content.substring(0, 500)}...`);
            }
          }
        } catch (e) {
          // Not JSON, but might have listing data
          if (content.length < 500 && (content.includes('$') || content.includes('bed'))) {
            console.log(`Script ${i} contains listing-related text`);
            console.log(`  Preview: ${content.substring(0, 300)}...`);
          }
        }
      }
    });
    
    // Look for table structures (common in apartment sites)
    console.log('\n=== Table Structures ===');
    $('table').each((i, table) => {
      const $table = $(table);
      const rows = $table.find('tr').length;
      if (rows > 0) {
        console.log(`Table ${i + 1}: ${rows} rows`);
        $table.find('tr').slice(0, 3).each((j, row) => {
          const cells = $(row).find('td, th').map((k, cell) => $(cell).text().trim()).get();
          if (cells.length > 0) {
            console.log(`  Row ${j + 1}: ${cells.join(' | ')}`);
          }
        });
      }
    });
    
    // Save a snippet for manual inspection
    console.log('\n=== HTML Snippet (body start) ===');
    console.log($('body').html()?.substring(0, 2000));
    
  } catch (error) {
    console.error(`Error inspecting ${building.name}:`, error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function inspectAll() {
  for (const building of buildings) {
    await inspectBuilding(building);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

inspectAll();

