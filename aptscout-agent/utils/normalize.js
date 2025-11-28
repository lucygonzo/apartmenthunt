/**
 * Normalization utilities for apartment listings
 * Handles building name normalization, address parsing, parking logic,
 * status mapping, keywords extraction, and image cleanup
 */

/**
 * Normalizes a building name:
 * - lowercase
 * - replace spaces with hyphens
 * - remove punctuation
 * - strip suffixes like "apartments", "apartment homes", "by greystar"
 * - if ambiguous, fallback to normalized street address
 */
export function normalizeBuildingName(buildingName) {
  if (!buildingName) return null;
  
  let normalized = buildingName
    .toLowerCase()
    .trim();
  
  // Remove suffixes: "apartments", "apartment homes", "by greystar", "by [company]", etc.
  normalized = normalized.replace(/\s+(apartments?|apartment\s+homes?|condos?|residences?)\s*$/i, '');
  normalized = normalized.replace(/\s+by\s+[\w\s]+$/i, '');
  
  // Replace spaces with hyphens
  normalized = normalized.replace(/\s+/g, '-');
  
  // Remove punctuation except hyphens
  normalized = normalized.replace(/[^\w-]/g, '');
  
  // Remove multiple consecutive hyphens
  normalized = normalized.replace(/-+/g, '-');
  
  // Remove leading/trailing hyphens
  normalized = normalized.replace(/^-+|-+$/g, '');
  
  return normalized || null;
}

/**
 * Normalizes an address for ID building (street address only, no unit)
 */
export function normalizeAddress(address) {
  if (!address) return 'unknown';
  
  // Remove unit numbers for normalization
  let streetAddress = address
    .replace(/#\s*\d+[A-Z]?/i, '')
    .replace(/unit\s*\d+[A-Z]?/i, '')
    .replace(/apt\s*\d+[A-Z]?/i, '')
    .replace(/suite\s*\d+[A-Z]?/i, '')
    .replace(/-\s*\d+[A-Z]?/i, '')
    .trim();
  
  return streetAddress
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Parses address into street_address and unit_number
 * @param {string} address - Full address string
 * @returns {Object} {street_address: string, unit_number: string|null}
 */
export function parseAddress(address) {
  if (!address) return { street_address: '', unit_number: null };
  
  // Patterns: "#xxx", "Unit xxx", "Apt xxx", "-xxx", "Suite xxx"
  const unitPatterns = [
    /#\s*(\d+[A-Z]?)/i,
    /unit\s*(\d+[A-Z]?)/i,
    /apt\s*(\d+[A-Z]?)/i,
    /suite\s*(\d+[A-Z]?)/i,
    /-\s*(\d+[A-Z]?)/i
  ];
  
  let unitNumber = null;
  let streetAddress = address.trim();
  
  for (const pattern of unitPatterns) {
    const match = address.match(pattern);
    if (match) {
      unitNumber = match[1];
      streetAddress = address.replace(pattern, '').trim();
      break;
    }
  }
  
  return {
    street_address: streetAddress,
    unit_number: unitNumber
  };
}

/**
 * Extracts floor level from unit number
 * @param {string|null} unitNumber - Unit number string
 * @returns {string|null} Floor level as string or null
 */
export function extractFloorLevel(unitNumber) {
  if (!unitNumber) return null;
  
  const match = unitNumber.match(/^(\d+)/);
  if (match) {
    const num = parseInt(match[1]);
    if (num >= 100) {
      return String(Math.floor(num / 100)); // Unit 302 → floor 3, Unit 1005 → floor 10
    }
  }
  return null;
}

/**
 * Parses unit type from raw text (e.g., "1x1", "2BR/2BA", "Studio")
 * @param {string} text - Raw unit type text
 * @returns {Object} {beds: number, baths: number}
 */
export function parseUnitType(text) {
  if (!text) return { beds: 0, baths: 0 };
  
  const textLower = text.toLowerCase();
  
  // Studio
  if (/studio/i.test(textLower)) {
    return { beds: 0, baths: 1 };
  }
  
  // Patterns: "1x1", "2BR/2BA", "2 bed / 2 bath", etc.
  const bedsMatch = textLower.match(/(\d+)\s*(?:bed|br|x|bedroom)/);
  const bathsMatch = textLower.match(/(\d+(?:\.\d+)?)\s*(?:bath|ba|bathroom)/);
  
  const beds = bedsMatch ? parseInt(bedsMatch[1]) : 0;
  const baths = bathsMatch ? parseFloat(bathsMatch[1]) : 0;
  
  return { beds, baths };
}

/**
 * Normalizes parking information to canonical parking_type and parking_cost
 * @param {boolean|null} parkingAvailable - Raw parking available boolean
 * @param {number|null} parkingCost - Raw parking cost
 * @param {string} description - Listing description for text analysis
 * @returns {Object} {parking_type: string, parking_cost: number|null}
 */
export function normalizeParking(parkingAvailable, parkingCost, description = '') {
  const descLower = (description || '').toLowerCase();
  
  // Check description for parking mentions
  const hasStreetParking = /street\s+parking/i.test(descLower);
  const hasGarage = /garage|covered\s+parking|indoor\s+parking/i.test(descLower);
  
  // If garage mentioned with cost
  if (hasGarage && parkingCost && parkingCost > 0) {
    return {
      parking_type: 'garage',
      parking_cost: parkingCost
    };
  }
  
  // If garage mentioned but no cost
  if (hasGarage) {
    return {
      parking_type: 'garage',
      parking_cost: null
    };
  }
  
  // If street parking mentioned
  if (hasStreetParking) {
    return {
      parking_type: 'street',
      parking_cost: 20 // Default street parking cost
    };
  }
  
  // If parkingAvailable is true but no details
  if (parkingAvailable === true) {
    if (parkingCost && parkingCost > 0) {
      return {
        parking_type: 'garage',
        parking_cost: parkingCost
      };
    }
    return {
      parking_type: 'street',
      parking_cost: 20
    };
  }
  
  // Default: unknown
  return {
    parking_type: 'unknown',
    parking_cost: 50 // Assume street spillover cost
  };
}

/**
 * Normalizes status to canonical values
 * @param {string|null|undefined} rawStatus - Raw status from scraper
 * @returns {string} Canonical status value
 */
export function normalizeStatus(rawStatus) {
  if (!rawStatus) return 'unknown';
  
  const statusLower = String(rawStatus).toLowerCase().trim();
  
  // Map to canonical values
  if (['available', 'active', 'now', 'available now'].includes(statusLower)) {
    return 'active';
  }
  
  if (['unavailable', 'not available', 'unavailable'].includes(statusLower)) {
    return 'unavailable';
  }
  
  if (['pending', 'coming soon', 'pending approval'].includes(statusLower)) {
    return 'pending';
  }
  
  if (['leased', 'rented', 'taken', 'sold'].includes(statusLower)) {
    return 'leased';
  }
  
  if (['removed', 'deleted', 'expired'].includes(statusLower)) {
    return 'removed';
  }
  
  return 'unknown';
}

/**
 * Extracts and merges keywords from description, tags, and features
 * @param {string} description - Listing description
 * @param {string[]} amenities - Amenities array
 * @param {Object} features - Feature booleans (hasGym, inUnitLaundry, etc.)
 * @returns {string[]} Top 10 keywords by relevance
 */
export function extractKeywords(description = '', amenities = [], features = {}) {
  const keywords = new Set();
  
  // Extract from description (common apartment terms)
  const descLower = description.toLowerCase();
  const descKeywords = [
    'modern', 'renovated', 'updated', 'luxury', 'spacious', 'bright', 'sunny',
    'hardwood', 'granite', 'stainless', 'dishwasher', 'washer', 'dryer',
    'balcony', 'patio', 'deck', 'view', 'quiet', 'safe', 'walkable',
    'transit', 'parking', 'storage', 'closet', 'fireplace', 'high ceilings'
  ];
  
  descKeywords.forEach(keyword => {
    if (descLower.includes(keyword)) {
      keywords.add(keyword);
    }
  });
  
  // Add amenities as keywords
  amenities.forEach(amenity => {
    if (amenity && typeof amenity === 'string') {
      keywords.add(amenity.toLowerCase().trim());
    }
  });
  
  // Add feature-based keywords
  if (features.hasGym) keywords.add('gym');
  if (features.hasPool) keywords.add('pool');
  if (features.hasRooftop) keywords.add('rooftop');
  if (features.hasElevator) keywords.add('elevator');
  if (features.inUnitLaundry) keywords.add('in-unit laundry');
  if (features.isPetFriendly) keywords.add('pet friendly');
  if (features.hasAc) keywords.add('air conditioning');
  if (features.hasHeat) keywords.add('heat');
  
  // Return top 10 (limit to most relevant)
  return Array.from(keywords).slice(0, 10);
}

/**
 * Cleans and normalizes image URLs
 * @param {string[]} images - Raw image URLs
 * @returns {Object} {image_urls: string[], thumbnail: string|null}
 */
export function normalizeImages(images = []) {
  if (!Array.isArray(images) || images.length === 0) {
    return { image_urls: [], thumbnail: null };
  }
  
  // Filter out icons, logos, favicons
  const cleanImages = images
    .filter(url => {
      if (!url || typeof url !== 'string') return false;
      const urlLower = url.toLowerCase();
      return !urlLower.includes('icon') &&
             !urlLower.includes('logo') &&
             !urlLower.includes('favicon') &&
             url.startsWith('http');
    })
    .map(url => {
      // Prefer full-size images over thumbnails
      // Replace thumbnail sizes with full-size if possible
      return url
        .replace(/50x50|100x100|300x300/i, '1200x900')
        .replace(/600x450/i, '1200x900');
    })
    .filter((url, index, self) => self.indexOf(url) === index); // Remove duplicates
  
  return {
    image_urls: cleanImages,
    thumbnail: cleanImages.length > 0 ? cleanImages[0] : null
  };
}

/**
 * Checks if an address is in Hayes Valley
 * Uses both keyword matching and coordinate bounds
 */
export function isInHayesValley(address, latitude, longitude) {
  if (!address) return false;
  
  const addressLower = address.toLowerCase();
  
  // Keyword matching
  const hayesKeywords = ['hayes', 'hayes valley', 'hayes st', 'hayes street'];
  const hasKeyword = hayesKeywords.some(keyword => addressLower.includes(keyword));
  
  // Coordinate bounds for Hayes Valley, San Francisco
  // Approximate bounds: 37.77-37.78 lat, -122.43 to -122.41 lng
  const inBounds = latitude && longitude &&
    latitude >= 37.77 && latitude <= 37.78 &&
    longitude >= -122.43 && longitude <= -122.41;
  
  return hasKeyword || inBounds;
}

/**
 * Applies price filtering rules
 * - 2-3 bedrooms: keep if price <= 6000
 * - studio/1bd: keep if price <= 4250
 */
export function passesPriceFilter(price, beds) {
  if (!price || price <= 0) return false;
  
  const numBeds = beds || 0;
  
  if (numBeds >= 2 && numBeds <= 3) {
    return price <= 6000;
  }
  
  // Studio (0 beds) or 1 bedroom
  if (numBeds <= 1) {
    return price <= 4250;
  }
  
  // More than 3 bedrooms - filter out
  return false;
}

/**
 * Normalizes a raw listing and applies filters
 * @param {Object} rawListing - Raw listing from scraper
 * @param {string} source - Source name
 * @returns {Object|null} Normalized listing or null if filtered out
 */
export function normalizeListing(rawListing, source) {
  const {
    buildingName,
    address,
    unitNumber,
    price,
    beds,
    baths,
    sqft,
    availableDate,
    moveInDate, // Support both field names
    postedDate,
    link,
    images,
    amenities,
    description,
    utilities,
    latitude,
    longitude,
    listingId, // Scraper identifier
    // Parking fields
    parkingAvailable,
    parkingCost,
    // Cost fields
    amenityFee,
    petRent,
    utilityEstimate,
    deposit,
    leaseTerm,
    // Feature fields
    hasGym,
    inUnitLaundry,
    hasPool,
    hasRooftop,
    hasElevator,
    isPetFriendly,
    dogBreedRestrictions,
    hasAc,
    hasHeat,
    // Status
    status: rawStatus
  } = rawListing;
  
  // Parse address
  const addressParts = parseAddress(address || '');
  const streetAddress = addressParts.street_address || address || '';
  const parsedUnitNumber = unitNumber || addressParts.unit_number || null;
  
  // Normalize building name (fallback to street address if ambiguous)
  let normalizedBuildingName = normalizeBuildingName(buildingName);
  if (!normalizedBuildingName && streetAddress) {
    normalizedBuildingName = normalizeAddress(streetAddress);
  }
  
  // Extract floor level
  const floorLevel = extractFloorLevel(parsedUnitNumber);
  
  // Normalize unit type (parse beds/baths if not provided)
  let normalizedBeds = beds;
  let normalizedBaths = baths;
  if ((!normalizedBeds || !normalizedBaths) && description) {
    const parsed = parseUnitType(description);
    normalizedBeds = normalizedBeds || parsed.beds;
    normalizedBaths = normalizedBaths || parsed.baths;
  }
  
  // Normalize parking
  const parking = normalizeParking(parkingAvailable, parkingCost, description);
  
  // Normalize status
  const status = normalizeStatus(rawStatus);
  
  // Normalize images
  const imageData = normalizeImages(images);
  
  // Extract keywords
  const keywords = extractKeywords(description, amenities, {
    hasGym,
    hasPool,
    hasRooftop,
    hasElevator,
    inUnitLaundry,
    isPetFriendly,
    hasAc,
    hasHeat
  });
  
  // Normalize available date (support both field names)
  const availableDateNormalized = availableDate || moveInDate || null;
  
  // Apply location filter (Hayes Valley only)
  if (!isInHayesValley(streetAddress, latitude, longitude)) {
    return null;
  }
  
  // Apply price filter
  if (!passesPriceFilter(price, normalizedBeds)) {
    return null;
  }
  
  // Return canonical structure
  return {
    // Core fields
    listing_id: listingId || null,
    building_name: normalizedBuildingName,
    address: streetAddress,
    original_address: address || streetAddress,
    unit_number: parsedUnitNumber,
    // Unit details
    beds: normalizedBeds || 0,
    baths: normalizedBaths || 0,
    sqft: sqft || null,
    floor_level: floorLevel,
    // Pricing
    price,
    parking_type: parking.parking_type,
    parking_cost: parking.parking_cost,
    amenity_fee: amenityFee || 0,
    pet_rent: petRent || 0,
    utility_estimate: utilityEstimate !== undefined ? utilityEstimate : 300,
    deposit: deposit || null,
    lease_term: leaseTerm || null,
    // Dates
    available_date: availableDateNormalized,
    posted_date: postedDate || null,
    // Location
    latitude: latitude || null,
    longitude: longitude || null,
    // Status
    status,
    // Features
    has_gym: hasGym || false,
    in_unit_laundry: inUnitLaundry !== undefined ? inUnitLaundry : null,
    has_pool: hasPool || false,
    has_rooftop: hasRooftop || false,
    has_elevator: hasElevator || false,
    is_pet_friendly: isPetFriendly !== undefined ? isPetFriendly : null,
    dog_breed_restrictions: dogBreedRestrictions || null,
    has_ac: hasAc || false,
    has_heat: hasHeat || false,
    // Media
    image_urls: imageData.image_urls,
    thumbnail: imageData.thumbnail,
    // Text
    description: description || '',
    amenities: Array.isArray(amenities) ? amenities : [],
    keywords,
    // Metadata
    link,
    source
  };
}
