/**
 * Test script to inspect Craigslist HTML structure
 * Run with: node test-craigslist.js
 */

import * as cheerio from 'cheerio';

const url = 'https://sfbay.craigslist.org/search/sfc/apa?query=hayes+valley&availabilityMode=0&sale_date=all+dates';

console.log('Fetching Craigslist URL:', url);
console.log('---\n');

try {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.statusText}`);
  }
  
  const html = await response.text();
  const $ = cheerio.load(html);
  
  console.log('HTML Length:', html.length);
  console.log('---\n');
  
  // Check for JSON data in script tags (Craigslist often embeds data)
  const jsonScripts = $('script[type="application/ld+json"]');
  console.log('Found JSON-LD scripts:', jsonScripts.length);
  
  jsonScripts.each((i, el) => {
    try {
      const data = JSON.parse($(el).html());
      if (data.itemListElement && Array.isArray(data.itemListElement)) {
        console.log(`\nFound ${data.itemListElement.length} items in JSON-LD`);
        if (data.itemListElement.length > 0) {
          console.log('First item:', JSON.stringify(data.itemListElement[0], null, 2).substring(0, 500));
        }
      }
    } catch (e) {
      // Not JSON or not parseable
    }
  });
  
  // Check for different possible selectors
  const selectors = [
    '.result-row',
    '.cl-search-result',
    'li.cl-search-result',
    '.result-info',
    '[data-testid="search-result"]',
    'li[class*="result"]',
    '.cl-search-results li',
    'ul.cl-search-results > li'
  ];
  
  console.log('\n---\nChecking for listing containers:');
  selectors.forEach(sel => {
    const count = $(sel).length;
    if (count > 0) {
      console.log(`  ${sel}: ${count} found`);
    }
  });
  
  // Try to find any list items or result containers
  const allLis = $('li').length;
  const allDivs = $('div').length;
  console.log(`\nTotal <li> elements: ${allLis}`);
  console.log(`Total <div> elements: ${allDivs}`);
  
  // Look for common patterns
  const linksWithPrices = $('a').filter((i, el) => {
    const text = $(el).text();
    return /\$\d+/.test(text);
  });
  console.log(`Links containing prices: ${linksWithPrices.length}`);
  
  if (linksWithPrices.length > 0) {
    console.log('\nFirst link with price:');
    const firstLink = linksWithPrices.first();
    console.log('  Text:', firstLink.text().trim().substring(0, 100));
    console.log('  Href:', firstLink.attr('href'));
    console.log('  Parent HTML:', firstLink.parent().html()?.substring(0, 300));
  }
  
  // Check for specific classes that might contain results
  const classesWithResult = [];
  $('[class*="result"], [class*="search"], [class*="listing"]').each((i, el) => {
    const className = $(el).attr('class');
    if (className && !classesWithResult.includes(className)) {
      classesWithResult.push(className);
    }
  });
  
  if (classesWithResult.length > 0) {
    console.log('\n---\nFound classes containing "result", "search", or "listing":');
    classesWithResult.slice(0, 10).forEach(cls => console.log(`  ${cls}`));
  }
  
} catch (error) {
  console.error('Error:', error);
}

