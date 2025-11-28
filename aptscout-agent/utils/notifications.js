/**
 * Notification utility for sending in-app notifications
 * Stores notifications in the scraper_notifications table
 */

import { createSupabaseClient } from './supabaseClient.js';

/**
 * Sends a notification to the scraper_notifications table
 * @param {string} type - Notification type: 'error', 'warning', or 'info'
 * @param {string|null} source - Source name (e.g., 'craigslist', 'zillow')
 * @param {string} message - Notification message
 * @param {Object|null} details - Additional details as JSONB object (error stack, counts, etc.)
 * @returns {Promise<Object|null>} The inserted notification or null on error
 */
export async function sendNotification(type, source, message, details = null) {
  const supabase = createSupabaseClient();
  
  // Validate type
  const validTypes = ['error', 'warning', 'info'];
  if (!validTypes.includes(type)) {
    console.error(`Invalid notification type: ${type}. Must be one of: ${validTypes.join(', ')}`);
    return null;
  }
  
  try {
    const { data, error } = await supabase
      .from('scraper_notifications')
      .insert({
        type,
        source: source || null,
        message,
        details: details || null,
        read: false
      })
      .select()
      .single();
    
    if (error) {
      console.error(`Failed to send notification: ${error.message}`);
      return null;
    }
    
    return data;
  } catch (error) {
    console.error(`Error sending notification: ${error.message}`);
    return null;
  }
}

/**
 * Sends an error notification
 * @param {string} source - Source name
 * @param {string} message - Error message
 * @param {Error|Object} error - Error object or details
 */
export async function sendErrorNotification(source, message, error = null) {
  const details = error ? {
    error: error.message || String(error),
    stack: error.stack || null,
    ...(error instanceof Error ? {} : error)
  } : null;
  
  return sendNotification('error', source, message, details);
}

/**
 * Sends a warning notification
 * @param {string} source - Source name
 * @param {string} message - Warning message
 * @param {Object|null} details - Additional details
 */
export async function sendWarningNotification(source, message, details = null) {
  return sendNotification('warning', source, message, details);
}

/**
 * Sends an info notification
 * @param {string} source - Source name
 * @param {string} message - Info message
 * @param {Object|null} details - Additional details (e.g., counts)
 */
export async function sendInfoNotification(source, message, details = null) {
  return sendNotification('info', source, message, details);
}

