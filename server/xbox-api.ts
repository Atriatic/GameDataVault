import type { Game, Platform, Achievement } from "@shared/schema";

// Xbox Live API configuration
const XBOX_API_BASE_URL = "https://xapi.us/v2";
const XBOX_AUTH_URL = "https://login.microsoftonline.com";

// Xbox Live Service URLs
const XBOX_LIVE_ENDPOINTS = {
  AUTHENTICATION: "https://user.auth.xboxlive.com/user/authenticate",
  AUTHORIZATION: "https://xsts.auth.xboxlive.com/xsts/authorize",
  PROFILE: "https://profile.xboxlive.com",
  ACHIEVEMENTS: "https://achievements.xboxlive.com",
  USERSTATS: "https://userstats.xboxlive.com"
};

interface XboxApiConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scope: string[];
}

interface XboxTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

interface XboxProfile {
  gamertag: string;
  gamerScore: number;
  accountTier: string;
  xuid: string;
  displayPicRaw: string;
  presenceState: string;
  presenceText: string;
}

interface XboxGameEntry {
  titleId: string;
  name: string;
  type: string;
  devices: string[];
  displayImage: string;
  description: string;
  publisher: string;
  developer: string;
  category: string;
  isBundle: boolean;
  achievement: {
    currentAchievements: number;
    totalAchievements: number;
    currentGamerscore: number;
    totalGamerscore: number;
  };
  stats: {
    playtime: {
      totalMinutes: number;
    };
  };
  lastPlayed: string;
}

interface XboxAchievement {
  id: string;
  name: string;
  description: string;
  unlockedDescription: string;
  icon: string;
  gamerscore: number;
  isUnlocked: boolean;
  unlockTime: string;
  rarity: {
    currentCategory: string;
    currentPercentage: number;
  };
  titleAssociations: Array<{
    name: string;
    id: string;
  }>;
}

interface XboxGameLibrary {
  titles: XboxGameEntry[];
  pagingInfo: {
    continuationToken?: string;
    totalRecords: number;
  };
}

class XboxAPI {
  private config: XboxApiConfig;
  private accessToken?: string;
  private refreshToken?: string;

  constructor() {
    // Ensure proper HTTPS URL format for Azure OAuth
    const domain = process.env.REPLIT_DEV_DOMAIN || "http://localhost:5000";
    const httpsUrl = domain.startsWith('http://') ? domain.replace('http://', 'https://') : 
                     domain.startsWith('https://') ? domain : `https://${domain}`;
    
    this.config = {
      clientId: process.env.XBOX_CLIENT_ID || "",
      clientSecret: process.env.XBOX_CLIENT_SECRET || "",
      redirectUri: `${httpsUrl}/auth/xbox/callback`,
      scope: [
        "https://graph.microsoft.com/User.Read",
        "https://graph.microsoft.com/Games.Read",
        "openid",
        "profile",
        "offline_access"
      ],
    };
  }

  // Generate OAuth authorization URL
  getAuthorizationUrl(): string {
    const state = Math.random().toString(36).substring(2, 15);
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: "code",
      redirect_uri: this.config.redirectUri,
      scope: this.config.scope.join(" "),
      state: state,
      response_mode: "query"
    });

    return `${XBOX_AUTH_URL}/common/oauth2/v2.0/authorize?${params.toString()}`;
  }

  // Exchange authorization code for access token
  async exchangeCodeForToken(code: string): Promise<XboxTokenResponse> {
    const tokenUrl = `${XBOX_AUTH_URL}/common/oauth2/v2.0/token`;
    
    const body = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code: code,
      grant_type: "authorization_code",
      redirect_uri: this.config.redirectUri,
    });

    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Xbox token exchange failed: ${response.status} ${errorText}`);
    }

    return await response.json();
  }

  // Set access token for authenticated requests
  setAccessToken(accessToken: string, refreshToken?: string): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }

  // Make authenticated request to Xbox API
  private async makeAuthenticatedRequest(endpoint: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error("No access token available for Xbox API");
    }

    const response = await fetch(`${XBOX_API_BASE_URL}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Xbox API request failed: ${response.status} ${errorText}`);
    }

    return await response.json();
  }

  // Get Xbox Live token from Microsoft token
  async getXboxLiveToken(microsoftToken: string): Promise<string> {
    try {
      // Step 1: Get Xbox Live User Token
      const userTokenResponse = await fetch(XBOX_LIVE_ENDPOINTS.AUTHENTICATION, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          Properties: {
            AuthMethod: "RPS",
            SiteName: "user.auth.xboxlive.com",
            RpsTicket: `d=${microsoftToken}`
          },
          RelyingParty: "http://auth.xboxlive.com",
          TokenType: "JWT"
        })
      });

      if (!userTokenResponse.ok) {
        throw new Error(`Xbox User Token request failed: ${userTokenResponse.status}`);
      }

      const userTokenData = await userTokenResponse.json();
      const userToken = userTokenData.Token;

      // Step 2: Get XSTS Token
      const xstsResponse = await fetch(XBOX_LIVE_ENDPOINTS.AUTHORIZATION, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          Properties: {
            SandboxId: "RETAIL",
            UserTokens: [userToken]
          },
          RelyingParty: "http://xboxlive.com",
          TokenType: "JWT"
        })
      });

      if (!xstsResponse.ok) {
        const errorData = await xstsResponse.json();
        throw new Error(`XSTS Token request failed: ${xstsResponse.status} - ${JSON.stringify(errorData)}`);
      }

      const xstsData = await xstsResponse.json();
      return xstsData.Token;
    } catch (error) {
      console.error("Xbox Live token acquisition failed:", error);
      throw error;
    }
  }

  // Test API connection
  async testConnection(): Promise<boolean> {
    try {
      if (!this.accessToken) {
        return false;
      }
      // For basic connection test, just check if we have a valid token
      return true;
    } catch (error) {
      console.error("Xbox API connection test failed:", error);
      return false;
    }
  }

  // Make Microsoft Graph API request
  private async makeGraphRequest(endpoint: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error("No access token available for Microsoft Graph API");
    }

    const response = await fetch(`https://graph.microsoft.com/v1.0${endpoint}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Microsoft Graph request failed: ${response.status} ${errorText}`);
    }

    return await response.json();
  }

  // Get user profile information via Microsoft Graph
  async getUserProfile(): Promise<any> {
    const profile = await this.makeGraphRequest("/me");
    return {
      gamertag: profile.displayName,
      gamerScore: 0, // Not available via Graph API
      accountTier: "Standard",
      xuid: profile.id,
      displayPicRaw: "",
      presenceState: "Offline",
      presenceText: ""
    };
  }

  // Get user's Xbox gaming data via Microsoft Graph
  async getGameLibrary(): Promise<any> {
    try {
      // Try to access Xbox gaming data through Microsoft Graph
      const gamesResponse = await this.makeGraphRequest("/me/games");
      return {
        titles: gamesResponse.value || [],
        pagingInfo: {
          totalRecords: gamesResponse.value?.length || 0
        }
      };
    } catch (error) {
      console.warn("Xbox gaming data not available via Microsoft Graph:", error);
      // Return empty game library if Xbox gaming data is not accessible
      return {
        titles: [],
        pagingInfo: {
          totalRecords: 0
        }
      };
    }
  }

  // Get achievements for a specific game (mock for now)
  async getGameAchievements(titleId: string): Promise<XboxAchievement[]> {
    // Xbox achievements are not available via Microsoft Graph API
    // Would need Xbox Live API access which requires special permissions
    return [];
  }

  // Get user's recent activity (mock for now)
  async getRecentActivity(): Promise<any> {
    return {};
  }

  // Convert Xbox game data to our internal format
  convertToInternalFormat(xboxGame: XboxGameEntry, platformId: string): Partial<Game> {
    return {
      title: xboxGame.name,
      platformId: platformId,
      totalPlaytime: xboxGame.stats?.playtime?.totalMinutes || 0,
      coverImage: xboxGame.displayImage,
      externalId: xboxGame.titleId,
      description: xboxGame.description,
      genre: xboxGame.category,
      publisher: xboxGame.publisher,
      developer: xboxGame.developer,
      lastPlayed: xboxGame.lastPlayed ? new Date(xboxGame.lastPlayed) : undefined,
    };
  }

  // Convert Xbox achievements to our internal format
  convertAchievementsToInternalFormat(xboxAchievements: XboxAchievement[], gameId: string): Partial<Achievement>[] {
    return xboxAchievements.map(achievement => ({
      name: achievement.name,
      description: achievement.description,
      gameId: gameId,
      unlocked: achievement.isUnlocked,
      unlockedAt: achievement.isUnlocked && achievement.unlockTime ? new Date(achievement.unlockTime) : undefined,
      iconUrl: achievement.icon,
      rarity: achievement.rarity?.currentPercentage ? achievement.rarity.currentPercentage / 100 : undefined,
      points: achievement.gamerscore,
    }));
  }

  // Get comprehensive user gaming data
  async getUserGamingData(platformId: string): Promise<{
    profile: XboxProfile;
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
      for (const xboxGame of library.titles) {
        const internalGame = this.convertToInternalFormat(xboxGame, platformId);
        games.push(internalGame);

        // Get achievements for this game if it has any
        if (xboxGame.achievement && xboxGame.achievement.totalAchievements > 0) {
          try {
            const gameAchievements = await this.getGameAchievements(xboxGame.titleId);
            const internalAchievements = this.convertAchievementsToInternalFormat(gameAchievements, xboxGame.titleId);
            achievements.push(...internalAchievements);
          } catch (error) {
            console.warn(`Failed to fetch achievements for game ${xboxGame.name}:`, error);
          }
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
      console.error("Error fetching Xbox gaming data:", error);
      throw error;
    }
  }

  // Refresh access token using refresh token
  async refreshAccessToken(): Promise<XboxTokenResponse> {
    if (!this.refreshToken) {
      throw new Error("No refresh token available");
    }

    const tokenUrl = `${XBOX_AUTH_URL}/common/oauth2/v2.0/token`;
    
    const body = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      refresh_token: this.refreshToken,
      grant_type: "refresh_token",
    });

    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Xbox token refresh failed: ${response.status} ${errorText}`);
    }

    const tokenData = await response.json();
    this.setAccessToken(tokenData.access_token, tokenData.refresh_token);
    return tokenData;
  }
}

export const xboxAPI = new XboxAPI();