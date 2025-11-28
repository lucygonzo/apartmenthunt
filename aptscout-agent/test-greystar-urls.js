/**
 * Test which Greystar building URLs work
 */

const buildings = [
  { name: 'Alchemy', url: 'https://www.alchemysf.com' },
  { name: 'NEMA', url: 'https://www.nemasf.com' },
  { name: '855 Brannan', url: 'https://www.855brannan.com' },
  { name: 'The Hayes', url: 'https://www.thehayessf.com' }
];

async function testUrls() {
  for (const building of buildings) {
    try {
      console.log(`\nTesting ${building.name}: ${building.url}`);
      const response = await fetch(building.url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        redirect: 'follow'
      });
      console.log(`  Status: ${response.status} ${response.statusText}`);
      console.log(`  Final URL: ${response.url}`);
      
      if (response.ok) {
        const html = await response.text();
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        console.log(`  Title: ${titleMatch ? titleMatch[1] : 'Not found'}`);
        console.log(`  HTML length: ${html.length} chars`);
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
    }
  }
}

testUrls();

