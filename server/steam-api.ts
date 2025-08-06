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
      console.log(`Testing Steam API connection to: ${url.replace(this.config.apiKey, 'HIDDEN')}`);
      
      const response = await fetch(url);
      if (!response.ok) {
        console.error(`Steam API Response Status: ${response.status}`);
        console.error(`Steam API Response Headers:`, Object.fromEntries(response.headers.entries()));
        const errorBody = await response.text();
        console.error(`Steam API Error Body:`, errorBody);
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
      console.log('Steam API Response:', JSON.stringify(data, null, 2));
      
      // Check if the response contains games data
      if (!data.response || !data.response.games) {
        throw new Error('Keine Spiele gefunden oder Steam-Profil ist privat. Bitte stellen Sie sicher, dass Ihr Steam-Profil öffentlich ist.');
      }
      
      // Validate the response structure
      let parsed;
      try {
        parsed = SteamOwnedGamesResponseSchema.parse(data);
      } catch (zodError) {
        console.error('Steam API Antwort entspricht nicht dem erwarteten Format:', zodError);
        throw new Error('Steam API Antwort konnte nicht verarbeitet werden.');
      }
      
      // Get detailed information for each game with achievements
      const games: SteamGame[] = [];
      console.log(`Processing ${parsed.response.games.length} games...`);
      
      for (let i = 0; i < parsed.response.games.length; i++) {
        const game = parsed.response.games[i];
        const gameDetails = await this.getGameDetailsPrivate(game.appid);
        
        // Get achievement data for games with significant playtime
        let achievements = 0;
        if (game.playtime_forever > 30) { // Only for games played more than 30 minutes
          try {
            const achievementData = await this.getPlayerAchievements(game.appid);
            achievements = achievementData.unlockedCount;
            console.log(`${game.name}: ${achievements}/${achievementData.totalCount} achievements, ${game.playtime_forever} min played`);
          } catch (error) {
            console.log(`No achievements data for ${game.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
        }
        
        games.push({
          appId: game.appid,
          name: game.name,
          playtimeMinutes: game.playtime_forever,
          lastPlayed: game.rtime_last_played ? new Date(game.rtime_last_played * 1000) : undefined,
          headerImage: gameDetails?.headerImage || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.appid}/header.jpg`,
          genres: gameDetails?.genres || [],
          developers: gameDetails?.developers || [],
          shortDescription: gameDetails?.shortDescription || '',
        });
        
        // Rate limiting to respect Steam API limits (max 100 requests/5 minutes)
        if (i > 0 && i % 10 === 0) {
          console.log(`Processed ${i}/${parsed.response.games.length} games, pausing for API rate limit...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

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
   * Enrich games with detailed information (removed to avoid duplicates)
   */
  private async enrichGamesWithDetailsOld(games: SteamGame[]): Promise<void> {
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
   * Get player achievements for a specific game with detailed timestamps
   */
  async getPlayerAchievements(appId: number): Promise<{
    unlockedCount: number, 
    totalCount: number,
    unlockedWithTimestamps: Array<{
      apiName: string,
      name: string,
      description: string,
      unlockTime: Date,
      hidden: boolean,
      icon?: string,
      icongray?: string
    }>
  }> {
    try {
      const url = `${this.baseUrl}/ISteamUserStats/GetPlayerAchievements/v0001/?appid=${appId}&key=${this.config.apiKey}&steamid=${this.config.steamId}&format=json`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Steam API error: ${response.status}`);
      }

      const data = await response.json() as any;
      
      if (!data.playerstats || !data.playerstats.achievements) {
        return { 
          unlockedCount: 0, 
          totalCount: 0,
          unlockedWithTimestamps: []
        };
      }

      const achievements = data.playerstats.achievements;
      const unlockedAchievements = achievements
        .filter((achievement: any) => achievement.achieved === 1)
        .map((achievement: any) => ({
          apiName: achievement.apiname,
          name: achievement.name || achievement.apiname,
          description: achievement.description || '',
          unlockTime: achievement.unlocktime ? new Date(achievement.unlocktime * 1000) : null,
          hidden: achievement.hidden === 1,
          icon: achievement.icon || null,
          icongray: achievement.icongray || null
        }))
        .filter((achievement: any) => achievement.unlockTime) // Only include achievements with valid unlock times
        .sort((a: any, b: any) => b.unlockTime.getTime() - a.unlockTime.getTime()); // Sort by unlock time, newest first
      
      console.log(`Game ${appId}: ${unlockedAchievements.length}/${achievements.length} achievements unlocked with timestamps`);
      
      return {
        unlockedCount: unlockedAchievements.length,
        totalCount: achievements.length,
        unlockedWithTimestamps: unlockedAchievements
      };
    } catch (error) {
      throw new Error(`Failed to fetch achievements: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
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

  /**
   * Get detailed game information from Steam Store API (private method)
   */
  private async getGameDetailsPrivate(appId: number): Promise<Partial<SteamGame>> {
    try {
      const url = `https://store.steampowered.com/api/appdetails?appids=${appId}&l=german`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn(`Konnte Details für Spiel ${appId} nicht abrufen`);
        return {};
      }
      
      const data = await response.json();
      const gameData = data[appId.toString()]?.data;
      
      if (!gameData) {
        return {};
      }
      
      return {
        headerImage: gameData.header_image || `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`,
        genres: gameData.genres?.map((g: any) => g.description) || [],
        developers: gameData.developers || [],
        shortDescription: gameData.short_description || ''
      };
    } catch (error) {
      console.warn(`Fehler beim Abrufen der Details für Spiel ${appId}:`, error);
      return {};
    }
  }
}

export default SteamAPI;