/**
 * Distance Calculation Utilities
 * Calculates distance to nearest BART and Muni Metro stations in meters
 */

/**
 * Haversine formula to calculate distance between two coordinates in meters
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in meters
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * BART stations in San Francisco (relevant to Hayes Valley area)
 * Coordinates: [latitude, longitude]
 */
const BART_STATIONS = [
  { name: 'Civic Center', coords: [37.7795, -122.4138] },
  { name: 'Powell Street', coords: [37.7849, -122.4094] },
  { name: 'Montgomery Street', coords: [37.7894, -122.4012] },
  { name: 'Embarcadero', coords: [37.7929, -122.3969] },
  { name: '16th Street Mission', coords: [37.7650, -122.4194] },
  { name: '24th Street Mission', coords: [37.7524, -122.4181] }
];

/**
 * Muni Metro stations in San Francisco (relevant to Hayes Valley area)
 * Coordinates: [latitude, longitude]
 */
const MUNI_METRO_STATIONS = [
  { name: 'Van Ness', coords: [37.7793, -122.4192] },
  { name: 'Civic Center', coords: [37.7795, -122.4138] },
  { name: 'Powell Street', coords: [37.7849, -122.4094] },
  { name: 'Montgomery Street', coords: [37.7894, -122.4012] },
  { name: 'Embarcadero', coords: [37.7929, -122.3969] },
  { name: 'Church', coords: [37.7650, -122.4290] },
  { name: 'Castro', coords: [37.7609, -122.4350] }
];

/**
 * Finds the nearest BART station to given coordinates
 * @param {number} latitude - Listing latitude
 * @param {number} longitude - Listing longitude
 * @returns {Object|null} {nearest_bart: string, bart_distance_meters: number} or null
 */
export function findNearestBartStation(latitude, longitude) {
  if (!latitude || !longitude) {
    return null;
  }
  
  // Validate coordinates are in San Francisco area
  if (latitude < 37.7 || latitude > 37.8 || longitude < -122.5 || longitude > -122.3) {
    console.warn(`[distance] Coordinates out of SF bounds: ${latitude}, ${longitude}`);
    return null;
  }
  
  let nearest = null;
  let minDistance = Infinity;
  
  for (const station of BART_STATIONS) {
    const distance = haversineDistance(
      latitude,
      longitude,
      station.coords[0],
      station.coords[1]
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearest = {
        nearest_bart: station.name,
        bart_distance_meters: Math.round(distance) // Round to nearest meter
      };
    }
  }
  
  return nearest;
}

/**
 * Finds the nearest Muni Metro station to given coordinates
 * @param {number} latitude - Listing latitude
 * @param {number} longitude - Listing longitude
 * @returns {Object|null} {nearest_muni: string, muni_distance_meters: number} or null
 */
export function findNearestMuniMetroStation(latitude, longitude) {
  if (!latitude || !longitude) {
    return null;
  }
  
  // Validate coordinates are in San Francisco area
  if (latitude < 37.7 || latitude > 37.8 || longitude < -122.5 || longitude > -122.3) {
    console.warn(`[distance] Coordinates out of SF bounds: ${latitude}, ${longitude}`);
    return null;
  }
  
  let nearest = null;
  let minDistance = Infinity;
  
  for (const station of MUNI_METRO_STATIONS) {
    const distance = haversineDistance(
      latitude,
      longitude,
      station.coords[0],
      station.coords[1]
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearest = {
        nearest_muni: station.name,
        muni_distance_meters: Math.round(distance) // Round to nearest meter
      };
    }
  }
  
  return nearest;
}

/**
 * Calculates distances to both BART and Muni Metro stations
 * @param {number} latitude - Listing latitude
 * @param {number} longitude - Listing longitude
 * @returns {Object} {nearest_bart, bart_distance_meters, nearest_muni, muni_distance_meters}
 */
export function calculateTransitDistances(latitude, longitude) {
  const bart = findNearestBartStation(latitude, longitude);
  const muni = findNearestMuniMetroStation(latitude, longitude);
  
  return {
    nearest_bart: bart?.nearest_bart || null,
    bart_distance_meters: bart?.bart_distance_meters || null,
    nearest_muni: muni?.nearest_muni || null,
    muni_distance_meters: muni?.muni_distance_meters || null
  };
}

