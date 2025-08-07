import { igdbApi } from "./igdb-api";
import { storage } from "./storage";
import type { Game } from "@shared/schema";

// Test function for automatic IGDB enrichment
export async function testAutoEnrichment() {
  console.log("Testing automatic IGDB enrichment...");
  
  try {
    // Get a few test games that might not be enriched yet
    const testGameTitles = [
      "Portal 2",
      "Half-Life 2", 
      "Counter-Strike: Global Offensive",
      "Dota 2",
      "The Witcher 3: Wild Hunt"
    ];

    for (const title of testGameTitles) {
      console.log(`\n🔍 Testing IGDB search for: "${title}"`);
      
      const igdbGame = await igdbApi.searchGame(title);
      
      if (igdbGame) {
        console.log(`✅ Found IGDB match:`);
        console.log(`   - IGDB ID: ${igdbGame.id}`);
        console.log(`   - Name: ${igdbGame.name}`);
        console.log(`   - Genre: ${igdbGame.genres?.[0]?.name || 'Unknown'}`);
        console.log(`   - Rating: ${igdbGame.rating ? Math.round(igdbGame.rating) : 'No rating'}`);
        console.log(`   - Cover: ${igdbGame.cover?.url ? 'Available' : 'No cover'}`);
        console.log(`   - Description: ${igdbGame.summary ? igdbGame.summary.substring(0, 100) + '...' : 'No description'}`);
      } else {
        console.log(`❌ No IGDB match found for "${title}"`);
      }
      
      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    console.log("\n✅ Auto-enrichment test completed successfully!");
    
  } catch (error) {
    console.error("❌ Auto-enrichment test failed:", error);
  }
}

// Run test if this file is executed directly
if (require.main === module) {
  testAutoEnrichment();
}