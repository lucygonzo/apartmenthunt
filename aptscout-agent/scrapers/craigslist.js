/**
 * Craigslist scraper
 * Scrapes San Francisco → apartments → Hayes Valley section
 * Visits each listing page to extract comprehensive data including images
 */

import * as cheerio from 'cheerio';

/**
 * Helper function to extract floor level from unit number (e.g., "810" -> "8")
 * @param {string|null} unitNumber - Unit number string
 * @returns {string|null} Floor level as string or null
 */
function extractFloorLevel(unitNumber) {
  if (!unitNumber) return null;
  const match = unitNumber.match(/^(\d+)/);
  if (match) {
    const num = parseInt(match[1]);
    if (num >= 100) {
      return String(Math.floor(num / 100)); // Return as string since column is TEXT
    }
  }
  return null;
}

/**
 * Extracts detailed data from a single Craigslist listing page
 * @param {string} listingUrl - URL of the listing page
 * @returns {Promise<Object>} Detailed listing data
 */
async function extractListingDetails(listingUrl) {
  try {
    const response = await fetch(listingUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch listing page: ${response.statusText}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const details = {
      images: [],
      sqft: null,
      availableDate: null,
      utilities: null,
      amenities: [],
      description: '',
      buildingName: null,
      unitNumber: null,
      latitude: null,
      longitude: null,
      postedDate: null,
      // New fields for comprehensive extraction
      floorLevel: null,
      parkingAvailable: null, // boolean
      parkingCost: 0,
      amenityFee: 0,
      petRent: 0,
      utilityEstimate: 300, // Default $300 if not included
      deposit: null,
      leaseTerm: null,
      hasGym: false,
      inUnitLaundry: null, // boolean or null
      hasPool: false,
      hasRooftop: false,
      hasElevator: false,
      isPetFriendly: null, // boolean or null
      hasAc: false,
      hasHeat: false
    };
    
    // Extract images - get all img tags, filter out icons/logos
    $('img').each((i, img) => {
      const src = $(img).attr('src') || $(img).attr('data-src');
      if (src && 
          !src.includes('icon') && 
          !src.includes('logo') && 
          !src.includes('favicon') &&
          src.startsWith('http') &&
          !details.images.includes(src)) {
        // Prefer full-size images over thumbnails
        if (src.includes('600x450') || src.includes('1200x900')) {
          details.images.push(src);
        } else if (!src.includes('50x50') && !src.includes('300x300')) {
          details.images.push(src);
        }
      }
    });
    
    // Extract square footage from attributes - try multiple patterns
    $('.attrgroup span, .attrgroup b, .attrgroup').each((i, el) => {
      const text = $(el).text().trim();
      // Try various patterns: "333ft2", "333 sq ft", "333 square feet", etc.
      const sqftPatterns = [
        /(\d+)\s*ft2/i,
        /(\d+)\s*(?:sq|square)\s*(?:ft|feet|foot)/i,
        /(\d+)\s*sq\.?\s*ft\.?/i
      ];
      
      for (const pattern of sqftPatterns) {
        const match = text.match(pattern);
        if (match && !details.sqft) {
          details.sqft = parseInt(match[1]);
          break;
        }
      }
    });
    
    // Also check the title/price area for sqft
    if (!details.sqft) {
      const titleArea = $('.postingtitletext, .price').text();
      const sqftMatch = titleArea.match(/(\d+)\s*ft2|(\d+)\s*(?:sq|square)\s*(?:ft|feet)/i);
      if (sqftMatch) {
        details.sqft = parseInt(sqftMatch[1] || sqftMatch[2]);
      }
    }
    
    // Extract amenities from attributes
    const amenityKeywords = {
      'parking': ['parking', 'garage', 'car'],
      'laundry': ['laundry', 'washer', 'dryer'],
      'pets': ['pet', 'dog', 'cat', 'pets allowed'],
      'smoking': ['smoking', 'no smoking'],
      'elevator': ['elevator'],
      'dishwasher': ['dishwasher'],
      'air conditioning': ['air conditioning', 'ac', 'a/c'],
      'balcony': ['balcony', 'patio', 'deck']
    };
    
    $('.attrgroup span, .attrgroup b').each((i, el) => {
      const text = $(el).text().toLowerCase().trim();
      Object.entries(amenityKeywords).forEach(([amenity, keywords]) => {
        if (keywords.some(keyword => text.includes(keyword)) && !details.amenities.includes(amenity)) {
          details.amenities.push(amenity);
        }
      });
    });
    
    // Extract full description
    const postingBody = $('#postingbody, .postingbody');
    if (postingBody.length > 0) {
      details.description = postingBody.text().trim();
      
      // Try to extract available date from description
      const availablePatterns = [
        /available.*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
        /move[-\s]?in.*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
        /ready.*?(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
        /(\w+\s+\d{1,2},?\s+\d{4})/i, // "December 1, 2024"
      ];
      
      for (const pattern of availablePatterns) {
        const match = details.description.match(pattern);
        if (match) {
          try {
            const dateStr = match[1] || match[0];
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
              details.availableDate = date.toISOString().split('T')[0];
              break;
            }
          } catch (e) {
            // Date parsing failed, continue
          }
        }
      }
      
      // Extract utilities estimate
      if (/utilit(y|ies)[\s]*(included|included in rent)/i.test(details.description)) {
        details.utilityEstimate = 0;
        details.utilities = 'included';
      } else {
        const utilitiesPatterns = [
          /utilit(y|ies)[:\s]*(\$?\d+)/i,
          /utilit(y|ies)[\s]*approx[imately]*[\s]*(\$?\d+)/i,
          /(\$?\d+)[\s]*utilit(y|ies)/i,
        ];
        
        for (const pattern of utilitiesPatterns) {
          const match = details.description.match(pattern);
          if (match) {
            const utilText = match[2] || match[1];
            const utilAmount = parseInt(utilText.replace(/[^0-9]/g, ''));
            if (utilAmount > 0) {
              details.utilityEstimate = utilAmount;
              details.utilities = `$${utilAmount}`;
              break;
            }
          }
        }
        // Default to $300 if not mentioned and not included
        if (!details.utilities) {
          details.utilityEstimate = 300;
        }
      }
      
      // Extract parking info
      const parkingText = details.description.toLowerCase() + ' ' + $('.attrgroup').text().toLowerCase();
      if (parkingText.includes('garage') || parkingText.includes('parking')) {
        if (parkingText.includes('no parking') || parkingText.includes('parking not available')) {
          details.parkingAvailable = false;
          details.parkingCost = 0;
        } else if (parkingText.includes('garage')) {
          details.parkingAvailable = true;
          const costMatch = parkingText.match(/parking.*?\$(\d+)|garage.*?\$(\d+)/i);
          details.parkingCost = costMatch ? parseInt(costMatch[1] || costMatch[2]) : 0;
        } else {
          details.parkingAvailable = true; // Street parking
          details.parkingCost = 20; // Default $20/month for street
        }
      } else {
        details.parkingAvailable = false;
        details.parkingCost = 0;
      }
      
      // Extract amenity fee
      const amenityFeeMatch = details.description.match(/amenity.*?fee.*?\$(\d+)|community.*?fee.*?\$(\d+)|fee.*?\$(\d+)/i);
      if (amenityFeeMatch) {
        details.amenityFee = parseInt(amenityFeeMatch[1] || amenityFeeMatch[2] || amenityFeeMatch[3]);
      }
      
      // Extract pet rent
      const petRentMatch = details.description.match(/pet.*?rent.*?\$(\d+)|pet.*?fee.*?\$(\d+)|pet.*?\$(\d+)/i);
      if (petRentMatch) {
        details.petRent = parseInt(petRentMatch[1] || petRentMatch[2] || petRentMatch[3]);
      }
      
      // Extract deposit
      const depositMatch = details.description.match(/deposit.*?\$(\d+)|security.*?deposit.*?\$(\d+)|security.*?\$(\d+)/i);
      if (depositMatch) {
        details.deposit = parseInt(depositMatch[1] || depositMatch[2] || depositMatch[3]);
      }
      
      // Extract lease term (in months)
      const leaseMatch = details.description.match(/(\d+)\s*(?:month|mo\.?)/i);
      if (leaseMatch) {
        details.leaseTerm = parseInt(leaseMatch[1]);
      }
      
      // Extract boolean amenities
      details.hasGym = /gym|fitness|workout/i.test(details.description);
      details.hasPool = /pool/i.test(details.description);
      details.hasRooftop = /rooftop|roof.*?deck|roof.*?terrace/i.test(details.description);
      details.hasElevator = /elevator/i.test(details.description);
      details.hasAc = /air\s*conditioning|a\/c|ac\b/i.test(details.description);
      details.hasHeat = /heat|heating/i.test(details.description);
      
      // In-unit laundry (boolean or null)
      if (/in[-\s]?unit.*?laundry|washer.*?dryer.*?in.*?unit/i.test(details.description)) {
        details.inUnitLaundry = true;
      } else if (/laundry.*?in.*?bldg|laundry.*?in.*?building|laundry.*?on.*?site/i.test(details.description)) {
        details.inUnitLaundry = false;
      } else {
        details.inUnitLaundry = null; // Not mentioned
      }
      
      // Pet friendly (boolean or null)
      if (/pet.*?friendly|pets.*?allowed|dogs.*?ok|cats.*?ok/i.test(details.description)) {
        details.isPetFriendly = true;
      } else if (/no.*?pet|pet.*?not.*?allowed|no.*?dog|no.*?cat/i.test(details.description)) {
        details.isPetFriendly = false;
      } else {
        details.isPetFriendly = null; // Not mentioned
      }
    }
    
    // Extract address and unit number from JSON-LD or page
    const jsonScript = $('script[type="application/ld+json"]').filter((i, el) => {
      try {
        const data = JSON.parse($(el).html());
        return data['@type'] === 'Apartment';
      } catch (e) {
        return false;
      }
    }).first();
    
    if (jsonScript.length > 0) {
      try {
        const jsonData = JSON.parse(jsonScript.html());
        if (jsonData.address && jsonData.address.streetAddress) {
          const streetAddr = jsonData.address.streetAddress;
          // Extract unit number (e.g., "15 HERMANN #305" -> unit "#305" or "305")
          const unitMatch = streetAddr.match(/#?\s*([a-z0-9-]+)$/i);
          if (unitMatch) {
            details.unitNumber = unitMatch[1];
            details.buildingName = streetAddr.replace(/#?\s*[a-z0-9-]+$/i, '').trim();
          } else {
            details.buildingName = streetAddr;
          }
        }
        details.latitude = jsonData.latitude ? parseFloat(jsonData.latitude) : null;
        details.longitude = jsonData.longitude ? parseFloat(jsonData.longitude) : null;
      } catch (e) {
        // JSON parsing failed
      }
    }
    
    // Extract posted date
    const postedMatch = html.match(/posted[:\s]*(\d{4}-\d{2}-\d{2})/i);
    if (postedMatch) {
      details.postedDate = postedMatch[1];
    }
    
    // Rate limiting delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return details;
  } catch (error) {
    console.error(`Error extracting details from ${listingUrl}:`, error.message);
    // Return empty details on error, but don't fail the whole scrape
    return {
      images: [],
      sqft: null,
      availableDate: null,
      utilities: null,
      amenities: [],
      description: '',
      buildingName: null,
      unitNumber: null,
      latitude: null,
      longitude: null,
      postedDate: null,
      floorLevel: null,
      parkingAvailable: null,
      parkingCost: 0,
      amenityFee: 0,
      petRent: 0,
      utilityEstimate: 300,
      deposit: null,
      leaseTerm: null,
      hasGym: false,
      inUnitLaundry: null,
      hasPool: false,
      hasRooftop: false,
      hasElevator: false,
      isPetFriendly: null,
      hasAc: false,
      hasHeat: false
    };
  }
}

/**
 * Scrapes Craigslist for Hayes Valley apartment listings
 * @returns {Promise<Array>} Array of raw listings with full details
 */
export async function scrapeCraigslist() {
  const listings = [];
  
  try {
    // Craigslist SF apartments URL - filter for Hayes Valley area
    const url = 'https://sfbay.craigslist.org/search/sfc/apa?query=hayes+valley&availabilityMode=0&sale_date=all+dates';
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch Craigslist: ${response.statusText}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Extract JSON-LD data for additional listing details
    let jsonData = null;
    const jsonScript = $('script[type="application/ld+json"]#ld_searchpage_results').html();
    if (jsonScript) {
      try {
        jsonData = JSON.parse(jsonScript);
      } catch (e) {
        // JSON parsing failed, continue without it
      }
    }
    
    // Create a map of JSON data by position for quick lookup
    const jsonMap = new Map();
    if (jsonData && jsonData.itemListElement) {
      jsonData.itemListElement.forEach(item => {
        if (item.item && item.position) {
          jsonMap.set(parseInt(item.position), item.item);
        }
      });
    }
    
    // Get all listing links from search results
    const listingLinks = [];
    $('li.cl-static-search-result').each((i, element) => {
      const $el = $(element);
      const link = $el.find('a').attr('href') || '';
      const fullLink = link.startsWith('http') ? link : `https://sfbay.craigslist.org${link}`;
      const title = $el.find('.title').text().trim();
      const priceText = $el.find('.price').text().trim();
      const price = parseFloat(priceText.replace(/[^0-9.]/g, '')) || 0;
      
      if (price > 0 && fullLink) {
        listingLinks.push({
          link: fullLink,
          title,
          price,
          index: i,
          jsonItem: jsonMap.get(i)
        });
      }
    });
    
    console.log(`[craigslist] Found ${listingLinks.length} listings, extracting details from pages...`);
    
    // Visit each listing page to extract full details
    for (let i = 0; i < listingLinks.length; i++) {
      const listingInfo = listingLinks[i];
      const details = await extractListingDetails(listingInfo.link);
      
      // Get basic info from list view
      const jsonItem = listingInfo.jsonItem;
      let beds = 0;
      let baths = 0;
      let address = listingInfo.title;
      let latitude = details.latitude;
      let longitude = details.longitude;
      
      if (jsonItem) {
        beds = jsonItem.numberOfBedrooms || 0;
        baths = jsonItem.numberOfBathroomsTotal || 0;
        if (jsonItem.address && jsonItem.address.streetAddress) {
          address = jsonItem.address.streetAddress;
        } else if (jsonItem.name) {
          address = jsonItem.name;
        }
        if (!latitude) latitude = jsonItem.latitude ? parseFloat(jsonItem.latitude) : null;
        if (!longitude) longitude = jsonItem.longitude ? parseFloat(jsonItem.longitude) : null;
      }
      
      // Fallback: parse beds/baths from title if not in JSON
      if (beds === 0 || baths === 0) {
        const bedsMatch = listingInfo.title.match(/(\d+)\s*(?:be|bed|bedroom|br)\b/i);
        beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
        const bathsMatch = listingInfo.title.match(/(\d+)\s*(?:ba|bath|bathroom)\b/i);
        baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
      }
      
      // Use building name and unit number from details if available
      const buildingName = details.buildingName || null;
      const unitNumber = details.unitNumber || null;
      
      // Extract floor level from unit number
      const floorLevel = extractFloorLevel(unitNumber);
      
      // Extract address if not already set
      if (!address || address === listingInfo.title) {
        const streetMatch = listingInfo.title.match(/(\d+\s+[\w\s]+(?:st|street|ave|avenue|rd|road|blvd|boulevard|way|pl|place))/i);
        if (streetMatch) {
          address = streetMatch[1];
        } else {
          address = listingInfo.title;
        }
      }
      
      // Extract listing_id from URL (Craigslist post ID)
      // Format: https://sfbay.craigslist.org/.../1234567890.html
      let listingId = null;
      const postIdMatch = listingInfo.link.match(/(\d+)\.html$/);
      if (postIdMatch) {
        listingId = `craigslist-${postIdMatch[1]}`;
      }
      
      // Extract dog breed restrictions from description if mentioned
      let dogBreedRestrictions = null;
      const descLower = (details.description || '').toLowerCase();
      if (/dog|pet/i.test(descLower)) {
        const breedMatch = descLower.match(/(?:no|not|restricted|banned).*?(?:pit|bully|rottweiler|doberman|german\s+shepherd|gsd|chow|akita|husky|malamute)/i);
        if (breedMatch) {
          dogBreedRestrictions = 'Restricted breeds may apply';
        }
      }
      
      const listing = {
        listingId: listingId,
        buildingName: buildingName,
        address: address,
        unitNumber: unitNumber,
        price: listingInfo.price,
        beds: beds,
        baths: baths,
        sqft: details.sqft,
        availableDate: details.availableDate,
        postedDate: details.postedDate || new Date().toISOString().split('T')[0],
        link: listingInfo.link,
        images: details.images,
        amenities: details.amenities,
        description: details.description || listingInfo.title,
        utilities: details.utilities,
        latitude: latitude,
        longitude: longitude,
        status: 'active', // Default to active for new listings
        // New comprehensive fields
        floorLevel: floorLevel || details.floorLevel,
        parkingAvailable: details.parkingAvailable,
        parkingCost: details.parkingCost,
        amenityFee: details.amenityFee,
        petRent: details.petRent,
        utilityEstimate: details.utilityEstimate,
        deposit: details.deposit,
        leaseTerm: details.leaseTerm,
        hasGym: details.hasGym,
        inUnitLaundry: details.inUnitLaundry,
        hasPool: details.hasPool,
        hasRooftop: details.hasRooftop,
        hasElevator: details.hasElevator,
        isPetFriendly: details.isPetFriendly,
        dogBreedRestrictions: dogBreedRestrictions,
        hasAc: details.hasAc,
        hasHeat: details.hasHeat
      };
      
      listings.push(listing);
      
      // Progress logging
      if ((i + 1) % 10 === 0) {
        console.log(`[craigslist] Processed ${i + 1}/${listingLinks.length} listings...`);
      }
    }
    
  } catch (error) {
    console.error('Error scraping Craigslist:', error);
    throw error;
  }
  
  return listings;
}
