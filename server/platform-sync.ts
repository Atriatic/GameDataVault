import { storage } from "./storage";
import SteamAPI, { type SteamConfig } from "./steam-api";
import BattleNetAPI, { type BattleNetConfig } from "./battlenet-api";
import { igdbApi } from "./igdb-api";
import type { InsertGame, InsertGamingSession, Game } from "@shared/schema";

export interface PlatformSyncResult {
  success: boolean;
  gamesAdded: number;
  gamesUpdated: number;
  errors: string[];
}

export class PlatformSyncService {
  async syncPlatform(platformId: string, userId: string): Promise<PlatformSyncResult> {
    const result: PlatformSyncResult = {
      success: true,
      gamesAdded: 0,
      gamesUpdated: 0,
      errors: []
    };

    try {
      // Use direct database query if storage.getPlatform is not available
      let platform;
      if (typeof storage.getPlatform === 'function') {
        platform = await storage.getPlatform(platformId);
      } else {
        // Direct database access as fallback
        const { db } = await import("./db");
        const { platforms } = await import("@shared/schema");
        const { eq } = await import("drizzle-orm");
        const [dbPlatform] = await db.select().from(platforms).where(eq(platforms.id, platformId));
        platform = dbPlatform;
      }

      if (!platform) {
        result.success = false;
        result.errors.push(`Platform ${platformId} not found`);
        return result;
      }

      if (!platform.isConnected) {
        throw new Error(`Platform ${platform.name} is not connected`);
      }

      console.log(`Syncing data from ${platform.name}...`);
      
      // Handle Steam with real API
      if (platform.name === "Steam" && platform.apiKey) {
        return await this.syncSteamPlatform(platform, userId);
      }

      // Handle Battle.net with real API
      if (platform.name === "Battle.net" && platform.apiKey) {
        return await this.syncBattleNetPlatform(platform, userId);
      }

      // For other platforms, use demo data
      const demoGames = this.getDemoGamesForPlatform(platform.name);
      
      for (const gameData of demoGames) {
        try {
          await storage.createGame({
            ...gameData,
            platformId: platform.id,
            userId: platform.userId,
          });
          result.gamesAdded++;
        } catch (error) {
          console.error(`Error adding game ${gameData.title}:`, error);
          result.errors.push(`Failed to add game: ${gameData.title}`);
        }
      }

      await storage.updatePlatform(platformId, {
        lastSync: new Date(),
      });

      console.log(`Sync completed for ${platform.name}: ${result.gamesAdded} games added`);
      
    } catch (error) {
      console.error(`Sync failed for platform ${platformId}:`, error);
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return result;
  }

  private async syncSteamPlatform(platform: any, userId: string): Promise<PlatformSyncResult> {
    const result: PlatformSyncResult = {
      success: true,
      gamesAdded: 0,
      gamesUpdated: 0,
      errors: []
    };

    try {
      // Use Steam ID from database or parse from apiKey field  
      let steamId = platform.steamId;
      let apiKey = platform.apiKey;
      
      // Legacy support: if steamId not in database, try parsing from apiKey
      if (!steamId && apiKey && apiKey.includes(':')) {
        const [extractedApiKey, extractedSteamId] = apiKey.split(':');
        apiKey = extractedApiKey;
        steamId = extractedSteamId;
      }
      
      if (!steamId) {
        throw new Error('Steam ID ist erforderlich für die Steam-Integration');
      }
      
      const steamConfig: SteamConfig = {
        apiKey: apiKey,
        steamId: steamId
      };

      const steamAPI = new SteamAPI(steamConfig);

      // Test connection first
      const connectionTest = await steamAPI.testConnection();
      if (!connectionTest) {
        throw new Error('Failed to connect to Steam API. Please check your API key and Steam ID.');
      }

      // Get existing games to avoid duplicates
      const existingGames = await storage.getUserGames(userId);
      const existingSteamGames = existingGames.filter(game => 
        game.platformId === platform.id || game.externalId?.startsWith('steam-')
      );
      
      // Get user's owned games from Steam API
      const steamGames = await steamAPI.getOwnedGames();
      console.log(`Steam API returned ${steamGames.length} games`);
      
      for (const steamGame of steamGames) {
        try {
          // Check if game already exists (by external ID or name)
          const existingGame = existingSteamGames.find(game => 
            game.externalId === steamGame.appId.toString() || 
            game.title === steamGame.name
          );
          
          const gameData = {
            externalId: steamGame.appId.toString(),
            title: steamGame.name,
            totalPlaytime: steamGame.playtimeMinutes,
            achievements: 0, // Will be updated with achievement data if available
            coverImage: steamGame.headerImage || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamGame.appId}/header.jpg`,
            lastPlayed: steamGame.lastPlayed || null,
            firstPlayed: steamGame.lastPlayed || null, // Approximate
            platformId: platform.id,
            userId: userId,
          };

          let gameId: string;
          
          if (existingGame) {
            // Update existing game with fresh Steam data
            await storage.updateGame(existingGame.id, gameData);
            console.log(`Updated game: ${steamGame.name}`);
            result.gamesUpdated++;
            gameId = existingGame.id;
          } else {
            // Create new game
            const newGame = await storage.createGame(gameData);
            console.log(`Added new game: ${steamGame.name}`);
            result.gamesAdded++;
            gameId = newGame.id;
          }

          // Automatically enrich with IGDB data if not already enriched
          if (!existingGame?.igdbEnriched) {
            try {
              console.log(`Auto-enriching with IGDB: ${steamGame.name}`);
              const igdbGame = await igdbApi.searchGame(steamGame.name);
              
              if (igdbGame) {
                const enrichmentData: Partial<Game> = {
                  description: igdbGame.summary,
                  genre: igdbGame.genres?.[0]?.name,
                  igdbId: igdbGame.id,
                  igdbRating: igdbGame.rating ? Math.round(igdbGame.rating) : null,
                  igdbEnriched: true,
                };

                // Handle cover image URL
                if (igdbGame.cover?.url) {
                  enrichmentData.coverImage = `https:${igdbGame.cover.url.replace('t_thumb', 't_cover_big')}`;
                }

                // Handle release date
                if (igdbGame.first_release_date) {
                  enrichmentData.releaseDate = new Date(igdbGame.first_release_date * 1000);
                }

                await storage.updateGame(gameId, enrichmentData);
                console.log(`✓ IGDB enriched: ${steamGame.name} (Genre: ${enrichmentData.genre})`);
              } else {
                // Mark as attempted but not found
                await storage.updateGame(gameId, { igdbEnriched: true });
                console.log(`? No IGDB match: ${steamGame.name}`);
              }

              // Rate limiting for IGDB API (4 requests per second)
              await new Promise(resolve => setTimeout(resolve, 250));
            } catch (error) {
              console.error(`IGDB enrichment failed for ${steamGame.name}:`, error);
              // Mark as attempted to avoid retries
              await storage.updateGame(gameId, { igdbEnriched: true });
            }
          }
        } catch (error) {
          console.error(`Error processing Steam game ${steamGame.name}:`, error);
          result.errors.push(`Failed to process game: ${steamGame.name}`);
        }
      }

      await storage.updatePlatform(platform.id, {
        lastSync: new Date(),
      });

      console.log(`Steam sync completed: ${result.gamesAdded} games added`);

    } catch (error) {
      console.error('Steam sync error:', error);
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return result;
  }

  private async syncBattleNetPlatform(platform: any, userId: string): Promise<PlatformSyncResult> {
    const result: PlatformSyncResult = {
      success: true,
      gamesAdded: 0,
      gamesUpdated: 0,
      errors: []
    };

    try {
      // Get Battle.net configuration from environment variables or platform data
      let clientId = platform.apiKey || process.env.BATTLENET_CLIENT_ID;
      let clientSecret = platform.username || process.env.BATTLENET_CLIENT_SECRET;
      
      // Fallback to environment variables if platform data doesn't contain credentials
      if (!clientId && process.env.BATTLENET_CLIENT_ID) {
        clientId = process.env.BATTLENET_CLIENT_ID;
      }
      if (!clientSecret && process.env.BATTLENET_CLIENT_SECRET) {
        clientSecret = process.env.BATTLENET_CLIENT_SECRET;
      }
      
      if (!clientId || !clientSecret) {
        throw new Error('Battle.net Client ID und Client Secret sind erforderlich für die Battle.net-Integration');
      }
      
      console.log(`Using Battle.net Client ID: ${clientId?.substring(0, 10)}...`);
      console.log(`Using Battle.net Client Secret: ${clientSecret?.substring(0, 10)}...`);
      
      const battleNetConfig: BattleNetConfig = {
        clientId: clientId,
        clientSecret: clientSecret,
        region: 'eu'
      };

      const battleNetAPI = new BattleNetAPI(battleNetConfig);

      // Test connection first
      const connectionTest = await battleNetAPI.testConnection();
      if (!connectionTest) {
        throw new Error('Verbindung zur Battle.net API fehlgeschlagen. Bitte überprüfen Sie Ihre Client ID und Ihr Client Secret.');
      }

      // Get existing games to avoid duplicates
      const existingGames = await storage.getUserGames(userId);
      const existingBattleNetGames = existingGames.filter(game => 
        game.platformId === platform.id || game.externalId?.startsWith('battlenet-')
      );
      
      // Get popular Blizzard games (since Battle.net API doesn't provide full game library)
      const battleNetGames = await battleNetAPI.getPopularBlizzardGames();
      console.log(`Battle.net API returned ${battleNetGames.length} popular games`);
      
      for (const battleNetGame of battleNetGames) {
        try {
          // Check if game already exists (by external ID or name)
          const existingGame = existingBattleNetGames.find(game => 
            game.externalId === battleNetGame.appId || 
            game.title === battleNetGame.title
          );
          
          const gameData = {
            externalId: battleNetGame.appId,
            title: battleNetGame.title,
            totalPlaytime: battleNetGame.playtimeMinutes,
            achievements: battleNetGame.achievements,
            coverImage: battleNetGame.coverImage,
            lastPlayed: battleNetGame.lastPlayed,
            firstPlayed: battleNetGame.lastPlayed,
            platformId: platform.id,
            userId: userId,
          };

          if (existingGame) {
            // Update existing game with fresh Battle.net data
            await storage.updateGame(existingGame.id, gameData);
            console.log(`Updated game: ${battleNetGame.title}`);
            result.gamesUpdated++;
          } else {
            // Create new game
            await storage.createGame(gameData);
            console.log(`Added new game: ${battleNetGame.title}`);
            result.gamesAdded++;
          }
        } catch (error) {
          console.error(`Error processing Battle.net game ${battleNetGame.title}:`, error);
          result.errors.push(`Failed to process game: ${battleNetGame.title}`);
        }
      }

      await storage.updatePlatform(platform.id, {
        lastSync: new Date(),
      });

      console.log(`Battle.net sync completed: ${result.gamesAdded} games added`);

    } catch (error) {
      console.error('Battle.net sync error:', error);
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return result;
  }

  private getDemoGamesForPlatform(platformName: string) {
    const demoData: Record<string, any[]> = {
      "Nintendo": [
        {
          externalId: "sw_70010000000025",
          title: "The Legend of Zelda: Breath of the Wild",
          totalPlaytime: 12480,
          achievements: 76,
          coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000025/7137262b5a64d921e193653f8aa0b722925abc5680380ca0e18a5cfd91697f58",
          lastPlayed: new Date(Date.now() - 24 * 60 * 60 * 1000),
          firstPlayed: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        }
      ],
      "PlayStation": [
        {
          externalId: "CUSA07408_00",
          title: "God of War (2018)",
          totalPlaytime: 8760,
          achievements: 57,
          coverImage: "https://image.api.playstation.com/vulcan/img/rnd/202010/2618/Y02ljdBodKFBiziorYgqftLE.jpg",
          lastPlayed: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          firstPlayed: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000),
        }
      ],
      "Battle.net": [
        {
          externalId: "ow2",
          title: "Overwatch 2",
          totalPlaytime: 8400,
          achievements: 156,
          coverImage: "https://blz-contentstack-images.akamaized.net/v3/assets/blt7ce7d8c2e0c8eade/blt9bdc19bde28ee4df/61c7c15ebeadc54ab893b6e4/OW2_screenshot_3_Sombra_McCree_Tracer_Widowmaker.jpg",
          lastPlayed: new Date(Date.now() - 12 * 60 * 60 * 1000),
          firstPlayed: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000),
        }
      ],
      "EA Origin": [
        {
          externalId: "apex_legends",
          title: "Apex Legends",
          totalPlaytime: 9600,
          achievements: 234,
          coverImage: "https://media.contentapi.ea.com/content/dam/apex-legends/images/2019/01/apex-featured-image-16x9.jpg.adapt.crop16x9.1023w.jpg",
          lastPlayed: new Date(Date.now() - 6 * 60 * 60 * 1000),
          firstPlayed: new Date(Date.now() - 500 * 24 * 60 * 60 * 1000),
        }
      ]
    };

    return demoData[platformName] || [];
  }

  async syncAllPlatforms(): Promise<Record<string, PlatformSyncResult>> {
    const platforms = await storage.getAllPlatforms();
    const results: Record<string, PlatformSyncResult> = {};

    for (const platform of platforms) {
      if (platform.isConnected) {
        results[platform.id] = await this.syncPlatform(platform.id);
      }
    }

    return results;
  }
}

export const platformSyncService = new PlatformSyncService();