/**
 * Zillow scraper
 * HTML-only scraper (no API)
 * Requires Puppeteer for dynamic content
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

/**
 * Scrapes Zillow for apartment listings in Hayes Valley, San Francisco
 * @returns {Promise<Array>} Array of raw listings
 */
export async function scrapeZillow() {
  const listings = [];
  let browser = null;
  
  try {
    // Zillow requires browser automation due to anti-scraping measures
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Set a realistic user agent
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // Navigate to Zillow search for Hayes Valley, SF
    const url = 'https://www.zillow.com/hayes-valley-san-francisco-ca/rentals/';
    console.log(`[zillow] Loading ${url}...`);
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait for dynamic content
    
    // Get page content
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log(`[zillow] Parsing listings...`);
    
    // Scrape listings from property cards
    $('[data-test="property-card"]').each((i, element) => {
      const $el = $(element);
      
      // Extract address
      const addressEl = $el.find('address, a[href*="/homedetails"]').first();
      const address = addressEl.text().trim() || addressEl.attr('title') || '';
      
      // Extract price
      const priceText = $el.find('[data-test="property-card-price"]').text().trim();
      // Handle formats like "$3,700/mo" or "$2,050+/mo"
      const priceMatch = priceText.match(/\$([\d,]+)/);
      const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : 0;
      
      // Extract link
      const linkEl = $el.find('a[href*="/homedetails"]').first();
      const link = linkEl.attr('href') || '';
      const fullLink = link.startsWith('http') ? link : `https://www.zillow.com${link}`;
      
      // Extract specs from card text (format: "1 bd1 ba556 sqft" or "Studio 1 ba-- sqft")
      const cardText = $el.text();
      
      // Extract beds (handle "Studio" as 0)
      let beds = 0;
      if (/studio/i.test(cardText)) {
        beds = 0;
      } else {
        const bedsMatch = cardText.match(/(\d+)\s*bd/i);
        beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
      }
      
      // Extract baths
      const bathsMatch = cardText.match(/(\d+(?:\.\d+)?)\s*ba/i);
      const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
      
      // Extract sqft (may be "--" if not available)
      const sqftMatch = cardText.match(/(\d+)\s*sq\s*ft/i);
      const sqft = sqftMatch ? parseInt(sqftMatch[1]) : null;
      
      // Extract unit number from address (e.g., "452 Oak St #1" or "145 Gough St APT 5")
      let unitNumber = null;
      const unitMatch = address.match(/#\s*(\d+[A-Z]?)|APT\s*(\d+[A-Z]?)|Unit\s*(\d+[A-Z]?)/i);
      if (unitMatch) {
        unitNumber = unitMatch[1] || unitMatch[2] || unitMatch[3];
      }
      
      // Extract building name (address without unit number)
      let buildingName = null;
      if (unitNumber) {
        buildingName = address.replace(/#\s*\d+[A-Z]?|APT\s*\d+[A-Z]?|Unit\s*\d+[A-Z]?/i, '').trim();
      } else {
        // Try to extract street address as building name
        const streetMatch = address.match(/(\d+\s+[\w\s]+(?:st|street|ave|avenue|rd|road|blvd|boulevard|way))/i);
        if (streetMatch) {
          buildingName = streetMatch[1];
        }
      }
      
      // Extract images
      const images = $el.find('img').map((j, img) => {
        const src = $(img).attr('src') || $(img).attr('data-src');
        // Filter out icons and small images
        if (src && src.includes('zillowstatic.com') && !src.includes('icon') && !src.includes('logo')) {
          return src;
        }
        return null;
      }).get().filter(Boolean);
      
      // Extract posted date if available (e.g., "16 days ago")
      let postedDate = null;
      const dateMatch = cardText.match(/(\d+)\s*days?\s*ago/i);
      if (dateMatch) {
        const daysAgo = parseInt(dateMatch[1]);
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);
        postedDate = date.toISOString().split('T')[0];
      } else {
        postedDate = new Date().toISOString().split('T')[0];
      }
      
      if (price > 0 && address) {
        // Extract listing_id from Zillow URL (usually contains zpid)
        let listingId = null;
        const zpidMatch = fullLink.match(/zpid[\/=](\d+)/i) || fullLink.match(/\/(\d+)_zpid/);
        if (zpidMatch) {
          listingId = `zillow-${zpidMatch[1]}`;
        } else {
          const urlMatch = fullLink.match(/\/([^\/]+)\/?$/);
          listingId = urlMatch ? `zillow-${urlMatch[1]}` : `zillow-${address.toLowerCase().replace(/\s+/g, '-')}-${price}`;
        }
        
        listings.push({
          listingId: listingId,
          buildingName: buildingName,
          address: address,
          unitNumber: unitNumber,
          price: price,
          beds: beds,
          baths: baths,
          sqft: sqft,
          availableDate: null,
          postedDate: postedDate,
          link: fullLink,
          images: images,
          amenities: [],
          description: cardText.substring(0, 500), // Use card text as description
          status: 'active'
        });
      }
    });
    
    console.log(`[zillow] Collected ${listings.length} listings`);
    
  } catch (error) {
    console.error('[zillow] Error scraping Zillow:', error.message);
    // Don't throw - return empty array so other scrapers can continue
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return listings;
}
