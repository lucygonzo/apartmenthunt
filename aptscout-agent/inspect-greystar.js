/**
 * Inspect Greystar building structure
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

async function inspectGreystar() {
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    const url = 'http://www.equityapartments.com/developments/san-francisco/855-brannan-apartments/855-brannan-apartments.html';
    console.log(`Loading: ${url}\n`);
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log('=== Floorplan elements ===\n');
    $('.floorplan').slice(0, 3).each((i, el) => {
      const $el = $(el);
      console.log(`\nFloorplan ${i + 1}:`);
      console.log(`  Classes: ${$el.attr('class')}`);
      console.log(`  HTML: ${$el.html()?.substring(0, 500)}...`);
      console.log(`  Text: ${$el.text().substring(0, 200)}...`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

inspectGreystar();

