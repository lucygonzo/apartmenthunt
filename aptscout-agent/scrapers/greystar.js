/**
 * Greystar buildings scraper
 * Scrapes multiple Greystar buildings: Alchemy, NEMA, 855 Brannan, etc.
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

// List of Greystar buildings to scrape with availability URLs
const GREYSTAR_BUILDINGS = [
  { 
    name: 'Alchemy', 
    url: 'https://www.alchemysf.com/lease-now',
    searchUrl: 'https://www.alchemysf.com'
  },
  { 
    name: 'NEMA', 
    url: 'https://www.rentnema.com/availability',
    searchUrl: 'https://www.rentnema.com'
  },
  { 
    name: '855 Brannan', 
    url: 'http://www.equityapartments.com/developments/san-francisco/855-brannan-apartments/855-brannan-apartments.html#/search',
    searchUrl: 'http://www.equityapartments.com/developments/san-francisco/855-brannan-apartments'
  }
];

/**
 * Scrapes Alchemy building
 */
async function scrapeAlchemy(building) {
  const listings = [];
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    await page.goto(building.url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // Alchemy uses floorplan tiles
    $('.floorplan-tile, a[href*="/lease-now/"]').each((i, element) => {
      const $el = $(element);
      const $content = $el.find('.floorplan-tile-content');
      
      if ($content.length === 0) return;
      
      // Extract floorplan name (e.g., "A1", "C1")
      const floorplanName = $content.find('.floorplan-title').text().trim();
      
      // Extract details (e.g., "1 BR / 1 BA")
      const detailsText = $content.find('.floorplan-details').text().trim();
      const bedsMatch = detailsText.match(/(\d+)\s*BR/i);
      const beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
      const bathsMatch = detailsText.match(/(\d+(?:\.\d+)?)\s*BA/i);
      const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
      
      // Extract price from nearby elements or parent
      const priceText = $el.text() + ' ' + $el.closest('.floorplan-section, .floorplans').text();
      const priceMatch = priceText.match(/\$([\d,]+)/);
      const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : 0;
      
      // Extract link
      const link = $el.attr('href') || building.searchUrl;
      const fullLink = link.startsWith('http') ? link : `${building.searchUrl}${link}`;
      
      if (price > 0 || (beds > 0 && baths > 0)) {
        listings.push({
          buildingName: building.name,
          address: `${building.name}, Hayes Valley, San Francisco`,
          unitNumber: floorplanName || null,
          price: price,
          beds: beds,
          baths: baths,
          sqft: null,
          availableDate: null,
          postedDate: new Date().toISOString().split('T')[0],
          link: fullLink,
          images: [],
          amenities: [],
          description: `${building.name} - ${floorplanName || 'Unit'} - ${detailsText}`
        });
      }
    });
    
  } catch (error) {
    console.error(`[greystar-${building.name}] Error:`, error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return listings;
}

/**
 * Scrapes NEMA building
 */
async function scrapeNEMA(building) {
  const listings = [];
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    await page.goto(building.url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // NEMA uses [data-unit] elements
    $('[data-unit], .availabilities-list__item').each((i, element) => {
      const $el = $(element);
      const text = $el.text();
      
      // Extract unit number
      const unitMatch = text.match(/#?(\d+[A-Z]?)/);
      const unitNumber = unitMatch ? unitMatch[1] : null;
      
      // Extract price
      const priceMatch = text.match(/\$([\d,]+)/);
      const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : 0;
      
      // Extract beds/baths
      const bedsMatch = text.match(/(\d+)\s*(?:bed|br|bedroom)/i);
      const beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
      const bathsMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:bath|ba|bathroom)/i);
      const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
      
      // Extract sqft
      const sqftMatch = text.match(/(\d+)\s*(?:sq|square)\s*(?:ft|feet)/i);
      const sqft = sqftMatch ? parseInt(sqftMatch[1]) : null;
      
      if (price > 0 || (beds > 0 && baths > 0)) {
        listings.push({
          buildingName: building.name,
          address: `${building.name}, SoMA, San Francisco`,
          unitNumber: unitNumber,
          price: price,
          beds: beds,
          baths: baths,
          sqft: sqft,
          availableDate: null,
          postedDate: new Date().toISOString().split('T')[0],
          link: building.searchUrl,
          images: [],
          amenities: [],
          description: `${building.name} - ${unitNumber || 'Unit'}`
        });
      }
    });
    
  } catch (error) {
    console.error(`[greystar-${building.name}] Error:`, error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return listings;
}

/**
 * Scrapes 855 Brannan building
 */
async function scrape855Brannan(building) {
  const listings = [];
  let browser = null;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36');
    
    await page.goto(building.url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Try to click search or wait for listings to load
    try {
      await page.click('a[href*="#/search"], button[data-toggle="search"]', { timeout: 5000 });
      await new Promise(resolve => setTimeout(resolve, 3000));
    } catch (e) {
      // Search button not found or already on search page
    }
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // 855 Brannan uses various structures - look for price patterns with bed/bath
    const bodyText = $('body').text();
    
    // Extract from JSON-LD if available
    $('script[type="application/ld+json"]').each((i, el) => {
      try {
        const jsonData = JSON.parse($(el).html());
        if (jsonData.offers && jsonData.offers.lowPrice) {
          const price = parseFloat(jsonData.offers.lowPrice);
          if (price > 1000) {
            listings.push({
              buildingName: building.name,
              address: `${building.name}, SoMA, San Francisco`,
              unitNumber: null,
              price: price,
              beds: 0,
              baths: 0,
              sqft: null,
              availableDate: null,
              postedDate: new Date().toISOString().split('T')[0],
              link: building.searchUrl,
              images: [],
              amenities: [],
              description: `${building.name} - Starting from $${price}`
            });
          }
        }
      } catch (e) {
        // Not valid JSON
      }
    });
    
    // Extract unique prices with bed/bath patterns
    const pricePatterns = bodyText.match(/\$([\d,]+).*?(\d+)\s*(?:bed|br).*?(\d+(?:\.\d+)?)\s*(?:bath|ba)/gi);
    if (pricePatterns) {
      pricePatterns.slice(0, 20).forEach((pattern, i) => {
        const priceMatch = pattern.match(/\$([\d,]+)/);
        const bedsMatch = pattern.match(/(\d+)\s*(?:bed|br)/i);
        const bathsMatch = pattern.match(/(\d+(?:\.\d+)?)\s*(?:bath|ba)/i);
        
        if (priceMatch && bedsMatch && bathsMatch) {
          const price = parseFloat(priceMatch[1].replace(/,/g, ''));
          const beds = parseInt(bedsMatch[1]);
          const baths = parseFloat(bathsMatch[1]);
          
          if (price > 1000 && price < 10000 && beds > 0) {
            const listingId = `greystar-${building.name.toLowerCase().replace(/\s+/g, '-')}-${price}-${beds}-${baths}`;
            listings.push({
              listingId: listingId,
              buildingName: building.name,
              address: `${building.name}, SoMA, San Francisco`,
              unitNumber: null,
              price: price,
              beds: beds,
              baths: baths,
              sqft: null,
              availableDate: null,
              postedDate: new Date().toISOString().split('T')[0],
              link: building.searchUrl,
              images: [],
              amenities: [],
              description: `${building.name} - ${beds} bed / ${baths} bath - $${price}`,
              status: 'active'
            });
          }
        }
      });
    }
    
    // Deduplicate by price/beds/baths
    const unique = [];
    const seen = new Set();
    listings.forEach(listing => {
      const key = `${listing.price}-${listing.beds}-${listing.baths}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(listing);
      }
    });
    
    return unique.slice(0, 10); // Limit to 10
    
  } catch (error) {
    console.error(`[greystar-${building.name}] Error:`, error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return listings;
}

/**
 * Scrapes a single Greystar building
 */
async function scrapeGreystarBuilding(building) {
  // Route to building-specific scraper
  if (building.name === 'Alchemy') {
    return await scrapeAlchemy(building);
  } else if (building.name === 'NEMA') {
    return await scrapeNEMA(building);
  } else if (building.name === '855 Brannan') {
    return await scrape855Brannan(building);
  }
  
  return [];
}

/**
 * Scrapes all Greystar buildings
 * @returns {Promise<Array>} Array of raw listings from all buildings
 */
export async function scrapeGreystar() {
  const allListings = [];
  
  for (const building of GREYSTAR_BUILDINGS) {
    console.log(`[greystar] Scraping ${building.name}...`);
    const listings = await scrapeGreystarBuilding(building);
    allListings.push(...listings);
    console.log(`[greystar] Collected ${listings.length} listings from ${building.name}`);
    
    // Rate limiting between buildings
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log(`[greystar] Total: ${allListings.length} listings collected`);
  return allListings;
}
