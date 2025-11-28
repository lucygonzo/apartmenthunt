/**
 * Zumper scraper
 * Scrapes apartment listings from Zumper
 * Requires Puppeteer for dynamic content
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

/**
 * Scrapes Zumper for apartment listings in Hayes Valley, San Francisco
 * @returns {Promise<Array>} Array of raw listings
 */
export async function scrapeZumper() {
  const listings = [];
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Set realistic user agent
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Referer': 'https://www.google.com/'
    });
    
    // Navigate to Zumper SF Hayes Valley search
    const url = 'https://www.zumper.com/apartments-for-rent/san-francisco-ca/hayes-valley';
    console.log(`[zumper] Loading ${url}...`);
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 8000)); // Wait for dynamic content
    
    // Try to wait for listings to appear
    try {
      await page.waitForSelector('[data-testid*="listing"], .ListingCard, article, [class*="card"]', { timeout: 10000 });
    } catch (e) {
      console.warn('[zumper] Listings selector not found, continuing anyway...');
    }
    
    // Get page content
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log(`[zumper] Parsing listings...`);
    
    // Try multiple selectors for Zumper listing structure
    const selectors = [
      '[data-testid*="listing-card"]',
      '[data-testid*="listing"]',
      '.ListingCard',
      '.listing-card',
      'article[data-testid]',
      '[class*="ListingCard"]',
      '[class*="listing-card"]',
      'article',
      '[class*="property"]'
    ];
    
    let found = false;
    for (const selector of selectors) {
      const elements = $(selector);
      if (elements.length > 0) {
        console.log(`[zumper] Found ${elements.length} listings with selector: ${selector}`);
        found = true;
        
        elements.each((i, element) => {
          const $el = $(element);
          const cardText = $el.text();
          
          // Extract price - try multiple patterns
          const priceText = $el.find('[data-testid*="price"], .price, [class*="price"], [class*="rent"]').first().text().trim() ||
                           cardText;
          // Handle formats like "$3,700/mo" or "$3,700"
          const priceMatch = priceText.match(/\$([\d,]+)/);
          const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : 0;
          
          // Extract address
          const address = $el.find('[data-testid*="address"], .address, [class*="address"], address').first().text().trim() ||
                         $el.find('a[href*="/apartments/"]').first().text().trim() || '';
          
          // Extract link
          const link = $el.find('a[href*="/apartments/"]').first().attr('href') || '';
          const fullLink = link.startsWith('http') ? link : `https://www.zumper.com${link}`;
          
          // Extract beds/baths from card text
          // Handle "Studio" as 0 beds
          let beds = 0;
          if (/studio/i.test(cardText)) {
            beds = 0;
          } else {
            const bedsMatch = cardText.match(/(\d+)\s*(?:bed|br|bedroom)/i);
            beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
          }
          
          const bathsMatch = cardText.match(/(\d+(?:\.\d+)?)\s*(?:bath|ba|bathroom)/i);
          const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
          
          // Extract sqft
          const sqftMatch = cardText.match(/(\d+)\s*(?:sq|square)\s*(?:ft|feet)/i);
          const sqft = sqftMatch ? parseInt(sqftMatch[1]) : null;
          
          // Extract unit number from address
          let unitNumber = null;
          const unitMatch = address.match(/#\s*(\d+[A-Z]?)|APT\s*(\d+[A-Z]?)|Unit\s*(\d+[A-Z]?)/i);
          if (unitMatch) {
            unitNumber = unitMatch[1] || unitMatch[2] || unitMatch[3];
          }
          
          // Extract building name (address without unit)
          let buildingName = null;
          if (unitNumber) {
            buildingName = address.replace(/#\s*\d+[A-Z]?|APT\s*\d+[A-Z]?|Unit\s*\d+[A-Z]?/i, '').trim();
          } else {
            const streetMatch = address.match(/(\d+\s+[\w\s]+(?:st|street|ave|avenue|rd|road|blvd|boulevard|way))/i);
            if (streetMatch) {
              buildingName = streetMatch[1];
            }
          }
          
          // Extract images
          const images = $el.find('img').map((j, img) => {
            const src = $(img).attr('src') || $(img).attr('data-src');
            // Filter out icons and small images
            if (src && src.startsWith('http') && !src.includes('icon') && !src.includes('logo')) {
              return src;
            }
            return null;
          }).get().filter(Boolean);
          
          // Extract available date if mentioned
          const availableText = cardText.match(/(?:available|move[-\s]?in).*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
          const availableDate = availableText ? availableText[1] : null;
          
          if (price > 0 || (address && (beds > 0 || baths > 0))) {
            // Extract listing_id from URL
            let listingId = null;
            const urlMatch = fullLink.match(/\/([^\/]+)\/?$/);
            if (urlMatch) {
              listingId = `zumper-${urlMatch[1]}`;
            } else {
              listingId = `zumper-${address?.toLowerCase().replace(/\s+/g, '-') || 'unknown'}-${price}`;
            }
            
            listings.push({
              listingId: listingId,
              buildingName: buildingName,
              address: address || 'Hayes Valley, San Francisco',
              unitNumber: unitNumber,
              price: price,
              beds: beds,
              baths: baths,
              sqft: sqft,
              availableDate: availableDate,
              postedDate: new Date().toISOString().split('T')[0],
              link: fullLink || url,
              images: images,
              amenities: [],
              description: cardText.substring(0, 500),
              status: 'active'
            });
          }
        });
        break;
      }
    }
    
    if (!found) {
      console.warn('[zumper] No listings found with standard selectors');
      // Try fallback: look for price patterns in page
      const bodyText = $('body').text();
      const priceMatches = bodyText.match(/\$([\d,]+)/g);
      if (priceMatches) {
        const uniquePrices = [...new Set(priceMatches.map(m => parseFloat(m.replace(/[^0-9]/g, ''))))]
          .filter(p => p >= 1000 && p <= 10000)
          .slice(0, 10);
        
        if (uniquePrices.length > 0) {
          console.log(`[zumper] Found ${uniquePrices.length} price mentions, creating basic listings`);
          uniquePrices.forEach((price, i) => {
            listings.push({
              listingId: `zumper-fallback-${price}-${i}`,
              buildingName: null,
              address: 'Hayes Valley, San Francisco',
              unitNumber: null,
              price: price,
              beds: 0,
              baths: 0,
              sqft: null,
              availableDate: null,
              postedDate: new Date().toISOString().split('T')[0],
              link: url,
              images: [],
              amenities: [],
              description: `Zumper listing - needs detailed extraction`,
              status: 'active'
            });
          });
        }
      }
    }
    
    console.log(`[zumper] Collected ${listings.length} listings`);
    
  } catch (error) {
    console.error('[zumper] Error scraping Zumper:', error.message);
    // Don't throw - return empty array so other scrapers can continue
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return listings;
}
