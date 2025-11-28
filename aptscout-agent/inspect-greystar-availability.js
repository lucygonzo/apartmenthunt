/**
 * Check availability/lease pages for Greystar buildings
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

const buildings = [
  { name: 'Alchemy', baseUrl: 'https://www.alchemysf.com', availabilityUrl: 'https://www.alchemysf.com/lease-now' },
  { name: 'NEMA', baseUrl: 'https://www.rentnema.com', availabilityUrl: 'https://www.rentnema.com/availability' },
  { name: '855 Brannan', baseUrl: 'http://www.equityapartments.com/developments/san-francisco/855-brannan-apartments', availabilityUrl: 'http://www.equityapartments.com/developments/san-francisco/855-brannan-apartments/855-brannan-apartments.html#/search' }
];

async function checkAvailability(building) {
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Checking availability: ${building.name}`);
    console.log(`URL: ${building.availabilityUrl}`);
    console.log('='.repeat(60));
    
    await page.goto(building.availabilityUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait longer for dynamic content
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // Look for listing containers
    console.log('\n=== Looking for listing containers ===');
    const selectors = [
      '.unit-card',
      '.listing-card',
      '.available-unit',
      '.floor-plan-card',
      '.plan-card',
      '[data-unit]',
      '[data-plan]',
      '.apartment-listing',
      '.property-card',
      'tr[data-unit]',
      '.unit-row',
      '[class*="unit"]',
      '[class*="listing"]',
      '[class*="available"]'
    ];
    
    selectors.forEach(sel => {
      const els = $(sel);
      if (els.length > 0) {
        console.log(`✓ ${sel}: ${els.length} elements`);
        const first = els.first();
        console.log(`  Classes: ${first.attr('class') || 'none'}`);
        console.log(`  Text: ${first.text().substring(0, 200).replace(/\s+/g, ' ')}...`);
      }
    });
    
    // Check for prices
    const prices = html.match(/\$[\d,]+/g);
    if (prices) {
      const uniquePrices = [...new Set(prices)].filter(p => {
        const num = parseInt(p.replace(/[^0-9]/g, ''));
        return num > 1000 && num < 10000;
      }).slice(0, 10);
      console.log(`\n=== Found ${prices.length} price mentions ===`);
      console.log('Sample prices:', uniquePrices);
    }
    
    // Check for bed/bath patterns
    const bedBath = html.match(/(\d+)\s*(?:bed|br|bedroom).*?(\d+(?:\.\d+)?)\s*(?:bath|ba|bathroom)/gi);
    if (bedBath) {
      console.log(`\n=== Found ${bedBath.length} bed/bath mentions ===`);
      console.log('Samples:', bedBath.slice(0, 5));
    }
    
    // Look for JSON data
    console.log('\n=== Checking for JSON data ===');
    $('script[type="application/json"], script[type="application/ld+json"]').each((i, el) => {
      const content = $(el).html();
      if (content && (content.includes('price') || content.includes('bed') || content.includes('unit'))) {
        console.log(`Found JSON-LD script ${i + 1}`);
        if (content.length < 2000) {
          console.log(`  Content: ${content.substring(0, 1000)}...`);
        }
      }
    });
    
    // Check for tables (common in availability pages)
    console.log('\n=== Checking tables ===');
    $('table').each((i, table) => {
      const $table = $(table);
      const rows = $table.find('tr').length;
      if (rows > 2) { // More than header rows
        console.log(`Table ${i + 1}: ${rows} rows`);
        $table.find('tr').slice(0, 5).each((j, row) => {
          const cells = $(row).find('td, th').map((k, cell) => $(cell).text().trim()).get();
          if (cells.length > 0 && cells.some(c => c.length > 0)) {
            console.log(`  Row ${j + 1}: ${cells.join(' | ')}`);
          }
        });
      }
    });
    
  } catch (error) {
    console.error(`Error: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function checkAll() {
  for (const building of buildings) {
    await checkAvailability(building);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

checkAll();

