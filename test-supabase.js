
import { supabase } from './supabase.js';

async function testConnection() {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .limit(1);

  if (error) {
    console.error('❌ Supabase connection failed:', error.message);
    return;
  }

  console.log('✅ Supabase connected successfully!');
  console.log('Items table is accessible.');
  console.log('Data:', data);
}

testConnection();
