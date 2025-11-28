/**
 * Walk Score API integration
 * Fetches walk score, transit score, and bike score for a given location
 * Requires WALK_SCORE_API_KEY in environment variables
 */

/**
 * Fetches walk score, transit score, and bike score for a given latitude and longitude
 * @param {number} latitude 
 * @param {number} longitude 
 * @param {string} address 
 * @returns {Promise<Object>} Object with walkScore, transitScore, bikeScore
 */
export async function getWalkScores(latitude, longitude, address) {
  if (!latitude || !longitude) {
    return { walkScore: null, transitScore: null, bikeScore: null };
  }
  
  const apiKey = process.env.WALK_SCORE_API_KEY;
  if (!apiKey) {
    // Silently skip if API key not set
    return { walkScore: null, transitScore: null, bikeScore: null };
  }
  
  try {
    const url = `https://api.walkscore.com/score?format=json&lat=${latitude}&lon=${longitude}&address=${encodeURIComponent(address || '')}&wsapikey=${apiKey}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      return { walkScore: null, transitScore: null, bikeScore: null };
    }
    
    const data = await response.json();
    return {
      walkScore: data.walkscore || null,
      transitScore: data.transit?.score || null,
      bikeScore: data.bike?.score || null
    };
  } catch (error) {
    console.error('Error fetching walk scores:', error);
    return { walkScore: null, transitScore: null, bikeScore: null };
  }
}

