/**
 * Extract RentSFNow listing structure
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
    
    const url = 'https://www.rentsfnow.com/neighborhood/hayes-valley/';
    console.log(`Loading: ${url}\n`);
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // Find elements with apartment-name class
    console.log('=== Apartment Name Elements ===\n');
    $('.apartment-name').each((i, el) => {
      const $el = $(el);
      const $parent = $el.parent();
      const $container = $el.closest('div, article, section, li');
      
      console.log(`\nListing ${i + 1}:`);
      console.log(`  Name: ${$el.text().trim()}`);
      console.log(`  Link: ${$el.find('a').attr('href') || $parent.find('a').attr('href') || 'none'}`);
      console.log(`  Container classes: ${$container.attr('class') || 'none'}`);
      console.log(`  Parent HTML preview: ${$parent.html()?.substring(0, 300) || 'none'}...`);
      
      // Look for price nearby
      const nearbyText = $container.text();
      const priceMatch = nearbyText.match(/\$([\d,]+)/);
      if (priceMatch) {
        console.log(`  Price: $${priceMatch[1]}`);
      }
      
      // Look for beds/baths
      const bedsMatch = nearbyText.match(/(\d+)\s*(?:bed|br)/i);
      const bathsMatch = nearbyText.match(/(\d+(?:\.\d+)?)\s*(?:bath|ba)/i);
      if (bedsMatch) console.log(`  Beds: ${bedsMatch[1]}`);
      if (bathsMatch) console.log(`  Baths: ${bathsMatch[1]}`);
    });
    
    // Try to find a common parent container
    console.log('\n=== Looking for listing containers ===\n');
    const apartmentNames = $('.apartment-name');
    if (apartmentNames.length > 0) {
      const firstParent = apartmentNames.first().closest('div, article, section, li, tr');
      console.log(`First listing container classes: ${firstParent.attr('class') || 'none'}`);
      console.log(`Container tag: ${firstParent.prop('tagName')}`);
      console.log(`All listings share this container: ${apartmentNames.map((i, el) => $(el).closest(firstParent.prop('tagName')).attr('class')).get().filter((c, i, arr) => c === arr[0]).length === apartmentNames.length}`);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

extractStructure();

