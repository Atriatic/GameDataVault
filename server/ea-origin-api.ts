import type { Game, Platform, Achievement } from "@shared/schema";

// NOTE: EA/Origin does not currently provide a public API for gaming statistics.
// Origin was discontinued in April 2025 and replaced with EA App.
// This implementation is a framework for future EA API integration.

// Hypothetical EA API endpoints (not currently available)
const EA_API_BASE_URL = "https://api.ea.com";
const ORIGIN_API_BASE_URL = "https://gateway.ea.com";

interface EAApiConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

interface EATokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

interface EAUserProfile {
  userId: string;
  displayName: string;
  avatar: string;
  country: string;
  language: string;
}

interface EAGameLibrary {
  games: EAGameEntry[];
  totalCount: number;
}

interface EAGameEntry {
  gameId: string;
  title: string;
  imageUrl: string;
  platform: string;
  gameTime: number; // in minutes
  firstPlayed: string;
  lastPlayed: string;
  achievements: EAAchievement[];
  status: "owned" | "trial" | "subscription";
}

interface EAAchievement {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  unlocked: boolean;
  unlockedAt?: string;
  rarity: number; // percentage of players who have this achievement
}

interface EAGameStats {
  gameId: string;
  totalPlayTime: number;
  sessionsCount: number;
  averageSessionTime: number;
  lastPlayed: string;
  achievements: {
    earned: number;
    total: number;
    recentlyEarned: EAAchievement[];
  };
}

export class EAOriginAPI {
  private config: EAApiConfig;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    this.config = {
      clientId: process.env.EA_CLIENT_ID || "",
      clientSecret: process.env.EA_CLIENT_SECRET || "",
      redirectUri: process.env.EA_REDIRECT_URI || `${process.env.REPLIT_DEV_DOMAIN}/auth/ea/callback`,
    };
  }

  // OAuth Authorization Flow
  getAuthorizationUrl(): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: "code",
      scope: "basic.identity offline_access ea.profile ea.games ea.achievements",
      state: Math.random().toString(36).substring(7), // Generate random state for security
    });

    return `${EA_API_BASE_URL}/oauth2/authorize?${params.toString()}`;
  }

  // Exchange authorization code for access token
  async exchangeCodeForToken(authCode: string): Promise<EATokenResponse> {
    const response = await fetch(`${EA_API_BASE_URL}/oauth2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: authCode,
        redirect_uri: this.config.redirectUri,
      }),
    });

    if (!response.ok) {
      throw new Error(`EA OAuth token exchange failed: ${response.statusText}`);
    }

    const tokenData = await response.json() as EATokenResponse;
    this.accessToken = tokenData.access_token;
    this.refreshToken = tokenData.refresh_token;

    return tokenData;
  }

  // Refresh access token
  async refreshAccessToken(): Promise<EATokenResponse> {
    if (!this.refreshToken) {
      throw new Error("No refresh token available");
    }

    const response = await fetch(`${EA_API_BASE_URL}/oauth2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: this.refreshToken,
      }),
    });

    if (!response.ok) {
      throw new Error(`EA token refresh failed: ${response.statusText}`);
    }

    const tokenData = await response.json() as EATokenResponse;
    this.accessToken = tokenData.access_token;
    this.refreshToken = tokenData.refresh_token;

    return tokenData;
  }

  // Set access token for API calls
  setAccessToken(token: string, refreshToken?: string): void {
    this.accessToken = token;
    if (refreshToken) {
      this.refreshToken = refreshToken;
    }
  }

  // Make authenticated API request
  private async makeAuthenticatedRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    if (!this.accessToken) {
      throw new Error("No access token available. Please authenticate first.");
    }

    const response = await fetch(`${ORIGIN_API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Authorization": `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
        "X-Origin-Platform": "PC",
        ...options.headers,
      },
    });

    // Handle token expiration
    if (response.status === 401) {
      try {
        await this.refreshAccessToken();
        // Retry the request with new token
        return this.makeAuthenticatedRequest(endpoint, options);
      } catch (error) {
        throw new Error("Token refresh failed. Please re-authenticate.");
      }
    }

    if (!response.ok) {
      throw new Error(`EA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Get user profile
  async getUserProfile(): Promise<EAUserProfile> {
    return this.makeAuthenticatedRequest("/user/profile");
  }

  // Get user's game library
  async getGameLibrary(): Promise<EAGameLibrary> {
    return this.makeAuthenticatedRequest("/user/games?platform=PC&limit=100");
  }

  // Get detailed stats for a specific game
  async getGameStats(gameId: string): Promise<EAGameStats> {
    return this.makeAuthenticatedRequest(`/user/games/${gameId}/stats`);
  }

  // Get achievements for a specific game
  async getGameAchievements(gameId: string): Promise<EAAchievement[]> {
    const response = await this.makeAuthenticatedRequest(`/user/games/${gameId}/achievements`);
    return response.achievements || [];
  }

  // Convert EA game data to our internal format
  convertToInternalFormat(eaGame: EAGameEntry, platformId: string): Partial<Game> {
    return {
      title: eaGame.title,
      platformId: platformId,
      totalPlaytime: eaGame.gameTime, // EA returns in minutes
      coverImage: eaGame.imageUrl,
      externalId: eaGame.gameId,
      releaseDate: eaGame.firstPlayed ? new Date(eaGame.firstPlayed) : undefined,
      lastPlayed: eaGame.lastPlayed ? new Date(eaGame.lastPlayed) : undefined,
    };
  }

  // Convert EA achievements to our internal format
  convertAchievementsToInternalFormat(eaAchievements: EAAchievement[], gameId: string): Partial<Achievement>[] {
    return eaAchievements.map(achievement => ({
      name: achievement.name,
      description: achievement.description,
      gameId: gameId,
      unlocked: achievement.unlocked,
      unlockedAt: achievement.unlockedAt ? new Date(achievement.unlockedAt) : undefined,
      iconUrl: achievement.iconUrl,
      rarity: achievement.rarity,
    }));
  }

  // Get comprehensive user gaming data
  async getUserGamingData(platformId: string): Promise<{
    profile: EAUserProfile;
    games: Partial<Game>[];
    achievements: Partial<Achievement>[];
  }> {
    try {
      const [profile, library] = await Promise.all([
        this.getUserProfile(),
        this.getGameLibrary(),
      ]);

      const games: Partial<Game>[] = [];
      const achievements: Partial<Achievement>[] = [];

      // Process each game and get detailed stats
      for (const eaGame of library.games) {
        const internalGame = this.convertToInternalFormat(eaGame, platformId);
        games.push(internalGame);

        // Get achievements for this game
        try {
          const gameAchievements = await this.getGameAchievements(eaGame.gameId);
          const internalAchievements = this.convertAchievementsToInternalFormat(gameAchievements, eaGame.gameId);
          achievements.push(...internalAchievements);
        } catch (error) {
          console.warn(`Failed to fetch achievements for game ${eaGame.title}:`, error);
        }

        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      return {
        profile,
        games,
        achievements,
      };
    } catch (error) {
      console.error("Error fetching EA/Origin gaming data:", error);
      throw error;
    }
  }

  // Test API connection
  async testConnection(): Promise<boolean> {
    try {
      await this.getUserProfile();
      return true;
    } catch (error) {
      console.error("EA/Origin API connection test failed:", error);
      return false;
    }
  }
}

// Export singleton instance
export const eaOriginAPI = new EAOriginAPI();

// Export types for use in other modules
export type {
  EAApiConfig,
  EATokenResponse,
  EAUserProfile,
  EAGameLibrary,
  EAGameEntry,
  EAAchievement,
  EAGameStats,
};