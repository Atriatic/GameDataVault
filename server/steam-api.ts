import { z } from "zod";

// Steam API Response Schemas
const SteamUserSchema = z.object({
  steamid: z.string(),
  personaname: z.string(),
  profileurl: z.string(),
  avatar: z.string(),
  avatarmedium: z.string(),
  avatarfull: z.string(),
});

const SteamGameSchema = z.object({
  appid: z.number(),
  name: z.string(),
  playtime_forever: z.number(),
  img_icon_url: z.string().optional(),
  img_logo_url: z.string().optional(),
  has_community_visible_stats: z.boolean().optional(),
  playtime_windows_forever: z.number().optional(),
  playtime_mac_forever: z.number().optional(),
  playtime_linux_forever: z.number().optional(),
  rtime_last_played: z.number().optional(),
});

const SteamOwnedGamesResponseSchema = z.object({
  response: z.object({
    game_count: z.number(),
    games: z.array(SteamGameSchema),
  }),
});

const SteamUserResponseSchema = z.object({
  response: z.object({
    players: z.array(SteamUserSchema),
  }),
});

const SteamAppDetailsSchema = z.object({
  success: z.boolean(),
  data: z.object({
    name: z.string(),
    steam_appid: z.number(),
    header_image: z.string().optional(),
    short_description: z.string().optional(),
    genres: z.array(z.object({
      id: z.string(),
      description: z.string(),
    })).optional(),
    developers: z.array(z.string()).optional(),
    publishers: z.array(z.string()).optional(),
    release_date: z.object({
      coming_soon: z.boolean(),
      date: z.string(),
    }).optional(),
  }).optional(),
});

export interface SteamConfig {
  apiKey: string;
  steamId: string;
}

export interface SteamGame {
  appId: number;
  name: string;
  playtimeMinutes: number;
  lastPlayed?: Date;
  headerImage?: string;
  genres?: string[];
  developers?: string[];
  shortDescription?: string;
}

export interface SteamUser {
  steamId: string;
  displayName: string;
  profileUrl: string;
  avatarUrl: string;
}

export class SteamAPI {
  private readonly baseUrl = 'https://api.steampowered.com';
  private readonly storeUrl = 'https://store.steampowered.com/api';
  private config: SteamConfig;

  constructor(config: SteamConfig) {
    this.config = config;
  }

  /**
   * Test the Steam API connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const user = await this.getUserInfo();
      return !!user;
    } catch (error) {
      console.error('Steam API connection test failed:', error);
      return false;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<SteamUser | null> {
    try {
      const url = `${this.baseUrl}/ISteamUser/GetPlayerSummaries/v0002/?key=${this.config.apiKey}&steamids=${this.config.steamId}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = SteamUserResponseSchema.parse(data);
      
      if (parsed.response.players.length === 0) {
        return null;
      }

      const player = parsed.response.players[0];
      return {
        steamId: player.steamid,
        displayName: player.personaname,
        profileUrl: player.profileurl,
        avatarUrl: player.avatarfull,
      };
    } catch (error) {
      console.error('Error fetching Steam user info:', error);
      throw error;
    }
  }

  /**
   * Get owned games for the user
   */
  async getOwnedGames(): Promise<SteamGame[]> {
    try {
      const url = `${this.baseUrl}/IPlayerService/GetOwnedGames/v0001/?key=${this.config.apiKey}&steamid=${this.config.steamId}&format=json&include_appinfo=true&include_played_free_games=true`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = SteamOwnedGamesResponseSchema.parse(data);
      
      const games: SteamGame[] = parsed.response.games.map(game => ({
        appId: game.appid,
        name: game.name,
        playtimeMinutes: game.playtime_forever,
        lastPlayed: game.rtime_last_played ? new Date(game.rtime_last_played * 1000) : undefined,
      }));

      // Fetch detailed information for popular games (top 10 by playtime)
      const topGames = games
        .sort((a, b) => b.playtimeMinutes - a.playtimeMinutes)
        .slice(0, 10);

      await this.enrichGamesWithDetails(topGames);

      return games;
    } catch (error) {
      console.error('Error fetching Steam owned games:', error);
      throw error;
    }
  }

  /**
   * Get recent games played
   */
  async getRecentGames(): Promise<SteamGame[]> {
    try {
      const url = `${this.baseUrl}/IPlayerService/GetRecentlyPlayedGames/v0001/?key=${this.config.apiKey}&steamid=${this.config.steamId}&format=json`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.response || !data.response.games) {
        return [];
      }

      const games: SteamGame[] = data.response.games.map((game: any) => ({
        appId: game.appid,
        name: game.name,
        playtimeMinutes: game.playtime_forever || 0,
        lastPlayed: new Date(), // Recent games are assumed to be played recently
        headerImage: game.img_logo_url ? 
          `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_logo_url}.jpg` : 
          undefined,
      }));

      return games;
    } catch (error) {
      console.error('Error fetching Steam recent games:', error);
      return [];
    }
  }

  /**
   * Get detailed information for a specific game
   */
  async getGameDetails(appId: number): Promise<Partial<SteamGame> | null> {
    try {
      // Use store API for game details
      const url = `${this.storeUrl}/appdetails?appids=${appId}&l=german`;
      
      const response = await fetch(url);
      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const gameData = data[appId.toString()];
      
      if (!gameData || !gameData.success || !gameData.data) {
        return null;
      }

      const details = gameData.data;
      
      return {
        appId: details.steam_appid,
        name: details.name,
        headerImage: details.header_image,
        genres: details.genres?.map((g: any) => g.description) || [],
        developers: details.developers || [],
        shortDescription: details.short_description,
      };
    } catch (error) {
      console.error(`Error fetching details for game ${appId}:`, error);
      return null;
    }
  }

  /**
   * Enrich games with detailed information
   */
  private async enrichGamesWithDetails(games: SteamGame[]): Promise<void> {
    const promises = games.map(async (game) => {
      try {
        const details = await this.getGameDetails(game.appId);
        if (details) {
          Object.assign(game, details);
        }
        
        // Add rate limiting to avoid hitting Steam API limits
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Failed to enrich game ${game.appId}:`, error);
      }
    });

    await Promise.all(promises);
  }

  /**
   * Get user's game statistics
   */
  async getUserStats(): Promise<{
    totalGames: number;
    totalPlaytime: number;
    perfectGames: number;
    recentGames: number;
  }> {
    try {
      const games = await this.getOwnedGames();
      
      return {
        totalGames: games.length,
        totalPlaytime: games.reduce((total, game) => total + game.playtimeMinutes, 0),
        perfectGames: 0, // Steam doesn't provide achievement completion easily
        recentGames: games.filter(game => 
          game.lastPlayed && game.lastPlayed > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        ).length,
      };
    } catch (error) {
      console.error('Error fetching Steam user stats:', error);
      throw error;
    }
  }
}

export default SteamAPI;