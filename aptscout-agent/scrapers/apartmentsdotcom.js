/**
 * Apartments.com scraper
 * Scrapes apartment listings from Apartments.com
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

/**
 * Scrapes Apartments.com for listings in Hayes Valley, San Francisco
 * @returns {Promise<Array>} Array of raw listings
 */
export async function scrapeApartmentsDotCom() {
  const listings = [];
  let browser = null;
  
  try {
    // Apartments.com requires Puppeteer due to dynamic content and anti-scraping
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Set realistic headers
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate, br',
      'Referer': 'https://www.google.com/'
    });
    
    // Apartments.com search URL for Hayes Valley, SF
    const url = 'https://www.apartments.com/hayes-valley-san-francisco-ca/';
    console.log(`[apartmentsdotcom] Loading ${url}...`);
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 8000)); // Wait longer for dynamic content
    
    // Try to wait for listings to appear
    try {
      await page.waitForSelector('.placard, [data-listingid]', { timeout: 10000 });
    } catch (e) {
      console.warn('[apartmentsdotcom] Listings selector not found, continuing anyway...');
    }
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    console.log(`[apartmentsdotcom] Parsing listings...`);
    
    // Try multiple selectors for Apartments.com listing structure
    const selectors = [
      '.property',
      '.placard',
      '[data-listingid]',
      '.propertyCard',
      '.property-card',
      '.placardContainer',
      'article[data-listingid]',
      '[class*="propertyCard"]',
      '[class*="placard"]'
    ];
    
    let found = false;
    for (const selector of selectors) {
      const elements = $(selector);
      if (elements.length > 0) {
        console.log(`[apartmentsdotcom] Found ${elements.length} listings with selector: ${selector}`);
        found = true;
        
        elements.each((i, element) => {
          const $el = $(element);
          
          // Extract price - try multiple patterns
          // Apartments.com often shows prices in format like "$2,450/mo" or "$2,000 - $3,000"
          const priceText = $el.find('.rent, .priceRange, .property-pricing, [class*="rent"], [class*="price"]').first().text().trim() ||
                           $el.text();
          
          // Look for price patterns in the full text
          // Try to find the most reasonable price (between 1000-10000)
          const priceMatches = priceText.match(/\$([\d,]+)/g);
          let price = 0;
          if (priceMatches) {
            // Extract all prices and find the one in reasonable range
            const prices = priceMatches.map(m => parseFloat(m.replace(/[^0-9]/g, '')))
              .filter(p => p >= 1000 && p <= 10000);
            if (prices.length > 0) {
              price = prices[0]; // Take first reasonable price
            } else {
              // If no reasonable price found, try the first match anyway
              const firstMatch = priceText.match(/\$([\d,]+)/);
              if (firstMatch) {
                price = parseFloat(firstMatch[1].replace(/,/g, ''));
              }
            }
          }
          
          // Extract address
          const address = $el.find('.property-address, .propertyAddress, [class*="address"], address').first().text().trim() ||
                         $el.find('a[href*="/apartments/"]').first().text().trim() || '';
          
          // Extract link
          const link = $el.find('a[href*="/apartments/"]').first().attr('href') || '';
          const fullLink = link.startsWith('http') ? link : `https://www.apartments.com${link}`;
          
          // Extract beds/baths from various locations
          const specsText = $el.find('.beds, .property-beds, .unitLabel, [class*="bed"], [class*="bath"]').text().trim() ||
                          $el.text();
          
          // Handle "Studio" as 0 beds
          let beds = 0;
          if (/studio/i.test(specsText)) {
            beds = 0;
          } else {
            const bedsMatch = specsText.match(/(\d+)\s*bed/i);
            beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
          }
          
          const bathsMatch = specsText.match(/(\d+(?:\.\d+)?)\s*bath/i);
          const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
          
          // Extract sqft
          const sqftMatch = specsText.match(/(\d+)\s*(?:sq|square)\s*(?:ft|feet)/i);
          const sqft = sqftMatch ? parseInt(sqftMatch[1]) : null;
          
          // Extract unit number from address
          let unitNumber = null;
          const unitMatch = address.match(/#\s*(\d+[A-Z]?)|APT\s*(\d+[A-Z]?)|Unit\s*(\d+[A-Z]?)/i);
          if (unitMatch) {
            unitNumber = unitMatch[1] || unitMatch[2] || unitMatch[3];
          }
          
          // Extract building name
          const buildingName = $el.find('.property-title, .propertyTitle, [class*="title"]').first().text().trim() || null;
          
          // Extract images
          const images = $el.find('img').map((j, img) => {
            const src = $(img).attr('src') || $(img).attr('data-src');
            return src && src.startsWith('http') ? src : null;
          }).get().filter(Boolean);
          
          // Extract amenities
          const amenities = $el.find('.amenities span, [class*="amenity"]').map((j, span) => $(span).text().trim()).get().filter(Boolean);
          
          // Extract description
          const description = $el.find('.property-description, .description, [class*="description"]').text().trim() || '';
          
          if (price > 0 || (address && (beds > 0 || baths > 0))) {
            // Extract listing_id from URL
            let listingId = null;
            const urlMatch = fullLink.match(/\/([^\/]+)\/?$/);
            if (urlMatch) {
              listingId = `apartmentsdotcom-${urlMatch[1]}`;
            } else {
              listingId = `apartmentsdotcom-${address?.toLowerCase().replace(/\s+/g, '-') || 'unknown'}-${price}`;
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
              availableDate: $el.find('.available-date, .available, [class*="available"]').text().trim() || null,
              postedDate: new Date().toISOString().split('T')[0],
              link: fullLink || url,
              images: images,
              amenities: amenities,
              description: description,
              status: 'active'
            });
          }
        });
        break;
      }
    }
    
    if (!found) {
      console.warn('[apartmentsdotcom] No listings found with standard selectors');
    }
    
    console.log(`[apartmentsdotcom] Collected ${listings.length} listings`);
    
  } catch (error) {
    console.error('[apartmentsdotcom] Error scraping Apartments.com:', error.message);
    // Don't throw - return empty array so other scrapers can continue
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return listings;
}
