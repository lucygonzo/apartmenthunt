/**
 * RentSFNow scraper
 * Scrapes apartment listings from RentSFNow
 */

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

/**
 * Scrapes RentSFNow for apartment listings in Hayes Valley
 * @returns {Promise<Array>} Array of raw listings
 */
export async function scrapeRentSFNow() {
  const listings = [];
  let browser = null;
  
  try {
    // RentSFNow uses dynamic content, need Puppeteer
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    const url = 'https://www.rentsfnow.com/neighborhood/hayes-valley/';
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for carousel to load
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    // RentSFNow listings are in .slide containers with .apartment-name
    $('.slide').each((i, element) => {
      const $el = $(element);
      const $apartmentName = $el.find('.apartment-name');
      
      if ($apartmentName.length === 0) return; // Skip if no apartment name
      
      const apartmentName = $apartmentName.text().trim();
      if (!apartmentName) return;
      
      // Parse address and unit number from apartment name (e.g., "50 Laguna #206" or "462 Linden")
      const unitMatch = apartmentName.match(/#?\s*([a-z0-9-]+)$/i);
      const unitNumber = unitMatch ? unitMatch[1] : null;
      const buildingName = unitNumber ? apartmentName.replace(/#?\s*[a-z0-9-]+$/i, '').trim() : apartmentName;
      const address = apartmentName + ', Hayes Valley, San Francisco';
      
      // Extract price and specs from the <p> tag after apartment-name
      // Format: "1 Bed \\ 1 Bath \\ $3,195" or "Studio \\ 1 Bath \\ $2,695"
      const specsText = $el.find('p').text().trim();
      
      // Extract price
      const priceMatch = specsText.match(/\$\s*([\d,]+)/);
      const price = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : 0;
      
      // Extract beds (handle "Studio" as 0 beds)
      let beds = 0;
      if (/studio/i.test(specsText)) {
        beds = 0;
      } else {
        const bedsMatch = specsText.match(/(\d+)\s*(?:bed|br)/i);
        beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
      }
      
      // Extract baths
      const bathsMatch = specsText.match(/(\d+(?:\.\d+)?)\s*(?:bath|ba)/i);
      const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
      
      // Extract image from background-image style
      const imageDiv = $el.find('.veritasCarouselImage');
      const images = [];
      if (imageDiv.length > 0) {
        const style = imageDiv.attr('style') || '';
        const imageMatch = style.match(/url\(['"]?([^'"]+)['"]?\)/);
        if (imageMatch && imageMatch[1]) {
          images.push(imageMatch[1]);
        }
      }
      
      // Try to find a link (might be in parent or nearby)
      const link = $el.find('a').first().attr('href') || 
                   $el.closest('a').attr('href') || 
                   `https://www.rentsfnow.com/neighborhood/hayes-valley/`;
      
      const fullLink = link.startsWith('http') ? link : `https://www.rentsfnow.com${link}`;
      
      // Extract listing_id from URL or use apartment name as identifier
      let listingId = null;
      const urlMatch = fullLink.match(/\/([^\/]+)\/?$/);
      if (urlMatch) {
        listingId = `rentsfnow-${urlMatch[1]}`;
      } else {
        listingId = `rentsfnow-${apartmentName.toLowerCase().replace(/\s+/g, '-')}`;
      }
      
      if (price > 0) {
        listings.push({
          listingId: listingId,
          buildingName: buildingName,
          address: address,
          unitNumber: unitNumber,
          price: price,
          beds: beds,
          baths: baths,
          sqft: null, // Not available in carousel view
          availableDate: null,
          postedDate: new Date().toISOString().split('T')[0],
          link: fullLink,
          images: images,
          amenities: [],
          description: `Hayes Valley apartment: ${apartmentName}`,
          status: 'active' // Default to active
        });
      }
    });
    
  } catch (error) {
    console.error('Error scraping RentSFNow:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  console.log(`[rentsfnow] Collected ${listings.length} listings`);
  return listings;
}

