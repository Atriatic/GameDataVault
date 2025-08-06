import { storage } from "./storage";
import SteamAPI, { type SteamConfig } from "./steam-api";
import type { InsertGame, InsertGamingSession, Game } from "@shared/schema";

export interface PlatformGameData {
  id: string;
  title: string;
  playtime: number; // in minutes
  achievements: number;
  coverImage?: string;
  lastPlayed?: Date;
}

export interface PlatformSession {
  gameId: string;
  startTime: Date;
  duration: number; // in minutes
  achievementsEarned: number;
}

export interface PlatformSyncResult {
  success: boolean;
  gamesAdded: number;
  gamesUpdated: number;
  errors: string[];
}

export class NintendoService {
  private sessionToken: string;
  
  constructor(sessionToken: string) {
    this.sessionToken = sessionToken;
  }

  async getUserGames(): Promise<PlatformGameData[]> {
    // Nintendo Switch Parental Controls API integration
    // This is a placeholder - real implementation would use Nintendo's API
    console.log("Nintendo API integration - would fetch games here");
    
    // Demo data for Nintendo games
    return [
      {
        id: "nintendo_zelda_botw",
        title: "The Legend of Zelda: Breath of the Wild",
        playtime: 12480, // 208 hours
        achievements: 76,
        coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000025/7137262b5a64d921e193653f8aa0b722925abc5680380ca0e18a5cfd91697f58",
        lastPlayed: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
      },
      {
        id: "nintendo_mario_odyssey",
        title: "Super Mario Odyssey",
        playtime: 4560, // 76 hours
        achievements: 42,
        coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000054/a28ac5c5e75c5074c1ed04f83d5b6b789d64dc5ee23eb7a1e46f9f78ce8f61e1",
        lastPlayed: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      },
      {
        id: "nintendo_splatoon3",
        title: "Splatoon 3",
        playtime: 1680, // 28 hours
        achievements: 23,
        coverImage: "https://assets.nintendo.com/image/upload/c_fill,w_1200/q_75/f_auto/fl_lossy/v1/ncom/software/switch/70010000000449/776b85bb5a8e50b368c83fd5e54b2ab3e88d46c34ec4f26346e9b8cc39e8b5d5",
        lastPlayed: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
      }
    ];
  }

  async getGameSessions(gameId: string): Promise<PlatformSession[]> {
    // Generate some sample gaming sessions for Nintendo games
    const sessions: PlatformSession[] = [];
    const now = new Date();
    
    for (let i = 0; i < 5; i++) {
      const daysAgo = Math.floor(Math.random() * 30) + 1;
      const sessionDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      const duration = Math.floor(Math.random() * 180) + 30; // 30-210 minutes
      
      sessions.push({
        gameId,
        startTime: sessionDate,
        duration,
        achievementsEarned: Math.floor(Math.random() * 3),
      });
    }
    
    return sessions;
  }
}

export class PlatformSyncService {
  async syncPlatform(platformId: string): Promise<PlatformSyncResult> {
    const result: PlatformSyncResult = {
      success: true,
      gamesAdded: 0,
      gamesUpdated: 0,
      errors: []
    };

    try {
      const platform = await storage.getPlatform(platformId);
      if (!platform) {
        throw new Error(`Platform ${platformId} not found`);
      }

      if (!platform.isConnected) {
        throw new Error(`Platform ${platform.name} is not connected`);
      }

      console.log(`Syncing data from ${platform.name}...`);
      
      // Handle Steam with real API
      if (platform.name === "Steam" && platform.apiKey) {
        return await this.syncSteamPlatform(platform);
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

  private async syncSteamPlatform(platform: any): Promise<PlatformSyncResult> {
    const result: PlatformSyncResult = {
      success: true,
      gamesAdded: 0,
      gamesUpdated: 0,
      errors: []
    };

    try {
      // Parse Steam configuration from apiKey field
      // Format: "apiKey:steamId" or just apiKey (will use demo steamId)
      const [apiKey, steamId] = platform.apiKey.split(':');
      
      const steamConfig: SteamConfig = {
        apiKey: apiKey,
        steamId: steamId || '76561198000000000' // Demo Steam ID if not provided
      };

      const steamAPI = new SteamAPI(steamConfig);

      // Test connection first
      const connectionTest = await steamAPI.testConnection();
      if (!connectionTest) {
        throw new Error('Failed to connect to Steam API. Please check your API key and Steam ID.');
      }

      // Get user's owned games
      const steamGames = await steamAPI.getOwnedGames();
      
      for (const steamGame of steamGames) {
        try {
          const gameData = {
            externalId: steamGame.appId.toString(),
            title: steamGame.name,
            totalPlaytime: steamGame.playtimeMinutes,
            achievements: 0, // Steam doesn't provide this easily in the basic API
            coverImage: steamGame.headerImage || `https://cdn.akamai.steamstatic.com/steam/apps/${steamGame.appId}/header.jpg`,
            lastPlayed: steamGame.lastPlayed,
            firstPlayed: steamGame.lastPlayed, // Approximate
            platformId: platform.id,
            userId: platform.userId,
          };

          await storage.createGame(gameData);
          result.gamesAdded++;
        } catch (error) {
          console.error(`Error adding Steam game ${steamGame.name}:`, error);
          result.errors.push(`Failed to add game: ${steamGame.name}`);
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
      const games = await this.steamService.getOwnedGames(steamId);
      
      for (const gameData of games) {
        const existingGames = await storage.getUserGames(userId);
        const existingGame = existingGames.find(g => g.externalId === gameData.id);
        
        if (existingGame) {
          await storage.updateGame(existingGame.id, {
            totalPlaytime: gameData.playtime,
            achievements: gameData.achievements,
            lastPlayed: gameData.lastPlayed,
            coverImage: gameData.coverImage,
          });
        } else {
          const newGame: InsertGame = {
            title: gameData.title,
            platformId: platformId,
            externalId: gameData.id,
            coverImage: gameData.coverImage,
            totalPlaytime: gameData.playtime,
            achievements: gameData.achievements,
            userId: userId,
            firstPlayed: gameData.lastPlayed || new Date(),
            lastPlayed: gameData.lastPlayed,
          };
          
          await storage.createGame(newGame);
        }
      }
      
      console.log(`Synced ${games.length} Steam games`);
    } catch (error) {
      console.error("Failed to sync Steam data:", error);
      throw error;
    }
  }
}

export const platformSyncService = new PlatformSyncService();