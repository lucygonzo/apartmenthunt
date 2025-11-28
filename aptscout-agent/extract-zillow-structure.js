/**
 * Extract Zillow listing structure
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

async function extractStructure() {
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    const url = 'https://www.zillow.com/hayes-valley-san-francisco-ca/rentals/';
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log('=== Extracting from property cards ===\n');
    
    $('[data-test="property-card"]').slice(0, 3).each((i, element) => {
      const $el = $(element);
      console.log(`\nCard ${i + 1}:`);
      console.log(`  Full text: ${$el.text().substring(0, 300).replace(/\s+/g, ' ')}...`);
      
      // Try to find address
      const addressSelectors = [
        '[data-test="property-card-addr"]',
        'address',
        '[class*="address"]',
        'a[href*="/homedetails"]'
      ];
      
      addressSelectors.forEach(sel => {
        const addr = $el.find(sel).first();
        if (addr.length > 0) {
          console.log(`  Address (${sel}): ${addr.text().trim() || addr.attr('href')}`);
        }
      });
      
      // Try to find price
      const priceSelectors = [
        '[data-test="property-card-price"]',
        '[class*="price"]',
        '[class*="rent"]'
      ];
      
      priceSelectors.forEach(sel => {
        const price = $el.find(sel).first();
        if (price.length > 0) {
          console.log(`  Price (${sel}): ${price.text().trim()}`);
        }
      });
      
      // Try to find beds/baths
      const specsSelectors = [
        '[data-test="property-card-details"]',
        '[class*="detail"]',
        '[class*="spec"]'
      ];
      
      specsSelectors.forEach(sel => {
        const specs = $el.find(sel).first();
        if (specs.length > 0) {
          console.log(`  Specs (${sel}): ${specs.text().trim()}`);
        }
      });
      
      // Find link
      const link = $el.find('a[href*="/homedetails"]').first().attr('href');
      if (link) {
        console.log(`  Link: ${link}`);
      }
      
      // Find images
      const images = $el.find('img').map((j, img) => $(img).attr('src') || $(img).attr('data-src')).get().filter(Boolean);
      if (images.length > 0) {
        console.log(`  Images: ${images.length} found`);
        console.log(`    First: ${images[0]}`);
      }
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

extractStructure();

