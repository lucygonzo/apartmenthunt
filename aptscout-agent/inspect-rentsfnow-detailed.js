/**
 * Detailed inspection of RentSFNow - check for dynamic content
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

async function inspectDetailed() {
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    const url = 'https://www.rentsfnow.com/neighborhood/hayes-valley/';
    console.log(`Loading: ${url}\n`);
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for dynamic content
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log('Page title:', $('title').text());
    console.log('\n=== Checking for listings ===\n');
    
    // Look for common listing patterns
    const patterns = [
      { name: 'Price mentions', regex: /\$[\d,]+/g },
      { name: 'Address patterns', regex: /\d+\s+[\w\s]+(?:st|street|ave|avenue|rd|road|blvd|way)/gi },
      { name: 'Bed/bath mentions', regex: /\d+\s*(?:bed|bath|br|ba)/gi }
    ];
    
    const bodyText = $('body').text();
    patterns.forEach(pattern => {
      const matches = bodyText.match(pattern.regex);
      if (matches) {
        console.log(`${pattern.name}: Found ${matches.length} matches`);
        console.log(`  Examples: ${matches.slice(0, 5).join(', ')}`);
      }
    });
    
    // Check for specific listing containers
    console.log('\n=== Checking selectors ===\n');
    const selectors = [
      '.property-listing',
      '.listing-item',
      '.apartment-listing',
      '[data-listing-id]',
      '.property-card',
      'article.property',
      '.unit-listing',
      '.neighborhood-listing',
      '.building-listing',
      '[class*="listing"]',
      '[class*="property"]',
      '[class*="unit"]',
      '[class*="apartment"]'
    ];
    
    selectors.forEach(sel => {
      const elements = $(sel);
      if (elements.length > 0) {
        console.log(`✓ ${sel}: ${elements.length} elements`);
        const first = elements.first();
        console.log(`  Classes: ${first.attr('class') || 'none'}`);
        console.log(`  HTML preview: ${first.html()?.substring(0, 200) || 'none'}...`);
      }
    });
    
    // Check for JSON data in scripts
    console.log('\n=== Checking for JSON data ===\n');
    $('script').each((i, el) => {
      const content = $(el).html();
      if (content && (content.includes('listing') || content.includes('property') || content.includes('apartment'))) {
        console.log(`Script ${i} contains listing-related data (${content.length} chars)`);
        if (content.length < 500) {
          console.log(`  Content: ${content.substring(0, 500)}`);
        }
      }
    });
    
    // Look for links that might be listings
    console.log('\n=== Checking for listing links ===\n');
    const links = $('a[href*="apartment"], a[href*="listing"], a[href*="property"], a[href*="unit"]');
    console.log(`Found ${links.length} potential listing links`);
    links.slice(0, 5).each((i, el) => {
      const $el = $(el);
      console.log(`  ${i + 1}. ${$el.attr('href')} - ${$el.text().trim().substring(0, 50)}`);
    });
    
    // Save a snippet of the HTML for manual inspection
    console.log('\n=== HTML snippet (first 3000 chars) ===\n');
    console.log(html.substring(0, 3000));
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

inspectDetailed();

