/**
 * Check the actual database schema
 */

import { createSupabaseClient } from './utils/supabaseClient.js';

const supabase = createSupabaseClient();

console.log('Checking apartments table schema...\n');

// Try to query the table structure by attempting a select with limit 0
// This will fail if table doesn't exist, but will show us the error
try {
  const { data, error } = await supabase
    .from('apartments')
    .select('*')
    .limit(0);
  
  if (error) {
    console.error('Error querying apartments table:');
    console.error('Code:', error.code);
    console.error('Message:', error.message);
    console.error('Details:', error.details);
    console.error('Hint:', error.hint);
  } else {
    console.log('✅ Table exists and is accessible');
    console.log('Sample query successful');
  }
} catch (err) {
  console.error('Exception:', err);
}

// Try to insert a test record WITH images column
console.log('\n---\nAttempting test insert WITH images column...\n');

const testRecordWithImages = {
  id: 'test-check-schema-images',
  source: 'test',
  link: 'https://test.com',
  address: 'Test Address',
  neighborhood: 'Test',
  price: 1000,
  unit_type: '1br',
  move_in_date: '2025-12-01',
  images: [],
  status: 'new',
  unavailable: false
};

try {
  const { data, error } = await supabase
    .from('apartments')
    .insert(testRecordWithImages)
    .select();
  
  if (error) {
    console.error('❌ Insert WITH images column failed:');
    console.error('Code:', error.code);
    console.error('Message:', error.message);
    console.error('Details:', error.details);
    console.error('Hint:', error.hint);
    
    // Try without images column
    console.log('\n---\nTrying insert WITHOUT images column...\n');
    const testRecordWithoutImages = { ...testRecordWithImages };
    delete testRecordWithoutImages.images;
    delete testRecordWithoutImages.id; // Use different ID
    testRecordWithoutImages.id = 'test-check-schema-no-images';
    
    const { data: data2, error: error2 } = await supabase
      .from('apartments')
      .insert(testRecordWithoutImages)
      .select();
    
    if (error2) {
      console.error('❌ Error without images:');
      console.error('Code:', error2.code);
      console.error('Message:', error2.message);
    } else {
      console.log('✅ Insert WITHOUT images column succeeded');
      // Clean up
      await supabase.from('apartments').delete().eq('id', 'test-check-schema-no-images');
    }
  } else {
    console.log('✅ Test insert WITH images column successful');
    // Clean up test record
    await supabase.from('apartments').delete().eq('id', 'test-check-schema-images');
  }
} catch (err) {
  console.error('Exception:', err);
}

// Try to get table info via RPC or information_schema if possible
console.log('\n---\nChecking if we can query table structure...\n');

try {
  // Try to get one existing record to see structure
  const { data: existing, error: existingError } = await supabase
    .from('apartments')
    .select('*')
    .limit(1);
  
  if (existingError) {
    console.error('Error fetching existing record:', existingError.message);
  } else if (existing && existing.length > 0) {
    console.log('✅ Found existing record. Columns:', Object.keys(existing[0]));
    console.log('Sample record structure:', JSON.stringify(existing[0], null, 2));
  } else {
    console.log('No existing records found, but table exists');
  }
} catch (err) {
  console.error('Exception:', err);
}

