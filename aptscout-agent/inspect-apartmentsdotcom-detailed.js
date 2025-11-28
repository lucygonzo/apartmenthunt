/**
 * Detailed inspection of Apartments.com structure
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
    
    const url = 'https://www.apartments.com/hayes-valley-san-francisco-ca/';
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log('=== Extracting from placard elements ===\n');
    
    $('.placard').slice(0, 3).each((i, element) => {
      const $el = $(element);
      console.log(`\nPlacard ${i + 1}:`);
      console.log(`  Full text: ${$el.text().substring(0, 400).replace(/\s+/g, ' ')}...`);
      
      // Look for price in various places
      console.log('\n  Price elements:');
      $el.find('[class*="rent"], [class*="price"], [class*="pricing"]').each((j, priceEl) => {
        const $price = $(priceEl);
        console.log(`    ${$price.attr('class')}: ${$price.text().trim()}`);
      });
      
      // Look for address
      console.log('\n  Address elements:');
      $el.find('[class*="address"], address, a[href*="/apartments/"]').each((j, addrEl) => {
        const $addr = $(addrEl);
        console.log(`    ${$addr.attr('class') || $addr.prop('tagName')}: ${$addr.text().trim() || $addr.attr('href')}`);
      });
      
      // Look for beds/baths
      console.log('\n  Specs elements:');
      $el.find('[class*="bed"], [class*="bath"], [class*="unit"]').each((j, specEl) => {
        const $spec = $(specEl);
        console.log(`    ${$spec.attr('class')}: ${$spec.text().trim()}`);
      });
      
      // Get HTML structure
      console.log('\n  HTML structure:');
      console.log($el.html()?.substring(0, 1000));
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

inspectDetailed();

