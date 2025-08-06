// Platform integration service
// This would integrate with actual gaming platform APIs

export interface PlatformGameData {
  id: string;
  title: string;
  playtime: number; // in minutes
  achievements: number;
  lastPlayed?: Date;
}

export interface PlatformAchievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: Date;
}

export class SteamService {
  private apiKey: string;
  
  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getOwnedGames(steamId: string): Promise<PlatformGameData[]> {
    try {
      const response = await fetch(
        `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${this.apiKey}&steamid=${steamId}&format=json&include_appinfo=true&include_played_free_games=true`
      );
      
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      return data.response.games?.map((game: any) => ({
        id: game.appid.toString(),
        title: game.name,
        playtime: game.playtime_forever || 0,
        achievements: 0, // Would need separate API call
        lastPlayed: game.rtime_last_played ? new Date(game.rtime_last_played * 1000) : undefined,
      })) || [];
    } catch (error) {
      console.error("Failed to fetch Steam games:", error);
      throw error;
    }
  }

  async getPlayerAchievements(steamId: string, appId: string): Promise<PlatformAchievement[]> {
    try {
      const response = await fetch(
        `https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/?appid=${appId}&key=${this.apiKey}&steamid=${steamId}`
      );
      
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      return data.playerstats.achievements?.filter((ach: any) => ach.achieved === 1)
        .map((ach: any) => ({
          id: ach.apiname,
          name: ach.displayName || ach.apiname,
          description: ach.description || "",
          unlockedAt: new Date(ach.unlocktime * 1000),
        })) || [];
    } catch (error) {
      console.error("Failed to fetch Steam achievements:", error);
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
    // Nintendo Switch Online API integration would go here
    // This is a placeholder for the actual implementation
    console.warn("Nintendo API integration not yet implemented");
    return [];
  }
}

export class PlatformSyncService {
  private steamService?: SteamService;
  private nintendoService?: NintendoService;

  constructor() {
    const steamApiKey = process.env.STEAM_API_KEY || import.meta.env.VITE_STEAM_API_KEY;
    const nintendoSession = process.env.NINTENDO_SESSION_TOKEN || import.meta.env.VITE_NINTENDO_SESSION_TOKEN;

    if (steamApiKey) {
      this.steamService = new SteamService(steamApiKey);
    }

    if (nintendoSession) {
      this.nintendoService = new NintendoService(nintendoSession);
    }
  }

  async syncSteamData(steamId: string): Promise<PlatformGameData[]> {
    if (!this.steamService) {
      throw new Error("Steam service not configured");
    }
    
    return await this.steamService.getOwnedGames(steamId);
  }

  async syncNintendoData(): Promise<PlatformGameData[]> {
    if (!this.nintendoService) {
      throw new Error("Nintendo service not configured");
    }
    
    return await this.nintendoService.getUserGames();
  }
}

export const platformSync = new PlatformSyncService();
