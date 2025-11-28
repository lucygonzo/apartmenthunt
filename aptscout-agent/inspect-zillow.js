/**
 * Inspect Zillow page structure
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

async function inspectZillow() {
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    const url = 'https://www.zillow.com/hayes-valley-san-francisco-ca/rentals/';
    console.log(`Loading: ${url}\n`);
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait for dynamic content
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log('Page title:', $('title').text());
    console.log('\n=== Looking for listing containers ===\n');
    
    // Try various selectors
    const selectors = [
      '[data-test="property-card"]',
      '.list-card',
      '.SearchResultList-item',
      '[data-testid*="card"]',
      '[class*="card"]',
      '[class*="listing"]',
      '[class*="property"]',
      'article',
      '[data-test*="property"]'
    ];
    
    selectors.forEach(sel => {
      const els = $(sel);
      if (els.length > 0) {
        console.log(`✓ ${sel}: ${els.length} elements`);
        const first = els.first();
        console.log(`  Classes: ${first.attr('class') || 'none'}`);
        console.log(`  Text preview: ${first.text().substring(0, 150).replace(/\s+/g, ' ')}...`);
      }
    });
    
    // Check for price patterns
    const prices = html.match(/\$[\d,]+/g);
    if (prices) {
      const uniquePrices = [...new Set(prices)].filter(p => {
        const num = parseInt(p.replace(/[^0-9]/g, ''));
        return num > 1000 && num < 10000;
      }).slice(0, 10);
      console.log(`\n=== Found ${prices.length} price mentions ===`);
      console.log('Sample prices:', uniquePrices);
    }
    
    // Check for address patterns
    const addresses = html.match(/\d+\s+[\w\s]+(?:st|street|ave|avenue|rd|road|blvd|way)/gi);
    if (addresses) {
      console.log(`\n=== Found ${addresses.length} address mentions ===`);
      console.log('Sample addresses:', [...new Set(addresses)].slice(0, 5));
    }
    
    // Check if there's a captcha or blocking message
    const bodyText = $('body').text().toLowerCase();
    if (bodyText.includes('captcha') || bodyText.includes('verify') || bodyText.includes('robot')) {
      console.log('\n⚠️  Possible anti-scraping detection');
    }
    
    // Save a snippet
    console.log('\n=== HTML snippet (first 2000 chars) ===');
    console.log(html.substring(0, 2000));
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

inspectZillow();

