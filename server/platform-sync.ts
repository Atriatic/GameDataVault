import { storage } from "./storage";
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

export class SteamService {
  private apiKey: string;
  
  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getOwnedGames(steamId: string): Promise<PlatformGameData[]> {
    try {
      const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${this.apiKey}&steamid=${steamId}&format=json&include_appinfo=true&include_played_free_games=true`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      return data.response.games?.map((game: any) => ({
        id: game.appid.toString(),
        title: game.name,
        playtime: game.playtime_forever || 0,
        achievements: 0, // Would need separate API call
        coverImage: `https://steamcdn-a.akamaihd.net/steam/apps/${game.appid}/header.jpg`,
        lastPlayed: game.rtime_last_played ? new Date(game.rtime_last_played * 1000) : undefined,
      })) || [];
    } catch (error) {
      console.error("Failed to fetch Steam games:", error);
      throw error;
    }
  }

  async getRecentlyPlayedGames(steamId: string): Promise<PlatformGameData[]> {
    try {
      const url = `https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=${this.apiKey}&steamid=${steamId}&format=json`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      return data.response.games?.map((game: any) => ({
        id: game.appid.toString(),
        title: game.name,
        playtime: game.playtime_2weeks || 0,
        achievements: 0,
        coverImage: `https://steamcdn-a.akamaihd.net/steam/apps/${game.appid}/header.jpg`,
        lastPlayed: new Date(),
      })) || [];
    } catch (error) {
      console.error("Failed to fetch recently played Steam games:", error);
      throw error;
    }
  }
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
  private steamService?: SteamService;
  private nintendoService?: NintendoService;

  constructor() {
    // These would be provided by user through API keys
    this.nintendoService = new NintendoService("demo_token");
  }

  setSteamApiKey(apiKey: string) {
    this.steamService = new SteamService(apiKey);
  }

  async syncNintendoData(userId: string, platformId: string): Promise<void> {
    if (!this.nintendoService) {
      throw new Error("Nintendo service not configured");
    }

    try {
      console.log("Syncing Nintendo data...");
      const games = await this.nintendoService.getUserGames();
      
      for (const gameData of games) {
        // Check if game already exists
        const existingGames = await storage.getUserGames(userId);
        const existingGame = existingGames.find(g => g.externalId === gameData.id);
        
        if (existingGame) {
          // Update existing game
          await storage.updateGame(existingGame.id, {
            totalPlaytime: gameData.playtime,
            achievements: gameData.achievements,
            lastPlayed: gameData.lastPlayed,
            coverImage: gameData.coverImage,
          });
        } else {
          // Create new game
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
          
          const createdGame = await storage.createGame(newGame);
          
          // Create gaming sessions for this game
          const sessions = await this.nintendoService.getGameSessions(gameData.id);
          for (const sessionData of sessions) {
            const newSession: InsertGamingSession = {
              gameId: createdGame.id,
              userId: userId,
              startTime: sessionData.startTime,
              endTime: new Date(sessionData.startTime.getTime() + sessionData.duration * 60 * 1000),
              duration: sessionData.duration,
              achievementsEarned: sessionData.achievementsEarned,
            };
            
            await storage.createGamingSession(newSession);
          }
        }
      }
      
      console.log(`Synced ${games.length} Nintendo games`);
    } catch (error) {
      console.error("Failed to sync Nintendo data:", error);
      throw error;
    }
  }

  async syncSteamData(userId: string, platformId: string, steamId: string): Promise<void> {
    if (!this.steamService) {
      throw new Error("Steam service not configured - API key required");
    }

    try {
      console.log("Syncing Steam data...");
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